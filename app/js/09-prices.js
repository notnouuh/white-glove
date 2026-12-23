'use strict';
/* ---------- live prices ---------- */
let pxBusy=false;
const yrStart=()=>new Date().getFullYear()+'-01-01',ytdOne=x=>{const yb=(S.ytdb||{}),b0=isCash(x.t)?1:yb.y==new Date().getFullYear()?(yb.p||{})[x.t]:null,ls=x.lots&&x.lots.length?x.lots:[{date:'',sh:x.sh,cost:x.cost}],px=pxOf(x);let gn=0,bs=0,ok=true;ls.forEach(l=>{const before=!l.date||l.date<yrStart(),base=before?b0:l.cost;if(!(base>0)){ok=false;return}gn+=l.sh*(px-base);bs+=l.sh*base});return{gn,bs,ok}},ytdAll=L=>{let gn=0,bs=0,miss=0;(L||S.hold).forEach(x=>{const r=ytdOne(x);if(r.ok){gn+=r.gn;bs+=r.bs}else miss++});return{gn,bs,miss}};
async function loadYtd(){const y=new Date().getFullYear();S.ytdb=S.ytdb&&S.ytdb.y==y?S.ytdb:{y,p:{},at:0};if(Date.now()-(S.ytdb.at||0)<6*36e5&&S.hold.every(h=>S.ytdb.p[h.t]>0))return;let ch=0;await Promise.all([...new Set(S.hold.map(h=>h.t))].map(async t=>{try{const r=await wg.pxChart(t,'ytd'),pv=r&&r.meta&&r.meta.prev>0?r.meta.prev:(r&&r.c&&r.c[0])||0;if(pv>0){S.ytdb.p[t]=pv;ch=1}}catch(e){logError('ytd price',e)}}));if(ch){S.ytdb.at=Date.now();save();if(tab=='inv'||tab=='overview')render()}}
async function refreshPx(quiet){const t=[...new Set(S.hold.map(h=>h.t))];if(!t.length||pxBusy)return;pxBusy=true;
 try{const q=await wg.pxGet(t),n=Object.keys(q||{}).length;if(n){S.quotes=Object.assign(S.quotes||{},q);S.pxAt=Date.now();S.hold.forEach(h=>{if(h.lots&&S.quotes[h.t]&&S.quotes[h.t].p>0){let c=0;h.lots.forEach(l=>{if(!l.cost){l.cost=S.quotes[h.t].p;c=1}});if(c)lotSum(h)}});save()}
  if(!quiet)toast(n?`Updated ${n} of ${t.length} prices`:'Couldn\u2019t reach market data. Check your connection.');
  const ae=document.activeElement;if(n&&(tab=='inv'||tab=='overview')&&!(ae&&ae.closest&&ae.closest('#main')&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName)))render()}
 catch(e){if(!quiet)toast('Couldn\u2019t reach market data.')}pxBusy=false;loadYtd();loadPlan()}
setInterval(()=>{if(!document.hidden&&$('#lock').hidden)refreshPx(true)},300000);

