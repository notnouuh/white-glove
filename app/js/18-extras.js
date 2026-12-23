'use strict';
/* ---------- recover from the backup file when the browser store is empty or damaged ---------- */
setTimeout(async()=>{try{if(localStorage.getItem(K)&&!LOADMSG)return;const r=await wg.dataLoad();if(!r)return;const o=JSON.parse(r);if(checkBackup(o))return;migrateBackup(o);S=Object.assign({tx:[],hold:[],meals:[],sets:[],goals:S.goals},o);fixAccts();save();render();toast('Restored your data from the backup file')}catch(e){logError('recovery',e)}},900);

/* ---------- smarter sheet fields: valid-only Save, red hint, select-on-focus, decimal keypad ---------- */
function sheetEnhance(f){if(!f||f.id=='cf')return;f.querySelectorAll('input[type=number]').forEach(i=>{if(!i.hasAttribute('inputmode'))i.setAttribute('inputmode',(i.step&&i.step!='1')?'decimal':'numeric')});f.addEventListener('focusin',e=>{if(e.target.type=='number')setTimeout(()=>{try{e.target.select()}catch(_){}},0)});
const sv=f.querySelector('.sv'),req=f.querySelector('input[required],textarea[required]');if(!sv||!req)return;let touched=false,h=f.querySelector('.hb');const hint=document.createElement('div');hint.className='swh';hint.hidden=true;if(h)h.after(hint);
const upd=()=>{const ok=f.checkValidity();sv.disabled=!ok;if(ok||!touched){hint.hidden=true;return}const bad=f.querySelector(':invalid');if(!bad){hint.hidden=true;return}const nm=(bad.closest('.hr')&&bad.closest('.hr').querySelector('label')||{}).textContent||bad.placeholder||'this field';hint.textContent=bad.validity.valueMissing?'Fill in '+nm.toLowerCase()+' to continue.':bad.validity.rangeUnderflow?'That is too low.':bad.validity.rangeOverflow?'That is too high.':bad.validationMessage;hint.hidden=false};
f.addEventListener('input',()=>{touched=true;upd()});f.addEventListener('change',upd);upd()}

/* ---------- patch notes: shown once, the first time you unlock after an update ---------- */
const PATCH={title:'Patch notes',items:[
'Settings: now split into tabs (General, Security, Notifications, Connections, Data) so there is no more scrolling to find things',
'New Appearance option: Even out charts. Pie charts, bars and rings show equal slices so no real proportions are visible',
'Protocol: Supply card can now be edited (pencil or Add vials), Dose History and Supply are the same size, and logging or deleting a dose in history keeps your vial count right',
'Syringes keep their classic look with the new soft blue fill. The Health tab icon is now a heart']};
async function whatsNew(){const v=(UV&&UV.version)||(await wg.updGet().catch(()=>({}))).version;if(!v)return;let seen=null;try{seen=localStorage.getItem('wg.seen')}catch(e){}
try{localStorage.setItem('wg.seen',v)}catch(e){}
if(seen===null||seen===v)return;
const R=sheet('pnote',`<form class="hsh hx"><div class="hb"><span></span><b>${esc(PATCH.title)}</b><button class="sv" type="button" data-c>Done</button></div><div style="padding:6px 22px 20px"><div class="sm" style="margin-bottom:10px">Updated to version ${esc(v)}</div><ul style="margin:0;padding-left:18px;display:grid;gap:8px;font-size:14px;line-height:1.4">${PATCH.items.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></div></form>`)}

/* ---------- frosted sidebar: soft gradient behind a translucent sidebar and top bar (Settings turns it off) ---------- */
/* window buttons (minimise/close) follow the page colour, including the dimmed backdrop behind pop-ups */
let OVC='';function ovSync(){const dim=!!document.querySelector('.ovl:not(.out)'),b=document.body.classList.contains('frost')?[235,213,248]:[250,250,250],a=dim?.32:0,hex='#'+b.map((v,i)=>Math.round(v*(1-a)+[20,20,25][i]*a).toString(16).padStart(2,'0')).join('');if(hex!==OVC){OVC=hex;try{wg.ovl(hex)}catch(e){logError('window buttons',e)}}}
function applyFrost(){document.body.classList.toggle('frost',S.frost!==false);ovSync()}
applyFrost();new MutationObserver(ovSync).observe(document.body,{childList:true});
