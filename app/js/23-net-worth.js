/* Net Worth tile: a slow titanium surface behind the total, and a gooey switch between everything, investments, savings and debts.
   render() rebuilds the page often, so this one element is kept and put back in its slot each time; it never restarts.
   Everything sits in .nwx, which is snapped to whole screen pixels, and the text is the top layer. */
const nwGroups=()=>{const nm=n=>String(n||'').replace(/^individual\s+(?=\S)/i,'').replace(/\s+(?:high[- ]yield savings|hysa|savings|account)(?: account)?$/i,'')||String(n||''),A=S.accts||[],NW=netWorth(),
 few=L=>{L=L.filter(x=>x[1]>=.5).sort((a,b)=>b[1]-a[1]);const T=sumA(L,x=>x[1]);if(L.length>3)L=L.slice(0,2).concat([['Other',sumA(L.slice(2),x=>x[1])]]);let left=100;return L.length<2?[]:L.map((x,i)=>{const p=i==L.length-1?left:Math.round(x[1]/T*100);left-=p;return[x[0],p]})},
 I=(S.acl||[]).map(a=>[nm(a.name),portVal(S.hold.filter(x=>acctOf(x)==String(a.id)))]),rest=NW.inv-sumA(I,x=>x[1]),C=k=>A.filter(a=>(a.k=='debt')==k).map(a=>[nm(a.name),accBal(a)]);if(rest>=1)I.push(['Other',rest]);
 const G=[['All','Net Worth',NW.tot,[]],['Investments','Investments',NW.inv,few(I)],['Savings','Savings',NW.cash,few(C(false))]];if(NW.debt>0)G.push(['Debts','Debts',NW.debt,few(C(true))]);return G};
const nwTile=(()=>{let el=null,box=null,cur=0,open=false,G=[],was=[],W=1,on=false,last=0,t=8,cw=0,ch=0,px=null;const g=[1.05,.12];let P=.8;
const E='cubic-bezier(.3,.7,.2,1)',H=64,BH=32,still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,q=s=>el.querySelector(s),
usd0=n=>{n=Math.round(n);return (n<0?'\u2212$':'$')+Math.abs(n).toLocaleString('en-US')},
/* where the light rests for each view, and its size */
SPOT=[[1.02,.10,.84],[.92,.02,.82],[1.06,.24,.74],[1.0,.32,.70]],
PAL='262421 726d66 423f3b 5c5852 aea79c ece6dc'.split(' ').flatMap(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255));
const SH=`precision highp float;uniform vec2 R,G;uniform float T,D,W,P;uniform vec3 C[6];
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
/* the whole surface is bent by the same slow current, so light, shade and body all travel together */
vec2 flow(vec2 p){p+=vec2(.11*sin(T*.21+p.y*2.7)+.05*sin(T*.13+p.x*3.1),.15*sin(T*.17+p.x*2.9+1.)+.06*sin(T*.11+p.y*3.7));p+=vec2(.05*sin(T*.19+p.y*5.1+2.),.07*sin(T*.15+p.x*4.7));return p;}
vec3 pic(vec2 o){vec2 p=flow(o);
 vec3 c=mix(C[2],C[1],.5+.5*sin(p.x*3.4-p.y*2.6+T*.16));
 c=mix(c,C[3],.5*S(.55,.0,length((p-vec2(.05,1.))*vec2(1.,.8))));
 c=mix(c,C[0],S(.62,.06,length((p-vec2(.24,.30))*vec2(1.,.72))));
 c=mix(c,C[0],.55*S(.42,.0,length((p-vec2(.86,1.02))*vec2(.9,.9))));
 vec2 q=mix(o,p,.55)-G;float r=length(q*vec2(1.,1.35))/P;
 c=mix(c,C[4],S(.64,.20,r));return mix(c,C[5],S(.42,.0,r)*.92);}
void main(){vec2 f=gl_FragCoord.xy;vec2 p=vec2(f.x,R.y-f.y)/R;vec3 c=vec3(0);
 for(int i=0;i<16;i++){float k=float(i),r=sqrt((k+.5)/16.)*.085,a=k*2.39996;c+=pic(p+r*vec2(cos(a)*R.y/R.x,sin(a)));}c/=16.;
 float d=length((p-vec2(.28,.16))*vec2(R.x/R.y,1.));c+=C[4]*.10*exp(-pow((d-W*2.6)/.45,2.))*(1.-W)*S(0.,.12,W);
 vec2 q=floor(f/D);float n=h(q)+h(q+71.7)-1.;c+=n*mix(.055,.035,dot(c,vec3(.3,.6,.1)));gl_FragColor=vec4(c,1.);}`;
let gl=null,U={},cv=null;
const glOn=()=>{cv=q('canvas');gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl){cv.remove();cv=null;return}
 const pr=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SH]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)}
 gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){cv.remove();gl=cv=null;return}gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const n of['R','G','T','D','W','P','C'])U[n]=gl.getUniformLocation(pr,n);gl.uniform3fv(U.C,PAL);
 /* the graphics card can drop a page's drawing (sleep, driver update): start a fresh canvas when that happens */
 cv.addEventListener('webglcontextlost',()=>{if(!cv)return;const n=document.createElement('canvas');n.setAttribute('aria-hidden','true');cv.replaceWith(n);gl=cv=null;setTimeout(()=>{if(el&&!cv)glOn()},1500)},{once:true})};
