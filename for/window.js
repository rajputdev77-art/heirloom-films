// A frosted window at night. The name writes itself in the mist, snow falls behind it, and the reader wipes the glass clear.
(() => {
const cv = document.getElementById('glass'), gl = cv.getContext('webgl2', {antialias:false, preserveDrawingBuffer:!!window.CAPTURE, powerPreference:'low-power'});
const NAME = cv.dataset.name, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!gl) { document.body.classList.add('nogl'); return; }
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0,1); }`;
const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n+17.1)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;
// ice pattern, drawn once: r = ice crystals (thick at the edges), g = fine mist grain, b = droplets
const FROST = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float asp; ${NOISE}
float fern(vec2 p){ float s=0.; for(int i=0;i<4;i++){ float fi=float(i); vec2 q=p*(3.+fi*2.6)+fi*7.3; q+=1.1*vec2(fbm(q*.6),fbm(q*.6+9.)); vec2 c=floor(q); float m=9.,ang=0.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y); vec2 r=g+h2(c+g)-fract(q); float d=dot(r,r); if(d<m){ m=d; ang=atan(r.y,r.x)+h1(c+g)*6.28; } }
  float r=sqrt(m); float spk=pow(abs(cos(ang*3.)),26.*r+3.); float barb=pow(abs(sin(r*34.+abs(sin(ang*3.))*9.)),3.); s+=(spk*(.55+.45*barb)*smoothstep(.95,.05,r))/(1.+fi*.5); } return s; }
void main(){ vec2 p=vec2(uv.x*asp,uv.y); vec2 e=min(uv,1.-uv)*vec2(asp,1.); float ed=min(e.x,e.y); float edge=smoothstep(.34,.0,ed+.2*(fbm(p*3.)-.5));
  float ice=fern(p*1.7)*edge*(.35+.9*smoothstep(.35,.7,fbm(p*2.3+3.)))*1.05+edge*edge*(.35+.5*fbm(p*9.)); float grain=.55+.45*fbm(p*7.)+.12*(h1(floor(p*620.))-.5);
  float dr=0.; for(int k=0;k<3;k++){ float fk=float(k); vec2 q=mat2(.8,.6,-.6,.8)*p*(38.+fk*33.)+fk*5.7+.9*vec2(fbm(p*5.+fk),fbm(p*5.+fk+4.)); vec2 c=floor(q); vec2 r=fract(q)-.5-.7*(h2(c+fk)-.5); dr=max(dr,smoothstep(.17*h1(c+3.)+.02,.0,length(r))*step(.8,h1(c+8.))); } o=vec4(clamp(ice,0.,1.),grain,dr,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D plate,soft,depth,frost,mask; uniform vec2 res,tilt,fit,lamp; uniform float focx; uniform float t,breath; ${NOISE}
vec2 cover(vec2 u){ return (u-.5)*fit*.94+vec2(.5)+vec2(focx,0.); }
float dep(vec2 u){ return texture(depth,u).r; }
float snow(vec2 u,float asp,float d,out float lit){ float s=0.; lit=0.; for(int i=0;i<7;i++){ float k=float(i), z=mix(1.6,16.,pow(k/6.,1.3)); if(2./z<d-.012) continue;
   float sc=z*1.25; vec2 q=vec2(u.x*asp,u.y)*sc+tilt*3./z*vec2(sc*.35); q.y+=t*(.62+.12*k*.3)*1.25; q.x+=.35*sin(t*.35+k*2.1)+t*.14; q+=k*13.7; vec2 c=floor(q);
   vec2 rnd=h2(c+k*31.); vec2 pos=.5+.36*vec2(sin(t*(.5+rnd.x)+rnd.y*6.28),0.)+(rnd-.5)*.5*vec2(.3,1.); float r=length(fract(q)-pos);
   float foc=abs(z-3.2)/3.2; float rad=mix(.044,.085,clamp(foc,0.,1.)*step(z,3.2))*(.6+.8*rnd.y); float a=smoothstep(rad,rad*mix(.25,.75,step(z,2.4)),r)*step(.18,rnd.x)*mix(1.,.34,step(z,2.4)); s+=a*(1.-s)*mix(1.,.55,k/6.); } return s; }
void main(){ float asp=res.x/res.y; float m=texture(mask,uv).r; vec4 fr=texture(frost,uv);
  float clear=smoothstep(.28,.62,m-.16*(fr.g-.6)); 
  vec2 px=1.5/res; vec2 g=vec2(texture(mask,uv+vec2(px.x,0)).r-texture(mask,uv-vec2(px.x,0)).r, texture(mask,uv+vec2(0,px.y)).r-texture(mask,uv-vec2(0,px.y)).r);
  vec2 b=cover(uv+g*.03); float d=dep(b); vec2 par=tilt*(d-.16)*.034; d=dep(b+par); vec2 q=b+tilt*(d-.16)*.034;
  float fl=1.+.035*sin(t*7.3)*sin(t*3.1)+.02*sin(t*17.); vec3 c=texture(plate,q).rgb; float ld=length((q-lamp)*vec2(1.78,1.));
  c*=mix(1.,fl,exp(-ld*2.2)); c+=vec3(1.,.56,.22)*(.20*exp(-ld*7.)+.10*exp(-ld*2.6))*fl;
  float lit; float s=snow(uv,asp,d,lit); vec3 sc=mix(vec3(.42,.52,.72),vec3(1.,.8,.56),exp(-ld*2.4)); c+=sc*1.15*min(1.,s)*(1.-clamp(c,0.,1.)*.92);
  vec3 bl=texture(soft,q+(vec2(fbm(uv*vec2(asp,1.)*90.),fbm(uv*vec2(asp,1.)*90.+5.))-.5)*.02).rgb; bl+=vec3(1.,.56,.22)*.16*exp(-ld*2.4)*fl;
  float bg=dot(bl,vec3(.3,.5,.2)); vec3 mist=mix(bl*.8,vec3(.50,.56,.66)*(.62+.6*bg),.66)*(.72+.42*fr.g)+bl*bl*.16; mist*=1.-.28*fr.b*(1.-fr.r); mist+=pow(fr.b,3.)*(bl*.35+.05)*(1.-fr.r);
  vec3 ice=bl*.8+vec3(.36,.43,.52)*(.55+.45*fr.r); float icek=fr.r*.8; mist=mix(mist,ice,icek);
  float ck=clear*(1.-.55*icek*(1.-smoothstep(.7,1.,m))); vec3 col=mix(mist,c,ck);
  float rim=length(g); col+=(bl*.8+.05)*clamp(rim*1.6,0.,.5)*(g.y<0.?1.:.35)*(1.-icek*.5);     // water bead along the wiped edge
  vec2 v=uv-.5; col*=1.-.55*dot(v,v); col+=(h1(gl_FragCoord.xy+fract(t)*91.)-.5)*.018; o=vec4(pow(max(col,0.),vec3(.96)),1.); }`;
