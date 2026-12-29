/* The moving surface behind the Net Worth tile: royal blue into deeper blue and sky blue, with soft edges.
   render() rebuilds the page often, so this one canvas is kept and put back each time; it never restarts.
   If the graphics card is unavailable the tile keeps its plain CSS gradient. */
const nwArt=(()=>{const SH=`precision highp float;uniform vec2 R;uniform float T;uniform vec3 C[4];
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pic(vec2 o){vec2 p=o+vec2(.035*sin(T*.21+o.y*3.),.055*sin(T*.17+o.x*2.6+1.));
 vec3 B=C[0],V=C[1],P=C[2],K=C[3],W=vec3(1.);
 vec3 c=mix(B,V,S(.15,.85,p.x+.25*(1.-p.y)));
 c=mix(c,P,S(.62,.05,length((p-vec2(1.0,.55+.05*sin(T*.17)))*vec2(1.,.85))));
 c=mix(c,K,.85*S(.50,.0,length((p-vec2(.72+.06*sin(T*.2),1.1))*vec2(1.,.9))));
 return mix(c,W,.01+.10*S(.6,1.25,p.x*.6+p.y*.65));}
void main(){vec2 f=gl_FragCoord.xy,p=vec2(f.x,R.y-f.y)/R;vec3 c=pic(p);
 /* far too faint to see: only stops banding */gl_FragColor=vec4(c+(h(f)-.5)/255.,1.);}`;
/* each tile's shades: left, top, right, and the glow at the bottom */
const rgb=x=>x.split(' ').flatMap(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)),PAL={nw:rgb('2563f5 2a3fd6 1f9df0 7cc4ff')};
let cv=null,gl=null,U={},on=false,last=0,t=6,bad=false;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,tiles=()=>[...document.querySelectorAll('#main [data-art]')];
const make=()=>{cv=document.createElement('canvas');gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:true});if(!gl){bad=true;cv=null;return}
 const pr=gl.createProgram();for(const[k,x]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SH]]){const o=gl.createShader(k);gl.shaderSource(o,x);gl.compileShader(o);gl.attachShader(pr,o)}
 gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){bad=true;gl=cv=null;return}
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const n of['R','T','C'])U[n]=gl.getUniformLocation(pr,n);
 /* sleep or a driver update can drop the drawing: start again when that happens */
 cv.addEventListener('webglcontextlost',()=>{gl=cv=null;setTimeout(nwArt,1500)},{once:true})};
const paint=()=>{if(!gl)return;const d=devicePixelRatio||1;tiles().forEach((e,i)=>{const g=e.querySelector('.fx-g'),p=PAL[e.dataset.art];if(!g||!p)return;const w=Math.round(g.clientWidth*d),h=Math.round(g.clientHeight*d);if(!w||!h)return;if(g.width!=w||g.height!=h){g.width=w;g.height=h}if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
 gl.viewport(0,0,w,h);gl.uniform2f(U.R,w,h);gl.uniform1f(U.T,t+i*11);gl.uniform3fv(U.C,p);gl.drawArrays(gl.TRIANGLES,0,3);g.getContext('2d').drawImage(cv,0,0)})};
/* 30 frames a second, and only while a tile can be seen */
const loop=n=>{if(!cv||!document.querySelector('#main .fx-g')){on=false;return}requestAnimationFrame(loop);if(n-last<32)return;const dt=Math.min(n-last,60);last=n;if(document.hidden||!$('#lock').hidden)return;if(!still()){t+=dt/700;paint()}};
return()=>{const L=tiles();if(!L.length||bad)return;if(!cv)make();if(!cv)return;L.forEach(e=>{if(e.querySelector('.fx-g'))return;const g=document.createElement('canvas');g.className='fx-g';g.setAttribute('aria-hidden','true');e.prepend(g)});paint();if(!on){on=true;requestAnimationFrame(loop)}}})();

/* ---- the top of Finance Overview: Net Worth, High Yield Savings, and Credit Cards with spending under them ----
   render() rebuilds the page often, so these are built once, put back in their slot after each render and then brought up to date. That keeps every animation whole */
