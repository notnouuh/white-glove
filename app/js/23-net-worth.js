/* The moving surface behind the Net Worth tile: brushed titanium, charcoal into pearl, out of focus and under a fine film grain (2.432's surface), or the flat blue.
   render() rebuilds the page often, so this one canvas is kept and put back each time; it never restarts.
   If the graphics card is unavailable the tile keeps its plain CSS gradient. */
const nwArt=(()=>{const SH=`precision highp float;uniform vec2 R;uniform float T,D;uniform vec3 C[6];uniform vec4 L;uniform vec3 I;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pic(vec2 o){vec2 p=o+vec2(.035*sin(T*.21+o.y*3.),.055*sin(T*.17+o.x*2.6+1.));
 vec3 B=C[0],V=C[1],P=C[2],K=C[3],W=vec3(1.);
 vec3 c=mix(B,V,S(.15,.85,p.x*I.x+p.y*I.y+I.z));
 c=mix(c,P,S(.62,.05,length((p-vec2(L.x,L.y+.05*sin(T*.17)))*vec2(1.,.85))));
 c=mix(c,K,.85*S(.50,.0,length((p-vec2(L.z+.06*sin(T*.2),L.w))*vec2(1.,.9))));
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
/* one blue, three pictures of it: the same colours in the same amounts, with the light in another place. Where the light blue and the glow sit, and which way the deep blue runs */
const LAY={blue:[1,.55,.72,1.1,1,-.25,.25],blue2:[.74,-.1,1.04,.98,.55,.75,-.12],blue3:[.52,1.12,.1,1.16,.8,-.5,.42]};PAL.blue2=PAL.blue3=PAL.blue;
let cv=null,gl=null,U={},on=false,last=0,t=6,bad=false;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,tiles=()=>[...document.querySelectorAll('#main [data-art]')];
const make=()=>{cv=document.createElement('canvas');gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:true});if(!gl){bad=true;cv=null;return}
 const pr=gl.createProgram();for(const[k,x]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SH]]){const o=gl.createShader(k);gl.shaderSource(o,x);gl.compileShader(o);gl.attachShader(pr,o)}
 gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){bad=true;gl=cv=null;return}
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const n of['R','T','D','C','L','I'])U[n]=gl.getUniformLocation(pr,n);
 /* sleep or a driver update can drop the drawing: start again when that happens */
 cv.addEventListener('webglcontextlost',()=>{gl=cv=null;setTimeout(nwArt,1500)},{once:true})};
const paint=()=>{if(!gl)return;const d=devicePixelRatio||1;tiles().forEach((e,i)=>{const g=e.querySelector('.fx-g'),p=PAL[e.dataset.art];if(!g||!p)return;const w=Math.round(g.clientWidth*d),h=Math.round(g.clientHeight*d);if(!w||!h)return;if(g.width!=w||g.height!=h){g.width=w;g.height=h}if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
 gl.viewport(0,0,w,h);gl.uniform2f(U.R,w,h);gl.uniform1f(U.T,t+i*11);gl.uniform1f(U.D,e.dataset.art=='nw'?Math.max(1,d*.75):e.dataset.art=='flat'?-1:0);gl.uniform3fv(U.C,p);{const l=LAY[e.dataset.art]||LAY.blue;gl.uniform4f(U.L,l[0],l[1],l[2],l[3]);gl.uniform3f(U.I,l[4],l[5],l[6])}gl.drawArrays(gl.TRIANGLES,0,3);g.getContext('2d').drawImage(cv,0,0)})};
/* 30 frames a second, and only while a tile can be seen */
const loop=n=>{if(!cv||!document.querySelector('#main .fx-g')){on=false;return}requestAnimationFrame(loop);if(n-last<32)return;const dt=Math.min(n-last,60);last=n;if(document.hidden||!$('#lock').hidden)return;if(!still()){t+=dt/700;paint()}};
return()=>{const L=tiles();if(!L.length||bad)return;if(!cv)make();if(!cv)return;L.forEach(e=>{if(e.querySelector('.fx-g'))return;const g=document.createElement('canvas');g.className='fx-g';g.setAttribute('aria-hidden','true');e.prepend(g)});paint();if(!on){on=true;requestAnimationFrame(loop)}}})();

/* the eye switch: shows or hides the amounts of one section */
/* a switch is drawn where it last was, so after a redraw only the one that was pressed moves */
const eyeWas={};
const eye=g=>`<button type="button" class="fx-et" data-geye="${g}" role="switch"${eyeWas[g]==null?'':` aria-checked="${eyeWas[g]}"`}><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="fx-ld fx-up"/><path class="fx-ld fx-lo"/><path class="fx-pu" d="M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z"/><path class="fx-la" pathLength="1" d="M12 15.6V18.8M6.3 13.7L4.5 16.4M17.7 13.7L19.5 16.4"/></svg></i></button>`;
/* ---- the top of Finance Overview: Net Worth and Savings ----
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
/* A change steps: only the digits that differ move, once and quickly, up for more (or later) and down for less, so it keeps up when he flips back and forth (after React Bits' activity ribbon). Rolling from zero is kept for the first time an amount shows */
let S1=true;
const step1=(el,t,was,dir,tag)=>{const a=[...was],b=[...t],o=a.length-b.length,m=tag?t.lastIndexOf('.'):-1,H=b.map((c,i)=>{const p=a[i+o];return`<span class="fx-s1" aria-hidden="true"><b>${esc(c)}</b>${p===c?'':`<i>${esc(p||'')}</i>`}</span>`});el.innerHTML=m<0?H.join(''):H.slice(0,m).join('')+`<small>${H.slice(m).join('')}</small>`;el.querySelectorAll('.fx-s1').forEach(x=>{const n=x.firstChild,p=x.children[1];if(!p)return;const T={duration:230,easing:'cubic-bezier(.25,.8,.3,1)'},f=d=>({transform:`translateY(${d*78}%) scaleY(.86)`,opacity:0,filter:'blur(1px)'}),z={transform:'none',opacity:1,filter:'blur(0)'};n.animate([f(dir),z],T);p.animate([z,f(-dir)],{...T,fill:'forwards'}).onfinish=()=>p.remove()})};
/* Savings page: choosing another account counts the amount over to its own while the light slides along the bar. One clock and one curve move both, so they start together and stop on the same frame.
   The amount is wheels, as on a counter: from the first digit that changes, every wheel after it makes a full turn more. Up for more, down for less */
const both=(()=>{const D=640,ez=(()=>{const X=[.3,.12],Y=[.18,1],b=(t,a,c)=>3*a*t*(1-t)*(1-t)+3*c*t*t*(1-t)+t*t*t;return u=>{if(u<=0)return 0;if(u>=1)return 1;let l=0,h=1,t=u;for(let k=0;k<14;k++){b(t,X[0],X[1])<u?l=t:h=t;t=(l+h)/2}return b(t,Y[0],Y[1])}})();
 let F=null,T=null,B=null,tb=0,td=0,W=[],O=null,el=null,raf=0;
 const bar=()=>{const c=q('.fx-ac').style;c.setProperty('--l',B[0]+'px');c.setProperty('--w',B[1]-B[0]+'px')},
 frame=n=>{raf=0;if(!R)return;const u=T&&B?Math.max(0,Math.min(1,(n-tb)/D)):1,v=Math.max(0,Math.min(1,(n-td)/D));
  if(T&&F){/* the edge in front leads a little, so the light stretches on its way */const a=ez(u*1.12),z=ez((u-.1)/.9);B=[0,1].map(k=>{const f=(T[k]-F[k])*(k?1:-1)>0;return F[k]+(T[k]-F[k])*(f?a:z)});bar();if(u==1)F=null}
  if(el&&el.isConnected){const e=ez(v),sp=Math.max(0,1-Math.abs(v-.22)/.4);W.forEach(w=>{w.y=w.up?w.n*e:w.n*(1-e);w.i.style.transform=`translateY(${-w.y*1.1}em)`;w.i.style.filter=w.n>5&&sp>.25?`url(#fxb-l${sp>.65?2:1})`:''});if(O)O.forEach((d,k)=>{const x=Math.max(0,Math.min(1,(v-k*.13)/.62));d.style.transform=`translateY(${-.2*Math.sin(Math.PI*ez(x*.9+.1*x*x))}em)`});
   if(v==1){W.forEach(w=>{const b=w.i.children[w.up?w.n:0];w.i.replaceChildren(b);w.i.style.transform='';w.i.style.filter='';w.i.parentElement.classList.remove('fx-wv')});W=[];if(O)O.forEach(d=>d.style.transform='');O=null;el=null}}
  if(F||el)raf=requestAnimationFrame(frame)},go=()=>{if(!raf)raf=requestAnimationFrame(frame)},
 /* what the wheels show right now, so a quick second click carries on from there */
 seen=(e,was)=>{if(e!==el||!W.length)return was;const S=[...was];W.forEach(w=>{const c=w.i.children[Math.round(w.y||0)];if(c)S[S.length-1-w.p]=c.textContent});return S.join('')},
 join=()=>{const n=performance.now();td=n-tb<16?tb:n;go()};
 return{ez,bar(t,jump){if(jump||!B||still()){B=t;F=null;T=t;bar();return}if(T&&T[0]===t[0]&&T[1]===t[1])return;F=B;T=t;tb=performance.now();go()},
 count(e,t,was,up){was=seen(e,was);const A=[...was].reverse(),C=[...t].reverse(),m=t.lastIndexOf('.');let hit=false;W=[];O=null;const H=[...t].map((c,k)=>{const p=t.length-1-k;if(!/\d/.test(c))return`<span aria-hidden="true">${esc(c)}</span>`;const o=/\d/.test(A[p]||'')?+A[p]:0,x=((up?+c-o:o-+c)+10)%10,n=hit?x+10:x;if(x)hit=true;if(!n)return`<span class="fx-roll" aria-hidden="true"><i><b>${c}</b></i></span>`;const L=Array.from({length:n+1},(_,z)=>`<b>${((up?o+z:o-z)%10+20)%10}</b>`);W.push({p,n,up});return`<span class="fx-roll fx-wv" data-w="${W.length-1}" aria-hidden="true"><i>${(up?L:L.reverse()).join('')}</i></span>`});
  e.innerHTML=H.slice(0,m).join('')+`<small>${H.slice(m).join('')}</small>`;e.querySelectorAll('[data-w]').forEach(x=>{const w=W[+x.dataset.w];w.i=x.firstChild;w.y=up?0:w.n;w.i.style.transform=`translateY(${-w.y*1.1}em)`});el=e;join()},
 /* hidden amounts: a small wave runs through the dots, the way the light went, never the way the amounts went, so it gives nothing away */
 dots(e,d){W=[];e.innerHTML='<span aria-hidden="true">$</span>'+'<span aria-hidden="true" class="fx-dt">\u2022</span>'.repeat(3);O=[...e.querySelectorAll('.fx-dt')];if(d<0)O.reverse();el=e;join()}}})();