function prog(f){ const p=gl.createProgram(); for(const [k,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,f]]){ const h=gl.createShader(k); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p,h); } gl.bindAttribLocation(p,0,'p'); gl.linkProgram(p); return p; }
const P=prog(FS), F=prog(FROST), buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const U=n=>gl.getUniformLocation(P,n);
function tx(unit,src,w,h){ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!src); if(src) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const [a,b] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,a,b); return t; }
const mk=document.createElement('canvas'), mx=mk.getContext('2d',{willReadFrequently:true}); let W,H,mt,ft;
function size(){ const r=cv.getBoundingClientRect(), k=Math.min(window.CAPTURE?1:1.5,devicePixelRatio||1); W=cv.width=Math.round(r.width*k); H=cv.height=Math.round(r.height*k); const keep=document.createElement('canvas'); if(mk.width>1&&mk.height>1&&W){ keep.width=mk.width; keep.height=mk.height; keep.getContext('2d').drawImage(mk,0,0); }
  const q=Math.min(1,900/Math.max(W,H)); mk.width=Math.round(W*q); mk.height=Math.round(H*q); mx.fillStyle='#000'; mx.fillRect(0,0,mk.width,mk.height); if(keep.width>1&&keep.height!==150) mx.drawImage(keep,0,0,mk.width,mk.height);
  if(ft) gl.deleteTexture(ft); ft=tx(3,null,mk.width*1.4|0,mk.height*1.4|0); const fb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ft,0); gl.viewport(0,0,mk.width*1.4|0,mk.height*1.4|0); gl.useProgram(F); gl.uniform1f(gl.getUniformLocation(F,'asp'),W/H); gl.drawArrays(gl.TRIANGLES,0,3); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.deleteFramebuffer(fb);
  if(mt) gl.deleteTexture(mt); mt=tx(4,mk); }