const finRow=(()=>{let R=null,sel=null,L=[],form=null;const E='cubic-bezier(.22,1,.36,1)',still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,q=s=>R.querySelector(s),Q=s=>[...R.querySelectorAll(s)];
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`,PEN='<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',REF='<path d="M20 11a8 8 0 1 0-.7 4M20 5v6h-6"/>',
eye=g=>`<button type="button" class="fx-et" data-geye="${g}" role="switch"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="fx-ld fx-up"/><path class="fx-ld fx-lo"/><path class="fx-pu" d="M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z"/><path class="fx-la" pathLength="1" d="M12 15.6V18.8M6.3 13.7L4.5 16.4M17.7 13.7L19.5 16.4"/></svg></i></button>`,
usd2=n=>(n<0?'\u2212$':'$')+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
/* swap a few words with a short lift and a touch of blur */
const swapText=(el,h)=>{if(el._h===h)return;const first=el._h===undefined;el._h=h;if(first||still()){el.innerHTML=h;return}el.animate([{opacity:1},{opacity:0,transform:'translateY(-4px)',filter:'blur(3px)'}],{duration:120}).onfinish=()=>{el.innerHTML=el._h;el.animate([{opacity:0,transform:'translateY(5px)',filter:'blur(3px)'},{opacity:1,transform:'none',filter:'none'}],{duration:320,easing:E})}};
/* a number is set as large as fits, and its digits roll to each new value. A hidden amount is never written into the page */
const cx=document.createElement('canvas').getContext('2d');
const roll=(el,n,open,max)=>{const s=n==null?'\u2014':open?usd2(n):'$\u2022\u2022\u2022',w=el.parentElement.clientWidth-(el.dataset.gap||0);if(el._s===s&&el._w===w)return;const again=el._s===s;el._w=w;const ff=getComputedStyle(el).fontFamily;let z=max;for(;z>20;z--){cx.font=`400 ${z}px ${ff}`;if(cx.measureText(s).width*1.03<=w)break}el.style.fontSize=z+'px';if(again)return;const was=el._s;el._s=s;el.setAttribute('role','text');el.setAttribute('aria-label',n==null?'Not available':open?s:'Hidden');
 if(n==null||!open){el.innerHTML=`<span aria-hidden="true">${s}</span>`;el._d=null}else{const prev=el._d,[a,b]=s.split('.');let k=0;const H=x=>[...x].map(c=>/\d/.test(c)?`<span class="fx-roll" aria-hidden="true"><i data-n="${c}" style="transition-delay:${k++*28}ms">${[...'0123456789'].map(m=>`<b>${m}</b>`).join('')}</i></span>`:`<span aria-hidden="true">${c}</span>`).join('');
  el.innerHTML=H(a)+`<small>${H('.'+b)}</small>`;const I=[...el.querySelectorAll('i')],to=i=>i.style.transform=`translateY(${-i.dataset.n*1.1}em)`;el._d=I.map(i=>i.dataset.n);if(still()||was!==undefined&&!prev){I.forEach(i=>{i.style.transition='none';to(i)});el.offsetWidth;I.forEach(i=>i.style.transition='')}else{I.forEach((i,j)=>i.style.transform=`translateY(${-((prev||[])[j]||0)*1.1}em)`);el.offsetWidth;I.forEach(to)}}
 if(was!==undefined&&!still()&&(open!=el._o))el.animate([{opacity:0,filter:'blur(6px)'},{opacity:1,filter:'none'}],{duration:380,easing:'ease-out'});el._o=open};
/* ---- savings: the total, with every account under it. Choosing one brings it forward and dims the others ---- */
const savings=()=>{const open=rvG('s-sv'),ac=q('.fx-ac'),k=JSON.stringify(L.map(a=>[a.id,a.nm]));if(ac._k!==k){ac._k=k;ac.innerHTML=L.map(a=>`<button type="button" class="fx-a" data-a="${esc(a.id)}"><span>${esc(a.nm)}</span><b></b></button>`).join('')}
 const a=L.find(x=>x.id==sel);if(!a)sel=null;const bad=(a?[a]:L).find(x=>x.v==null),v=a?a.v:L.every(x=>x.v==null)?null:sumA(L,x=>x.v||0);
 ac.classList.toggle('on',!!a);[...ac.children].forEach((b,i)=>{const x=L[i];b.setAttribute('aria-pressed',x===a);b.lastChild.textContent=x.v==null?'\u2014':open?usd2(x.v).split('.')[0]:'$\u2022\u2022\u2022'});
 q('.fx-er').textContent=bad?SUMB?'Refreshing\u2026':bad.st||'No balance yet':'';q('.fx-re').hidden=!(a&&a.link);q('.fx-re').classList.toggle('sp',!!SUMB);q('.fx-pe').hidden=!a;
 const n=q('.fx-sv .fx-v');n.dataset.gap=(a?a.link?64:34:0)+(bad?96:0);roll(n,v,open,40)};
/* rename an account, or point it at another cell, right on the tile */
const edit=()=>{const a=SVE&&L.find(x=>x.id==SVE),b=q('.fx-bd');if((a?a.id:null)===form)return;form=a?a.id:null;const o=q('.fx-fm');if(o)o.remove();b.hidden=!!a;q('.fx-sv').classList.toggle('fx-ed',!!a);if(!a)return;const z=(S.accts||[]).find(x=>x.id==a.id);b.insertAdjacentHTML('afterend',`<form data-f="svname" class="fx-fm"><input type="hidden" name="id" value="${esc(z.id)}"><input name="name" value="${esc(z.name)}" placeholder="Account name" required><div><input name="last4" value="${esc(z.last4||'')}" maxlength="4" placeholder="Last 4">${z.id=='hy2'?`<input name="link" value="${esc(z.link||'')}" placeholder="Summary cell, e.g. B3">`:''}</div><div><button>Save</button><button type="button" data-sve="${esc(z.id)}">Cancel</button></div></form>`)};
/* ---- net worth ---- */
const worth=()=>{const NW=netWorth(),open=rvG('s-nw'),y=nwChg(),g=q('.fx-gain'),n=q('.fx-n'),ok=y&&!y.soon;roll(q('.fx-nwt .fx-v'),NW.tot,open,40);g.hidden=!ok;n.hidden=!!ok;if(!ok){n.textContent=y?'Year to date starts January 1':'No change recorded yet';return}
 const dn=y.d<0,p=Math.abs(y.p),t=!open?'\u2022\u2022\u2022':S.nwu=='usd'?'$'+Math.abs(Math.round(y.d)).toLocaleString('en-US'):p.toLocaleString('en-US',{maximumFractionDigits:p<100?1:0,minimumFractionDigits:p<100?1:0})+'%';
 g.setAttribute('aria-label',open?`${dn?'Down':'Up'} ${t} year to date. Switch between percent and dollars`:'Change hidden');swapText(g,`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff"/><g transform="translate(5.4 5.4) scale(.55)" fill="none" stroke="#2440d8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${dn?'M6 6 18 18M18 8v10H8':'M6 18 18 6M8 6h10v10'}"/></g></svg>${t} <span>year to date</span>`)};
/* ---- credit cards: one tile, with the edge of the next card showing under it ---- */
const INK=['#1f2125','#5a5d64','#2c3950','#5d5449'],F='translateY(0) scale(1)',K='translateY(0) scale(.94)';let C=[],O=[],ck=null,busy=false;
const node=id=>Q('.fx-c').find(e=>e.dataset.c==id),shade=id=>INK[C.findIndex(a=>a.id==id)%INK.length];
const rest=()=>{Q('.fx-c').forEach(e=>{const k=O.indexOf(e.dataset.c);e.style.zIndex=k?k==1?2:1:3;e.style.transform=k?K:F;e.style.visibility=!k||busy&&k==O.length-1?'':'hidden';e.toggleAttribute('inert',!!k)});const d=q('.fx-ed2');d.hidden=O.length<2;if(O[1])d.style.background=shade(O[1])};
/* one move: the front card sinks away as the one behind grows into its place */
const next=()=>{if(busy||O.length<2)return;const a=O.shift();O.push(a);if(still()){rest();return}busy=true;rest();const dn=node(a),up=node(O[0]);dn.style.zIndex=4;up.animate([{transform:K},{transform:F}],{duration:460,easing:'cubic-bezier(.32,.72,0,1)'});const m=dn.animate([{transform:F},{transform:'translateY(102%)'}],{duration:420,easing:'cubic-bezier(.5,0,.4,1)',fill:'forwards'}),end=()=>{busy=false;rest();m.cancel()};m.onfinish=end};
const cards=()=>{C=(S.accts||[]).filter(a=>a.k=='debt').map(a=>({id:String(a.id),nm:a.name,l4:a.last4||'',v:+accBal(a)||0}));const open=rvG('s-cc'),k=JSON.stringify(C.map(a=>[a.id,a.nm,a.l4])),w=q('.fx-w');
 if(k!==ck){const had=ck?JSON.parse(ck).map(x=>x[0]):null,add=had&&C.find(a=>!had.includes(a.id));ck=k;busy=false;O=[...O.filter(i=>C.some(a=>a.id==i)),...C.map(a=>a.id).filter(i=>!O.includes(i))];if(add)O=[add.id,...O.filter(i=>i!=add.id)];
  w.innerHTML=C.map(a=>`<div class="fx-c" data-c="${esc(a.id)}" style="background:${shade(a.id)}"><div class="fx-h"><div class="fx-nm">${esc(a.nm)}<span>Credit</span></div>${eye('s-cc')}</div><div class="fx-v" data-gap="36"></div><div class="fx-f"><span class="fx-l4"></span><span>You owe</span><button type="button" data-owe="${esc(a.id)}" title="Edit card" aria-label="Edit card">${svg(PEN)}</button></div></div>`).join('')||`<div class="fx-c fx-no" data-c=""><div class="fx-h">Credit Cards${eye('s-cc')}</div><button type="button" class="fx-add">Add a card</button></div>`;
  if(!C.length)O=[''];else O=O.filter(Boolean);w.classList.toggle('fx-mv',C.length>1);if(C.length>1){w.tabIndex=0;w.title='Next card'}else{w.removeAttribute('tabindex');w.title=''}rest()}
 C.forEach(a=>{const e=node(a.id);roll(e.querySelector('.fx-v'),a.v,open,40);e.querySelector('.fx-l4').textContent=a.l4?'\u2022\u2022\u2022\u2022 '+(open?a.l4:'\u2022\u2022\u2022\u2022'):''})};
/* ---- spending: a dotted chart of the period before (grey) and this one, from the notes that spendNote() keeps ----
   31 columns, a sweep of .3s from left to right and .4s for each column. The top dot is the size of the fraction that is left, and this period's columns take their color at their own halfway point */
const N=31,M=15,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;let wk=false,D=null,sk='',H=Array(N).fill(0),from=[...H],Cc=Array(N).fill('#17181a'),t0=0,raf=0,pf=0,pc=0,said=false;
/* the days of a period, spread over n columns: shared out when there are more days than columns, joined up smoothly when there are fewer */
const cols=(a,n)=>Array.from({length:n},(_,i)=>{if(a.length>=n){const f=Math.floor(i*a.length/n),e=Math.floor((i+1)*a.length/n);return a.slice(f,e).reduce((x,y)=>x+y,0)/(e-f)}const x=i/(n-1)*(a.length-1),f=Math.floor(x),g=Math.min(f+1,a.length-1);return a[f]+(a[g]-a[f])*(x-f)});
const draw=()=>{const cv=q('.fx-d'),d=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;if(cv.width!=Math.round(w*d)||cv.height!=Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}const x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const g=w/N,st=Math.min(g*.92,h/10.2),r=st*.31;H.forEach((v,i)=>{x.fillStyle=i<M||!D.live?'#cbccd0':Cc[i];const n=Math.floor(v),f=v-n;for(let j=0;j<=n;j++){const z=j<n?1:f;if(z<.04)continue;x.beginPath();x.arc(g*(i+.5),h-r-j*st,r*z,0,7);x.fill()}})};
const num=()=>{q('.fx-pc').textContent=D.pc==null?D.big:(pc<0?'\u2212':'+')+Math.abs(pc)+'%'},words=()=>{said=true;q('.fx-md span').textContent=wk?'Weekly':'Monthly';q('.fx-ft').innerHTML=D.l.map(z=>`<div>${esc(z[0])}<b>${esc(z[1])}</b></div>`).join('');q('.fx-nt').innerHTML=D.note};
const step=n=>{raf=0;const t=still()?9:(n-t0)/1000;for(let i=0;i<N;i++){const k=Math.min(1,Math.max(0,(t-i/N*.3)/.4));H[i]=from[i]+(D.h[i]-from[i])*ease(k);if(k>=.5)Cc[i]=D.c}if(D.pc!=null)pc=Math.round(pf+(D.pc-pf)*ease(Math.min(1,t/.7)));if(!said&&t>=.27)words();num();draw();if(t<.75)raf=requestAnimationFrame(step)};
const spend=()=>{const open=rvG('s-cc'),X=spendData(wk),k=JSON.stringify([X,open,wk,C.length]);if(k===sk)return;const first=!sk;sk=k;const $v=v=>open?'$'+Math.round(v).toLocaleString('en-US'):'$\u2022\u2022\u2022',A=X.live?[...cols(X.A,M),...cols(X.B,N-M)]:[],mx=Math.max(...A,0);
 D={live:X.live,c:wk?'#1d4fe0':'#17181a',pc:X.live&&open&&X.ok&&X.same>0?Math.round((X.vb/X.same-1)*100):null,big:X.live?$v(X.vb):'\u2014',l:X.live?[[X.a,X.ok||X.va?$v(X.va):'not tracked'],[X.b,$v(X.vb)]]:[],
  note:!X.live?X.why:X.ok&&X.same>0&&open?`vs this point last ${wk?'week':'month'}`:'so far',
  /* hidden amounts keep a soft wave, so the shape gives nothing away */h:Array.from({length:N},(_,i)=>X.live&&open&&mx>0?Math.max(.55,A[i]/mx*9.6):X.live&&open?.55:3+1.1*Math.sin(i*.42))};
 if(first||D.pc==null)pf=0;else pf=pc;from=[...H];said=false;q('.fx-md').hidden=!X.live;if(first)words();t0=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(step)};
/* every eye blinks when its section is shown or hidden */
const eyes=()=>Q('.fx-et').forEach(e=>{const g=e.dataset.geye,o=rvG(g),was=e.getAttribute('aria-checked');if(was==String(o))return;e.setAttribute('aria-checked',o);e.title=o?'Hide amounts':'Show amounts';e.setAttribute('aria-label',{'s-nw':'Net worth','s-sv':'Savings','s-cc':'Credit card and spending'}[g]+' amounts');if(was!=null){e.classList.add('fx-go');setTimeout(()=>e.classList.remove('fx-go'),430)}});
const make=()=>{R=document.createElement('div');R.className='fxr';R.innerHTML=`<div class="fx-t fx-nwt" data-art="nw"><div class="fx-h">Net Worth${eye('s-nw')}</div><div class="fx-v" data-gap="36"></div><button type="button" class="fx-gain" title="Switch between percent and dollars"></button><div class="fx-n"></div></div><div class="fx-t fx-sv"><div class="fx-h">High Yield Savings${eye('s-sv')}</div><div class="fx-bd"><div class="fx-nr"><div class="fx-v"></div><span class="fx-er"></span><button type="button" class="fx-sa fx-re" title="Refresh from your sheet" aria-label="Refresh from your sheet">${svg(REF)}</button><button type="button" class="fx-sa fx-pe" title="Edit" aria-label="Edit account">${svg(PEN)}</button></div><div class="fx-ac" role="group" aria-label="Savings accounts"></div></div></div><div class="fx-m"><div class="fx-cw"><div class="fx-ed2"></div><div class="fx-w" role="group" aria-label="Credit cards"></div></div><div class="fx-sp"><div class="fx-h">Spending<button type="button" class="fx-md" title="Switch between monthly and weekly"><span>Monthly</span><svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5"/></svg></button></div><div class="fx-pr"><span class="fx-pc"></span><span class="fx-nt"></span></div><div class="fx-dw"><canvas class="fx-d" role="img" aria-label="Spending in this period next to the one before"></canvas></div><div class="fx-ft"></div></div></div>`;
 q('.fx-ac').onclick=e=>{const b=e.target.closest('.fx-a');if(b){sel=sel==b.dataset.a?null:b.dataset.a;savings()}};
 q('.fx-re').onclick=()=>{sumLoad().then(()=>{const m=S.sum&&S.sum.err;if(m)toast(m);if(tab=='fin')render()});render()};
 q('.fx-pe').onclick=()=>{const a=L.find(x=>x.id==sel);if(!a)return;if(a.link||a.v==null){SVE=a.id;render()}else balModal(a.id)};
 q('.fx-gain').onclick=()=>{S.nwu=S.nwu=='usd'?'pct':'usd';save();worth()};
 const w=q('.fx-w');w.onclick=e=>{if(e.target.closest('.fx-add')){acctModal();const b=document.querySelector('#amod [data-k=debt]');if(b)b.click()}else if(!e.target.closest('button'))next()};w.onkeydown=e=>{if(e.target==w&&(e.key=='Enter'||e.key==' ')){e.preventDefault();next()}};
 q('.fx-md').onclick=()=>{wk=!wk;spend()};
 new ResizeObserver(()=>{if(R.isConnected)update()}).observe(q('.fx-nwt'));new ResizeObserver(()=>{if(D)draw()}).observe(q('.fx-d'))};
const update=()=>{worth();savings();edit();cards();spend();eyes()};
return A=>{const s=document.getElementById('finrow');if(!s)return;if(!R)make();L=A;s.replaceWith(R);R.offsetWidth;update()}})();

