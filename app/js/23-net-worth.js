/* The moving surface behind the Net Worth tile: brushed titanium, charcoal into pearl, out of focus and under a fine film grain (2.432's surface), or the flat blue.
   render() rebuilds the page often, so this one canvas is kept and put back each time; it never restarts.
   If the graphics card is unavailable the tile keeps its plain CSS gradient. */
const nwArt=(()=>{const SH=`precision highp float;uniform vec2 R;uniform float T,D;uniform vec3 C[6];
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pic(vec2 o){vec2 p=o+vec2(.035*sin(T*.21+o.y*3.),.055*sin(T*.17+o.x*2.6+1.));
 vec3 B=C[0],V=C[1],P=C[2],K=C[3],W=vec3(1.);
 vec3 c=mix(B,V,S(.15,.85,p.x+.25*(1.-p.y)));
 c=mix(c,P,S(.62,.05,length((p-vec2(1.0,.55+.05*sin(T*.17)))*vec2(1.,.85))));
 c=mix(c,K,.85*S(.50,.0,length((p-vec2(.72+.06*sin(T*.2),1.1))*vec2(1.,.9))));
 return mix(c,W,.01+.10*S(.6,1.25,p.x*.6+p.y*.65));}
vec3 metal(vec2 o){vec2 p=o+vec2(.04*sin(T*.22+o.y*4.),.05*sin(T*.27+o.x*3.5));
 vec3 c=mix(C[1],C[2],S(.2,.9,p.x));
 c=mix(c,C[3],S(.45,-.1,length((p-vec2(-.02,.95))*vec2(1.,.8)))*.8);
 c=mix(c,C[0],S(.46,.08,length((p-vec2(.24+.12*sin(T*.12+.8),.16+.14*sin(T*.15)))*vec2(1.,.62))));
 vec2 g=vec2(1.06+.08*sin(T*.13),.20+.12*sin(T*.16+2.));float r=length((p-g)*vec2(1.,1.35+.3*sin(T*.17)))/.86;
 c=mix(c,C[4],S(.62,.22,r)*(D<0.?.86:1.));return mix(c,C[5],S(.42,.02,r)*(D<0.?.4:1.));}
void main(){vec2 f=gl_FragCoord.xy,p=vec2(f.x,R.y-f.y)/R;vec3 c=vec3(0);
 if(D!=0.){for(int i=0;i<16;i++){float k=float(i),r=sqrt((k+.5)/16.)*.085,a=k*2.39996;c+=metal(p+r*vec2(cos(a)*R.y/R.x,sin(a)));}c/=16.;
  /* flat: the same light without grain */if(D<0.){gl_FragColor=vec4(c+(h(f)-.5)/160.,1.);return;}
  /* the grain stays still while the light moves under it */vec2 q=floor(f/D);c+=(h(q)+h(q+71.7)-1.)*mix(.09,.05,dot(c,vec3(.3,.6,.1)));gl_FragColor=vec4(c,1.);return;}
 c=pic(p);
 /* far too faint to see: only stops banding */gl_FragColor=vec4(c+(h(f)-.5)/255.,1.);}`;
/* the shades. Titanium: shadow, left, right, lower left, sheen, highlight. Blue: left, top, right, and the glow at the bottom */
const rgb=x=>x.split(' ').flatMap(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)),PAL={nw:rgb('24221f 6a6660 474440 5e5a54 c2bbb0 faf7f2'),flat:rgb('24221f 6a6660 474440 5e5a54 c2bbb0 faf7f2'),blue:rgb('2563f5 2a3fd6 1f9df0 7cc4ff 000000 000000')};
let cv=null,gl=null,U={},on=false,last=0,t=6,bad=false;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,tiles=()=>[...document.querySelectorAll('#main [data-art]')];
const make=()=>{cv=document.createElement('canvas');gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:true});if(!gl){bad=true;cv=null;return}
 const pr=gl.createProgram();for(const[k,x]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SH]]){const o=gl.createShader(k);gl.shaderSource(o,x);gl.compileShader(o);gl.attachShader(pr,o)}
 gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){bad=true;gl=cv=null;return}
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const n of['R','T','D','C'])U[n]=gl.getUniformLocation(pr,n);
 /* sleep or a driver update can drop the drawing: start again when that happens */
 cv.addEventListener('webglcontextlost',()=>{gl=cv=null;setTimeout(nwArt,1500)},{once:true})};
const paint=()=>{if(!gl)return;const d=devicePixelRatio||1;tiles().forEach((e,i)=>{const g=e.querySelector('.fx-g'),p=PAL[e.dataset.art];if(!g||!p)return;const w=Math.round(g.clientWidth*d),h=Math.round(g.clientHeight*d);if(!w||!h)return;if(g.width!=w||g.height!=h){g.width=w;g.height=h}if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
 gl.viewport(0,0,w,h);gl.uniform2f(U.R,w,h);gl.uniform1f(U.T,t+i*11);gl.uniform1f(U.D,e.dataset.art=='nw'?Math.max(1,d*.75):e.dataset.art=='flat'?-1:0);gl.uniform3fv(U.C,p);gl.drawArrays(gl.TRIANGLES,0,3);g.getContext('2d').drawImage(cv,0,0)})};
/* 30 frames a second, and only while a tile can be seen */
const loop=n=>{if(!cv||!document.querySelector('#main .fx-g')){on=false;return}requestAnimationFrame(loop);if(n-last<32)return;const dt=Math.min(n-last,60);last=n;if(document.hidden||!$('#lock').hidden)return;if(!still()){t+=dt/700;paint()}};
return()=>{const L=tiles();if(!L.length||bad)return;if(!cv)make();if(!cv)return;L.forEach(e=>{if(e.querySelector('.fx-g'))return;const g=document.createElement('canvas');g.className='fx-g';g.setAttribute('aria-hidden','true');e.prepend(g)});paint();if(!on){on=true;requestAnimationFrame(loop)}}})();

