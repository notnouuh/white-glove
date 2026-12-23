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
'Labs: Free testosterone is now labelled Free testosterone, serum, and the dotted Add lab results box is gone (use the + on each card)',
'Labs: lab results are always visible, even when other values are hidden or in Privacy mode',
'Labs: the range bar shows the unit next to the low and high numbers, and the typical range is the green bar with the dot along it',
'Labs: after you add a result, the next one you add starts on the same draw date, so one draw is quick to enter',
'Labs: the dot on each range bar is blue',
'Labs: ranges are edited from a new icon beside Add lab, which lists every lab, instead of a small link on each card']};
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
