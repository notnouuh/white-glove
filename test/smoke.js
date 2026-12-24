// Opens every tab (and a few sheets) in a hidden Electron window and fails on any script error.
// Run: node test/smoke.js   (needs `npm install`; on Linux use xvfb-run)
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const electron = require('electron');
const out = path.join(os.tmpdir(), 'wg-smoke.txt'), png = path.join(os.tmpdir(), 'wg-smoke.png');
try { fs.unlinkSync(out); } catch {}
const fixture = fs.readFileSync(path.join(__dirname, 'fixtures', 'backup-v1.json'), 'utf8');
const js = `(async()=>{const errs=[];window.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));window.addEventListener('unhandledrejection',e=>errs.push('promise: '+(e.reason&&e.reason.message||e.reason)));
const w=ms=>new Promise(r=>setTimeout(r,ms));
try{unlock();}catch(e){}
for(const t of ['overview','fin','inv','charts','nut','lift','body','labs','proto','cfg']){try{go(t);await w(250);if(!document.querySelector('#main').innerText.trim())errs.push('empty tab '+t)}catch(e){errs.push(t+': '+e.message)}}
const esc=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
for(const [t,sel,id] of [['nut','[data-nadd]','nmod'],['body','[data-bwlog]','bwmod'],['labs','[data-labone]','lomod'],['proto','[data-padd]','mmod'],['overview','[data-calday]','']]){try{go(t);await w(250);const b=document.querySelector(sel);if(!b){errs.push('missing button '+sel+' on '+t);continue}b.click();await w(250);if(id&&!document.getElementById(id))errs.push('clicking '+sel+' did not open #'+id);esc();await w(150)}catch(e){errs.push(sel+': '+e.message)}}
try{const fx=${fixture};const m=migrateBackup(JSON.parse(JSON.stringify(fx)));if(checkBackup(m)||m.schema!==SCHEMA)errs.push('v1 backup did not migrate cleanly');if(!checkBackup({tx:'x'})||!checkBackup(null)||!checkBackup({tx:[],schema:999})||!checkBackup({tx:[],hold:{}}))errs.push('bad backups were not rejected');if(!((await wg.dataSave(JSON.stringify(fx)))===true&&JSON.parse(await wg.dataLoad()).bw.length==1))errs.push('backup file round trip failed')}catch(e){errs.push('backup checks: '+e.message)}
try{const keep=S.profile;S.profile={name:'T',salt:'abc',hash:await hp('hunter22','abc')};const a=await pwOk('hunter22'),v=S.profile.v,b=await pwOk('hunter22'),c=await pwOk('wrong');if(!(a&&v==2&&b&&!c))errs.push('passcode migration failed '+[a,v,b,c]);S.profile=keep}catch(e){errs.push('passcode: '+e.message)}
for(const [sel,id] of [['[data-labone]','lomod'],['[data-labadd]','lbmod'],['[data-ndraw]','ndmod'],['[data-labnew]','lxmod']]){try{go('labs');await w(250);if(sel=='[data-labnew]'){document.querySelector('[data-labranges]').click();await w(250)}document.querySelector(sel).click();await w(250);const m=document.getElementById(id);if(!m)errs.push('clicking '+sel+' did not open #'+id);else m.querySelector('[data-c]').click();await w(200)}catch(e){errs.push(sel+': '+e.message)}}
try{const keep=S.labs;S.labs=[{id:'p',date:'2026-01-05',tt:600},{id:'q',date:'2026-01-05',tt:650}];labOne('tt');const f=document.querySelector('#lomod form');f.elements.v.value='700';f.elements.date.value='2026-01-05';f.dispatchEvent(new Event('submit',{cancelable:true}));if(S.labs.length!=2||S.labs[0].tt!=600||S.labs[1].tt!=700)errs.push('lab result saved to the wrong draw');S.labs=keep;save()}catch(e){errs.push('lab result: '+e.message)}
await w(300);return JSON.stringify(errs)})()`;
let errs = null;
for (let attempt = 1; attempt <= 2 && (errs === null || errs.length); attempt++) {
  try { fs.unlinkSync(out); } catch {}
  // a throwaway profile per run, so leftovers from an earlier run can't trip the backup shrink guard
  const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'wg-smoke-'));
  spawnSync(electron, ['--no-sandbox', '--user-data-dir=' + ud, path.join(__dirname, '..')], { env: Object.assign({}, process.env, { WG_SHOT: png, WG_JS: js, WG_OUT: out }), timeout: 120000, stdio: 'ignore' });
  try { fs.rmSync(ud, { recursive: true, force: true }); } catch {}
  errs = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : ['the app did not report back (crash or timeout)'];
}
if (errs.length) { console.error('Smoke test failed:\n' + errs.join('\n')); process.exit(1); }
console.log('Smoke test passed: all tabs opened with no errors.');