/* a number is set as large as fits. A hidden amount is never written into the page */
const cx=document.createElement('canvas').getContext('2d');
const roll=(el,n,open,max)=>{const s=n==null?'\u2014':open?usd2(n):'$\u2022\u2022\u2022',w=el.parentElement.clientWidth-(el.dataset.gap||0);const go=el._go;el._go=0;if(el._s===s&&el._w===w&&!go)return;const again=el._s===s&&!go;el._w=w;const ff=getComputedStyle(el).fontFamily;let z=max;for(;z>20;z--){cx.font=`400 ${z}px ${ff}`;if(cx.measureText(s).width*1.03<=w)break}el.style.fontSize=z+'px';if(again)return;el._s=s;el.setAttribute('role','text');el.setAttribute('aria-label',n==null?'Not available':open?s:'Hidden');
 if(n!=null&&!open&&!still()&&(go||tab=='fin'&&el._d)){both.dots(el,go||1);el._d=null}else if(go&&n!=null&&el._d&&!still()){both.count(el,s,el._d,n>el._n);el._d=s;el._n=n}else if(n==null||!open){el.innerHTML=`<span aria-hidden="true">${s}</span>`;el._d=null}else{const p=el._d,x=el.closest('[inert]');if(S1&&p&&!x&&!still())step1(el,s,p,n<el._n?-1:1,true);else reel(el,s,x?s:p,true);el._d=s;el._n=n}};