const paint=()=>{if(!cw||!ch)return;const d=devicePixelRatio||1;if(cv.width!=cw||cv.height!=ch){cv.width=cw;cv.height=ch;gl.viewport(0,0,cw,ch)}gl.uniform2f(U.R,cw,ch);gl.uniform2f(U.G,g[0],g[1]);gl.uniform1f(U.T,t);gl.uniform1f(U.D,Math.max(1,Math.round(d*.75)));gl.uniform1f(U.W,W);gl.uniform1f(U.P,P);gl.drawArrays(gl.TRIANGLES,0,3)};
/* one drawn pixel per screen pixel: the tile's inside starts and ends exactly on the screen's grid */
const snap=()=>{const d=devicePixelRatio||1,r=el.getBoundingClientRect();if(!r.width)return;const x=Math.round(r.left*d),y=Math.round(r.top*d),w=Math.round(r.right*d)-x,h=Math.round(r.bottom*d)-y,m=$('#main'),o=m?Math.round(m.scrollTop*d)/d-m.scrollTop:0;
 box.style.left=x/d-r.left+'px';box.style.top=(o?0:y/d-r.top)+'px';box.style.width=w/d+'px';box.style.height=h/d+'px';cw=w;ch=h};
const loop=n=>{if(!el||!el.isConnected){on=false;return}requestAnimationFrame(loop);if(n-last<30)return;const dt=Math.min(n-last,60);last=n;if(!cv||document.hidden||!$('#lock').hidden)return;t+=dt/900;const s=SPOT[cur]||SPOT[0],k=still()?1:.022;
 g[0]+=(s[0]+.05*Math.sin(t*.19)+(px?px[0]*.05:0)-g[0])*k;g[1]+=(s[1]+.05*Math.sin(t*.23+2)+(px?px[1]*.08:0)-g[1])*k;P+=(s[2]*(1+.05*Math.sin(t*.17))-P)*k;if(W<1)W=still()?1:Math.min(1,W+dt/2600);paint()};