/* the eye switch: shows or hides the amounts of one section */
const eye=g=>`<button type="button" class="fx-et" data-geye="${g}" role="switch"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="fx-ld fx-up"/><path class="fx-ld fx-lo"/><path class="fx-pu" d="M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z"/><path class="fx-la" pathLength="1" d="M12 15.6V18.8M6.3 13.7L4.5 16.4M17.7 13.7L19.5 16.4"/></svg></i></button>`;
/* ---- the top of Finance Overview: Net Worth, High Yield Savings, and Credit Cards with spending under them ----
   render() rebuilds the page often, so these are built once, put back in their slot after each render and then brought up to date. That keeps every animation whole */
const finRow=(()=>{let R=null,sel=null,L=[];const E='cubic-bezier(.22,1,.36,1)',still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,q=s=>R.querySelector(s),Q=s=>[...R.querySelectorAll(s)];
const usd2=n=>(n<0?'\u2212$':'$')+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
/* Numbers roll like a counter. Only the digits that change move: the last one goes first, each spins past with a vertical blur, runs a little over and settles back.
   was: the text before, or null to roll every digit in from zero */
const reel=(el,t,was,tag)=>{const D=[...(was||'')].filter(c=>/\d/.test(c)).reverse(),n=[...t].filter(c=>/\d/.test(c)).length,px=parseFloat(getComputedStyle(el).fontSize),b=px>30?'l':px>20?'m':'s';let k=n;
 const H=x=>[...x].map(c=>{if(!/\d/.test(c))return`<span aria-hidden="true">${esc(c)}</span>`;const r=--k,p=was==null?0:+(D[r]||0);if(still()||was!=null&&D[r]===c)return`<span class="fx-roll" aria-hidden="true"><i><b>${c}</b></i></span>`;const s=(+c-p+10)%10+10;return`<span class="fx-roll" aria-hidden="true"><i data-s="${s}" data-r="${r}">${Array.from({length:s+2},(_,m)=>`<b>${(p+m)%10}</b>`).join('')}</i></span>`}).join('');
 const m=tag?t.lastIndexOf('.'):-1;el.innerHTML=m<0?H(t):H(t.slice(0,m))+`<small>${H(t.slice(m))}</small>`;
 el.querySelectorAll('i[data-s]').forEach(i=>{const s=+i.dataset.s,y=v=>`translateY(${-v*1.1}em)`,o={duration:560,delay:Math.min(+i.dataset.r*62,440),fill:'both'};i.animate([{transform:y(0),easing:'cubic-bezier(.45,.1,.5,.95)'},{transform:y(s+.42),offset:.66,easing:'cubic-bezier(.35,0,.25,1)'},{transform:y(s)}],o).onfinish=()=>{i.innerHTML=`<b>${i.children[s].textContent}</b>`;i.getAnimations().forEach(a=>a.cancel())};
  i.animate([{filter:'none'},{filter:`url(#fxb-${b}2)`,offset:.06},{filter:`url(#fxb-${b}2)`,offset:.4},{filter:`url(#fxb-${b}1)`,offset:.41},{filter:`url(#fxb-${b}1)`,offset:.54},{filter:'none',offset:.55},{filter:'none'}],{...o,easing:'step-start'})})};
/* a number is set as large as fits. A hidden amount is never written into the page */
const cx=document.createElement('canvas').getContext('2d');
const roll=(el,n,open,max)=>{const s=n==null?'\u2014':open?usd2(n):'$\u2022\u2022\u2022',w=el.parentElement.clientWidth-(el.dataset.gap||0);if(el._s===s&&el._w===w)return;const again=el._s===s;el._w=w;const ff=getComputedStyle(el).fontFamily;let z=max;for(;z>20;z--){cx.font=`400 ${z}px ${ff}`;if(cx.measureText(s).width*1.03<=w)break}el.style.fontSize=z+'px';if(again)return;el._s=s;el.setAttribute('role','text');el.setAttribute('aria-label',n==null?'Not available':open?s:'Hidden');
 if(n==null||!open){el.innerHTML=`<span aria-hidden="true">${s}</span>`;el._d=null}else{reel(el,s,el.closest('[inert]')?s:el._d,true);el._d=s}};
/* a short label trades places with the next one: the old one blurs out as the new one comes in */
const swap=(e,t)=>{if(e._s===t)return;const first=e._s==null;e._s=t;if(first||still()){e.textContent=t;return}e.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(3px)'}],{duration:110,easing:'ease-in',fill:'forwards'}).onfinish=x=>{x.target.cancel();e.textContent=e._s;e.animate([{opacity:0,filter:'blur(3px)'},{opacity:1,filter:'blur(0)'}],{duration:220,easing:E})}};
/* ---- savings: one amount, and a bar under it to switch between the total and each account ---- */
/* the pill under the chosen name: the edge that leads is quicker than the one that follows, so it stretches as it goes */
const pill=jump=>{const ac=q('.fx-ac'),p=ac.querySelector('i'),b=ac.querySelector('[aria-pressed=true]');if(!p||!b||!ac.clientWidth)return;const l=b.offsetLeft,r=ac.clientWidth-l-b.offsetWidth;if(jump||p._l==null)p.style.transition='none';else if(l!=p._l)p.style.transition=l>p._l?'left .46s var(--fs),right .26s var(--fe)':'left .26s var(--fe),right .46s var(--fs)';p._l=l;p.style.left=l+'px';p.style.right=r+'px';if(jump)p.offsetWidth};
const savings=()=>{const open=rvG('s-sv'),ac=q('.fx-ac'),k=JSON.stringify(L.map(a=>[a.id,a.nm]));if(ac._k!==k){ac._k=k;ac._w=0;ac.innerHTML='<i></i>'+[{id:'',nm:'Total'},...L].map(a=>`<button type="button" class="fx-a" data-a="${esc(a.id)}">${esc(a.nm)}</button>`).join('')}
 const a=L.find(x=>x.id==sel);if(!a)sel=null;const bad=(a?[a]:L).find(x=>x.v==null),v=a?a.v:L.every(x=>x.v==null)?null:sumA(L,x=>x.v||0);
 Q('.fx-a').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a==(a?a.id:'')));pill(ac._w!=ac.clientWidth);ac._w=ac.clientWidth;
 const er=q('.fx-er');swap(q('.fx-sv .fx-lb'),a?a.l4?'Balance \u00b7 \u2022\u2022\u2022\u2022 '+(open?a.l4:'\u2022\u2022\u2022\u2022'):'Balance':'Total balance');er.hidden=!bad;er.dataset.owe=bad?bad.id:'';er.textContent=bad?SUMB?'Refreshing\u2026':bad.st||'Set a balance':'';
 const n=q('.fx-sv .fx-v'),z=a&&(S.accts||[]).find(x=>x.id==a.id);n.dataset.gap=bad?110:0;amt(n,z&&!z.link?z.id:'',z&&z.link?`From your sheet, cell ${z.link}`:'');roll(n,v,open,40)};
/* an amount he keeps himself is changed right where it is: click it, type, press Enter. Esc leaves it as it was */
const amt=(n,id,why)=>{n.dataset.amt=id;n.classList.toggle('fx-do',!!id);n.title=id?'Click to change':why||''},
type=n=>{const a=(S.accts||[]).find(x=>String(x.id)==n.dataset.amt);if(!a||n.parentElement.querySelector('.fx-in'))return;const i=document.createElement('input'),was=+a.bal||0;i.className='fx-in';i.inputMode='decimal';i.setAttribute('aria-label',a.name+' amount');i.style.fontSize=n.style.fontSize;i.value=was?was.toFixed(2):'';i.placeholder='0.00';UIB=true;n.parentElement.classList.add('fx-ty');n.before(i);i.focus();i.select();let shut=false;
 const done=ok=>{if(shut)return;shut=true;const v=Math.round((parseFloat(i.value.replace(/[^\d.\-]/g,''))||0)*100)/100,b=a.k=='debt'?Math.abs(v):v;n.parentElement.classList.remove('fx-ty');i.remove();UIB=false;if(ok&&b!==was){/* a card's first balance counts from the day it was added, so earlier days don't move */const w=a.k=='debt'&&!was&&(S.nwadj||[]).filter(x=>x.id==a.id).pop();if(w&&!+w.amt){w.amt=-b;w.d=today()}a.bal=b;save();UIP=true}if(UIP){UIP=false;render()}};
 i.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter')done(true);if(e.key=='Escape')done(false)};i.onblur=()=>done(true);i.onclick=e=>e.stopPropagation()};
/* ---- net worth ---- */
const worth=()=>{const NW=netWorth(),open=rvG('s-nw'),y=nwChg(),g=q('.fx-gain'),n=q('.fx-n'),ok=y&&!y.soon;roll(q('.fx-nwt .fx-v'),NW.tot,open,40);g.hidden=!ok;n.hidden=!!ok;if(!ok){n.textContent=y?'Year to date starts January 1':'No change recorded yet';return}
 const dn=y.d<0,p=Math.abs(y.p),t=!open?'\u2022\u2022\u2022':S.nwu=='usd'?'$'+Math.abs(Math.round(y.d)).toLocaleString('en-US'):p.toLocaleString('en-US',{maximumFractionDigits:p<100?1:0,minimumFractionDigits:p<100?1:0})+'%';
 g.setAttribute('aria-label',open?`${dn?'Down':'Up'} ${t} year to date. Switch between percent and dollars`:'Change hidden');
 if(!g._v){g.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff"/><g transform="translate(5.4 5.4) scale(.55)" fill="none" stroke="#474440" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path/></g></svg><b class="fx-gv"></b><span>year to date</span>';g._v=g.querySelector('.fx-gv')}
 g.querySelector('path').setAttribute('d',dn?'M6 6 18 18M18 8v10H8':'M6 18 18 6M8 6h10v10');if(g._v._s!==t){g._v._s=t;if(open){reel(g._v,t,null)}else g._v.textContent=t}};
/* ---- credit cards: a stack with the edges of the next ones showing above it. Click, or drag the front card aside, for the next ---- */
const INK=['#1f2125','#5a5d64','#2c3950','#5d5449'],pose=k=>`translateY(${-7*k}px) scale(${1-.05*k})`;let C=[],O=[],ck=null,busy=false,dg=null,mute=false;
const node=id=>Q('.fx-c').find(e=>e.dataset.c==id),shade=id=>INK[(C.find(a=>a.id==id)||{ink:0}).ink%INK.length],back=()=>Math.min(2,O.length-1);
const rest=()=>{q('.fx-w').style.top=7*Math.max(0,back())+'px';Q('.fx-c').forEach(e=>{const k=O.indexOf(e.dataset.c);e.style.zIndex=10-k;e.style.transform=pose(Math.min(k,2));e.style.visibility=k<3?'':'hidden';e.toggleAttribute('inert',!!k)})};
/* the next card comes up out of the stack, leans, and drops in front (from x: the front card was dragged there, so it swings out and slips in behind instead) */
const next=x=>{if(busy||O.length<2)return;const a=O.shift(),n=back(),dn=node(a),up=node(O[0]),was=dn.style.transform,ub=up.style.transform;O.push(a);up._in=1;if(still()){rest();return}busy=true;rest();cards();
 O.slice(1,3).forEach((id,i)=>{if(id!=a)node(id).animate([{transform:pose(Math.min(2,i+2)),opacity:i+2>2?0:1},{transform:pose(i+1),opacity:1}],{duration:420,delay:140,easing:E,fill:'backwards'})});dn.style.visibility='';let m;
 if(x){const w=x<0?-1:1;dn.style.zIndex=20;setTimeout(()=>{if(busy)dn.style.zIndex=10-n},230);dn.animate([{transform:was,easing:'cubic-bezier(.3,0,.5,1)'},{transform:`translate(${x+w*150}px,-4px) rotate(${w*7}deg) scale(.96)`,offset:.4,easing:'cubic-bezier(.3,0,.2,1)'},{transform:pose(n)}],{duration:580,fill:'both'}).onfinish=e=>e.target.cancel();m=up.animate([{transform:ub},{transform:pose(0)}],{duration:580,easing:E})}
 else{up.style.zIndex=20;dn.animate([{transform:pose(0)},{transform:pose(n)}],{duration:380,delay:170,easing:E,fill:'both'}).onfinish=e=>e.target.cancel();m=up.animate([{transform:pose(1),easing:'cubic-bezier(.3,.1,.3,1)'},{transform:'translateY(-24px) rotate(2.4deg) scale(1)',offset:.46,easing:'cubic-bezier(.5,0,.25,1)'},{transform:pose(0)}],{duration:660})}
 m.onfinish=()=>{busy=false;rest()}};
/* dragging the front card */
const drag=w=>{const free=()=>{UIB=false;if(UIP){UIP=false;render()}};
 w.addEventListener('pointerdown',e=>{mute=false;if(e.button||busy||e.target.closest('button,input'))return;const c=e.target.closest('.fx-c:not([inert]):not(.fx-no)');if(c)dg={c,x:e.clientX,y:e.clientY,on:false,id:e.pointerId}});
 w.addEventListener('pointermove',e=>{if(!dg)return;let x=e.clientX-dg.x;const y=e.clientY-dg.y;if(!dg.on){if(Math.hypot(x,y)<6)return;dg.on=true;UIB=true;w.setPointerCapture(dg.id);w.classList.add('fx-gr')}if(O.length<2)x/=5;dg.d=x;dg.c.style.transform=`translate(${x}px,${Math.max(-26,Math.min(26,y*.25))}px) rotate(${Math.max(-8,Math.min(8,x*.03))}deg)`;const b=O[1]&&node(O[1]),k=1-Math.min(1,Math.abs(x)/130)*.85;if(b)b.style.transform=pose(k)});
 const up=e=>{if(!dg)return;const g=dg;dg=null;if(!g.on)return;mute=true;setTimeout(()=>mute=false,60);w.classList.remove('fx-gr');UIB=false;if(e.type=='pointerup'&&Math.abs(g.d)>70&&O.length>1)next(g.d);else{const t=g.c.style.transform,b=O[1]&&node(O[1]),bt=b&&b.style.transform;rest();if(!still()){g.c.animate([{transform:t},{transform:pose(0)}],{duration:420,easing:'cubic-bezier(.3,1.35,.5,1)'});if(b)b.animate([{transform:bt},{transform:pose(1)}],{duration:320,easing:E})}}free()};
 w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up);w.addEventListener('dragstart',e=>e.preventDefault())};
const cards=()=>{/* a card keeps the color it was first given, whatever is added or deleted around it */const A=(S.accts||[]).filter(a=>a.k=='debt');let put=false;A.forEach(a=>{if(a.ink==null){const u=A.map(x=>x.ink);let i=0;while(u.includes(i)&&i<INK.length-1)i++;a.ink=i;put=true}});if(put)save();C=A.map(a=>({id:String(a.id),ink:a.ink,nm:a.name,l4:a.last4||'',ex:a.exp||'',v:+accBal(a)||0}));const open=rvG('s-cc'),k=JSON.stringify(C.map(a=>[a.id,a.nm,a.l4,a.ex])),w=q('.fx-w');
 if(k!==ck){const had=ck?JSON.parse(ck).map(x=>x[0]):null,add=had&&C.find(a=>!had.includes(a.id));ck=k;busy=false;O=[...O.filter(i=>C.some(a=>a.id==i)),...C.map(a=>a.id).filter(i=>!O.includes(i))];if(add)O=[add.id,...O.filter(i=>i!=add.id)];
  w.innerHTML=C.map(a=>`<div class="fx-c" data-dl="${esc(a.id)}" data-c="${esc(a.id)}" style="background:${shade(a.id)}"><div class="fx-h"><button type="button" class="fx-nm" data-owe="${esc(a.id)}" title="Edit card"><span>${esc(a.nm)}</span>${ic('edit',15)}</button>${eye('s-cc')}</div><div class="fx-lb">Balance</div><div class="fx-nr"><div class="fx-v" data-gap="0"></div></div><div class="fx-f"><span class="fx-l4"></span><span class="fx-ex"></span></div></div>`).join('')||`<div class="fx-c fx-no" data-c=""><div class="fx-h">Credit Cards${eye('s-cc')}</div><div class="fx-0">No cards yet</div></div>`;
  if(!C.length)O=[''];else O=O.filter(Boolean);w.classList.toggle('fx-mv',C.length>1);if(C.length>1){w.tabIndex=0;}else w.removeAttribute('tabindex');w.title=C.length>1?'Click or drag for the next card':'';rest();}
 C.forEach(a=>{const e=node(a.id);if(a.id==O[0]&&e._in){e._in=0;const v=e.querySelector('.fx-v');v._s=undefined;v._d=null}{const v=e.querySelector('.fx-v');amt(v,a.id);roll(v,a.v,open,40)}e.querySelector('.fx-ex').textContent=a.ex?open?a.ex:'\u2022\u2022/\u2022\u2022':'';e.querySelector('.fx-l4').textContent=a.l4?'\u2022\u2022\u2022\u2022 '+(open?a.l4:'\u2022\u2022\u2022\u2022'):''})};
/* ---- spending: a moving picture of the year, from the notes that spendNote() keeps ----
   The shape passes exactly through each month's amount. Point at a month (or use the arrow keys) and it lights up, and the amount rolls to that month.
   wake: thin lines that spring up behind the pointer, after Bencho's wake slider. field: a sea of dots with ripples. flow: lines that ride over each other */
const N=12,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,MO=['January','February','March','April','May','June','July','August','September','October','November','December'];
let yr=null,D=null,sk='',H=Array(N).fill(0),from=[...H],M=Array(N).fill(0),hov=null,PT={x:null,o:0,u:0},RP=[],WZ=[],WV=[],CH='flow',t0=0,raf=0,lt=0;
const mix=(a,b,t)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t))})`;
/* the amount and the light at any point between two months: smooth, and exact at each month's middle */
const at=(A,u)=>{const v=Math.max(0,Math.min(N-1,u)),a=Math.floor(v),f=v-a,e=f*f*(3-2*f);return A[a]+(A[Math.min(N-1,a+1)]-A[a])*e},
GR=[214,215,220],BL=[47,107,255],
DR={
 wake(x,w,h,t){const n=72,p=w/n,live=H.map((v,i)=>D&&D.live&&D.V[i]==null?0:1);for(let i=0;i<n;i++){const u=(i+.5)/6-.5,sw=Math.exp(-Math.pow((u-((t*1.7)%19-3))/1.1,2)),
   to=0;WV[i]=(WV[i]||0)+((to-(WZ[i]||0))*150-(WV[i]||0)*13)*DTm;WZ[i]=(WZ[i]||0)+WV[i]*DTm;
   const v=at(H,u),y=Math.max(3,(v/9.6)*(h-30)*(1+.05*sw*live[Math.round(Math.max(0,Math.min(11,u)))])+WZ[i]),m=at(M,u);x.fillStyle=mix(GR,BL,Math.min(1,m*1.05));x.beginPath();x.roundRect(p*i+p/2-1,h-1-Math.min(h-2,y),2,Math.min(h-2,y),1);x.fill()}},
 field(x,w,h,t){const n=48,p=w/n,rows=Math.floor((h-2)/p);RP=RP.filter(o=>t-o.t<1.6);for(let i=0;i<n;i++){const u=(i+.5)/4-.5,cx=p*(i+.5),top=at(H,u)/9.6*(rows-1.6)+.22*Math.sin(u*1.7-t*1.3)+.14*Math.sin(u*3.1+t*.9),m=at(M,u);
   for(let j=0;j<rows;j++){const cy=h-1-p*(j+.5);let k=Math.max(0,Math.min(1,top-j+.5)),z=.13+.29*k,l=k,hit=0;for(const o of RP){const q=Math.hypot(cx-o.x,cy-o.y),a=(t-o.t),e=Math.exp(-Math.pow((q-a*95)/9,2))*(1-a/1.6);z+=.16*e;l=Math.max(l,e*.6);hit=Math.max(hit,e)}
    x.fillStyle=mix([232,233,236],mix3(GR,BL,Math.max(m,hit*.5)),k>0?1:Math.min(1,l+m*.5));x.beginPath();x.arc(cx,cy,p*Math.min(.47,z),0,7);x.fill()}}},
 flow(x,w,h,t){const K=11,st=w/64;x.lineWidth=1.4;x.lineJoin='round';for(let k=0;k<K;k++){const f=(k+1)/K,g=x.createLinearGradient(0,0,w,0);for(let i=0;i<N;i++)g.addColorStop((i+.5)/N,mix(GR,BL,M[i]*(.35+.65*f)));x.strokeStyle=g;x.globalAlpha=.35+.65*f;x.beginPath();
   for(let i=0;i<=64;i++){const u=i/64*N-.5,v=at(H,u)/9.6,lift=PT.o*Math.exp(-Math.pow((u-PT.u)/.75,2)),y=h-3-(h-12)*v*Math.pow(f,1+.5*lift)-(1-f)*f*14*Math.sin(u*1.25-t*.9+k*.42)*(.35+v);i?x.lineTo(i*st,y):x.moveTo(0,y)}x.stroke()}
  x.globalAlpha=1;const m=PT.o>.02?PT.u:pickX,y=h-3-(h-12)*at(H,m)/9.6;x.beginPath();x.arc((m+.5)/N*w,y,4.5,0,7);x.fillStyle='#fff';x.fill();x.beginPath();x.arc((m+.5)/N*w,y,3.2,0,7);x.fillStyle='#2f6bff';x.fill()}};
let DTm=.016,pickX=0;const mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const draw=()=>{const cv=q('.fx-d'),d=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h||!D)return;if(cv.width!=Math.round(w*d)||cv.height!=Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}const x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);DR[CH](x,w,h,still()?0:performance.now()/1000)};
/* the pointer stirs the picture: the faster it moves, the higher the wake */
const stir=e=>{if(still()||!D||!D.live)return;const c=q('.fx-d'),b=c.getBoundingClientRect(),px=e.clientX-b.left,n=performance.now()/1000;PT.to=Math.max(0,Math.min(11,px/b.width*12-.5));
 if(PT.x!=null){const dx=px-PT.x,a=Math.min(PT.x,px)/b.width*72,z=Math.max(PT.x,px)/b.width*72,s=Math.min(1,Math.abs(dx)/14);for(let i=Math.max(0,Math.floor(a-3));i<=Math.min(71,z+3);i++){const o=i<a?a-i:i>z?i-z:0;WV[i]=Math.min(520,(WV[i]||0)+400*s*Math.exp(-o*o/4))}}
 if(!RP.length||n-RP[RP.length-1].t>.28)RP.push({x:px,y:e.clientY-b.top,t:n});PT.x=px};
const pick=()=>hov??D.def,
/* the amount, and what it is, for the month in hand */
words=()=>{const m=D.live?pick():0,v=D.live?D.V[m]:null,p=q('.fx-pc'),s=!D.live?'\u2014':v==null?'\u2014':D.open?(v<-.5?'\u2212$':'$')+Math.abs(Math.round(v)).toLocaleString('en-US'):'$\u2022\u2022\u2022';if(p._s!==s){p._s=s;if(/\d/.test(s)){reel(p,s,p._d||null);p._d=s}else{p.textContent=s;p._d=null}}
 const b=D.live&&m>0?D.V[m-1]:null,g=D.open&&v>0&&b>0?Math.round((v/b-1)*100):null,t=!D.live?D.why:MO[m]+(v==null?m>D.cur?' is still ahead':' has no amount':g!=null?` \u00b7 ${g<0?'\u2212':'+'}${Math.abs(g).toLocaleString('en-US')}% vs ${MO[m-1].slice(0,3)}`:m==D.cur?' so far':''),n=q('.fx-nt');if(n._h!==t){n._h=t;n.innerHTML=t}
 Q('.fx-ft span').forEach((e,i)=>e.classList.toggle('on',D.live&&i==m))};
const step=n=>{raf=0;const t=still()?9:(n-t0)/1000,dt=still()?1:Math.min(.05,(n-lt)/1000);lt=n;let more=t<.75;for(let i=0;i<N;i++){const k=Math.min(1,Math.max(0,(t-i/N*.3)/.4));H[i]=from[i]+(D.h[i]-from[i])*ease(k);const to=D.live&&i==pick()&&k>=.5?1:0;if(M[i]!=to){const u=dt/.14;M[i]=to?Math.min(1,M[i]+u):Math.max(0,M[i]-u);more=true}}const g=still()?1:Math.min(1,dt*11);DTm=dt;const inn=hov==null?0:1;if(inn&&PT.o<.02)PT.u=PT.to??hov;PT.o+=(inn-PT.o)*g;if(inn)PT.u+=((PT.to??hov)-PT.u)*g;const pk=pick();if(pk>=0)pickX+=(pk-pickX)*g;if(!still()&&R.isConnected)more=true;if(document.hidden||!$('#lock').hidden){if(more)go();return}
 draw();if(more)go()},go=()=>{if(!raf)raf=requestAnimationFrame(step)},
point=m=>{if(!D||!D.live||m===hov)return;hov=m;words();go()};
const spend=()=>{const open=rvG('s-cc'),X=spendData(yr),k=JSON.stringify([X,open]);if(k===sk)return;sk=k;const mx=X.live?Math.max(...X.V.map(v=>v||0),0):0;D={...X,open};
 /* hidden amounts keep a soft wave, so the shape gives nothing away */D.h=Array.from({length:N},(_,i)=>!X.live||!open?6+1.9*Math.sin(i*.95)+1.1*Math.sin(i*2.1+1):X.V[i]==null?.42:mx>0?Math.max(.7,X.V[i]/mx*9.6):.7);
 const y=q('.fx-md');y.hidden=!X.live;y.querySelector('span').textContent=X.y||'';y.disabled=!X.live||X.ys.length<2;y.title=y.disabled?'':'Switch year';from=[...H];hov=null;q('.fx-d').setAttribute('aria-label',X.live&&open?'Spending by month. '+X.V.map((v,i)=>v==null?'':`${MO[i]} $${Math.round(v).toLocaleString('en-US')}`).filter(Boolean).join(', '):'Spending by month');words();t0=lt=performance.now();cancelAnimationFrame(raf);raf=0;go()};
/* every eye blinks when its section is shown or hidden */
const eyeWas={},eyes=()=>[...Q('.fx-et'),...document.querySelectorAll('.fxl .aow .fx-et')].forEach(e=>{const g=e.dataset.geye,o=rvG(g);let was=e.getAttribute('aria-checked');
 /* a switch outside the top row is new after every render: it starts where it was, then moves */if(was==null&&eyeWas[g]!=null&&eyeWas[g]!==o){e.setAttribute('aria-checked',was=String(eyeWas[g]));e.offsetWidth}eyeWas[g]=o;if(was==String(o))return;e.setAttribute('aria-checked',o);e.title=o?'Hide amounts':'Show amounts';e.setAttribute('aria-label',{'s-nw':'Net worth','s-sv':'Savings','s-cc':'Credit card and spending',facc:'Account','f-mix':'Asset allocation','f-cf':'Income flow'}[g]+' amounts');if(was!=null){e.classList.add('fx-go');setTimeout(()=>e.classList.remove('fx-go'),430)}});
const make=()=>{R=document.createElement('div');R.className='fxr';document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[['l',7,2.6],['m',4.5,1.7],['s',2.2,.9]].map(([k,a,b])=>[[2,a],[1,b]].map(([n,v])=>`<filter id="fxb-${k}${n}" x="0" width="1" y="-.05" height="1.1"><feGaussianBlur stdDeviation="0 ${v}"/></filter>`).join('')).join('')}</svg>`);R.innerHTML=`<div class="fx-t fx-nwt" data-art="flat"><div class="fx-h">Net Worth${eye('s-nw')}</div><div class="fx-v" data-gap="36"></div><button type="button" class="fx-gain" title="Switch between percent and dollars"></button><div class="fx-n"></div></div><div class="fx-t fx-sv"><div class="fx-h">High Yield Savings${eye('s-sv')}</div><div class="fx-lb"></div><div class="fx-bd"><div class="fx-nr"><div class="fx-v"></div><button type="button" class="fx-er" data-owe=""></button></div><div class="fx-ac" role="group" aria-label="Which savings to show"></div></div></div><div class="fx-m"><div class="fx-cw"><div class="fx-w" role="group" aria-label="Credit cards"></div><button type="button" class="fl fx-add">${ic('plus',15)}Add card</button></div><div class="fx-sp"><div class="fx-h">Spending<button type="button" class="fx-md"><span></span><svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5"/></svg></button></div><div class="fx-pr"><span class="fx-pc"></span><span class="fx-nt"></span></div><div class="fx-mp"><div class="fx-dw"><canvas class="fx-d" role="img" tabindex="0"></canvas></div><div class="fx-ft" aria-hidden="true">${[...'JFMAMJJASOND'].map((c,i)=>`<span style="left:${(i+.5)/12*100}%">${c}</span>`).join('')}</div></div></div></div>`;
 q('.fx-ac').onclick=e=>{const b=e.target.closest('.fx-a');if(b){sel=b.dataset.a||null;savings()}};
 q('.fx-sv .fx-v').onclick=e=>type(e.currentTarget);
 q('.fx-gain').onclick=()=>{S.nwu=S.nwu=='usd'?'pct':'usd';save();worth()};
 const w=q('.fx-w');q('.fx-add').onclick=()=>acctModal(null,true);drag(w);w.onclick=e=>{if(mute){mute=false;return}if(e.target.closest('.fx-v'))type(e.target.closest('.fx-v'));else if(!e.target.closest('button,input'))next()};w.onkeydown=e=>{if(e.target==w&&(e.key=='Enter'||e.key==' ')){e.preventDefault();next()}};
 q('.fx-md').onclick=()=>{yr=D.ys[(D.ys.indexOf(D.y)+1)%D.ys.length];spend()};
 {const z=q('.fx-mp'),at=e=>{const b=q('.fx-d').getBoundingClientRect();point(Math.max(0,Math.min(11,Math.floor((e.clientX-b.left)/b.width*12))))};z.onpointermove=z.onpointerdown=e=>{stir(e);at(e)};z.onpointerleave=()=>{PT.x=PT.to=null;point(null)};const c=q('.fx-d');c.onkeydown=e=>{const v={ArrowLeft:-1,ArrowRight:1}[e.key];if(v&&D.live){e.preventDefault();point(Math.max(0,Math.min(11,pick()+v)))}};c.onblur=()=>point(null)}
 /* the slider under the savings amount can be clicked or dragged along */
 {const ac=q('.fx-ac');let on=false;const to=e=>{const b=[...ac.querySelectorAll('.fx-a')].find(b=>{const r=b.getBoundingClientRect();return e.clientX>=r.left-1&&e.clientX<=r.right+1});if(b&&(b.dataset.a||null)!==sel){sel=b.dataset.a||null;savings()}};ac.onpointerdown=e=>{if(!e.button){on=true;ac.setPointerCapture(e.pointerId);to(e)}};ac.onpointermove=e=>{if(on)to(e)};ac.onpointerup=ac.onpointercancel=()=>on=false}
 new ResizeObserver(()=>{if(R.isConnected)update()}).observe(q('.fx-nwt'));new ResizeObserver(()=>{if(D)draw()}).observe(q('.fx-d'))};
