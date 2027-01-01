'use strict';
/* ---------- Google Sheet summary (read-only, via a published CSV link) ---------- */
function a1(ref){const m=/^\$?([A-Za-z]{1,3})\$?(\d{1,5})$/.exec(String(ref||'').trim().split('!').pop().trim());if(!m)return null;let c=0;for(const ch of m[1].toUpperCase())c=c*26+ch.charCodeAt(0)-64;return {r:+m[2]-1,c:c-1}}
const sumRows=()=>(S.sum&&S.sum.rows)||null;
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
const sIsN=s=>/\d/.test(s)&&/^[\s$(−-]*[\d,]*\.?\d+\s*\)?\s*%?\s*$/.test(s);
const sVal=s=>{s=String(s).trim();const n=Math.abs(parseFloat(s.replace(/[^0-9.]/g,'')))||0;return /^\(.*\)$|^[-−]|^\$\(|^\(/.test(s)?-n:n};
function sumParse(R){const G2=[];let g=null;const mk=t=>{g={title:t||'',items:[],cols:null};G2.push(g);return g};
 (R||[]).forEach(r=>{const c=r.map(x=>String(x==null?'':x).trim());if(!c.some(Boolean))return;const filled=c.filter(Boolean);const lab=c.find(x=>x&&!sIsN(x))||'';const nums=[];c.forEach((x,i)=>{if(x&&sIsN(x))nums.push({i,t:x,v:sVal(x)})});
  if(!nums.length){if(filled.length==1)mk(lab);else{mk(lab);g.cols=c}return}
  if(!g)mk('');g.items.push({l:lab,nums,t:nums[0].t,v:nums[0].v,pct:/%$/.test(nums[0].t)})});
 return G2.filter(x=>x.items.length)}
function sumSection(){const m=s=>''+esc(s)+'';
 if(!S.sum||!S.sum.id)return `<h2>Summary</h2><div class="card" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><span class="sm" style="flex:1 1 260px">Connect your Google Sheet (read-only, just the cells you choose) and White Glove will turn it into live infographics here.</span><button class="btn acc" data-act="gocfg">Set up</button></div>`;
 const R=sumRows(),when=S.sum.at?'Updated '+new Date(S.sum.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Loading…';
 const hd=`<h2 style="display:flex;align-items:center;gap:10px">Summary${geI('s-sum')}<span class="sm" style="text-transform:none;letter-spacing:0;font-weight:400">${when}</span><button class="btn ghost" data-act="sumref" style="padding:2px 10px;font-size:12px">Refresh</button></h2>`;
 if(!R)return hd+`<div class="card sm">${S.sum.err?'<span class="bad">'+esc(S.sum.err)+'</span>':'Loading your sheet…'}</div>`;
 const G2=sumParse(R);if(!G2.length)return hd+`<div class="card sm">${S.sum.err?'<span class="bad">'+esc(S.sum.err)+'</span>':'No numbers found in that tab yet.'}</div>`;
 const fill=v=>v<0?'var(--bad)':'#6f6a62';
 const spark=(ns,w,h)=>{const v=ns.map(x=>x.v),mn=Math.min(...v),mx=Math.max(...v),rg=(mx-mn)||1,p=v.map((x,i)=>(2+i*(w-4)/Math.max(v.length-1,1)).toFixed(1)+','+(h-3-(x-mn)/rg*(h-6)).toFixed(1));return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none"><polyline points="${p.join(' ')}" fill="none" stroke="#6f6a62" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`};
 const body=G2.map(g=>{const it=g.items,multi=it.every(x=>x.nums.length>=3);let h='';
  if(multi){h=`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${it.map(x=>{const f=x.nums[0],l=x.nums[x.nums.length-1];return `<div class="card"><div class="s">${esc(x.l)}</div><div class="v">${m(l.t)}</div><div style="margin:6px 0 2px">${spark(x.nums,200,46)}</div>${g.cols&&g.cols[f.i]&&g.cols[l.i]?`<div class="s" style="display:flex;justify-content:space-between"><span>${esc(g.cols[f.i])}</span><span>${esc(g.cols[l.i])}</span></div>`:''}</div>`}).join('')}</div>`}
  else if(it.length<=4){h=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr))">${it.map(x=>`<div class="card"><div class="s">${esc(x.l)}</div><div class="v">${m(x.t)}</div>${x.pct?`<div style="height:8px;border-radius:4px;background:var(--hover);margin-top:10px;overflow:hidden"><div style="height:100%;width:${Math.max(0,Math.min(100,x.v))}%;background:${fill(x.v)}"></div></div>`:''}${x.nums[1]?`<div class="s" style="margin-top:6px">${m(x.nums[1].t)}</div>`:''}</div>`).join('')}</div>`}
  else{const mx=Math.max(...it.map(x=>Math.abs(x.v)))||1;h=`<div class="card" style="display:grid;gap:9px">${it.map(x=>`<div style="display:grid;grid-template-columns:minmax(90px,1.2fr) minmax(0,3fr) minmax(70px,auto);align-items:center;gap:12px"><span style="font-size:13px">${esc(x.l)}</span><div style="height:10px;border-radius:5px;background:var(--hover);overflow:hidden"><div style="height:100%;width:${(x.pct&&Math.abs(x.v)<=100?Math.abs(x.v):Math.abs(x.v)/mx*100).toFixed(1)}%;background:${fill(x.v)};border-radius:5px"></div></div><span style="text-align:right;font-variant-numeric:tabular-nums;font-size:13px">${m(x.t)}</span></div>`).join('')}</div>`}
  return `<div data-grp="s-sum" style="margin-bottom:14px">${g.title?`<div class="wt" style="margin:4px 2px 8px;color:var(--mut)">${esc(g.title)}</div>`:''}${h}</div>`}).join('');
 return hd+(S.sum.err?`<div class="sm bad" style="margin-bottom:8px">${esc(S.sum.err)} (showing last good data)</div>`:'')+body}
