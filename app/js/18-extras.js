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
'New Labs page under Health: cards for total testosterone, free testosterone, estradiol, hemoglobin and hematocrit with a green, red or blue range status and the change since your last reading, plus a Trend card where you tap a marker to see every draw. Ranges are typical adult male references and you can edit them',
'Lifting split redesigned: a Monday to Sunday strip (Saturday is now a real day) where finished days check off and the strip slides to the new week, planned sets per day, training vs rest, and what is coming up next',
'\u201cEven out charts\u201d is now Privacy mode: values stay hidden and charts show equal slices. The Roth IRA chart is no longer affected']};
async function whatsNew(){const v=(UV&&UV.version)||(await wg.updGet().catch(()=>({}))).version;if(!v)return;let seen=null;try{seen=localStorage.getItem('wg.seen')}catch(e){}
try{localStorage.setItem('wg.seen',v)}catch(e){}
if(seen===null||seen===v)return;
const R=sheet('pnote',`<form class="hsh hx"><div class="hb"><span></span><b>${esc(PATCH.title)}</b><button class="sv" type="button" data-c>Done</button></div><div style="padding:6px 22px 20px"><div class="sm" style="margin-bottom:10px">Updated to version ${esc(v)}</div><ul style="margin:0;padding-left:18px;display:grid;gap:8px;font-size:14px;line-height:1.4">${PATCH.items.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></div></form>`)}

/* ---------- frosted sidebar: soft gradient behind a translucent sidebar and top bar (Settings turns it off) ---------- */
/* window buttons (minimise/close) follow the page colour, including the dimmed backdrop behind pop-ups */
let OVC='';function ovSync(){const dim=!!document.querySelector('.ovl:not(.out)'),b=document.body.classList.contains('frost')?[235,213,248]:[250,250,250],a=dim?.32:0,hex='#'+b.map((v,i)=>Math.round(v*(1-a)+[20,20,25][i]*a).toString(16).padStart(2,'0')).join('');if(hex!==OVC){OVC=hex;try{wg.ovl(hex)}catch(e){logError('window buttons',e)}}}
function applyFrost(){document.body.classList.toggle('frost',S.frost!==false);document.body.classList.toggle('ev',!!S.evenCharts);ovSync()}
applyFrost();new MutationObserver(ovSync).observe(document.body,{childList:true});

/* Shared pop-up behaviour: Esc closes the top-most pop-up, focus moves in on open and returns to the opener on close. */
{const MS='.ovl:not(.out),#hmod,#rmod,#amod,#dmodl,.mdl',top=()=>{const a=[...document.querySelectorAll(MS)];return a[a.length-1]||null},ops=new WeakMap();let LF=null;
const sig=el=>{if(!el||!el.getAttribute)return '';if(el.id)return '#'+el.id;const d=[...el.attributes].find(x=>x.name.startsWith('data-'));return d?el.tagName.toLowerCase()+'['+d.name+'="'+String(d.value).replace(/"/g,'')+'"]':''};let LS='';document.addEventListener('focusin',e=>{if(!(e.target.closest&&e.target.closest(MS))){LF=e.target;LS=sig(e.target)}});
document.addEventListener('keydown',e=>{if(e.key!='Escape'||e.defaultPrevented||document.querySelector('.hpm:not(.out)'))return;const m=top();if(!m)return;const b=m.querySelector('[data-c],[data-done]');if(b){e.preventDefault();b.click()}});
new MutationObserver(ms=>{ms.forEach(r=>{r.addedNodes.forEach(n=>{if(n.nodeType==1&&n.matches&&n.matches(MS)){ops.set(n,[LF,LS]);if(!n.contains(document.activeElement)){if(!n.hasAttribute('tabindex'))n.tabIndex=-1;try{n.focus({preventScroll:true})}catch(e){}}}});r.removedNodes.forEach(n=>{if(n.nodeType==1&&ops.has(n)){const [o0,sg]=ops.get(n);ops.delete(n);const rest=top();if(rest){if(!rest.contains(document.activeElement))try{rest.focus({preventScroll:true})}catch(e){}return}let o=o0&&document.contains(o0)?o0:null;if(!o&&sg)try{o=document.querySelector(sg)}catch(e){}if(o)try{o.focus({preventScroll:true})}catch(e){}}})})}).observe(document.body,{childList:true})}
