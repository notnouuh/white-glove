/* Net Worth tile: a slow titanium light behind the total, and a switch between everything, investments, savings and debts.
   render() rebuilds the page often, so this one element is kept and put back in its slot each time; it never restarts. */
const nwGroups=()=>{const nm=n=>String(n||'').replace(/\s+(?:high[- ]yield savings|hysa|savings|account)(?: account)?$/i,'')||String(n||''),A=S.accts||[],H=S.hold,few=L=>{L=L.filter(x=>Math.round(x[1])).sort((a,b)=>b[1]-a[1]);return L.length>3?L.slice(0,2).concat([['Other',sumA(L.slice(2),x=>x[1])]]):L},
 I=(S.acl||[]).map(a=>[nm(a.name),portVal(H.filter(x=>acctOf(x)==String(a.id)))]),NW=netWorth(),rest=NW.inv-sumA(I,x=>x[1]);if(Math.abs(rest)>=1)I.push(['Other',rest]);
 const G=[['All','Net Worth',NW.tot,[]],['Investments','Investments',NW.inv,few(I)],['Savings','Savings',NW.cash,few(A.filter(a=>a.k!='debt').map(a=>[nm(a.name),accBal(a)]))]];
 if(NW.debt>0)G.push(['Debts','Debts',NW.debt,few(A.filter(a=>a.k=='debt').map(a=>[nm(a.name),accBal(a)]))]);return G};
const nwTile=(()=>{let el=null,cur=0,open=false,G=[],was=[],pkey='',W=1,on=false,last=0,t=2,px=null;const g=[1.3,.1];let P=.3;
const E='cubic-bezier(.22,.9,.24,1)',still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,q=s=>el.querySelector(s),
usd0=n=>{n=Math.round(n);return (n<0?'\u2212$':'$')+Math.abs(n).toLocaleString('en-US')},
/* where the light rests for each view, and its size */
SPOT=[[1.0,.10,.86],[.84,.05,.80],[1.05,.22,.66],[.98,.30,.62]],
PAL='24221f 6a6660 474440 5e5a54 c2bbb0 faf7f2'.split(' ').flatMap(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)),
SP='linear('+Array.from({length:41},(_,i)=>{const x=i/40*8;return i==40?1:(1-Math.exp(-1.05*x)*(Math.cos(1.15*x)+.913*Math.sin(1.15*x))).toFixed(4)}).join(',')+')';
const SH=`precision highp float;uniform vec2 R,G;uniform float T,D,W,P;uniform vec3 C[6];
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pic(vec2 o){vec2 p=o;p.x+=.04*sin(T*.45+p.y*4.);p.y+=.05*sin(T*.55+p.x*3.5);
 vec3 c=mix(C[1],C[2],S(.2,.9,p.x));
 c=mix(c,C[3],S(.45,-.1,length((p-vec2(-.02,.95))*vec2(1.,.8)))*.8);
 c=mix(c,C[0],S(.46,.08,length((p-vec2(.24+.12*sin(T*.24+.8),.16+.14*sin(T*.31)))*vec2(1.,.62))));
 vec2 q=p-G-vec2(0.,.05*sin(T*.5));float r=length(q*vec2(1.,1.35+.3*sin(T*.35)))/P;
 c=mix(c,C[4],S(.62,.22,r));return mix(c,C[5],S(.42,.02,r));}
void main(){vec2 f=gl_FragCoord.xy;vec2 p=vec2(f.x,R.y-f.y)/R;vec3 c=vec3(0);
 for(int i=0;i<16;i++){float k=float(i),r=sqrt((k+.5)/16.)*.085,a=k*2.39996;c+=pic(p+r*vec2(cos(a)*R.y/R.x,sin(a)));}c/=16.;
 float d=length((p-vec2(.28,.16))*vec2(R.x/R.y,1.));
 c+=C[4]*.3*exp(-pow((d-W*2.6)/.28,2.))*(1.-W)*S(0.,.06,W);
 vec2 q=floor(f/D);float n=h(q)+h(q+71.7)-1.;c+=n*mix(.09,.05,dot(c,vec3(.3,.6,.1)));gl_FragColor=vec4(c,1.);}`;
let gl=null,U={},cv=null;
const glOn=()=>{cv=q('canvas');gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl){cv.remove();cv=null;return}
 const pr=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SH]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)}
 gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){cv.remove();gl=cv=null;return}gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const n of['R','G','T','D','W','P','C'])U[n]=gl.getUniformLocation(pr,n);gl.uniform3fv(U.C,PAL);
 /* the graphics card can drop a page's drawing (sleep, driver update): start a fresh canvas when that happens */
 cv.addEventListener('webglcontextlost',()=>{if(!cv)return;const n=document.createElement('canvas');n.setAttribute('aria-hidden','true');cv.replaceWith(n);gl=cv=null;setTimeout(()=>{if(el&&!cv)glOn()},1500)},{once:true})};
