/* Net Worth tile: a slow titanium surface behind the total, and a sliding switch between everything, investments, savings and debts.
   render() rebuilds the page often, so this one element is kept and put back in its slot each time; it never restarts.
   Everything sits in .nwx, which is snapped to whole screen pixels, and the text is the top layer. */
const nwGroups=()=>{const nm=n=>String(n||'').replace(/^individual\s+(?=\S)/i,'').replace(/\s+(?:high[- ]yield savings|hysa|savings|account)(?: account)?$/i,'')||String(n||''),A=S.accts||[],NW=netWorth(),
 few=L=>{L=L.filter(x=>x[1]>=.5).sort((a,b)=>b[1]-a[1]);const T=sumA(L,x=>x[1]);if(L.length>3)L=L.slice(0,2).concat([['Other',sumA(L.slice(2),x=>x[1])]]);let left=100;return L.length<2?[]:L.map((x,i)=>{const p=i==L.length-1?left:Math.round(x[1]/T*100);left-=p;return[x[0],p]})},
 I=(S.acl||[]).map(a=>[nm(a.name),portVal(S.hold.filter(x=>acctOf(x)==String(a.id)))]),rest=NW.inv-sumA(I,x=>x[1]),C=k=>A.filter(a=>(a.k=='debt')==k).map(a=>[nm(a.name),accBal(a)]);if(rest>=1)I.push(['Other',rest]);
 const G=[['All','Net Worth',NW.tot,[]],['Investments','Investments',NW.inv,few(I)],['Savings','Savings',NW.cash,few(C(false))]];if(NW.debt>0)G.push(['Debts','Debts',NW.debt,few(C(true))]);return G};