/* the number is set at its true size (never scaled), as large as fits */
const size=s=>{const w=box.clientWidth-32;let z=52;const c=size.c||(size.c=document.createElement('canvas').getContext('2d')),ff=getComputedStyle(q('.nwv')).fontFamily;for(;z>24;z-=2){c.font=`400 ${z}px ${ff}`;if(c.measureText(s).width*1.01<=w)break}return z};
/* each digit is a drum that turns to its number, last digit first */
const roll=n=>{const s=usd0(n),v=q('.nwv'),z=size(s),k=s.replace(/\d/g,'0')+z,D=[...s.match(/\d/g)];if(v.getAttribute('aria-label')==s&&v.dataset.k==k)return;if(v.dataset.k!=k){v.dataset.k=k;v.style.fontSize=z+'px';const p=was.slice();while(p.length<D.length)p.unshift(0);const from=p.slice(p.length-D.length);let j=0;v.innerHTML='<span class="nwo" aria-hidden="true">'+[...s].map(c=>/\d/.test(c)?`<i style="transform:translateY(${-H*from[j++]}px)">${'0123456789'.split('').map(d=>`<b>${d}</b>`).join('')}</i>`:`<span>${c}</span>`).join('')+'</span>';v.offsetWidth}
 v.setAttribute('role','text');v.setAttribute('aria-label',s);v.classList.add('go');clearTimeout(roll.t);const I=v.querySelectorAll('i');roll.t=setTimeout(()=>v.classList.remove('go'),1500+I.length*55);I.forEach((e,j)=>{e.style.transitionDelay=(I.length-1-j)*55+'ms';e.style.transform=`translateY(${-H*D[j]}px)`});was=D.map(Number)};
const title=()=>{const e=q('.nwn'),x=G[cur][1];if(e.textContent==x)return;if(still()||!e.textContent){e.textContent=x;return}e.animate([{opacity:1},{opacity:0,transform:'translateY(-6px)'}],{duration:220,easing:'ease-in'}).onfinish=()=>{e.textContent=G[cur][1];e.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:620,easing:E})}};
/* one quiet line of what is inside; it slides in the way the goo travels */
const parts=d=>{const B=q('.nwa'),L=G[cur][3],k=cur+'|'+L.map(a=>a[0]),pc=a=>open?a[1]+'%':'\u2022\u2022\u2022%';el.classList.toggle('one',!L.length);if(B.dataset.k==k){[...B.lastElementChild.children].forEach((c,i)=>{const t=pc(L[i]);if(c.lastChild.textContent!=t)c.lastChild.textContent=t});return}
 B.dataset.k=k;[...B.children].forEach(o=>{if(still()||!d){o.remove();return}o.animate([{opacity:1},{opacity:0,transform:`translateX(${-14*d}px)`}],{duration:240,fill:'forwards',easing:'ease-in'}).onfinish=()=>o.remove()});
 const n=document.createElement('div');n.innerHTML=L.map(a=>`<span><i>${esc(a[0])}</i><b>${pc(a)}</b></span>`).join('');B.append(n);if(!still()&&d)[...n.children].forEach((c,i)=>c.animate([{opacity:0,transform:`translateX(${24*d}px)`},{opacity:1,transform:'none'}],{duration:900,delay:260+i*90,fill:'backwards',easing:E}))};
const show=d=>{const v=q('.nwv'),m='$\u2022\u2022\u2022';if(open)roll(G[cur][2]);else if(v.textContent!=m){clearTimeout(roll.t);v.classList.remove('go');v.removeAttribute('role');v.removeAttribute('aria-label');delete v.dataset.k;was=[];v.style.fontSize='';v.textContent=m}title();parts(d||0)};
/* the goo: a front end that leaves first and a back end that is pulled after it. While they are apart the middle
   thins like something sticky; at rest it is an exact pill. The dark words are cut to the same outline. */