const paint=()=>{const d=Math.min(devicePixelRatio||1,2),w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d);if(!w||!h)return;if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}gl.uniform2f(U.R,w,h);gl.uniform2f(U.G,g[0],g[1]);gl.uniform1f(U.T,t);gl.uniform1f(U.D,Math.max(1,d*.75));gl.uniform1f(U.W,W);gl.uniform1f(U.P,P);gl.drawArrays(gl.TRIANGLES,0,3)};
const loop=n=>{if(!el||!el.isConnected){on=false;return}requestAnimationFrame(loop);if(n-last<30)return;const dt=Math.min(n-last,60);last=n;if(!cv||document.hidden||!$('#lock').hidden)return;t+=dt/650;const s=SPOT[cur]||SPOT[0],k=still()?1:.075;
 g[0]+=(s[0]+.13*Math.sin(t*.26)+.05*Math.sin(t*.43+1)+(px?px[0]*.12:0)-g[0])*k;g[1]+=(s[1]+.13*Math.sin(t*.33+2)+.04*Math.sin(t*.57)+(px?px[1]*.2:0)-g[1])*k;P+=(s[2]*(1+.13*Math.sin(t*.29+.5))-P)*(still()?1:.06);if(W<1)W=still()?1:Math.min(1,W+dt/1500);paint()};
/* each digit is a drum that turns to its number, last digit first */
const roll=n=>{const s=usd0(n),v=q('.nwv'),k=s.replace(/\d/g,'0'),D=[...s.match(/\d/g)];if(v.dataset.k!=k){v.dataset.k=k;const p=was.slice();while(p.length<D.length)p.unshift(0);const from=p.slice(p.length-D.length);let j=0;v.innerHTML='<span class="nwo" aria-hidden="true">'+[...s].map(c=>/\d/.test(c)?`<i style="transform:translateY(${-48*from[j++]}px)">${'0123456789'.split('').map(d=>`<b>${d}</b>`).join('')}</i>`:`<span>${c}</span>`).join('')+'</span>';v.offsetWidth}
 v.setAttribute('role','text');v.setAttribute('aria-label',s);const I=v.querySelectorAll('i');I.forEach((e,j)=>{e.style.transitionDelay=(I.length-1-j)*30+'ms';e.style.transform=`translateY(${-48*D[j]}px)`});was=D.map(Number)};
/* the number is larger when nothing sits under it, and never wider than the tile */
const fit=()=>{const v=q('.nwv'),big=!G[cur][3].length,w=v.scrollWidth||1,m=(el.clientWidth-30)/w,k=Math.min(big?1.3:1,m);v.style.transform=big?`translateY(15px) scale(${k.toFixed(3)})`:k<1?`scale(${k.toFixed(3)})`:'none'};
/* old accounts leave the way the pill travels, new ones follow it in one after another */
const parts=d=>{const B=q('.nwa'),L=G[cur][3],key=cur+'|'+L.map(a=>a[0]),amt=a=>open?usd0(a[1]):'$\u2022\u2022\u2022';if(key==pkey&&!d&&B.lastElementChild){[...B.lastElementChild.children].forEach((c,i)=>{c.lastChild.textContent=amt(L[i])});return}pkey=key;
 [...B.children].forEach(o=>{if(o.dataset.x)return;o.dataset.x=1;if(still()||!d){o.remove();return}[...o.children].forEach((c,i)=>c.animate([{opacity:1},{opacity:0,filter:'blur(5px)',transform:`translateX(${-22*Math.sign(d)}px)`}],{duration:170,delay:i*20,fill:'forwards',easing:'ease-in'}));setTimeout(()=>o.remove(),260)});
 const n=document.createElement('div');n.style.gridTemplateColumns=`repeat(${Math.min(3,Math.max(2,L.length))},minmax(0,1fr))`;n.innerHTML=L.map(a=>`<span title="${esc(a[0])}">${esc(a[0])}<b>${amt(a)}</b></span>`).join('');B.append(n);if(!still())[...n.children].forEach((c,i)=>c.animate([{opacity:0,filter:'blur(6px)',transform:d?`translateX(${30*Math.sign(d)}px)`:'translateY(12px)'},{opacity:1,filter:'none',transform:'none'}],{duration:620,delay:(d?110:60)+i*65,fill:'backwards',easing:E}))};
