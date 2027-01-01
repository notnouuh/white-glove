'use strict';
/* ---------- Google Sheet summary (read-only, via a published CSV link) ---------- */


const colL=n=>{let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
const sumTab=()=>(S.sum&&S.sum.tab)||'Summary';
function sumKey(ref){const s=String(ref||'').trim().replace(/\$/g,'');if(isNm(s))return 'name:'+s.toLowerCase();const k=s.lastIndexOf('!');const t=(k>=0?s.slice(0,k):sumTab()).replace(/^'|'$/g,'').toLowerCase();const c=(k>=0?s.slice(k+1):s).toUpperCase();return /^[A-Z]{1,3}\d{1,5}$/.test(c)?t+'!'+c:null}
const sumNorm=s=>{s=String(s||'').trim().replace(/\$/g,'');if(!s)return null;if(isNm(s))return s;const k=s.lastIndexOf('!');let t=k>=0?s.slice(0,k).replace(/^'|'$/g,''):sumTab(),c=(k>=0?s.slice(k+1):s).toUpperCase();if(!/^[A-Z]{1,3}\d{1,5}(:[A-Z]{1,3}\d{1,5})?$/.test(c)||!t)return null;return "'"+t.replace(/'/g,"''")+"'!"+c};
const SREQ=new Set();
const isNm=s=>/^[A-Za-z_][A-Za-z0-9_.]{0,100}$/.test(s)&&!/^[A-Za-z]{1,3}\d{1,5}$/.test(s);
function cellBal(ref){const key=sumKey(ref);if(!key||!S.sum||!S.sum.id)return null;const C=S.sum.cells||{};const v=C[key];if(v===undefined){if(!SREQ.has(key)){SREQ.add(key);setTimeout(()=>sumLoad(true),0)}return null}const s=String(v).trim(),n=parseFloat(s.replace(/[^0-9.]/g,''));if(isNaN(n))return null;return /^\(.*\)$|^-/.test(s)?-n:n}
let SUMB=false;
let GST={cfg:false,signed:false,email:'',cid:''};
const gRefresh=async()=>{try{GST=await wg.gStatus()}catch(e){}};gRefresh();
/* read every 30 seconds, and again when the window is looked at. The page is only drawn again when something in the sheet changed */
async function sumLoad(quiet){const g=S.sum;if(!g||!g.id||SUMB)return;SUMB=true;const was=JSON.stringify([g.cells,g.err]),at=g.at||0;
 try{const own=(g.ranges||[]).map(sumNorm).filter(Boolean),extra=[];(S.accts||[]).forEach(a=>{const n=sumNorm(a.link);if(n&&!own.includes(n)&&!extra.includes(n))extra.push(n)});(nfRtDue()?[S.cf.inc,S.cf.exp]:[]/* the savings rate reads once a month */).forEach(r=>{const n=sumNorm(r);if(n&&!own.includes(n)&&!extra.includes(n))extra.push(n)});const all=[...own,...extra];if(!all.length&&S.cf&&(S.cf.inc||S.cf.exp)){SUMB=false;return}if(!all.length)throw new Error('Add the cells you want it to read.');
  const r=await wg.sumFetch(g.id,all);if(!r||!r.ok)throw new Error((r&&r.error)||'Couldn\u2019t reach the sheet.');
  const cells={},rows=[];(r.vr||[]).forEach((x,ix)=>{const mt=/^(?:'((?:[^']|'')+)'|([^!]+))!([A-Z]+)(\d+)/i.exec(x.range);if(!mt)return;const t=(mt[1]?mt[1].replace(/''/g,"'"):mt[2]).toLowerCase();let c0=0;for(const ch of mt[3].toUpperCase())c0=c0*26+ch.charCodeAt(0)-64;c0--;const r0=+mt[4]-1;if(isNm(all[ix])&&x.values&&x.values[0])cells['name:'+all[ix].toLowerCase()]=x.values[0][0];(x.values||[]).forEach((row,ri)=>row.forEach((v,ci)=>{cells[t+'!'+colL(c0+ci)+(r0+ri+1)]=v}));if(ix<own.length){(x.values||[]).forEach(row=>rows.push(row))}});
  S.sum.cells=cells;S.sum.rows=rows;S.sum.at=Date.now();S.sum.err='';nfRtSnap();if(!quiet||at<Date.now()-6e5||JSON.stringify([cells,''])!==was)save();if(!quiet)toast('Updated')}
 catch(e){if(S.sum){S.sum.err=e.message||'Couldn\u2019t load the summary.';save()}if(!quiet)toast(e.message||'Couldn\u2019t load the summary.')}
 SUMB=false;if(quiet&&S.sum&&JSON.stringify([S.sum.cells,S.sum.err])===was)return;const ae=document.activeElement;if($('#lock').hidden&&!UIB&&(tab=='fin'||tab=='cfg')&&!(ae&&ae.closest&&ae.closest('#main')&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)))render()}
setInterval(()=>{if(S.sum&&S.sum.id&&!document.hidden&&$('#lock').hidden)sumLoad(true)},30000);window.addEventListener('focus',()=>{if(S.sum&&S.sum.id&&$('#lock').hidden)sumLoad(true)});
/* turn the Summary tab into groups of stats */




