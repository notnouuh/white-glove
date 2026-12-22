// Opens every tab (and a few sheets) in a hidden Electron window and fails on any script error.
// Run: node test/smoke.js   (needs `npm install`; on Linux use xvfb-run)
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const electron = require('electron');
const out = path.join(os.tmpdir(), 'wg-smoke.txt'), png = path.join(os.tmpdir(), 'wg-smoke.png');
try { fs.unlinkSync(out); } catch {}
const js = `(async()=>{const errs=[];window.addEventListener('error',e=>errs.push(e.message+' @'+e.lineno));window.addEventListener('unhandledrejection',e=>errs.push('promise: '+(e.reason&&e.reason.message||e.reason)));
const w=ms=>new Promise(r=>setTimeout(r,ms));
try{unlock();}catch(e){}
for(const t of ['overview','fin','inv','charts','nut','lift','body','proto','cfg']){try{go(t);await w(250);if(!document.querySelector('#main').innerText.trim())errs.push('empty tab '+t)}catch(e){errs.push(t+': '+e.message)}}
const esc=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
for(const [t,sel,id] of [['nut','[data-nadd]','nmod'],['body','[data-bwlog]','bwmod'],['proto','[data-padd]','mmod'],['overview','[data-calday]','']]){try{go(t);await w(250);const b=document.querySelector(sel);if(!b){errs.push('missing button '+sel+' on '+t);continue}b.click();await w(250);if(id&&!document.getElementById(id))errs.push('clicking '+sel+' did not open #'+id);esc();await w(150)}catch(e){errs.push(sel+': '+e.message)}}
await w(300);return JSON.stringify(errs)})()`;
const r = spawnSync(electron, ['--no-sandbox', path.join(__dirname, '..')], { env: Object.assign({}, process.env, { WG_SHOT: png, WG_JS: js, WG_OUT: out }), timeout: 120000, stdio: 'ignore' });
if (!fs.existsSync(out)) { console.error('Smoke test: the app did not report back (crash or timeout).'); process.exit(1); }
const errs = JSON.parse(fs.readFileSync(out, 'utf8'));
if (errs.length) { console.error('Smoke test failed:\n' + errs.join('\n')); process.exit(1); }
console.log('Smoke test passed: all tabs opened with no errors.');