const goo={a:3,b:60,va:0,vb:0,A:3,B:60,run:false,d:1};
const outline=()=>{const T=4,R=(BH-8)/2,m=BH/2,a=goo.a,b=goo.b,rest=Math.max(goo.B-goo.A,1),s=Math.min(1,Math.max(0,(b-a-rest)/72)),c=Math.min(1,Math.max(0,(rest-(b-a))/60)),f=n=>n.toFixed(2);
 const back=R*(1-.42*s),front=R*(1-.06*s),rl=Math.min(goo.d>0?back:front,(b-a)/2),rr=Math.min(goo.d>0?front:back,(b-a)/2),w=Math.min(rl,rr)*(1-.70*s),x0=a+rl,x1=b-rr,mid=goo.d>0?x0+(x1-x0)*.38:x0+(x1-x0)*.62,bul=c*1.5;
 if(!goo.run)return `M${a+R} ${T}H${b-R}A${R} ${R} 0 0 1 ${b-R} ${T+2*R}H${a+R}A${R} ${R} 0 0 1 ${a+R} ${T}Z`;
 const p=(mid-x0)*.5,z=(x1-mid)*.5,H1=w+bul;return `M${f(x0)} ${f(m-rl)}C${f(x0+p)} ${f(m-rl)} ${f(mid-p)} ${f(m-H1)} ${f(mid)} ${f(m-H1)}C${f(mid+z)} ${f(m-H1)} ${f(x1-z)} ${f(m-rr)} ${f(x1)} ${f(m-rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(x1)} ${f(m+rr)}C${f(x1-z)} ${f(m+rr)} ${f(mid+z)} ${f(m+H1)} ${f(mid)} ${f(m+H1)}C${f(mid-p)} ${f(m+H1)} ${f(x0+p)} ${f(m+rl)} ${f(x0)} ${f(m+rl)}A${f(rl)} ${f(rl)} 0 0 1 ${f(x0)} ${f(m-rl)}Z`};
const draw=()=>{const p=outline();q('.nwb1 path').setAttribute('d',p);q('.nwd').style.clipPath=`path('${p}')`};
const ends=()=>{const x=q('.nwl').children[cur];goo.A=cur?x.offsetLeft:4;goo.B=cur==G.length-1?q('.nwg').clientWidth-4:x.offsetLeft+x.offsetWidth};
const tick=n=>{if(!goo.run)return;if(!el.isConnected){goo.run=false;goo.a=goo.A;goo.b=goo.B;return}let dt=Math.min(.05,(n-(goo.n||n))/1000);goo.n=n;const w=q('.nwg').clientWidth-3;for(;dt>0;dt-=.004){const h=Math.min(.004,dt),fr=[52,10.6],bk=[19,6.6],[ka,ca]=goo.d>0?bk:fr,[kb,cb]=goo.d>0?fr:bk;goo.va+=(ka*(goo.A-goo.a)-ca*goo.va)*h;goo.vb+=(kb*(goo.B-goo.b)-cb*goo.vb)*h;goo.a=Math.max(3,goo.a+goo.va*h);goo.b=Math.min(w,goo.b+goo.vb*h);if(goo.b-goo.a<26)goo.b=goo.a+26}
 if(Math.abs(goo.A-goo.a)+Math.abs(goo.B-goo.b)<.25&&Math.abs(goo.va)+Math.abs(goo.vb)<2){goo.run=false;goo.a=goo.A;goo.b=goo.B;goo.va=goo.vb=0}draw();if(goo.run)requestAnimationFrame(tick)};
const rest=()=>{ends();goo.run=false;goo.a=goo.A;goo.b=goo.B;goo.va=goo.vb=0;draw()};
const pick=i=>{if(i==cur||!G[i])return;goo.d=i>cur?1:-1;cur=i;W=0;[...q('.nwl').children].forEach((b,j)=>b.setAttribute('aria-pressed',i==j));ends();if(still())rest();else if(!goo.run){goo.run=true;goo.n=0;requestAnimationFrame(tick)}show(goo.d)};
/* labels get whole-pixel widths that share the spare room evenly */
const tabs=()=>{const k=G.map(x=>x[0]).join(),L=q('.nwl'),D=q('.nwd');if(L.dataset.k!=k){L.dataset.k=k;if(!G[cur])cur=0;L.innerHTML=G.map((x,i)=>`<button type="button" aria-pressed="${i==cur}">${x[0]}</button>`).join('');D.innerHTML=G.map(x=>`<span>${x[0]}</span>`).join('')}
 const w=q('.nwg').clientWidth;if(!w||tabs.w==w+k)return;tabs.w=w+k;const B=[...L.children];B.forEach(b=>{b.style.width='auto';b.style.flex='none'});const n=B.map(b=>Math.ceil(b.getBoundingClientRect().width)),sp=Math.max(0,w-n.reduce((a,b)=>a+b,0)),e=Math.floor(sp/n.length);B.forEach((b,i)=>{const x=(i==n.length-1?n[i]+sp-e*(n.length-1):n[i]+e)+'px';b.style.width=x;D.children[i].style.width=x});rest()};