// --- the finger: soft round strokes in the mask, drips that run down from them
const drips=[]; const bw=()=>Math.max(mk.width*.02,mk.height*.045);
function dab(x,y,r,a=1){ const g=mx.createRadialGradient(x,y,r*.35,x,y,r); g.addColorStop(0,`rgba(255,255,255,${a})`); g.addColorStop(1,'rgba(255,255,255,0)'); mx.fillStyle=g; mx.fillRect(x-r,y-r,2*r,2*r); }
function stroke(x0,y0,x1,y1,r){ const n=Math.max(1,Math.hypot(x1-x0,y1-y0)/(r*.3)|0); for(let i=1;i<=n;i++) dab(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,r); }
let seed=5; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function drip(x,y,s=1){ if(drips.length<26) drips.push({x,y,r:Math.min(mk.height,mk.width*1.1)*.0062*(.8+rnd()*.7)*s,v:0,wait:rnd()*1.2,life:Math.min(mk.height,mk.width*.9)*(.1+rnd()*.26),w:rnd()*9}); }
function stepDrips(dt){ for(let i=drips.length;i--;){ const d=drips[i]; if((d.wait-=dt)>0) continue; d.v+=((.5+.5*Math.sin(d.w+d.y*.09))*mk.height*.22-d.v)*dt*2.2; const y=d.y+d.v*dt, x=d.x+Math.sin(d.w+y*.05)*.18; stroke(d.x,d.y,x,y,d.r); dab(x,y,d.r*1.5); d.life-=y-d.y; d.x=x; d.y=y; if(d.life<0||y>mk.height) drips.splice(i,1); } }
// --- the name, written as a finger would: handwriting outlines uncovered along the writing direction
let nm=null; function prepName(){ const c=document.createElement('canvas'); c.width=mk.width; c.height=mk.height; const x=c.getContext('2d',{willReadFrequently:true}); let fs=mk.height*(+cv.dataset.size||.42); const f=()=>{x.font=`${fs}px Finger`; try{x.letterSpacing=fs*.06+'px'}catch{}}; f(); const lim=mk.width*(W<H?.86:.74); if(x.measureText(NAME).width>lim){ fs*=lim/x.measureText(NAME).width; f(); }
  const w=x.measureText(NAME).width, X=(mk.width-w)/2, Y=mk.height*(+cv.dataset.y||.5)+fs*.2; x.translate(mk.width/2,Y); x.rotate(-.035); x.translate(-mk.width/2,-Y); x.fillStyle=x.strokeStyle='#fff'; x.lineJoin=x.lineCap='round'; x.lineWidth=fs*.008; x.shadowColor='#fff'; x.shadowBlur=fs*.012; x.fillText(NAME,X,Y);
  const im=x.getImageData(0,0,c.width,c.height).data, low=[]; for(let i=0;i<c.width;i+=3){ for(let j=c.height-2;j>0;j--) if(im[(j*c.width+i)*4+3]>200){ low.push([i,j]); break; } } nm={c,X,Y,w,fs,low,at:0,dr:0}; }
function writeName(k){ if(!nm||nm.at>=1) return; const a=nm.at, b=Math.min(1,k); const n=Math.max(1,Math.ceil((b-a)*nm.w/3)); for(let i=0;i<n;i++){ const u=a+(b-a)*(i+1)/n, x=nm.X+u*nm.w, sl=nm.fs*.16; mx.save(); mx.beginPath(); mx.moveTo(x-9,0); mx.lineTo(x+2+sl*.5,0); mx.lineTo(x+2-sl*.5,mk.height); mx.lineTo(x-9-sl,mk.height); mx.clip(); mx.globalCompositeOperation='lighten'; mx.drawImage(nm.c,0,0); mx.restore(); } nm.at=b;
  const want=Math.floor(b*(+(cv.dataset.drips??5))); while(nm.dr<want){ nm.dr++; const L=nm.low.filter(q=>q[0]<nm.X+b*nm.w&&q[1]>nm.Y-nm.fs*.09); if(L.length){ const q=L[Math.max(0,L.length-1-(rnd()*L.length*.25|0))]; drip(q[0],q[1]-2,1); } } }