/* a short label trades places with the next one: the old one blurs out as the new one comes in */
const swap=(e,t)=>{if(e._s===t)return;const first=e._s==null;e._s=t;if(first||still()){e.textContent=t;return}e.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(3px)'}],{duration:110,easing:'ease-in',fill:'forwards'}).onfinish=x=>{x.target.cancel();e.textContent=e._s;e.animate([{opacity:0,filter:'blur(3px)'},{opacity:1,filter:'blur(0)'}],{duration:220,easing:E})}};
/* ---- savings: one amount, and a bar under it to switch between the total and each account ---- */
/* the pill under the chosen name glides to whichever name is pointed at, and back again */
let over=null,pgo=null;const pill=jump=>{const ac=q('.fx-ac'),b=over&&over.isConnected&&tab!='fin'?over:ac.querySelector('[aria-pressed=true]');if(!b||!ac.clientWidth)return;pgo=pgo||springs((l,r)=>{const p=q('.fx-ac i');if(p){p.style.left=l+'px';p.style.width=r-l+'px';}});Q('.fx-a').forEach(x=>{x.classList.toggle('on',x===b);if(tab=='fin')x.style.setProperty('--o',x.offsetLeft+'px')});const at=[b.offsetLeft,b.offsetLeft+b.offsetWidth];if(tab=='fin')both.bar(b.dataset.a?at:[0,ac.clientWidth],jump);else pgo([...at,0,0],jump)};
/* Savings page: the names sit over one thin line, each as wide as its share of the savings. The light on it goes where the pill would: every piece for the total, one piece for one account.
   While amounts are hidden the pieces are even, so the line gives nothing away */
const share=open=>{const ac=q('.fx-ac'),sum=sumA(L,x=>Math.max(0,x.v||0));let ch=false;ac.classList.toggle('many',L.length>2);Q('.fx-a').forEach(b=>{const a=L.find(x=>x.id==b.dataset.a),/* percent, not dollars: only then does the change to even pieces glide instead of jumping at the end */w=(open&&a&&sum?Math.max(.1,(a.v||0)/sum*100):100/Math.max(1,L.length)).toFixed(3);if(a&&b._w!==w){ch=true;b._w=w;b.style.flexGrow=w}});if(!ch)return;const t0=performance.now(),f=()=>{if(!ac.isConnected||tab!='fin')return;pill(true);if(performance.now()-t0<450)requestAnimationFrame(f)};f()};
const savings=()=>{const open=rvG('s-sv'),ac=q('.fx-ac'),k=JSON.stringify(L.map(a=>[a.id,a.nm]));if(ac._k!==k){ac._k=k;ac._w=0;ac.innerHTML='<i></i>'+[{id:'',nm:'Total'},...L].map(a=>`<button type="button" class="fx-a" data-a="${esc(a.id)}">${nfNm(a.nm)}<s></s></button>`).join('')}
 const a=L.find(x=>x.id==sel);if(!a)sel=null;const bad=(a?[a]:L).find(x=>x.v==null),v=a?a.v:L.every(x=>x.v==null)?null:sumA(L,x=>x.v||0);
 Q('.fx-a').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a==(a?a.id:'')));pill(ac._w!=ac.clientWidth);ac._w=ac.clientWidth;if(tab=='fin')share(open);else Q('.fx-a').forEach(b=>{if(b._w!=null){b._w=null;b.style.flexGrow=''}});
 const er=q('.fx-er'),pe=q('[data-sved]');pe.hidden=!a;if(a){pe.dataset.sved=a.id;pe.setAttribute('aria-label','Edit '+((S.accts||[]).find(x=>x.id==a.id)||{}).name)}swap(q(".nf-l4"),tab=='fin'&&a&&open?a.l4||'':'');swap(q('.fx-sv .fx-lb'),tab=='fin'?'':a?a.l4?'Balance \u00b7 \u2022\u2022\u2022\u2022 '+(open?a.l4:'\u2022\u2022\u2022\u2022'):'Balance':'Total balance');er.hidden=!bad;er.dataset.owe=bad?bad.id:'';er.textContent=bad?SUMB?'Refreshing\u2026':bad.st||'Set a balance':'';
 const n=q('.fx-sv .fx-v'),z=a&&(S.accts||[]).find(x=>x.id==a.id);n.dataset.gap=bad?110:0;const at=a?L.indexOf(a)+1:0;if(tab=='fin'&&n._at!=null&&n._at!==at)n._go=at>n._at?1:-1;n._at=at;amt(n,z&&!z.link?z.id:'',z&&z.link?`From your sheet, cell ${z.link}`:'');roll(n,v,open,40)};
