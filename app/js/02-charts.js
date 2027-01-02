'use strict';
/* ---------- series + charts ---------- */
const MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];




const barW=p=>`<div class="bar"><i style="width:${Math.min(100,Math.max(0,p))}%"></i></div>`;
const stat=(v,s,c)=>`<div class="v ${c||''}">${v}</div>${s?`<div class="s">${s}</div>`:''}`;

const ACCTS=[['all','All Accounts'],['401k','401(k)'],['roth','Roth IRA'],['brok','Brokerage']];
const LIMS={2025:{ira:7000,k4:23500},2026:{ira:7500,k4:24500},2027:{ira:7500,k4:25500}},limYrs=()=>Object.keys(LIMS).map(Number).sort((a,b)=>a-b),limOf=(y,k)=>{const ks=limYrs(),yy=ks.filter(q=>q<=y).pop()||ks[0];return LIMS[yy][k]},fdt=d=>{const[y,m,x]=String(d||'').split('-').map(Number);return y?new Date(y,m-1,x):null},stepD=(d,cf,ad)=>{const x=new Date(d),mo=n=>{const dd=ad||x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);x.setDate(Math.min(dd,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()))};if(cf=='w')x.setDate(x.getDate()+7);else if(cf=='b')x.setDate(x.getDate()+14);else if(cf=='s')x.setDate(x.getDate()+15);else if(cf=='q')mo(3);else if(cf=='y')x.setFullYear(x.getFullYear()+1);else mo(1);return x};
const FYK={roth:{a:'a27',f:'f27',s:'d27s',n:'d27n',e:'d27e'},k401:{a:'a27',f:'f27',m:'m27'}},FYD={roth:{a:0,f:'m',s:'',n:'',e:''},k401:{a:0,f:'b',m:0}},
fyYears=kind=>{const y=new Date().getFullYear();return y>=2027?[y]:[]},
fyGet=(kind,yr)=>{const R=S[kind]||{};if(yr==2027){const o={};for(const k in FYK[kind]){const v=R[FYK[kind][k]];o[k]=v!=null?v:FYD[kind][k]}return o}const st=(R.y||{})[yr];if(st)return Object.assign({},FYD[kind],st);if(yr<=2020)return Object.assign({},FYD[kind]);const pv=fyGet(kind,yr-1),bump=d=>d?String(d).replace(/^\d{4}/,y=>+y+1):d;return kind=='roth'?{a:pv.a,f:pv.f,s:bump(pv.s),n:bump(pv.n),e:bump(pv.e)}:{a:pv.a,f:pv.f,m:pv.m}},
fySet=(kind,yr,k,v)=>{const R=S[kind]=S[kind]||{};if(yr==2027)R[FYK[kind][k]]=v;else{R.y=R.y||{};if(!R.y[yr])R.y[yr]=Object.assign({},fyGet(kind,yr));R.y[yr][k]=v}};

const k4Arr=()=>{if(!Array.isArray(S.k4l))S.k4l=[];return S.k4l},k4Cfg=()=>{S.k4c=S.k4c||{};return S.k4c},
k4Tot=y=>{const R=S.k401||{};let e=y==2026?(R.c26||0):0,m=y==2026?(R.m26||0):0;k4Arr().forEach(x=>{if(String(x.d).slice(0,4)==String(y)){e+=x.e||0;m+=x.m||0}});return{e,m}},
k4Last=d=>{d=d||today();const a=fdt(k4Cfg().anchor),t=fdt(d);if(!a||!t)return null;const df=Math.round((t-a)/864e5);if(df<0)return null;const x=new Date(a);x.setDate(a.getDate()+df-df%14);return dstr(x)};
const k4Due=()=>{const l=k4Last();if(!l)return null;const t=today();if(l==t&&new Date().getHours()<7)return null;if(k4Arr().some(x=>x.d>=l))return null;return l};
function k4Pay(){const l=k4Due(),c=k4Cfg();if(!l||document.hidden||!$('#lock').hidden)return;if(c.note!==l){c.note=l;notify('Payday: log your 401(k) contribution','Tap to add this paycheck.')}if(c.shown!==l&&!document.getElementById('k4mod')&&!document.querySelector('.ovl:not(.out,.okm),#hmod,#rmod,#amod,.mdl')){c.shown=l;save();k4Modal()}}
function rothYear(){const Y=new Date().getFullYear();if(Y<2027||document.hidden||!$('#lock').hidden)return;if(!(S.acl||[]).some(a=>a.kind=='roth'||/roth/i.test(a.name||'')))return;if(fyGet('roth',Y).a>0||S.rothn===Y)return;if(document.getElementById('rmod2')||document.querySelector('.ovl:not(.out,.okm),#hmod,#rmod,#amod,.mdl'))return;S.rothn=Y;save();notify('New year: set up your Roth IRA','Add your '+Y+' contribution or a schedule.');rothModal()}
setInterval(k4Pay,6e4);setTimeout(k4Pay,3000);window.addEventListener('focus',()=>setTimeout(k4Pay,300));setInterval(rothYear,6e4);setTimeout(rothYear,3500);window.addEventListener('focus',()=>setTimeout(rothYear,400));




