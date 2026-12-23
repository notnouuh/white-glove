'use strict';
// Protects the on-disk copies of the user's data (main process).
//  - shrink guard: a save that is far smaller than the file already on disk is held back
//    for HOLD_MS (a bug or bad import could otherwise overwrite every copy within minutes)
//  - first-of-day snapshot: written once per day from what was on disk before the first save
//  - before-shrink snapshot: kept whenever a big shrink is finally accepted
//  - pre-update snapshot: copied before the installer runs
const fs = require('fs'), path = require('path');

const SHRINK = 0.5, HOLD_MS = 10 * 60 * 1000, MIN_W = 20;
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

// "weight" = how much data a backup holds: array lengths plus object key counts, one level deep
function weight(json) {
  try {
    const o = JSON.parse(json);
    if (!o || typeof o !== 'object' || Array.isArray(o)) return 0;
    let n = 0;
    for (const v of Object.values(o)) {
      if (Array.isArray(v)) n += v.length;
      else if (v && typeof v === 'object') n += Object.keys(v).length;
      else n += 1;
    }
    return n;
  } catch { return 0; }
}

// 'ok' = write it, 'hold' = keep the old file for now. st = { since: null|ms } is kept by the caller.
function decide(oldW, newW, st, now) {
  if (oldW >= MIN_W && newW < oldW * SHRINK) {
    if (st.since == null) st.since = now;
    if (now - st.since < HOLD_MS) return 'hold';
    st.since = null;
    return 'ok-shrunk';
  }
  st.since = null;
  return 'ok';
}

function atomicWrite(f, data) { const t = f + '.tmp'; fs.writeFileSync(t, data); fs.renameSync(t, f); }
function prune(dir, re, keep) {
  try {
    fs.readdirSync(dir).filter(f => re.test(f)).sort().reverse().slice(keep).forEach(f => { try { fs.unlinkSync(path.join(dir, f)); } catch {} });
  } catch {}
}

// Returns true (saved), 'shrunk' (held back, old copy kept) or false (rejected / failed).
function save(userData, json, st, now = Date.now()) {
  try {
    if (typeof json !== 'string' || json.length < 20 || json.length > 40e6) return false;
    const file = path.join(userData, 'whiteglove-data.json'), dir = path.join(userData, 'backups');
    fs.mkdirSync(dir, { recursive: true });
    let old = null; try { old = fs.readFileSync(file, 'utf8'); } catch {}
    const d = new Date(now), day = dstr(d);
    // 1) first-of-day snapshot: the state on disk before today's first save (never overwritten)
    const first = path.join(dir, 'first-' + day + '.json');
    if (!fs.existsSync(first) && (old || json)) { try { fs.writeFileSync(first, old || json, { flag: 'wx' }); } catch {} }
    // 2) shrink guard
    const v = old ? decide(weight(old), weight(json), st, now) : 'ok';
    if (v === 'hold') {
      try { fs.writeFileSync(path.join(dir, 'held-' + day + '.json'), json); } catch {}
      return 'shrunk';
    }
    if (v === 'ok-shrunk' && old) {
      try { fs.writeFileSync(path.join(dir, 'before-shrink-' + day + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json'), old); } catch {}
      prune(dir, /^before-shrink-.*\.json$/, 3);
    }
    atomicWrite(file, json);
    fs.writeFileSync(path.join(dir, 'data-' + day + '.json'), json);
    prune(dir, /^data-\d{4}-\d\d-\d\d\.json$/, 7);
    prune(dir, /^first-\d{4}-\d\d-\d\d\.json$/, 14);
    return true;
  } catch { return false; }
}

// Copy the current data file aside before the installer runs. Keeps the latest 3.
function preUpdate(userData, version) {
  try {
    const file = path.join(userData, 'whiteglove-data.json'), dir = path.join(userData, 'backups');
    if (!fs.existsSync(file)) return false;
    fs.mkdirSync(dir, { recursive: true });
    const name = 'pre-update-' + dstr(new Date()) + '-v' + String(version || 'x').replace(/[^\w.-]/g, '') + '.json';
    fs.copyFileSync(file, path.join(dir, name));
    prune(dir, /^pre-update-.*\.json$/, 3);
    return true;
  } catch { return false; }
}

module.exports = { weight, decide, save, preUpdate, HOLD_MS };
