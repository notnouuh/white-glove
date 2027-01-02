const { app, BrowserWindow, ipcMain, dialog, safeStorage, shell, screen, session } = require('electron');
const path = require('path'), fs = require('fs'), http = require('http'), crypto = require('crypto');
const { create: createUpdater } = require('./updater');
const ds = require('./datasafe'), dsState = { since: null };
const DEFAULT_FEED = 'https://github.com/notnouuh/white-glove/releases/latest/download';
const updFile = () => path.join(app.getPath('userData'), 'update.json');
const feedUrl = () => { try { return JSON.parse(fs.readFileSync(updFile(), 'utf8')).url || DEFAULT_FEED; } catch { return DEFAULT_FEED; } };
const sendUpd = o => win && !win.isDestroyed() && win.webContents.send('upd', o);
let upd = null, installing = false;

if (!app.requestSingleInstanceLock()) app.quit();
let win;
const keyFile = () => path.join(app.getPath('userData'), 'anthropic.key');

const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8')), b = s.bounds;
    if (!b || !(b.width > 0) || !(b.height > 0)) return null;
    // Only restore if the saved spot is still on a connected display (e.g. monitor 2 unplugged -> fall back to default).
    const ok = screen.getAllDisplays().some(d => { const a = d.workArea, x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), w = Math.min(a.x + a.width, b.x + b.width) - x, h = Math.min(a.y + a.height, b.y + b.height) - y; return w >= 200 && h >= 120; });
    return ok ? s : null;
  } catch { return null; }
}
// The pages are laid out for one window size, the one in use when this was first read (base). The window can grow past it or be maximized;
// the pages then keep their size and only the room around them grows. It never gets narrower than that, so nothing is squeezed.
let base = null;
function readBase() { try { const b = JSON.parse(fs.readFileSync(stateFile(), 'utf8')), k = b.base || b.bounds; if (k && k.width > 0 && k.height > 0) return { width: k.width, height: k.height }; } catch {} return { width: 1240, height: 820 }; }
function freeSize() { const room = screen.getDisplayMatching(win.getNormalBounds()).workArea; win.setMinimumSize(Math.min(base.width, room.width), 600); }
function saveState() {
  try {
    if (!win || win.isDestroyed() || win.isMinimized() || win.isFullScreen()) return;
    // Snapped to part of the screen, the "normal" size is still the one from before the snap, so the size on screen is what counts unless it is maximized.
    const max = win.isMaximized();
    atomicWrite(stateFile(), JSON.stringify({ bounds: max ? win.getNormalBounds() : win.getBounds(), max, base }));
  } catch {}
}
const trusted = e => { try { return new URL(e.senderFrame.url).protocol === 'file:'; } catch { return false; } };
const _h = ipcMain.handle.bind(ipcMain);
ipcMain.handle = (ch, fn) => _h(ch, (e, ...a) => trusted(e) ? fn(e, ...a) : null);
const tfetch = (u, o = {}, ms = 15000) => fetch(u, Object.assign({ signal: AbortSignal.timeout(ms) }, o));
const dataFile = () => path.join(app.getPath('userData'), 'whiteglove-data.json');
const atomicWrite = (f, data) => { const t = f + '.tmp'; fs.writeFileSync(t, data); fs.renameSync(t, f); };
function create() {
  const st = process.env.WG_SHOT ? null : loadState();
  win = new BrowserWindow({
    width: 1240, height: 820, minWidth: 900, minHeight: 600, ...(st ? st.bounds : {}),
    backgroundColor: '#F8F8F6', icon: path.join(__dirname, 'build', 'icon.png'), title: 'White Glove', autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#F8F8F6', symbolColor: '#3D3D3A', height: 40 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  win.setMenuBarVisibility(false);
  { const crashes = []; const logC = (w) => { try { fs.appendFileSync(path.join(app.getPath('userData'), 'crash.log'), new Date().toISOString() + ' ' + w + '\n'); } catch {} };
    win.webContents.on('render-process-gone', (_e, d) => { logC('render-process-gone ' + (d && d.reason)); const now = Date.now(); crashes.push(now); while (crashes.length && now - crashes[0] > 60000) crashes.shift(); if (crashes.length <= 3 && win && !win.isDestroyed()) setTimeout(() => { try { win.reload(); } catch {} }, 500); });
    let hung = false; win.on('unresponsive', () => { hung = true; logC('unresponsive'); setTimeout(() => { try { if (hung && win && !win.isDestroyed()) win.webContents.reloadIgnoringCache(); } catch {} }, 20000); }); win.on('responsive', () => { hung = false; }); }
  base = readBase(); freeSize();
  if (st) win.setBounds(st.bounds); // again once it is open: on a second monitor with its own scaling the first one can come out a different size
  if (st && st.max) win.maximize();
  if (!process.env.WG_SHOT) { let t = null; const sv = () => { clearTimeout(t); t = setTimeout(saveState, 400); }; ['move', 'resize', 'maximize', 'unmaximize'].forEach(ev => win.on(ev, sv)); win.on('close', saveState); }
  win.loadFile(path.join(__dirname, 'app', 'index.html'), process.env.WG_SHOT ? { query: { nosplash: '1' } } : undefined);
  win.webContents.setWindowOpenHandler(({ url }) => { try { if (new URL(url).protocol === 'https:') shell.openExternal(url); } catch {} return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  // Clipboard / undo shortcuts, handled here so they work even with the menu bar hidden.
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown' || !(i.control || i.meta) || i.alt) return;
    const k = String(i.key).toLowerCase(), wc = win.webContents;
    const m = { c: 'copy', x: 'cut', v: 'paste', a: 'selectAll', z: i.shift ? 'redo' : 'undo', y: 'redo' }[k];
    if (m) { e.preventDefault(); wc[m](); }
  });
  if (process.env.WG_SHOT) {
    win.webContents.on('did-finish-load', async () => {
      await new Promise(r => setTimeout(r, 800));
      if (process.env.WG_JS) { const rv = await win.webContents.executeJavaScript(process.env.WG_JS); if (process.env.WG_OUT && typeof rv === 'string') fs.writeFileSync(process.env.WG_OUT, rv); }
      await new Promise(r => setTimeout(r, 600));
      const img = await win.webContents.capturePage();
      fs.writeFileSync(process.env.WG_SHOT, img.toPNG());
      app.quit();
    });
  }
}

ipcMain.handle('win:base', async () => base);
ipcMain.handle('win:ovl', async (_e, c) => { try { if (win && !win.isDestroyed() && /^#[0-9a-f]{6}$/i.test(c)) win.setTitleBarOverlay({ color: c, symbolColor: '#3D3D3A', height: 40 }); } catch {} });
ipcMain.handle('upd:get', async () => ({ version: app.getVersion(), url: feedUrl(), ready: !!(upd && upd.isReady()) }));
ipcMain.handle('upd:set', async (_e, url) => { atomicWrite(updFile(), JSON.stringify({ url: (url || '').trim() })); return true; });
ipcMain.handle('upd:check', async () => { if (!app.isPackaged && !process.env.WG_UPD_TEST) sendUpd({ state: 'dev' }); else upd.check(); return true; });
ipcMain.handle('upd:install', async () => { ds.preUpdate(app.getPath('userData'), app.getVersion()); if (upd && upd.install(true)) { installing = true; app.quit(); } });

ipcMain.handle('data:load', async () => { try { return fs.readFileSync(dataFile(), 'utf8'); } catch { return null; } });
ipcMain.handle('data:save', async (_e, json) => ds.save(app.getPath('userData'), json, dsState));
ipcMain.handle('file:auto', async (_e, name, data) => {
  const dirs = [path.join(app.getPath('desktop'), 'White Glove')];
  for (const d of dirs) {
    try { fs.mkdirSync(d, { recursive: true }); const f = path.join(d, String(name).replace(/[\\/:*?"<>|]/g, '_')); fs.writeFileSync(f, data); return f; } catch {}
  }
  return null;
});
ipcMain.handle('file:save', async (_e, name, data) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: name });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, data); return true;
});

/* ---- Google OAuth (loopback + PKCE) ---- */
const gFile = () => path.join(app.getPath('userData'), 'google.bin');
const gGet = () => { try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(gFile()))); } catch { return {}; } };
const gPut = o => { if (!safeStorage.isEncryptionAvailable()) return false; atomicWrite(gFile(), safeStorage.encryptString(JSON.stringify(o))); return true; };
let gTok = { t: '', exp: 0 };
const gForm = o => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o) });
async function gAccess() {
  if (gTok.t && Date.now() < gTok.exp - 60000) return gTok.t;
  const g = gGet(); if (!g.rt) throw new Error('Not signed in to Google.');
  const r = await tfetch('https://oauth2.googleapis.com/token', gForm({ client_id: g.cid, client_secret: g.sec || '', refresh_token: g.rt, grant_type: 'refresh_token' }));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { if (j.error === 'invalid_grant') { delete g.rt; gPut(g); } throw new Error(j.error_description || j.error || 'Google sign-in failed'); }
  gTok = { t: j.access_token, exp: Date.now() + j.expires_in * 1000 }; return gTok.t;
}
ipcMain.handle('g:status', async () => { const g = gGet(); if (g.rt && g.scope !== 'ro') { delete g.rt; delete g.email; gPut(g); } return { cfg: !!g.cid, signed: !!g.rt, email: g.email || '', cid: g.cid || '' }; });
ipcMain.handle('g:config', async (_e, cid, sec) => {
  const g = gGet(); cid = String(cid || '').trim(); sec = String(sec || '').trim();
  if (cid !== g.cid) { delete g.rt; delete g.email; gTok = { t: '', exp: 0 }; }
  g.cid = cid; if (sec) g.sec = sec; return gPut(g);
});
ipcMain.handle('g:signout', async () => { const g = gGet(); delete g.rt; delete g.email; gTok = { t: '', exp: 0 }; gPut(g); return true; });
ipcMain.handle('g:signin', async () => {
  const g = gGet(); if (!g.cid) return { ok: false, error: 'Save your Client ID first.' };
  try {
    const ver = crypto.randomBytes(32).toString('base64url'), ch = crypto.createHash('sha256').update(ver).digest('base64url'), state = crypto.randomBytes(8).toString('hex');
    let redir = '', to;
    const code = await new Promise((resolve, reject) => {
      const srv = http.createServer((q, s) => {
        const u = new URL(q.url, 'http://127.0.0.1');
        if (u.pathname !== '/') { s.writeHead(404); s.end(); return; }
        const c = u.searchParams.get('code'), er = u.searchParams.get('error');
        s.writeHead(200, { 'content-type': 'text/html' });
        s.end('<body style="font:16px sans-serif;text-align:center;margin-top:20vh">' + (c ? 'White Glove is connected. You can close this tab.' : 'Sign-in cancelled. You can close this tab.') + '</body>');
        clearTimeout(to); srv.close();
        if (u.searchParams.get('state') !== state) return reject(new Error('Sign-in was interrupted.'));
        c ? resolve(c) : reject(new Error(er || 'Sign-in cancelled.'));
      });
      srv.listen(0, '127.0.0.1', () => {
        redir = 'http://127.0.0.1:' + srv.address().port;
        const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: g.cid, redirect_uri: redir, response_type: 'code', scope: 'https://www.googleapis.com/auth/spreadsheets.readonly', code_challenge: ch, code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent', state });
        shell.openExternal(url);
      });
      to = setTimeout(() => { srv.close(); reject(new Error('Sign-in timed out.')); }, 180000);
    });
    const r = await tfetch('https://oauth2.googleapis.com/token', gForm({ code, client_id: g.cid, client_secret: g.sec || '', code_verifier: ver, redirect_uri: redir, grant_type: 'authorization_code' }));
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.refresh_token) return { ok: false, error: j.error_description || j.error || 'Google didn’t return a sign-in. Try again.' };
    g.rt = j.refresh_token; g.scope = 'ro'; gTok = { t: j.access_token, exp: Date.now() + j.expires_in * 1000 };
    return gPut(g) ? { ok: true } : { ok: false, error: 'Couldn’t store the sign-in securely on this computer.' };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
// Read-only: fetch ONLY the listed cells/ranges of ONE spreadsheet (no whole tabs). Nothing else is reachable.
ipcMain.handle('sum:fetch', async (_e, id, ranges) => {
  try {
    id = String(id || '');
    const RX = /^(?:'[^'!]{1,100}'|[^'!]{1,100})!\$?[A-Za-z]{1,3}\$?\d{1,5}(?::\$?[A-Za-z]{1,3}\$?\d{1,5})?$/;
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(id) || !Array.isArray(ranges) || !ranges.length || ranges.length > 30 || !ranges.every(r => typeof r === 'string' && (RX.test(r) || (/^[A-Za-z_][A-Za-z0-9_.]{0,100}$/.test(r) && !/^[A-Za-z]{1,3}\d{1,5}$/.test(r))))) return { ok: false, error: 'Check the sheet link and the cells (like Summary!B3) or named ranges.' };
    const u = 'https://sheets.googleapis.com/v4/spreadsheets/' + id + '/values:batchGet?valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS&' + ranges.map(r => 'ranges=' + encodeURIComponent(r)).join('&');
    for (let a = 0; a < 2; a++) {
      const t = await gAccess();
      const r = await tfetch(u, { headers: { authorization: 'Bearer ' + t } });
      if (r.status === 401 && a === 0) { gTok = { t: '', exp: 0 }; continue; }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return { ok: false, error: r.status === 404 ? 'Sheet not found. Check the link.' : r.status === 400 ? 'Couldn\u2019t read those cells. Check the tab name and cell addresses.' : r.status === 403 ? 'This Google account can\u2019t open that sheet (or the Sheets API is off for your project).' : (j.error && j.error.message) || ('Google error ' + r.status) };
      return { ok: true, vr: (j.valueRanges || []).slice(0, 30).map(x => ({ range: String(x.range || ''), values: (x.values || []).slice(0, 200).map(row => row.slice(0, 40).map(String)) })) };
    }
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});