// --- pointer
let last=null, touched=0, tiltT=[0,0], tilt=[0,0], wiped=0, done=false;
const pos=e=>{ const r=cv.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*mk.width,(e.clientY-r.top)/r.height*mk.height]; };
cv.addEventListener('pointerdown',e=>{ last=pos(e); dab(...last,bw()*1.5); touched++; document.body.classList.add('touched'); try{cv.setPointerCapture(e.pointerId)}catch{} });
addEventListener('pointerup',()=>{ if(last&&rnd()<.9) drip(last[0],last[1]+bw(),1.2); last=null; });
cv.addEventListener('pointermove',e=>{ const p=pos(e); tiltT=[p[0]/mk.width*2-1,1-p[1]/mk.height*2]; if(e.pointerType==='mouse'&&!last&&!e.buttons){ last=null; } if(last||(e.pointerType==='mouse')){ const q=last||p._||p; if(cv._h&&Math.hypot(cv._h[0]-p[0],cv._h[1]-p[1])<mk.width*.3) { stroke(cv._h[0],cv._h[1],p[0],p[1],bw()*1.7); touched++; if(touched>4) document.body.classList.add('touched'); if(rnd()<.04) drip(p[0],p[1]+bw(),1.1); } } cv._h=p; if(last) last=p; });
addEventListener('deviceorientation',e=>{ if(e.gamma!=null) tiltT=[Math.max(-1,Math.min(1,e.gamma/25)),Math.max(-1,Math.min(1,((e.beta||45)-45)/30))]; });
// --- frame
let T=0, prev=0, n=0; const lamp=(cv.dataset.lamp||'.7,.7').split(',').map(Number);
function step(dt){ T+=dt; n++; if(nm&&T>.7) writeName((T-.7)/(+cv.dataset.write||2.4)); stepDrips(dt);
  if(n%5===0&&touched&&!done){ mx.globalCompositeOperation='source-over'; mx.fillStyle='rgba(0,0,0,.0045)'; if(!done) mx.fillRect(0,0,mk.width,mk.height); }      // the glass mists over again
  if(n%20===0&&touched){ const d=mx.getImageData(0,0,mk.width,mk.height).data; let a=0,c=0; for(let i=0;i<d.length;i+=164){ c++; if(d[i]>120) a++; } wiped=a/c; if(wiped>.4&&!done){ done=true; document.body.classList.add('clear'); dispatchEvent(new Event('clear')); } }
  if(done){ mx.fillStyle='rgba(255,255,255,.02)'; mx.fillRect(0,0,mk.width,mk.height); }
  const sway=window.CAPTURE?.35:.12; for(let i=0;i<2;i++) tilt[i]+=((tiltT[i]+sway*Math.sin(T*(.5+i*.2)))-tilt[i])*Math.min(1,dt*3);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D,mt); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mk);
  gl.viewport(0,0,W,H); gl.useProgram(P); const a=W/H, pa=16/9; ['plate','soft','depth','frost','mask'].forEach((s,i)=>gl.uniform1i(U(s),i)); gl.uniform2f(U('res'),W,H); gl.uniform2f(U('tilt'),tilt[0],tilt[1]); gl.uniform2f(U('fit'),a>pa?1:a/pa,a>pa?pa/a:1); gl.uniform2f(U('lamp'),lamp[0],lamp[1]); gl.uniform1f(U('t'),T+20); gl.uniform1f(U('focx'),a<pa?Math.min(.185,(1-a/pa)*.5):0); gl.drawArrays(gl.TRIANGLES,0,3); }
const img=s=>new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src=s; });
Promise.all([img(cv.dataset.plate),img(cv.dataset.soft),img(cv.dataset.depth),document.fonts.load('80px Finger',NAME)]).then(([a,b,c])=>{ tx(0,a); tx(1,b); tx(2,c); size(); prepName(); if(still){ writeName(1); T=3; }
  let rz; new ResizeObserver(()=>{ clearTimeout(rz); rz=setTimeout(()=>{ const r=cv.getBoundingClientRect(); if(Math.abs(r.width-cv.clientWidth)<2&&Math.abs(W/H-r.width/r.height)>.02){ size(); if(!touched){ mx.fillStyle='#000'; mx.fillRect(0,0,mk.width,mk.height); prepName(); T=.5; } } },150); }).observe(cv);
  document.body.classList.add('ready'); window.WIN={step,state:()=>({wiped,done,T,W,H,drips:drips.length})}; if(window.CAPTURE) return;
  let vis=true; new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(cv); const loop=ms=>{ const dt=Math.min(.05,(ms-prev)/1000||.016); prev=ms; if(vis&&!document.hidden) step(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }).catch(e=>{ console.error(e); document.body.classList.add('nogl'); });
})();
