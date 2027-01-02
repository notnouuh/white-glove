'use strict';
/* ---------- live prices ---------- */
let pxBusy=false;
const yrStart=()=>new Date().getFullYear()+'-01-01',ytdOne=x=>{const yb=(S.ytdb||{}),b0=isCash(x.t)?1:yb.y==new Date().getFullYear()?(yb.p||{})[x.t]:null,ls=x.lots&&x.lots.length?x.lots:[{date:'',sh:x.sh,cost:x.cost}],px=pxOf(x);let gn=0,bs=0,ok=true;ls.forEach(l=>{const before=!l.date||l.date<yrStart(),base=before?b0:l.cost;if(!(base>0)){ok=false;return}gn+=l.sh*(px-base);bs+=l.sh*base});return{gn,bs,ok}},ytdInc=x=>x&&x.id!=null?distArr().filter(e=>String(e.hid)==String(x.id)&&e.d>=yrStart()).reduce((q,e)=>q+(e.amt||0),0):0,ytdAll=L=>{let gn=0,bs=0,miss=0,inc=0;(L||S.hold).forEach(x=>{if(isCash(x.t))return;const r=ytdOne(x);if(r.ok){const i=ytdInc(x);gn+=r.gn+i;inc+=i;bs+=r.bs}else miss++});return{gn,bs,miss,inc}};
async function loadYtd(){const y=new Date().getFullYear();S.ytdb=S.ytdb&&S.ytdb.y==y?S.ytdb:{y,p:{},at:0};if(Date.now()-(S.ytdb.at||0)<6*36e5&&S.hold.every(h=>S.ytdb.p[h.t]>0))return;let ch=0;await Promise.all([...new Set(S.hold.map(h=>h.t))].map(async t=>{try{const r=await wg.pxChart(t,'ytd'),pv=r&&r.meta&&r.meta.prev>0?r.meta.prev:(r&&r.c&&r.c[0])||0;if(pv>0){S.ytdb.p[t]=pv;ch=1}}catch(e){logError('ytd price',e)}}));if(ch){S.ytdb.at=Date.now();save();if(tab=='port'||tab=='overview')render()}}
let PXERR=false;const mktOpen=()=>{const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date()),g=t=>(p.find(x=>x.type==t)||{}).value,m=(+g('hour')%24)*60+(+g('minute'));return !['Sat','Sun'].includes(g('weekday'))&&m>=570&&m<960};const agoT=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'},
freshHtml=(px,sh)=>{const a=[];let warn=false;if(px){if(S.pxAt){a.push('Prices as of '+new Date(S.pxAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}));if(PXERR||(mktOpen()&&Date.now()-S.pxAt>30*6e4))warn=true}else{a.push('Prices not loaded yet');if(PXERR)warn=true}}if(sh&&S.sum&&S.sum.id){if(S.sum.at){a.push('Sheet synced '+agoT(S.sum.at));if(S.sum.err||Date.now()-S.sum.at>864e5)warn=true}else{a.push('Sheet not synced yet');if(S.sum.err)warn=true}}if(!a.length)return '';/* Finance keeps itself up to date, so it only says something when the sheet can't be read */if(sh&&!px&&!(S.sum&&S.sum.err))return '';if(sh&&!px&&S.sum&&S.sum.id)return `<button type="button" id="fresh" data-sync class="sync${SUMB?' sp':''}${warn?' wn':''}" title="${esc(S.sum.err||'Refresh from your sheet')}"><span>${SUMB?'Trying again\u2026':'Can\u2019t reach your sheet'}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-.7 4M20 5v6h-6"/></svg></button>`;return `<div id="fresh" class="sm" style="text-align:right;margin-top:4px;${warn?'color:#b26a00':''}">${a.join(' \u00b7 ')}${PXERR&&px?' \u00b7 refresh failed':''}</div>`},
freshUpd=()=>{const e=document.getElementById('fresh');if(!e)return;const h=freshHtml(false,true);if(h)e.outerHTML=h};
async function refreshPx(quiet){const t=[...new Set(S.hold.map(h=>h.t))];if(!t.length||pxBusy)return;pxBusy=true;
 try{const q=await wg.pxGet(t),n=Object.keys(q||{}).length;PXERR=!n;if(n){S.quotes=Object.assign(S.quotes||{},q);setTimeout(()=>{loadDist().catch(e=>logError('dist',e))},0);S.pxAt=Date.now();S.hold.forEach(h=>{if(h.lots&&S.quotes[h.t]&&S.quotes[h.t].p>0){let c=0;h.lots.forEach(l=>{if(!l.cost){l.cost=S.quotes[h.t].p;c=1}});if(c)lotSum(h)}});save()}
  if(!quiet)toast(n?`Updated ${n} of ${t.length} prices`:'Couldn\u2019t reach market data. Check your connection.');
  const ae=document.activeElement;if(n&&(tab=='overview'||tab=='fin'||tab=='port')&&!(ae&&ae.closest&&ae.closest('#main')&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName)))render()}
 catch(e){PXERR=true;if(!quiet)toast('Couldn\u2019t reach market data.')}pxBusy=false;freshUpd();loadYtd();loadPlan()}
setInterval(()=>{if(!document.hidden&&$('#lock').hidden)refreshPx(true)},300000);