/* an amount he keeps himself is changed right where it is: click it, type, press Enter. Esc leaves it as it was */
const amt=(n,id,why)=>{n.dataset.amt=id;n.classList.toggle('fx-do',!!id);n.title=id?'Click to change':why||''},
type=n=>{const a=(S.accts||[]).find(x=>String(x.id)==n.dataset.amt);if(!a||n.parentElement.querySelector('.fx-in'))return;const i=document.createElement('input'),was=+a.bal||0;i.className='fx-in';i.inputMode='decimal';i.setAttribute('aria-label',a.name+' amount');i.style.fontSize=n.style.fontSize;i.value=was?was.toFixed(2):'';i.placeholder='0.00';UIB=true;n.parentElement.classList.add('fx-ty');n.before(i);i.focus();i.select();let shut=false;
 const done=ok=>{if(shut)return;shut=true;const v=Math.round((parseFloat(i.value.replace(/[^\d.\-]/g,''))||0)*100)/100,b=v;n.parentElement.classList.remove('fx-ty');i.remove();UIB=false;if(ok&&b!==was){a.bal=b;save();UIP=true}if(UIP){UIP=false;render()}};
 i.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter')done(true);if(e.key=='Escape')done(false)};i.onblur=()=>done(true);i.onclick=e=>e.stopPropagation()};
/* ---- net worth ---- */
const nwK=()=>S.nwt==null?2:+S.nwt,
worth=turn=>{const NW=netWorth(),open=rvG('s-nw'),y=nwChg(nwK()),e=q('.fx-nwt .nf-sp'),n=q('.fx-n'),ok=y&&!y.soon;roll(q('.fx-nwt .fx-v'),NW.tot,open,40);e.hidden=!y||!!y.soon;n.hidden=!e.hidden;if(!ok){n.textContent=y?'Data available Monday':'No change recorded yet';return}
 const p=Math.abs(y.p),t=!open?'\u2022\u2022\u2022':S.nwu=='usd'?'$'+Math.abs(Math.round(y.d)).toLocaleString('en-US'):p.toLocaleString('en-US',{maximumFractionDigits:1,minimumFractionDigits:1})+'%';nfSay(e,t,NFR[nwK()][0],open&&y.d<0,turn||0)};
/* every eye blinks when its section is shown or hidden */
const eyes=()=>[...(R?Q('.fx-et'):[]),...document.querySelectorAll(':is(.fxl,.pt) .aow .fx-et')].forEach(e=>{const g=e.dataset.geye,o=rvG(g);let was=e.getAttribute('aria-checked');
 /* a switch outside the top row is new after every render: it starts where it was, then moves */if(was==null&&eyeWas[g]!=null&&eyeWas[g]!==o){e.setAttribute('aria-checked',was=String(eyeWas[g]));e.offsetWidth}eyeWas[g]=o;if(was==String(o))return;e.setAttribute('aria-checked',o);e.title=o?'Hide amounts':'Show amounts';e.setAttribute('aria-label',{'s-nw':'Net worth','s-sv':'Savings','s-cc':'Credit card and spending',facc:'Account',nfacc:'Savings accounts','f-mix':'Asset allocation','f-cf':'Income flow',ptv:'Portfolio value',ptg:'Total return',ptd:'Today\u2019s change',pth:'Investment accounts',ptk:'401(k) contribution',ptr:'Roth IRA contribution',ptw:'Holding'}[g]+' amounts');if(was!=null){e.classList.add('fx-go');setTimeout(()=>e.classList.remove('fx-go'),430)}});
const make=()=>{R=document.createElement('div');R.className='fxr';document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[['l',7,2.6],['m',4.5,1.7],['s',2.2,.9]].map(([k,a,b])=>[[2,a],[1,b]].map(([n,v])=>`<filter id="fxb-${k}${n}" x="0" width="1" y="-.05" height="1.1"><feGaussianBlur stdDeviation="0 ${v}"/></filter>`).join('')).join('')}</svg>`);R.innerHTML=`<div class="fx-t fx-nwt" data-art="flat"><div class="fx-h">Net Worth${eye('s-nw')}</div><div class="fx-v" data-gap="36"></div>${nfSp('data-nwu','data-nwt')}<div class="fx-n"></div></div><div class="fx-t fx-sv"><div class="fx-h">High Yield Savings<span class="nf-l4"></span><button type="button" class="nf-pe" data-sved hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19z"/></svg></button>${eye('s-sv')}</div><div class="fx-lb"></div><div class="fx-bd"><div class="fx-nr"><div class="fx-v"></div><button type="button" class="fx-er" data-owe=""></button></div><div class="fx-ac" role="group" aria-label="Which savings to show"></div></div></div>`;
 q('.fx-ac').onclick=e=>{const b=e.target.closest('.fx-a');if(b){sel=tab=='fin'&&b.dataset.a==sel?null:b.dataset.a||null;savings()}};
 q('[data-sved]').onclick=e=>nfEd(e.currentTarget.dataset.sved);q('.fx-sv .fx-v').onclick=e=>type(e.currentTarget);
 q('[data-nwu]').onclick=()=>{S.nwu=S.nwu=='usd'?'pct':'usd';save();worth(S.nwu=='usd'?1:-1)};{const b=q('[data-nwt]'),go=d=>{S.nwt=(nwK()+d+NFR.length)%NFR.length;save();worth(d)};b.onclick=()=>go(1);b.oncontextmenu=e=>{e.preventDefault();go(-1)};b.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(d)}}}
 /* the slider under the savings amount can be clicked or dragged along */
 {const ac=q('.fx-ac');let on=false;const to=e=>{const b=[...ac.querySelectorAll('.fx-a')].find(b=>{const r=b.getBoundingClientRect();return e.clientX>=r.left-1&&e.clientX<=r.right+1});if(b&&(b.dataset.a||null)!==sel){sel=b.dataset.a||null;savings()}};ac.onpointerdown=e=>{if(!e.button){ac.setPointerCapture(e.pointerId);const b=e.target.closest('.fx-a');/* the lit account again goes back to the total */if(tab=='fin'&&b&&sel&&b.dataset.a==sel){sel=null;savings();return}on=true;to(e)}};ac.onpointermove=e=>{if(on)to(e);const b=e.target.closest('.fx-a');if(b&&b!==over&&e.pointerType=='mouse'&&!on){over=b;pill()}};ac.onpointerleave=()=>{over=null;pill()};ac.onpointerup=ac.onpointercancel=()=>on=false}
 {const o=new ResizeObserver(()=>{if(R.isConnected)update()});o.observe(q('.fx-nwt'));o.observe(q('.fx-sv'))}};
