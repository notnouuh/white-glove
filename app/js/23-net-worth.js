/* The moving surface behind the Net Worth tile: royal blue into deeper blue and sky blue, with soft edges.
   render() rebuilds the page often, so this one canvas is kept and put back each time; it never restarts.
   If the graphics card is unavailable the tile keeps its plain CSS gradient. */
const nwArt=(()=>{const SH=`precision highp float;uniform vec2 R;uniform float T;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pic(vec2 o){vec2 p=o+vec2(.035*sin(T*.21+o.y*3.),.055*sin(T*.17+o.x*2.6+1.));
 vec3 B=vec3(0.145,0.388,0.961),V=vec3(0.165,0.247,0.839),P=vec3(0.122,0.616,0.941),K=vec3(0.486,0.769,1.000),W=vec3(1.);
 vec3 c=mix(B,V,S(.15,.85,p.x+.25*(1.-p.y)));
 c=mix(c,P,S(.62,.05,length((p-vec2(1.0,.55+.05*sin(T*.17)))*vec2(1.,.85))));
 c=mix(c,K,.85*S(.50,.0,length((p-vec2(.72+.06*sin(T*.2),1.1))*vec2(1.,.9))));
 return mix(c,W,.01+.10*S(.6,1.25,p.x*.6+p.y*.65));}
void main(){vec2 f=gl_FragCoord.xy,p=vec2(f.x,R.y-f.y)/R;vec3 c=pic(p);
 /* far too faint to see: only stops banding */gl_FragColor=vec4(c+(h(f)-.5)/255.,1.);}`;
let cv=null,gl=null,U={},on=false,last=0,t=6,bad=false;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const make=()=>{cv=document.createElement('canvas');cv.className='fx-g';cv.setAttribute('aria-hidden','true');gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl){bad=true;cv=null;return}
 const pr=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SH]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)}
 gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){bad=true;gl=cv=null;return}
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const n of['R','T'])U[n]=gl.getUniformLocation(pr,n);
 /* sleep or a driver update can drop the drawing: start a fresh canvas when that happens */
 cv.addEventListener('webglcontextlost',()=>{if(cv)cv.remove();gl=cv=null;setTimeout(nwArt,1500)},{once:true})};
const paint=()=>{const d=devicePixelRatio||1,w=Math.round(cv.clientWidth*d),hh=Math.round(cv.clientHeight*d);if(!w||!hh||!gl)return;if(cv.width!=w||cv.height!=hh){cv.width=w;cv.height=hh;gl.viewport(0,0,w,hh)}gl.uniform2f(U.R,w,hh);gl.uniform1f(U.T,t);gl.drawArrays(gl.TRIANGLES,0,3)};
/* 30 frames a second, and only while the tile can be seen */
const loop=n=>{if(!cv||!cv.isConnected){on=false;return}requestAnimationFrame(loop);if(n-last<32)return;const dt=Math.min(n-last,60);last=n;if(document.hidden||!$('#lock').hidden)return;if(!still())t+=dt/700;paint()};
return()=>{const s=document.querySelector('.fx-nwt');if(!s||bad)return;if(!cv)make();if(!cv)return;if(cv.parentNode!=s)s.prepend(cv);paint();if(!on){on=true;requestAnimationFrame(loop)}}})();

/* ---- the row at the top of Finance Overview: Net Worth, High Yield Savings, and a placeholder for Credit Cards ----
   render() rebuilds the page often, so the row is built once, put back in its slot after each render and then brought up to date. That keeps every animation whole */
