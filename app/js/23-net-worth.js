/* The moving surface behind the Net Worth tile: flat blues with one lighter wave on the right.
   render() rebuilds the page often, so this one canvas is kept and put back each time; it never restarts.
   If the graphics card is unavailable the tile keeps its plain CSS gradient. */
const nwArt=(()=>{const SH=`precision highp float;uniform vec2 R;uniform float T;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pic(vec2 o){vec2 p=o+vec2(.035*sin(T*.21+o.y*3.),.055*sin(T*.17+o.x*2.6+1.));
 vec3 N=vec3(.110,.260,.800),B=vec3(.184,.420,1.),K=vec3(.330,.580,1.),L=vec3(.520,.730,1.);
 /* flat areas of blue with soft edges between them: no grain, no white, no shine */
 vec3 c=mix(B,N,S(.95,.15,length((p-vec2(.72+.05*sin(T*.13),.0))*vec2(1.,1.15))));
 float y0=1.05+.035*sin(T*.19)-(.60+.05*sin(T*.15+2.))*S(.42,1.05,p.x+.03*sin(T*.23))+.03*sin(p.x*5.+T*.25),u=p.y-y0;
 c=mix(c,K,S(-.09,.09,u));return mix(c,L,S(-.10,.10,u-.26-.03*sin(T*.17)));}
void main(){vec2 f=gl_FragCoord.xy,p=vec2(f.x,R.y-f.y)/R;vec3 c=pic(p);
 /* far too faint to see: only stops banding */gl_FragColor=vec4(c+(h(f)-.5)/255.,1.);}`;
let cv=null,gl=null,U={},on=false,last=0,t=6,bad=false;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const make=()=>{cv=document.createElement('canvas');cv.className='nwt-g';cv.setAttribute('aria-hidden','true');gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl){bad=true;cv=null;return}
 const pr=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,SH]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)}
 gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){bad=true;gl=cv=null;return}
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const n of['R','T'])U[n]=gl.getUniformLocation(pr,n);
 /* sleep or a driver update can drop the drawing: start a fresh canvas when that happens */
 cv.addEventListener('webglcontextlost',()=>{if(cv)cv.remove();gl=cv=null;setTimeout(nwArt,1500)},{once:true})};
const paint=()=>{const d=devicePixelRatio||1,w=Math.round(cv.clientWidth*d),hh=Math.round(cv.clientHeight*d);if(!w||!hh||!gl)return;if(cv.width!=w||cv.height!=hh){cv.width=w;cv.height=hh;gl.viewport(0,0,w,hh)}gl.uniform2f(U.R,w,hh);gl.uniform1f(U.T,t);gl.drawArrays(gl.TRIANGLES,0,3)};
/* 30 frames a second, and only while the tile can be seen */
const loop=n=>{if(!cv||!cv.isConnected){on=false;return}requestAnimationFrame(loop);if(n-last<32)return;const dt=Math.min(n-last,60);last=n;if(document.hidden||!$('#lock').hidden)return;if(!still())t+=dt/700;paint()};
return()=>{const s=document.querySelector('.nwt');if(!s||bad)return;if(!cv)make();if(!cv)return;s.prepend(cv);paint();if(!on){on=true;requestAnimationFrame(loop)}}})();