const update=()=>{worth();savings();cards();spend();eyes();if(!still())go()};
const F2=A=>{const s=document.getElementById('finrow');if(!s)return;if(!R)make();L=A;s.replaceWith(R);R.offsetWidth;update()};
/* coming to the page, every amount rolls in, as on Live Charts */
F2.chart=c=>{CH=c;H.fill(0);sk='';spend()};
F2.arrive=()=>{if(!R||!R.isConnected)return;Q('.fx-v').forEach(v=>{if(!v.closest('[inert]')){v._s=undefined;v._d=null}});if(q('.fx-gv'))q('.fx-gv')._s=null;const p=q('.fx-pc');p._s=p._d=null;H.fill(0);sk='';update()};return F2})();

/* Spending. The Expenses cell from Income Flow holds one running total, so the app notes it each day and spending is the difference between notes.
   Notes are kept per cell, so pointing at another cell never shows up as spending */
const spendKey=()=>(S.cf||{}).exp?sumKey(S.cf.exp):null,
spendNote=()=>{const k=spendKey();if(!k||!S.sum||S.sum.err||!S.sum.cells)return;const v=cellBal(S.cf.exp);if(v==null||isNaN(v))return;const G=((S.spend=S.spend||{})[k]=S.spend[k]||{}),d=today(),n=Math.abs(v);if(G[d]!==n){G[d]=n;save()}},
/* What each month came to, as {'2027-01': 4030}. Only the days the total changed count. He types a new one about once a month, so a change in the first five days belongs to the month that just ended.
   A total that is lower than it was in an earlier month has started over, so all of it is new; a dip inside one month is a refund, or, if it is cut by more than half, a correction that just sets a new starting point.
   The first note counts in full: it is what the sheet says has been spent so far */