const CFQ={w:['Weekly',52,'weekly'],b:['Every 2 weeks',26,'biweekly'],s:['Twice a month',24,'2x / month'],m:['Monthly',12,'monthly'],q:['Quarterly',4,'quarterly'],y:['Yearly',1,'yearly']};const acctName=k=>{const a=(S.acl||[]).find(x=>String(x.id)==String(k));return a?esc(a.name)+(a.last4?' #x'+esc(a.last4):''):(ACN[k]||'Unassigned')};
const acctOf=x=>x.acct||'brok',acctNorm=v=>{const t=String(v||'').toLowerCase();return /401|403|retire/.test(t)?'401k':/roth|ira/.test(t)?'roth':'brok'},ACN=Object.fromEntries(ACCTS);
const etD=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:'America/New_York'}),lastTD=()=>{const d=new Date(etD(Date.now())+'T12:00:00Z');while(d.getUTCDay()==0||d.getUTCDay()==6)d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)},navStale=x=>{const q=(S.quotes||{})[x.t];return /^[A-Z]{4}X$/.test(x.t)&&!!q&&(!(q.at>0)||etD(q.at)<lastTD()||(etD(q.at)==etD(Date.now())&&+new Date().toLocaleString('en-US',{timeZone:'America/New_York',hour:'numeric',hour12:false})%24<18))},PLANPX={},isPlan=x=>{const k=((S.acl||[]).find(a=>String(a.id)==String(x.acct))||{}).kind;return k=='401k'&&PLANPX[x.t]?PLANPX[x.t]:null},planPx=(x,l)=>{const pl=isPlan(x),a=pl&&((S.planb||{})[x.t]||{}).a;return a>0&&l>0?pl.p*l/a:pl.p},isCash=t=>/^(SPAXX|FDRXX|FZFXX|SPRXX|FZDXX|FCASH)$/.test(String(t||'').toUpperCase()),pxOf=x=>{if(isCash(x.t))return 1;const pl=isPlan(x),q=(S.quotes||{})[x.t];if(pl)return planPx(x,q&&q.p);return q&&q.p>0?q.p:x.px},prevOf=x=>{if(isCash(x.t))return 0;const q=(S.quotes||{})[x.t],pl=isPlan(x);if(navStale(x))return 0;if(pl)return q&&q.prev>0&&((S.planb||{})[x.t]||{}).a>0?planPx(x,q.prev):0;return q&&q.prev>0?q.prev:0};
let PXFN=(t,r)=>wg.pxChart(t,r);async function loadPlan(){const ts=[...new Set(S.hold.filter(h=>isPlan(h)).map(h=>h.t))];S.planb=S.planb||{};let ch=0;await Promise.all(ts.map(async t=>{const d=PLANPX[t].d;if((S.planb[t]||{}).d==d&&S.planb[t].a>0)return;try{const r=await PXFN(t,'6mo');if(!r||!r.c)return;let a=0;r.t.forEach((ms,k)=>{const ds=new Date(ms).toLocaleDateString('en-CA',{timeZone:'America/New_York'});if(ds<=d)a=r.c[k]});if(a>0){S.planb[t]={d,a};ch=1}}catch(e){logError('planb',e)}}));if(ch){save();if(tab=='port')render()}}
const dayOne=x=>{if(isCash(x.t))return 0;const p=prevOf(x),px=pxOf(x),q=(S.quotes||{})[x.t],t=q&&q.at>0?(d=>d<=today()?d:today())(dstr(new Date(q.at))):today();return p?x.sh*(px-p)+dayAdd(x):0};
const dayChg=(L)=>(L||S.hold).reduce((s,x)=>s+dayOne(x),0);
const portVal=L=>(L||S.hold).reduce((s,x)=>s+x.sh*pxOf(x),0),portCost=L=>(L||S.hold).reduce((s,x)=>s+x.sh*x.cost,0);

