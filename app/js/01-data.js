'use strict';
/* ---------- data actions ---------- */
const r3=v=>+(+v||0).toFixed(3),lotSum=h=>{const sh=r3(h.lots.reduce((a,l)=>a+l.sh,0));h.sh=sh;h.cost=sh?h.lots.reduce((a,l)=>a+l.sh*l.cost,0)/sh:0};
const A={
 tx:d=>S.tx.push({id:uid(),date:today(),desc:d.desc,cat:d.cat||'General',amt:Math.abs(num(d.amt)),type:d.type=='in'?'in':'out'}),
 hold:d=>{const t=String(d.ticker).toUpperCase().trim(),ac=(S.acl||[]).some(x=>String(x.id)==String(d.acct))?String(d.acct):acctNorm(d.acct||'brok'),h=S.hold.find(x=>x.t==t&&!x.src&&acctOf(x)==ac);const q=(S.quotes||{})[t],tc=isCash(t)?1:d.basis!=null&&d.basis!==''?num(d.basis)/(num(d.shares)||1):num(d.cost)||num(d.price)||(q&&q.p)||0,lot={id:uid(),date:d.before?(new Date().getFullYear()-1)+'-12-31':(d.date||today()),sh:num(d.shares),cost:tc};if(num(d.po)>0)lot.po=num(d.po);if(h){if(!h.lots)h.lots=[{id:uid(),date:'',sh:h.sh,cost:h.cost}];h.lots.push(lot);lotSum(h);h.px=num(d.price)||h.px}else S.hold.push({id:uid(),acct:ac,t,sh:lot.sh,cost:lot.cost,lots:[lot],px:num(d.price)||num(d.cost)})},
 price:d=>{const h=S.hold.find(x=>x.t==String(d.ticker).toUpperCase().trim());if(h)h.px=num(d.price);return !!h},
 bwedit:d=>{const w=num(d.w),dt=d.date;BWE=null;if(!w||w<=0||!dt)return;S.bw=(S.bw||[]).filter(x=>x.date!=dt||String(x.id)==String(d.id));const r=S.bw.find(x=>String(x.id)==String(d.id));if(r){r.w=w;r.date=dt}S.bw.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)},
 bw:d=>{const w=num(d.w),dt=d.date||today();if(!w||w<=0)return;S.bw=(S.bw||[]).filter(x=>x.date!=dt);S.bw.push({id:uid(),date:dt,w});S.bw.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)},
 meal:d=>S.meals.push({id:uid(),date:NUT.date,name:d.name,k:num(d.k),p:num(d.p),c:num(d.c),f:num(d.f)}),
 set:d=>S.sets.push({id:uid(),date:today(),ex:d.ex,w:num(d.w),r:num(d.r)}),
 goals:d=>{S.goals={kcal:num(d.kcal)||S.goals.kcal,p:num(d.p)||S.goals.p,c:num(d.c)||S.goals.c,f:num(d.f)||S.goals.f}}
};