/* Fund distributions: detect ex-dates, keep Today's Gain and Total Gain honest */
const distArr=()=>(S.dist=S.dist||[]),
distSkip=h=>{const k=((S.acl||[]).find(a=>String(a.id)==String(h.acct))||{}).kind;return k=='401k'||k=='roth'||k=='hsa'},
/* what a holding paid out before it was added here, as he typed it in, entry by entry */
pastOf=x=>(+x.po||0)+(x.lots||[]).reduce((s,l)=>s+(+l.po||0),0),
incOf=x=>x&&x.id!=null?pastOf(x)+distArr().filter(e=>String(e.hid)==String(x.id)).reduce((s,e)=>s+(e.amt||0),0):0,
portInc=L=>(L||S.hold).reduce((s,x)=>s+incOf(x),0),
/* his own money in: the cost basis without the payouts that were put back in. A return in percent is measured against this */
putIn=(L=S.hold)=>{const c=portCost(ncOf(L)),n=c-L.reduce((s,x)=>s+pastOf(x)+distArr().filter(e=>String(e.hid)==String(x.id)&&(e.lid||e.don)).reduce((t,e)=>t+(e.amt||0),0),0);return n>0?n:c},
dayAdd=x=>{if(isCash(x.t)||!(prevOf(x)>0))return 0;const L=lastTD();return distArr().filter(e=>String(e.hid)==String(x.id)&&e.d==L).reduce((s,e)=>s+(e.amt||0)+/* shares bought back that day did not fall with the rest */(e.lid||e.don?distSh(e)*(prevOf(x)-pxOf(x)):0),0)},
distIcon=x=>{const c=Date.now()-30*864e5,E=distArr().filter(e=>String(e.hid)==String(x.id)&&new Date(e.d+'T12:00:00').getTime()>=c);return E.length?`<span class="dvi${E.some(e=>e.ri?distWait(e):!e.spx)?' new':''}" data-dist="${x.id}" title="Distribution paid">$</span>`:''};
/* A payout inside a 401(k) or Roth comes back as shares. Until the fund posts the amount, a one-day fall well past what the world market did (VT) is held as an estimate, so it never reads as a loss; the posted amount then takes its place.
   Shares are never added without asking, because the count may already include them */
const distWait=e=>!!e.ri&&!e.lid&&!e.don,
distEst=(c,m)=>{const O=[],D=c&&c.t?c.t.map(t=>dstrET(t)):[],M={};if(!m||!m.t)return O;m.t.forEach((t,i)=>{if(i&&m.c[i-1]>0)M[dstrET(t)]=m.c[i]/m.c[i-1]-1});for(let i=1;i<D.length;i++){const r=M[D[i]];if(r==null||!(c.c[i-1]>0))continue;const g=c.c[i]/c.c[i-1]-1;if(g-r<-.02)O.push({d:D[i],a:+(c.c[i-1]*(1+r)-c.c[i]).toFixed(3),k:'est'})}return O},
dstrET=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'America/New_York'}),
distTake=(H,t,ev,nav)=>{let ch=0;const real=new Set(ev.filter(v=>v.k!='est').map(v=>v.d));
 for(const v of ev){if(!(v.a>0)||v.d<S.distFrom||v.d>today()||(v.k=='est'&&real.has(v.d)))continue;H.filter(h=>h.t==t).forEach(h=>{const ri=distSkip(h),mine=distArr().filter(e=>String(e.hid)==String(h.id)&&e.d==v.d);if(v.k=='est'&&(!ri||mine.length))return;if(mine.some(e=>e.k==v.k))return;const sh=h.lots&&h.lots.length?h.lots.filter(l=>!l.date||l.date<v.d).reduce((s,l)=>s+(+l.sh||0),0):h.sh;if(!(sh>0))return;const e={id:uid(),hid:h.id,t,d:v.d,k:v.k,ps:v.a,sh:r3(sh),amt:Math.round(sh*v.a*100)/100};
  if(ri){e.ri=1;if(nav[v.d]>0)e.nav=nav[v.d];const old=mine.filter(q=>q.k=='est');if(old.some(q=>q.don)||mine.some(q=>q.don))e.don=1;if(old.length)S.dist=S.dist.filter(q=>!old.includes(q))}distArr().push(e);ch=1})}return ch};
let distAt=0,distM=null;
async function loadDist(){if(!wg.pxDiv)return;const H=S.hold.filter(h=>/^[A-Z]{4}X$/.test(h.t)&&!isCash(h.t)&&!h.src);if(!H.length)return;if(!S.distFrom){S.distFrom=today();save()}
 let ch=0;const est=Date.now()-distAt>36e5;for(const t of [...new Set(H.map(h=>h.t))]){let ev=[],nav={};try{ev=(await wg.pxDiv(t))||[]}catch(e){logError('dist',e)}
  if(H.some(h=>h.t==t&&distSkip(h))&&(est||ev.length)){try{if(est||!distM){distM=await wg.pxChart('VT','1mo');distAt=Date.now()}const c=await wg.pxChart(t,'1mo');if(c&&c.t){c.t.forEach((x,i)=>nav[dstrET(x)]=c.c[i]);ev=[...ev,...distEst(c,distM)]}}catch(e){logError('dist',e)}}
  if(distTake(H,t,ev,nav))ch=1}
 if(ch){save();if(['port','overview','fin'].includes(tab))render()}}