const title=()=>{const e=q('.nwn'),x=G[cur][1];if(e.textContent==x)return;if(still()||!e.textContent){e.textContent=x;return}e.animate([{opacity:1},{opacity:0,filter:'blur(4px)',transform:'translateY(-6px)'}],{duration:110}).onfinish=()=>{e.textContent=G[cur][1];e.animate([{opacity:0,filter:'blur(4px)',transform:'translateY(7px)'},{opacity:1,filter:'none',transform:'none'}],{duration:320,easing:E})}};
const show=d=>{const v=q('.nwv');if(open)roll(G[cur][2]);else if(v.textContent!='$\u2022\u2022\u2022'){v.removeAttribute('role');v.removeAttribute('aria-label');delete v.dataset.k;was=[];v.textContent='$\u2022\u2022\u2022'}title();parts(d||0);fit()};
/* the switch: the front edge of the pill leaves first and the back edge catches up */
const pill=()=>{const b=q('.nwg'),p=b.firstChild,x=b.children[cur+1];p.style.left=Math.max(3,x.offsetLeft)+'px';p.style.right=Math.max(3,b.clientWidth-x.offsetLeft-x.offsetWidth)+'px'};
const pick=i=>{if(i==cur||!G[i])return;const d=i-cur,p=q('.nwg').firstChild;p.style.setProperty('--l',d>0?'.85s':'.5s');p.style.setProperty('--r',d>0?'.5s':'.85s');cur=i;W=0;[...q('.nwg').children].slice(1).forEach((b,j)=>b.setAttribute('aria-pressed',i==j));pill();show(d)};
const tabs=()=>{const b=q('.nwg'),k=G.map(x=>x[0]).join();if(b.dataset.k==k)return;b.dataset.k=k;if(!G[cur])cur=0;b.innerHTML='<i></i>'+G.map((x,i)=>`<button type="button" aria-pressed="${i==cur}">${x[0]}</button>`).join('')};
const make=()=>{el=document.createElement('div');el.className='card nwt';el.style.setProperty('--sp',SP);el.innerHTML=`<canvas aria-hidden="true"></canvas><div class="nwh"><span class="nwn"></span><button type="button" class="nwe" data-geye="s-nw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><mask id="nwek" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0h24v24H0z" fill="#fff" stroke="none"/><path class="nws" pathLength="1" d="M3 3L21 21" stroke="#000" stroke-width="5"/></mask><g mask="url(#nwek)"><path d="M21.544 11.045C21.848 11.4713 22 11.6845 22 12C22 12.3155 21.848 12.5287 21.544 12.955C20.1779 14.8706 16.6892 19 12 19C7.31078 19 3.8221 14.8706 2.45604 12.955C2.15201 12.5287 2 12.3155 2 12C2 11.6845 2.15201 11.4713 2.45604 11.045C3.8221 9.12944 7.31078 5 12 5C16.6892 5 20.1779 9.12944 21.544 11.045Z"/><path class="nwp" d="M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z"/></g><path class="nws" pathLength="1" d="M3 3L21 21"/></svg></button></div><div class="nwv">$\u2022\u2022\u2022</div><div class="nwa"></div><div class="nwg" role="group" aria-label="What to show"></div>`;
 const b=q('.nwg');b.onclick=e=>{const x=e.target.closest('button');if(x)pick([...b.children].indexOf(x)-1)};b.onpointermove=e=>{if(e.buttons&1){const L=[...b.children].slice(1),i=L.findIndex(x=>e.clientX<x.getBoundingClientRect().right);pick(i<0?L.length-1:i)}};
 b.onkeydown=e=>{const d=e.key=='ArrowRight'?1:e.key=='ArrowLeft'?-1:0;if(d){e.preventDefault();pick((cur+d+G.length)%G.length);b.children[cur+1].focus()}};
 el.onpointermove=e=>{const r=el.getBoundingClientRect();px=[(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5]};el.onpointerleave=()=>px=null;
 new ResizeObserver(()=>{if(el.isConnected&&el.clientWidth){const p=b.firstChild;p.style.transition='none';pill();fit();p.offsetWidth;p.style.transition=''}}).observe(el)};
/* called after every render: put the tile back and bring its numbers up to date */
return ()=>{const s=document.getElementById('nwslot');if(!s)return;const first=!el;if(first)make();G=nwGroups();s.replaceWith(el);tabs();if(first)glOn();pill();el.offsetWidth;const o=rvG('s-nw'),e=q('.nwe');if(o&&!open)W=0;open=o;e.setAttribute('aria-pressed',o);e.title=(o?'Hide':'Show')+' amounts';e.setAttribute('aria-label',e.title);show();if(!on){on=true;last=0;requestAnimationFrame(loop)}}})();