const finRow=(()=>{let R=null,built=false,sel=0,drag=null,L=[],form=null;const E='cubic-bezier(.22,1,.36,1)',still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,q=s=>R.querySelector(s),Q=s=>[...R.querySelectorAll(s)];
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
/* ---- savings ---- */
const pn=()=>q('.fx-pn'),B=()=>[...pn().querySelectorAll('button')],box=i=>{const b=B()[i];return[b.offsetLeft,b.offsetLeft+b.offsetWidth]};
const set=(a,b)=>{const p=pn(),w=p.clientWidth;p.style.setProperty('--l',a+'px');p.style.setProperty('--r',w-b+'px');};
const place=jump=>{const p=pn();if(!p.clientWidth)return;if(jump)p.classList.add('fx-dr');set(...box(sel));B().forEach((b,i)=>{b.setAttribute('aria-pressed',i==sel);b.tabIndex=i==sel?0:-1});if(jump){p.offsetWidth;p.classList.remove('fx-dr')}};
const savings=()=>{const open=rvG('s-sv'),a=sel?L[sel-1]:null,bad=(a?[a]:L).find(x=>x.v==null),v=a?a.v:L.some(x=>x.v==null)&&L.every(x=>x.v==null)?null:sumA(L,x=>x.v||0),l=q('.fx-sv .fx-lb'),s=q('.fx-sa');
 l.classList.toggle('bad',!!bad&&!SUMB);swapText(l.firstChild,bad?esc(SUMB?'Refreshing\u2026':bad.st||'No balance yet'):a?`<button type="button" data-sve="${esc(a.id)}" title="Edit name and number">${a.l4?'\u2022\u2022\u2022\u2022 '+(open?esc(a.l4):'\u2022\u2022\u2022\u2022'):'Add last 4 digits'}</button>`:L.length+(L.length==1?' account':' accounts'));
 roll(q('.fx-sv .fx-v'),v,open,38);const m=!a?0:a.link?1:2;s.dataset.i=m;s.classList.toggle('sp',!!SUMB&&m==1);s.title=['','Refresh from your sheet','Update balance'][m];s.setAttribute('aria-label',s.title||'No action');s.tabIndex=m?0:-1};
const pick=i=>{if(i!=sel){const p=pn();p.classList.toggle('fx-fw',i>sel);p.classList.toggle('fx-bk',i<sel);sel=i;savings()}place()};
const near=x=>B().reduce((m,b,i)=>{const d=Math.abs(b.offsetLeft+b.offsetWidth/2-x);return d<m[0]?[d,i]:m},[1e9,0])[1];
const menu=()=>{const p=pn(),k=L.map(a=>a.id+a.nm).join('|');if(p._k===k)return false;p._k=k;if(sel>L.length)sel=0;const O=['Total',...L.map(a=>a.nm)],c=`grid-template-columns:repeat(${O.length},minmax(0,auto))`;p.innerHTML=`<div style="${c}">${O.map(n=>`<button type="button" class="fx-o">${esc(n)}</button>`).join('')}</div><div class="fx-sh" aria-hidden="true"><div class="fx-ov" style="${c}">${O.map(n=>`<span class="fx-o">${esc(n)}</span>`).join('')}</div></div>`;return true};
/* click, drag the pill, or use the arrow keys */
const wire=()=>{const p=pn(),X=e=>e.clientX-p.getBoundingClientRect().left;
 p.onkeydown=e=>{const d=e.key=='ArrowRight'?1:e.key=='ArrowLeft'?-1:0;if(d){e.preventDefault();pick(Math.min(L.length,Math.max(0,sel+d)));B()[sel].focus()}else if(e.key=='Enter'||e.key==' '){e.preventDefault();pick(Math.max(0,B().indexOf(e.target)))}};
 p.onpointerdown=e=>{if(e.button)return;const x=X(e),[a,b]=box(sel);drag={x,on:x>=a&&x<=b,mv:false,m:x};p.setPointerCapture(e.pointerId)};
 p.onpointermove=e=>{if(!drag||!drag.on)return;const x=X(e);if(!drag.mv&&Math.abs(x-drag.x)<4)return;drag.mv=true;p.classList.add('fx-dr');const b=B(),c=b.map(z=>z.offsetLeft+z.offsetWidth/2),w=b.map(z=>z.offsetWidth),n=b.length-1,m=Math.min(c[n],Math.max(c[0],c[sel]+x-drag.x));let k=0;while(k<n-1&&m>c[k+1])k++;const t=(m-c[k])/(c[k+1]-c[k]||1),z=w[k]+(w[k+1]-w[k])*t;set(m-z/2,m+z/2);drag.m=m;const nx=near(m);if(nx!=sel){drag.x+=c[nx]-c[sel];sel=nx;savings()}};
 p.onpointerup=e=>{if(!drag)return;const d=drag,x=X(e);drag=null;p.classList.remove('fx-dr');p.offsetWidth;pick(near(d.mv?d.m:x))};p.onpointercancel=()=>{drag=null;p.classList.remove('fx-dr');place()};
 q('.fx-sa').onclick=e=>{e.stopPropagation();const a=L[sel-1];if(!a)return;if(a.link){sumLoad().then(()=>{const m=S.sum&&S.sum.err;if(m)toast(m);if(tab=='fin')render()});render()}else balModal(a.id)};
 q('.fx-gain').onclick=e=>{e.stopPropagation();S.nwu=S.nwu=='usd'?'pct':'usd';save();worth()}};
/* ---- net worth ---- */
const worth=()=>{const NW=netWorth(),open=rvG('s-nw'),y=nwChg(),g=q('.fx-gain'),n=q('.fx-n'),ok=y&&!y.soon;roll(q('.fx-nwt .fx-v'),NW.tot,open,40);g.hidden=!ok;n.hidden=!!ok;if(!ok){n.textContent=y?'Year to date starts January 1':'No change recorded yet';return}
 const dn=y.d<0,p=Math.abs(y.p),t=!open?'\u2022\u2022\u2022':S.nwu=='usd'?'$'+Math.abs(Math.round(y.d)).toLocaleString('en-US'):p.toLocaleString('en-US',{maximumFractionDigits:p<100?1:0,minimumFractionDigits:p<100?1:0})+'%';
 g.setAttribute('aria-label',open?`${dn?'Down':'Up'} ${t} year to date. Switch between percent and dollars`:'Change hidden');swapText(g,`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff"/><g transform="translate(5.4 5.4) scale(.55)" fill="none" stroke="#2440d8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${dn?'M6 6 18 18M18 8v10H8':'M6 18 18 6M8 6h10v10'}"/></g></svg>${t} <span>year to date</span>`)};
/* every eye blinks when its section is shown or hidden */
const eyes=()=>Q('.fx-et').forEach(e=>{const g=e.dataset.geye,o=rvG(g),was=e.getAttribute('aria-checked');if(was==String(o))return;e.setAttribute('aria-checked',o);e.title=o?'Hide amounts':'Show amounts';e.setAttribute('aria-label',{'s-nw':'Net worth','s-sv':'Savings'}[g]+' amounts');if(was!=null){e.classList.add('fx-go');setTimeout(()=>e.classList.remove('fx-go'),430)}});
const make=()=>{R=document.createElement('div');R.className='fxr';R.innerHTML=`<div class="fx-t fx-nwt"><div class="fx-h">Net Worth${eye('s-nw')}</div><div class="fx-v"></div><button type="button" class="fx-gain" title="Switch between percent and dollars"></button><div class="fx-n"></div></div><div class="fx-t fx-sv"><div class="fx-h"><span>High Yield Savings</span>${eye('s-sv')}</div><div class="fx-bd"><div class="fx-lb"><span></span></div><div class="fx-nr"><div class="fx-v" data-gap="36"></div><button type="button" class="fx-sa" data-i="0">${svg(REF)}${svg(PEN)}</button></div><div class="fx-pn" role="group" aria-label="Which savings to show"></div></div></div><div class="fx-ph">Credit Cards</div>`;
 new ResizeObserver(()=>{if(R.isConnected&&R.clientWidth){place(true);update()}}).observe(R)};
/* rename an account, or point it at another cell, right on the tile */
const edit=()=>{const a=SVE&&L.find(x=>x.id==SVE),b=q('.fx-bd');if((a?a.id:null)===form)return;form=a?a.id:null;const o=q('.fx-fm');if(o)o.remove();b.hidden=!!a;if(!a)return;const z=(S.accts||[]).find(x=>x.id==a.id);b.insertAdjacentHTML('afterend',`<form data-f="svname" class="fx-fm"><input type="hidden" name="id" value="${esc(z.id)}"><input name="name" value="${esc(z.name)}" placeholder="Account name" required><div><input name="last4" value="${esc(z.last4||'')}" maxlength="4" placeholder="Last 4">${z.id=='hy2'?`<input name="link" value="${esc(z.link||'')}" placeholder="Summary cell, e.g. B3">`:''}</div><div><button>Save</button><button type="button" data-sve="${esc(z.id)}">Cancel</button></div></form>`)};
const update=()=>{eyes();worth();const m=menu();savings();edit();if(m)place(true)};
return A=>{const s=document.getElementById('finrow');if(!s)return;if(!R)make();L=A;s.replaceWith(R);if(!built){built=true;menu();wire()}R.offsetWidth;update()}})();