const update=()=>{worth();savings();eyes()};
const F2=A=>{const s=document.getElementById('finrow');if(!s)return;if(!R)make();L=A;{const c=tab=='fin',v=q('.fx-sv');/* on the new page net worth has the blue, and savings is white beside it */v.querySelector('.fx-h').firstChild.nodeValue=c?'Savings':'High Yield Savings';delete v.dataset.art;q('.fx-nwt').dataset.art=c?'blue':'flat'}s.replaceWith(R);R.offsetWidth;update()};
/* coming to the page, every amount rolls in, as on Live Charts */
F2.step=v=>{S1=v};
/* what the Portfolio tiles share with these */
F2.eyes=()=>eyes();F2.ease=u=>both.ez(u);F2.reel=(e,t)=>{if(!R)make();reel(e,t,null,true)};F2.wheel=(e,t,was,up)=>{if(!R)make();both.count(e,t,was,up)};F2.dots=(e,d)=>{if(!R)make();both.dots(e,d)};
/* an amount on another tile: the digits that differ step to the new one */
F2.num=(e,t,was)=>{const n=x=>+x.replace(/[^\d.]/g,'')*(x[0]=='\u2212'?-1:1);if(was&&was!==t&&/\d/.test(was)&&/\d/.test(t)&&!still())step1(e,t,was,n(t)>n(was)?1:-1,true);else{const m=t.lastIndexOf('.');e.innerHTML=m<0?t:t.slice(0,m)+'<small>'+t.slice(m)+'</small>'}};
/* sizes are worked out from the width of the digits, so they are worked out again once their font is in */
F2.fit=()=>{if(!R||!R.isConnected)return;Q('.fx-v').forEach(v=>v._w=null);update()};
/* opening the page: every amount in the top row rolls in, Investments with them. Hidden ones let their dots rise one after another instead */
F2.arrive=()=>{if(!R||!R.isConnected)return;const iv=document.querySelector('[data-nfv=inv]'),t=iv&&iv.dataset.t;if(iv&&!still()&&/\d/.test(t))reel(iv,t,null,true);if(!still())setTimeout(()=>[...Q('.fx-v'),iv].filter(Boolean).forEach((e,k)=>{if(!/\u2022/.test(e.textContent)||/\d/.test(e.textContent))return;const s=e.textContent;e.innerHTML=[...s].map(c=>`<span style="display:inline-block">${c}</span>`).join('');[...e.children].forEach((c,i)=>{if(i)c.animate([{transform:'none',opacity:.25},{transform:'translateY(-.16em)',opacity:1,offset:.5},{transform:'none',opacity:1}],{duration:420,delay:k*90+i*70,easing:'cubic-bezier(.35,0,.25,1)',fill:'backwards'})})}),0);Q('.fx-v').forEach(v=>{if(!v.closest('[inert]')){v._s=undefined;v._d=null}});update()};return F2})();

const acctEl=id=>[...document.querySelectorAll('.nf-t .dl-r')].find(x=>x.dataset.dl==id),EO='cubic-bezier(.22,1,.36,1)',calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-sync]')&&!SUMB){sumLoad().then(()=>{const m=S.sum&&S.sum.err;if(m)toast(m);if(tab=='fin')render()});freshUpd()}});
/* credit cards are not tracked. Any in an old save or backup are dropped; what they held is added to the days before, so no past change moves */
function cardsOut(){const C=(S.accts||[]).filter(a=>a.k=='debt');if(!C.length&&!S.oldCards)return;delete S.oldCards;C.forEach(a=>{const v=+accBal(a)||0,L=S.nwadj=S.nwadj||[],w=L.find(x=>x.id==a.id);/* days before it was added never held it */if(w)w.amt=-v;if(v)L.push({d:today(),id:a.id,amt:v})});S.accts=(S.accts||[]).filter(a=>a.k!='debt');save()}
cardsOut();