spendMonths=G=>{const K=Object.keys(G).sort().filter((d,i,A)=>!i||G[d]!==G[A[i-1]]),O={},per=d=>{const p=parseD(d);return dstr(+d.slice(8)<=5?new Date(p.getFullYear(),p.getMonth(),0):p).slice(0,7)};K.forEach((d,i)=>{const v=G[d],m=per(d),u=i?G[K[i-1]]:0,x=!i||v<u*.95&&per(K[i-1])!=m?v:v<u*.5?0:v-u;if(x)O[m]=(O[m]||0)+x});return O},
spendData=y=>{spendNote();const k=spendKey(),G=(k&&(S.spend||{})[k])||{};if(!Object.keys(G).length)return{live:false,why:!k?'<button type="button" data-sve="cf">Set your expenses cell</button>':!(S.sum&&S.sum.id)?'Link your Google Sheet in Settings':!GST.signed?'Sign in to Google in Settings':S.sum.err?esc(S.sum.err):!S.sum.cells?'Waiting for your sheet':`Your expenses cell (${esc(S.cf.exp)}) is empty`};
 const O=spendMonths(G),n=today(),ty=+n.slice(0,4),ys=[...new Set([...Object.keys(O).map(m=>+m.slice(0,4)),ty])].sort();if(!ys.includes(y))y=ty;const V=Array.from({length:12},(_,i)=>O[y+'-'+String(i+1).padStart(2,'0')]??null),cur=y==ty?+n.slice(5,7)-1:11;let def=cur;if(V[cur]==null)for(let i=cur;i>=0;i--)if(V[i]!=null){def=i;break}
 return{live:true,y,ys,V,cur,def}};