/* Spending. The Expenses cell from Income Flow holds one running total, so the app notes it each day and spending is the difference between notes.
   Notes are kept per cell, so pointing at another cell never shows up as spending */
const spendKey=()=>(S.cf||{}).exp?sumKey(S.cf.exp):null,
spendNote=()=>{const k=spendKey();if(!k||!S.sum||S.sum.err||!S.sum.cells)return;const v=cellBal(S.cf.exp);if(v==null||isNaN(v))return;const G=((S.spend=S.spend||{})[k]=S.spend[k]||{}),d=today(),n=Math.abs(v);if(G[d]!==n){G[d]=n;save()}},
/* a total that is well down in a new month has started over; a small dip, or one inside a month, is a refund or a correction. The first note only counts in January, when a total starts from nothing */
spendDays=G=>{const K=Object.keys(G).sort(),D={};K.forEach((d,i)=>{const v=G[d],b=K[i-1];D[d]=i?v<G[b]*.95&&b.slice(0,7)!=d.slice(0,7)?v:v-G[b]:d.slice(5,7)=='01'?v:0});return D},
spendData=wk=>{spendNote();const k=spendKey(),G=(k&&(S.spend||{})[k])||{},K=Object.keys(G).sort();if(!K.length)return{live:false,why:!k?'<button type="button" data-sve="cf">Set your expenses cell</button>':!(S.sum&&S.sum.id)?'Link your Google Sheet in Settings':!GST.signed?'Sign in to Google in Settings':S.sum.err?esc(S.sum.err):'Waiting for your sheet'};
 const D=spendDays(G),t=parseD(today()),y=t.getFullYear(),m=t.getMonth(),dow=(t.getDay()+6)%7,at=(s,n)=>Array.from({length:n},(_,i)=>D[dstr(new Date(s.getFullYear(),s.getMonth(),s.getDate()+i))]||0),sum=a=>a.reduce((x,z)=>x+z,0),
 a0=wk?new Date(y,m,t.getDate()-dow-7):new Date(y,m-1,1),b0=wk?new Date(y,m,t.getDate()-dow):new Date(y,m,1),A=at(a0,wk?7:new Date(y,m,0).getDate()),B=at(b0,wk?7:new Date(y,m+1,0).getDate()),nm=d=>d.toLocaleDateString('en-US',{month:'short'}),n=wk?dow+1:t.getDate();
 /* the period before is only whole if the notes reach back past its start */
 return{live:true,A:A.map(v=>Math.max(0,v)),B:B.map(v=>Math.max(0,v)),va:sum(A),vb:sum(B),same:sum(A.slice(0,n)),ok:K[0]<dstr(a0)||K[0].slice(5,7)=='01'&&K[0].slice(0,7)==dstr(a0).slice(0,7)&&!wk,a:wk?'Last week':nm(a0),b:wk?'This week':nm(b0)}};