/* the moving surface, shared with the cards */
const nwSH=`precision highp float;uniform vec2 R,G;uniform float T,D,W,P;uniform vec3 C[6];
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
const nwTile=(()=>{let el=null,box=null,cur=0,open=false,G=[],W=1,on=false,last=0,t=8,cw=0,ch=0,px=null;const g=[1.05,.12];let P=.8;
const E='cubic-bezier(.22,1,.36,1)',still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,q=s=>el.querySelector(s),
usd0=n=>{n=Math.round(n);return (n<0?'\u2212$':'$')+Math.abs(n).toLocaleString('en-US')},
/* where the light rests for each view, and its size */
SPOT=[[1.02,.10,.84],[.92,.02,.82],[1.06,.24,.74],[1.0,.32,.70]],
PAL='262421 726d66 423f3b 5c5852 aea79c ece6dc'.split(' ').flatMap(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255));
let gl=null,U={},cv=null;
const glOn=()=>{cv=q('canvas');gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl){cv.remove();cv=null;return}
 const pr=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,nwSH]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)}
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
/* characters that change swap one after another: the old one lifts out, the new one pops up into place. Then it is plain text again */
const put=(x,z,quiet)=>{const v=q('.nwv'),old=v.dataset.s||'';if(old==x&&v.dataset.z==z)return;v.dataset.s=x;v.dataset.z=z;v.style.fontSize=z+'px';clearTimeout(put.t);if(quiet||still()||!old){v.textContent=x;return}
 let k=0,h='';for(let i=0;i<Math.max(x.length,old.length);i++){const a=old[i]||'',b=x[i]||'';h+=a==b?`<span>${b}</span>`:`<span class="nwk" style="--i:${k++}"><span class="nwu">${a}</span><span class="nwi">${b}</span></span>`}
 v.innerHTML=h;put.t=setTimeout(()=>{v.textContent=x},760+k*45)};
const title=()=>{const e=q('.nwn'),x=G[cur][1];if(e.textContent==x)return;if(still()||!e.textContent){e.textContent=x;return}e.animate([{opacity:1},{opacity:0,transform:'translateY(-6px)'}],{duration:130,easing:'ease-in'}).onfinish=()=>{e.textContent=G[cur][1];e.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:360,easing:E})}};
/* one quiet line of what is inside; it slides in the way the pill travels */
const parts=d=>{const B=q('.nwa'),L=G[cur][3],k=cur+'|'+L.map(a=>a[0]),pc=a=>open?a[1]+'%':'';el.classList.toggle('one',!L.length);if(B.dataset.k==k){[...B.lastElementChild.children].forEach((c,i)=>{const t=pc(L[i]);if(c.lastChild.textContent!=t)c.lastChild.textContent=t});return}
 B.dataset.k=k;[...B.children].forEach(o=>{if(still()||!d){o.remove();return}o.animate([{opacity:1},{opacity:0,transform:`translateX(${-8*d}px)`}],{duration:140,fill:'forwards',easing:'ease-in'}).onfinish=()=>o.remove()});
 const n=document.createElement('div');n.innerHTML=L.map(a=>`<span><i>${esc(a[0])}</i><b>${pc(a)}</b></span>`).join('');B.append(n);if(!still()&&d)[...n.children].forEach((c,i)=>c.animate([{opacity:0,transform:`translateX(${12*d}px)`},{opacity:1,transform:'none'}],{duration:460,delay:110+i*50,fill:'backwards',easing:E}))};
const show=(d,quiet)=>{const v=q('.nwv'),x=open?usd0(G[cur][2]):'$\u2022\u2022\u2022';if(open){v.setAttribute('role','text');v.setAttribute('aria-label',x)}else{v.removeAttribute('role');v.removeAttribute('aria-label')}put(x,open?size(x):52,quiet);title();parts(d||0)};
/* the switch: a solid pill that glides, quick off the mark and soft on landing. It carries a dark copy of the labels that
   moves the opposite way, so words turn dark exactly where the pill covers them */
const pill=jump=>{const x=q('.nwl').children[cur],p=q('.nwp1'),k=p.firstChild,w=q('.nwg').clientWidth,a=cur?x.offsetLeft:4,b=cur==G.length-1?w-4:x.offsetLeft+x.offsetWidth;if(jump)p.style.transition=k.style.transition='none';k.style.width=w+'px';k.style.transform=`translate3d(${-a}px,0,0)`;p.style.transform=`translate3d(${a}px,0,0)`;p.style.width=b-a+'px';if(jump){p.offsetWidth;p.style.transition=k.style.transition=''}};
const pick=i=>{if(i==cur||!G[i])return;const d=i>cur?1:-1;cur=i;W=0;[...q('.nwl').children].forEach((b,j)=>b.setAttribute('aria-pressed',i==j));pill();show(d)};
/* labels get whole-pixel widths that share the spare room evenly */
const tabs=()=>{const k=G.map(x=>x[0]).join(),L=q('.nwl');if(L.dataset.k!=k){L.dataset.k=k;if(!G[cur])cur=0;L.innerHTML=G.map((x,i)=>`<button type="button" aria-pressed="${i==cur}">${x[0]}</button>`).join('');q('.nwp1').firstChild.innerHTML=G.map(x=>`<span>${x[0]}</span>`).join('')}
 const w=q('.nwg').clientWidth;if(!w||tabs.w==w+k)return;tabs.w=w+k;const B=[...L.children];B.forEach(b=>{b.style.width='auto';b.style.flex='none'});const n=B.map(b=>Math.ceil(b.getBoundingClientRect().width)),sp=Math.max(0,w-n.reduce((a,b)=>a+b,0)),e=Math.floor(sp/n.length);B.forEach((b,i)=>{const x=(i==n.length-1?n[i]+sp-e*(n.length-1):n[i]+e)+'px';b.style.width=x;q('.nwp1').firstChild.children[i].style.width=x});pill(true)};
const lay=()=>{snap();tabs();pill(true);if(open){const s=usd0(G[cur][2]);put(s,size(s),true)}};
const make=()=>{el=document.createElement('div');el.className='nwt';el.innerHTML=`<div class="nwx"><canvas aria-hidden="true"></canvas><div class="nwt1"><div class="nwh"><span class="nwn"></span><button type="button" class="nwe" data-geye="s-nw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><mask id="nwek" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0h24v24H0z" fill="#fff" stroke="none"/><path class="nws" pathLength="1" d="M3 3L21 21" stroke="#000" stroke-width="5"/></mask><g mask="url(#nwek)"><path d="M21.544 11.045C21.848 11.4713 22 11.6845 22 12C22 12.3155 21.848 12.5287 21.544 12.955C20.1779 14.8706 16.6892 19 12 19C7.31078 19 3.8221 14.8706 2.45604 12.955C2.15201 12.5287 2 12.3155 2 12C2 11.6845 2.15201 11.4713 2.45604 11.045C3.8221 9.12944 7.31078 5 12 5C16.6892 5 20.1779 9.12944 21.544 11.045Z"/><path class="nwp" d="M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z"/></g><path class="nws" pathLength="1" d="M3 3L21 21"/></svg></button></div><div class="nwv">$\u2022\u2022\u2022</div><div class="nwa"></div></div><div class="nwg"><div class="nwp1" aria-hidden="true"><div></div></div><div class="nwl" role="group" aria-label="What to show"></div></div></div>`;box=el.firstChild;
 const L=q('.nwl');L.onclick=e=>{const x=e.target.closest('button');if(x)pick([...L.children].indexOf(x))};L.onpointermove=e=>{if(e.buttons&1){const B=[...L.children],i=B.findIndex(x=>e.clientX<x.getBoundingClientRect().right);pick(i<0?B.length-1:i)}};
 L.onkeydown=e=>{const d=e.key=='ArrowRight'?1:e.key=='ArrowLeft'?-1:0;if(d){e.preventDefault();pick((cur+d+G.length)%G.length);L.children[cur].focus()}};
 el.onpointermove=e=>{const r=el.getBoundingClientRect();px=[(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5]};el.onpointerleave=()=>px=null;
 new ResizeObserver(()=>{if(el.isConnected&&el.clientWidth)lay()}).observe(el);window.addEventListener('resize',()=>{if(el.isConnected)lay()})};
/* called after every render: put the tile back and bring its numbers up to date */
return ()=>{const s=document.getElementById('nwslot');if(!s)return;const first=!el;if(first)make();G=nwGroups();s.replaceWith(el);snap();tabs();if(first)glOn();el.offsetWidth;const o=rvG('s-nw'),e=q('.nwe');if(o&&!open)W=0;open=o;e.setAttribute('aria-pressed',o);e.title=(o?'Hide':'Show')+' amounts';e.setAttribute('aria-label',e.title);show();if(!on){on=true;last=0;requestAnimationFrame(loop)}}})();