/* ---- weather (Open-Meteo, public data, no account) ---- */
ipcMain.handle('wx:find', async (_e, q) => {
  try {
    const r = await tfetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=' + encodeURIComponent(String(q || '').slice(0, 60)));
    const j = await r.json(), c = j && j.results && j.results[0];
    return c ? { name: [c.name, c.admin1 || c.country].filter(Boolean).join(', '), lat: c.latitude, lon: c.longitude } : null;
  } catch { return null; }
});
ipcMain.handle('wx:get', async (_e, lat, lon) => {
  try {
    lat = +lat; lon = +lon; if (!isFinite(lat) || !isFinite(lon)) return null;
    const r = await tfetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=5');
    const j = await r.json();
    return j && j.current && j.daily ? { current: j.current, daily: j.daily } : null;
  } catch { return null; }
});

/* ---- live market prices (public data, no account) ---- */
ipcMain.handle('px:get', async (_e, list) => {
  const out = {}, syms = [...new Set((list || []).map(s => String(s).toUpperCase().replace(/[^A-Z0-9.\-^=]/g, '')).filter(Boolean))].slice(0, 60);
  await Promise.all(syms.map(async t => {
    try {
      const r = await tfetch('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(t) + '?range=1d&interval=1d', { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (r.ok) { const j = await r.json(), m = j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta; if (m && m.regularMarketPrice > 0) { out[t] = { p: m.regularMarketPrice, prev: m.previousClose || m.chartPreviousClose || 0, at: (m.regularMarketTime || 0) * 1000 }; return; } }
    } catch {}
    try {
      const r = await tfetch('https://stooq.com/q/l/?s=' + encodeURIComponent(t.toLowerCase()) + '.us&f=sd2t2ohlcv&h&e=csv');
      if (r.ok) { const row = ((await r.text()).trim().split(/\r?\n/)[1] || '').split(','), c = parseFloat(row[6]); if (c > 0) out[t] = { p: c, prev: 0, at: Date.now() }; }
    } catch {}
  }));
  return out;
});

/* ---- live charts (public data) ---- */
const UA = { 'user-agent': 'Mozilla/5.0' };
const RMAP = { '1d': ['1d', '5m'], '5d': ['5d', '30m'], '1mo': ['1mo', '1d'], '3mo': ['3mo', '1d'], '6mo': ['6mo', '1d'], '1y': ['1y', '1d'], '10y': ['10y', '1wk'], '5dd': ['5d', '1d'], ytd: ['ytd', '1d'] };
const cleanSym = s => String(s || '').toUpperCase().replace(/[^A-Z0-9.\-^=]/g, '');
ipcMain.handle('px:chart', async (_e, sym, range) => {
  try {
    sym = cleanSym(sym); const [r, i] = RMAP[range] || RMAP['1d'];
    const pp = range === '1d' || range === '5d', tries = [['query1', pp], ['query2', pp], ['query1', false], ['query2', false]];
    let R = null;
    for (const [h, p] of tries) {
      try {
        const res = await tfetch('https://' + h + '.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(sym) + '?range=' + r + '&interval=' + i + '&includePrePost=' + p, { headers: UA });
        if (!res.ok) continue;
        const j = await res.json(), x = j.chart && j.chart.result && j.chart.result[0];
        if (x && (x.timestamp || []).length) { R = x; break; }
      } catch {}
    }
    if (!R) return null;
    const ts = R.timestamp || [], Q = (R.indicators && R.indicators.quote && R.indicators.quote[0]) || {}, cl = Q.close || [], ad = (R.indicators && R.indicators.adjclose && R.indicators.adjclose[0] && R.indicators.adjclose[0].adjclose) || [], t = [], c = [], a = [], o = [], h = [], l = [], v = [];
    ts.forEach((x, k) => { if (cl[k] != null) { t.push(x * 1000); c.push(cl[k]); a.push(ad[k] > 0 ? ad[k] : cl[k]); o.push(Q.open && Q.open[k] != null ? Q.open[k] : cl[k]); h.push(Q.high && Q.high[k] != null ? Q.high[k] : cl[k]); l.push(Q.low && Q.low[k] != null ? Q.low[k] : cl[k]); v.push((Q.volume && Q.volume[k]) || 0); } });
    const m = R.meta || {};
    return { t, c, a, o, h, l, v, meta: { exch: m.fullExchangeName || m.exchangeName, cur: m.currency, dh: m.regularMarketDayHigh, dl: m.regularMarketDayLow, vol: m.regularMarketVolume, price: m.regularMarketPrice, rt: (m.regularMarketTime || 0) * 1000, prev: m.chartPreviousClose || m.previousClose || 0, type: m.instrumentType, name: m.longName || m.shortName || sym, sym, reg: (m.currentTradingPeriod && m.currentTradingPeriod.regular) ? [m.currentTradingPeriod.regular.start * 1000, m.currentTradingPeriod.regular.end * 1000] : null } };
  } catch { return null; }
});
let yCrumb = null;
async function yAuth() {
  if (yCrumb && Date.now() < yCrumb.exp) return yCrumb;
  const r = await tfetch('https://fc.yahoo.com', { headers: UA, redirect: 'manual' });
  const ck = (r.headers.getSetCookie ? r.headers.getSetCookie() : []).map(x => x.split(';')[0]).join('; ');
  const c = await tfetch('https://query1.finance.yahoo.com/v1/test/getcrumb', { headers: Object.assign({ cookie: ck }, UA) });
  const crumb = await c.text(); if (!c.ok || !crumb || crumb.length > 40) throw new Error('crumb');
  yCrumb = { ck, crumb, exp: Date.now() + 3600e3 }; return yCrumb;
}
ipcMain.handle('px:div', async (_e, sym) => {
  try {
    sym = cleanSym(sym); if (!sym) return [];
    for (const h of ['query1', 'query2']) {
      try {
        const res = await tfetch('https://' + h + '.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(sym) + '?range=3mo&interval=1d&events=div%2Csplits%2CcapitalGains', { headers: UA });
        if (!res.ok) continue;
        const j = await res.json(), x = j.chart && j.chart.result && j.chart.result[0], ev = (x && x.events) || {}, out = [];
        const ymd = ts => new Date(ts * 1000).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
        Object.values(ev.dividends || {}).forEach(v => { if (v && v.amount > 0) out.push({ d: ymd(v.date), a: v.amount, k: 'div' }); });
        Object.values(ev.capitalGains || {}).forEach(v => { if (v && v.amount > 0) out.push({ d: ymd(v.date), a: v.amount, k: 'cg' }); });
        return out;
      } catch {}
    }
    return [];
  } catch { return []; }
});
ipcMain.handle('px:fut', async (_e, list) => {
  try {
    const syms = (Array.isArray(list) ? list : []).slice(0, 6).map(cleanSym).filter(Boolean); if (!syms.length) return {};
    const a = await yAuth();
    const res = await tfetch('https://query1.finance.yahoo.com/v7/finance/quote?symbols=' + encodeURIComponent(syms.join(',')) + '&crumb=' + encodeURIComponent(a.crumb), { headers: Object.assign({ cookie: a.ck }, UA) });
    if (!res.ok) return {};
    const j = await res.json(), out = {};
    ((j.quoteResponse && j.quoteResponse.result) || []).forEach(q => { if (q.regularMarketPrice > 0) out[q.symbol] = { p: q.regularMarketPrice, c: q.regularMarketChange, pc: q.regularMarketChangePercent, t: (q.regularMarketTime || 0) * 1000 }; });
    return out;
  } catch { return {}; }
});
ipcMain.handle('px:ovn', async (_e, list) => {
  try {
    if (!Array.isArray(list)) return {};
    const syms = list.slice(0, 40).map(cleanSym).filter(Boolean); if (!syms.length) return {};
    const a = await yAuth();
    const res = await tfetch('https://query1.finance.yahoo.com/v7/finance/quote?overnightPrice=true&symbols=' + encodeURIComponent(syms.join(',')) + '&crumb=' + encodeURIComponent(a.crumb), { headers: Object.assign({ cookie: a.ck }, UA) });
    if (!res.ok) return {};
    const j = await res.json(), out = {};
    ((j.quoteResponse && j.quoteResponse.result) || []).forEach(q => {
      if (q.overnightMarketPrice > 0) out[q.symbol] = { p: q.overnightMarketPrice, c: q.overnightMarketChange, pc: q.overnightMarketChangePercent, t: (q.overnightMarketTime || 0) * 1000, state: q.marketState };
    });
    return out;
  } catch { return {}; }
});
ipcMain.handle('px:info', async (_e, sym) => {
  try {
    sym = cleanSym(sym); const a = await yAuth();
    const res = await tfetch('https://query1.finance.yahoo.com/v7/finance/quote?symbols=' + encodeURIComponent(sym) + '&crumb=' + encodeURIComponent(a.crumb), { headers: Object.assign({ cookie: a.ck }, UA) });
    if (!res.ok) return null;
    const j = await res.json(), q = j.quoteResponse && j.quoteResponse.result && j.quoteResponse.result[0]; if (!q) return null;
    return { cap: q.marketCap, open: q.regularMarketOpen, dh: q.regularMarketDayHigh, dl: q.regularMarketDayLow, vol: q.regularMarketVolume, exch: q.fullExchangeName, cur: q.currency, name: q.longName || q.shortName, hi52: q.fiftyTwoWeekHigh, lo52: q.fiftyTwoWeekLow, prev: q.regularMarketPreviousClose };
  } catch { return null; }
});
ipcMain.handle('px:fund', async (_e, sym) => {
  try {
    const a = await yAuth();
    const r = await tfetch('https://query1.finance.yahoo.com/v10/finance/quoteSummary/' + encodeURIComponent(cleanSym(sym)) + '?modules=topHoldings&crumb=' + encodeURIComponent(a.crumb), { headers: Object.assign({ cookie: a.ck }, UA) });
    if (!r.ok) { yCrumb = null; return { holdings: [] }; }
    const j = await r.json(), th = (((j.quoteSummary || {}).result || [])[0] || {}).topHoldings || {};
    return { holdings: (th.holdings || []).filter(h => h.symbol).slice(0, 5).map(h => ({ sym: h.symbol, name: h.holdingName, pct: ((h.holdingPercent && h.holdingPercent.raw) || 0) * 100 })) };
  } catch { return { holdings: [] }; }
});
ipcMain.handle('key:has', async () => fs.existsSync(keyFile()));
ipcMain.handle('key:set', async (_e, k) => {
  if (!safeStorage.isEncryptionAvailable()) return false;
  atomicWrite(keyFile(), safeStorage.encryptString(k)); return true;
});
let aiLast = 0;
ipcMain.handle('ai:send', async (e, body) => {
  try {
    if (JSON.stringify(body || {}).length > 1500000 || (body && body.tools && (!Array.isArray(body.tools) || body.tools.length > 40))) return { ok: false, error: 'Request too large.' };
    if (Date.now() - aiLast < 400) return { ok: false, error: 'Please wait a moment.' };
    aiLast = Date.now();
    if (!trusted(e) || !body || !Array.isArray(body.messages) || !/^claude-[a-z0-9.-]+$/i.test(String(body.model || ''))) return { ok: false, error: 'Invalid request.' };
    if (!fs.existsSync(keyFile())) return { ok: false, error: 'No API key saved.' };
    const key = safeStorage.decryptString(fs.readFileSync(keyFile()));
    const res = await tfetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      signal: AbortSignal.timeout(90000),
      body: JSON.stringify({ max_tokens: Math.min(Math.max(+body.max_tokens || 1500, 1), 4096), model: String(body.model || ''), system: body.system, messages: body.messages, tools: body.tools })
    });
    const j = await res.json();
    if (!res.ok) return { ok: false, error: (j.error && j.error.message) || ('HTTP ' + res.status) };
    return { ok: true, data: j };
  } catch (e) { return { ok: false, error: e.message }; }
});

app.setAppUserModelId('com.whiteglove.app');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(() => {
  try { session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'notifications')); session.defaultSession.setPermissionCheckHandler((_wc, perm) => perm === 'notifications'); } catch {}
  try { session.fromPartition('persist:gsheets').clearStorageData(); } catch {}
  create();
  upd = createUpdater({ getUrl: feedUrl, version: app.getVersion(), emit: sendUpd });
  if (app.isPackaged) { setTimeout(() => upd.check(), 8000); setInterval(() => upd.check(), 6 * 3600 * 1000); }
});
app.on('will-quit', () => { if (!installing && upd && upd.isReady()) { installing = true; upd.install(false); } });
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