const lay=()=>{snap();tabs();if(!goo.run)rest();if(open){const s=usd0(G[cur][2]);if(q('.nwv').dataset.k!=s.replace(/\d/g,'0')+size(s))roll(G[cur][2])}};
const make=()=>{el=document.createElement('div');el.className='nwt';el.innerHTML=`<div class="nwx"><canvas aria-hidden="true"></canvas><div class="nwt1"><div class="nwh"><span class="nwn"></span><button type="button" class="nwe" data-geye="s-nw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><mask id="nwek" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0h24v24H0z" fill="#fff" stroke="none"/><path class="nws" pathLength="1" d="M3 3L21 21" stroke="#000" stroke-width="5"/></mask><g mask="url(#nwek)"><path d="M21.544 11.045C21.848 11.4713 22 11.6845 22 12C22 12.3155 21.848 12.5287 21.544 12.955C20.1779 14.8706 16.6892 19 12 19C7.31078 19 3.8221 14.8706 2.45604 12.955C2.15201 12.5287 2 12.3155 2 12C2 11.6845 2.15201 11.4713 2.45604 11.045C3.8221 9.12944 7.31078 5 12 5C16.6892 5 20.1779 9.12944 21.544 11.045Z"/><path class="nwp" d="M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z"/></g><path class="nws" pathLength="1" d="M3 3L21 21"/></svg></button></div><div class="nwv">$\u2022\u2022\u2022</div><div class="nwa"></div></div><div class="nwg"><svg class="nwb1" aria-hidden="true"><path/></svg><div class="nwl" role="group" aria-label="What to show"></div><div class="nwd" aria-hidden="true"></div></div></div>`;box=el.firstChild;
 const L=q('.nwl');L.onclick=e=>{const x=e.target.closest('button');if(x)pick([...L.children].indexOf(x))};L.onpointermove=e=>{if(e.buttons&1){const B=[...L.children],i=B.findIndex(x=>e.clientX<x.getBoundingClientRect().right);pick(i<0?B.length-1:i)}};
 L.onkeydown=e=>{const d=e.key=='ArrowRight'?1:e.key=='ArrowLeft'?-1:0;if(d){e.preventDefault();pick((cur+d+G.length)%G.length);L.children[cur].focus()}};
 el.onpointermove=e=>{const r=el.getBoundingClientRect();px=[(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5]};el.onpointerleave=()=>px=null;
 new ResizeObserver(()=>{if(el.isConnected&&el.clientWidth)lay()}).observe(el);window.addEventListener('resize',()=>{if(el.isConnected)lay()})};
/* called after every render: put the tile back and bring its numbers up to date */
return ()=>{const s=document.getElementById('nwslot');if(!s)return;const first=!el;if(first)make();G=nwGroups();s.replaceWith(el);snap();tabs();if(first)glOn();el.offsetWidth;const o=rvG('s-nw'),e=q('.nwe');if(o&&!open)W=0;open=o;e.setAttribute('aria-pressed',o);e.title=(o?'Hide':'Show')+' amounts';e.setAttribute('aria-label',e.title);show();if(!on){on=true;last=0;requestAnimationFrame(loop)}}})();
