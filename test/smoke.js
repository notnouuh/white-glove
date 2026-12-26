// Opens every tab (and a few sheets) in a hidden Electron window and fails on any script error.
// Run: node test/smoke.js   (needs `npm install`; on Linux use xvfb-run)
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const electron = require('electron');
const out = path.join(os.tmpdir(), 'wg-smoke.txt'), png = path.join(os.tmpdir(), 'wg-smoke.png');
try { fs.unlinkSync(out); } catch {}
const fixture = fs.readFileSync(path.join(__dirname, 'fixtures', 'backup-v1.json'), 'utf8');
const phrases = fs.readFileSync(path.join(__dirname, 'fixtures', 'sentence.json'), 'utf8');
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
/* the sentence: every phrase must land in the right place, and Undo must put everything back exactly */
try{const keep=JSON.stringify(S);S.bw=[{id:1,date:'2026-12-24',w:175.2}];S.meds=[{id:'m1',name:'Sample Med',dose:'1 unit',freq:3.5,stock:4,vials:2,vml:10,draw:.5}];S.dlog=[];S.labs=[];S.labx=[];S.labr={};S.rem=null;S.accts=[{id:'hy1',name:'High Yield Savings 1',k:'savings',bal:9000,link:''},{id:'hy2',name:'High Yield Savings 2',k:'savings',bal:0,link:''}];const NOW=new Date('2026-12-25T14:00').getTime();
const RD=Date;window.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};try{for(const [t,k,x] of ${phrases}){const r=snParse(t,NOW),g=!r?'null':r.ask?'ask':r.k,s=r?(r.say||'')+' fix:'+r.fix+' '+(r.nav||''):'';if(k!='any'&&(g!=k||![].concat(x).some(q=>s.includes(q))))errs.push('sentence "'+t+'" went to '+g+': '+s)}}finally{window.Date=RD}
for(const t of ['175','hit protein','took my dose','dentist Jan 8 3pm','buy creatine','savings 12,000','hematocrit 44','note: hello','remind me to stretch in 20 minutes']){const n=x=>{const o=JSON.parse(JSON.stringify(x));['hitsM','locks','cal','todo','cev','bw','labs','dlog'].forEach(k=>{if(o[k]&&!Object.keys(o[k]).length)delete o[k]});if(!o.note)delete o.note;if(!o.rem)delete o.rem;return JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]]))},b=n(S),r=snParse(t);const d=r.run();if(n(S)===b)errs.push('sentence saved nothing: '+t);d.undo();if(n(S)!==b)errs.push('sentence undo is not exact: '+t)}
{const ck=(n,c)=>{if(!c)errs.push('sentence undo after another edit: '+n)},m=S.meds[0];S.dlog=[];m.stock=10;m.vials=2;let d=snParse('took my dose').run();logDose(m);d.undo();ck('dose',S.dlog.length==1&&m.stock==9&&m.vials==1.95);d=snParse('took my dose at 12:01am').run();S.dlog=[];
S.hitsM={};d=snParse('hit protein').run();toggleMacro('c');d.undo();ck('macros',dayHit(today()).c&&!dayHit(today()).p);d=snParse('176').run();S.bw.find(x=>x.date==today()).w=177;ck('weight',d.undo()===false&&S.bw.some(x=>x.w==177));d=snParse('savings 12000').run();S.accts[0].bal=13000;ck('balance',d.undo()===false&&S.accts[0].bal==13000);
S.labs=[];d=snParse('hematocrit 44').run();S.labs[0].tt=600;d.undo();ck('lab',S.labs.length==1&&S.labs[0].tt==600&&S.labs[0].hct==null);d=snParse('remind me to stretch in 20 minutes').run();S.rem={m:'other',at:Date.now()+9e6};ck('reminder',d.undo()===false&&S.rem.m=='other');
const o=snParse('savings 9500');d=o.run();S.tlock={fin:1};const b=S.accts[0].bal;ck('locked balance',snParse('savings 8000').k=='go'&&o.run()===null&&d.undo()===false&&S.accts[0].bal==b);S.tlock={}}
S=JSON.parse(keep);save();go('overview');await w(250);const q=document.getElementById('snq'),n0=(S.todo||[]).length;q.focus();q.value='buy creatine';q.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('sn').requestSubmit();await w(400);if((S.todo||[]).length!=n0+1)errs.push('sentence did not save on Enter');document.querySelector('[data-snu]').click();await w(100);if((S.todo||[]).length!=n0)errs.push('sentence Undo button failed')}catch(e){errs.push('sentence: '+e.message)}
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
