'use strict';
/* ---------- recover from the backup file when the browser store is empty or damaged ---------- */
setTimeout(async()=>{try{if(localStorage.getItem(K)&&!LOADMSG)return;const r=await wg.dataLoad();if(!r)return;const o=JSON.parse(r);if(checkBackup(o))return;migrateBackup(o);S=Object.assign({tx:[],hold:[],meals:[],sets:[],goals:S.goals},o);fixAccts();save();render();toast('Restored your data from the backup file')}catch(e){}},900);

/* ---------- smarter sheet fields: valid-only Save, red hint, select-on-focus, decimal keypad ---------- */
function sheetEnhance(f){if(!f||f.id=='cf')return;f.querySelectorAll('input[type=number]').forEach(i=>{if(!i.hasAttribute('inputmode'))i.setAttribute('inputmode',(i.step&&i.step!='1')?'decimal':'numeric')});f.addEventListener('focusin',e=>{if(e.target.type=='number')setTimeout(()=>{try{e.target.select()}catch(_){}},0)});
const sv=f.querySelector('.sv'),req=f.querySelector('input[required],textarea[required]');if(!sv||!req)return;let touched=false,h=f.querySelector('.hb');const hint=document.createElement('div');hint.className='swh';hint.hidden=true;if(h)h.after(hint);
const upd=()=>{const ok=f.checkValidity();sv.disabled=!ok;if(ok||!touched){hint.hidden=true;return}const bad=f.querySelector(':invalid');if(!bad){hint.hidden=true;return}const nm=(bad.closest('.hr')&&bad.closest('.hr').querySelector('label')||{}).textContent||bad.placeholder||'this field';hint.textContent=bad.validity.valueMissing?'Fill in '+nm.toLowerCase()+' to continue.':bad.validity.rangeUnderflow?'That is too low.':bad.validity.rangeOverflow?'That is too high.':bad.validationMessage;hint.hidden=false};
f.addEventListener('input',()=>{touched=true;upd()});f.addEventListener('change',upd);upd()}