/* ---- deleting an account or card. It lifts, shrinks and drops into the trash can on the bar that rises to meet it, which is also where Undo is, so you see where it went.
   Undo sends it back the same way */
const acctEl=id=>[...document.querySelectorAll('.fa .dl-r,.fx-w .fx-c')].find(x=>(x.dataset.dl||x.dataset.c)==id),EO='cubic-bezier(.22,1,.36,1)',calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,
/* where the can will be once the bar has risen */
canAt=()=>{const u=document.querySelector('.undo'),i=u&&u.querySelector('.un-i');return i&&{i,x:u.offsetLeft-u.offsetWidth/2+i.offsetLeft+i.offsetWidth/2,y:u.offsetTop+i.offsetTop+i.offsetHeight/2}},
rowsAt=()=>new Map([...document.querySelectorAll('.fa .dl-r')].map(e=>[e.dataset.dl,e.getBoundingClientRect().top])),
rowsGo=M=>document.querySelectorAll('.fa .dl-r').forEach(e=>{const d=M.get(e.dataset.dl)-e.getBoundingClientRect().top;if(d)e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:380,easing:EO})}),
/* a copy of it flies between its place and the can. Sideways and down move on their own curves, so it travels in an arc */
fly=(copy,b,out,end)=>{const p=canAt();if(!p){end();return}const o=document.createElement('div'),dx=p.x-b.left-b.width/2,dy=p.y-b.top-b.height/2,z=20/b.width,T=out?640:520;o.className='fxr fly '+(copy.matches('.fx-c')?'':'fa');o.style.cssText=`left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;copy.removeAttribute('inert');copy.querySelectorAll('i[data-s]').forEach(i=>{const d=i.children[+i.dataset.s];if(d)i.innerHTML=d.outerHTML});copy.style.cssText+=';position:absolute;inset:0;transform:none;visibility:visible';o.append(copy);document.body.append(o);
 const X=[{translate:'0px 0'},{translate:dx+'px 0'}],Y=[{transform:'none',opacity:1,easing:'cubic-bezier(.3,0,.3,1)'},{transform:'translateY(-10px) scale(.94)',opacity:1,offset:.26,easing:'cubic-bezier(.55,0,.75,.6)'},{transform:`translateY(${dy*.93}px) scale(${z*1.9})`,opacity:1,offset:.93,easing:'linear'},{transform:`translateY(${dy}px) scale(${z})`,opacity:0}];
 o.animate(X,{duration:T*(out?.74:1),delay:out?T*.26:0,easing:out?'cubic-bezier(.45,0,.55,1)':'cubic-bezier(.3,0,.2,1)',direction:out?'normal':'reverse',fill:'both'});copy.animate(Y,{duration:T,direction:out?'normal':'reverse',fill:'both'}).onfinish=()=>{o.remove();end()}},
/* the can takes it: a small dip and back */
gulp=()=>{const p=canAt();if(p)p.i.firstChild.animate([{transform:'none'},{transform:'translateY(3px) scale(1.16,.88)',offset:.28},{transform:'translateY(-2px) scale(.94,1.08)',offset:.6},{transform:'none'}],{duration:420,easing:'ease-out'})},
/* the card behind grows into the empty place, or gives it up again */
stack=on=>{const E=[...document.querySelectorAll('.fx-w .fx-c')].filter(e=>e.style.visibility!='hidden').sort((a,b)=>b.style.zIndex-a.style.zIndex);E.forEach((e,k)=>{if(on||k)e.animate([{transform:`translateY(${-7*(k+(on?1:-1))}px) scale(${1-.05*(k+(on?1:-1))})`},{transform:e.style.transform}],{duration:460,easing:EO})})},
acctOut=id=>{const a=(S.accts||[]).find(x=>String(x.id)==id);if(!a)return;const snap=JSON.stringify(S),card=a.k=='debt',e=acctEl(id),b=e&&!(e.hasAttribute('inert')&&card)&&e.getBoundingClientRect(),copy=b&&e.cloneNode(true),M=rowsAt();
 if(card){const w=(S.nwadj=S.nwadj||[]).find(x=>x.id==a.id),v=+a.bal||0;/* days before the card was added must not move at all */if(w)w.amt=-v;S.nwadj.push({d:today(),id:a.id,amt:v})}
 if(id=='hy1'||id=='hy2')S.gone=[...(S.gone||[]),id];S.accts=S.accts.filter(x=>x!==a);save();render();
 undoToast(snap,{name:a.name,back:()=>{const e=acctEl(id);if(!e||calm())return;const c=e.cloneNode(true),b=e.getBoundingClientRect();e.style.opacity=0;if(card)stack(false);fly(c,b,false,()=>{const n=acctEl(id);if(n)n.style.opacity=''})}});
 if(!b||calm())return;if(card)stack(true);else rowsGo(M);fly(copy,b,true,gulp)},
tip=(()=>{let t=null,on=null;return b=>{if(b===on&&(!b||b.isConnected))return;on=b;if(!b){if(t)t.classList.remove('on');return}if(!t){t=document.createElement('div');t.className='dl-tip';t.setAttribute('aria-hidden','true')}document.body.append(t);t.textContent=b.dataset.tip;const r=b.getBoundingClientRect(),w=t.offsetWidth;t.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+'px';t.style.top=r.bottom+7+'px';t.style.setProperty('--a',r.left+r.width/2-t.offsetLeft+'px');t.classList.add('on')}})();
document.addEventListener('pointerover',e=>{const b=e.target.closest&&e.target.closest('[data-tip]');tip(b||null)});document.addEventListener('scroll',()=>tip(null),true);document.addEventListener('click',()=>tip(null),true);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-sync]')&&!SUMB){sumLoad().then(()=>{const m=S.sum&&S.sum.err;if(m)toast(m);if(tab=='fin')render()});freshUpd()}});
