/* Globo interactivo Realtyplus: WebGL2 (tierra) + líneas + pines HTML */
{
const RP=window.RP, $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const T=window.T;
const rad=Math.PI/180, TAU=Math.PI*2, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), wrap=a=>a-TAU*Math.round(a/TAU);
const merc=l=>Math.log(Math.tan(Math.PI/4+clamp(l,-1.48,1.48)/2)), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const A=RP.act.map((a,i)=>({i,ref:a[0],ciudad:a[1],pais:a[2],lat:a[3]*rad,lon:a[4]*rad,g:a[5],tipo:a[6],hab:a[7],banda:a[8],mon:a[9]}));
/* Tipos: se calculan con lo que haya en cartera. Un tipo sin familia conocida sale con su propio nombre. */
const FAM=[[/^(Aparthotel|Hotel (en|boutique|con|frente)|Resort|Complejo|Villa)/,'Hoteles y alojamientos'],[/^(Hotel (cerrado|para|a medio)|Edificio)/,'Hoteles por reformar'],[/viñedo/i,'Viñedos'],[/^(Suelo|Terreno)/,'Terrenos'],[/^(Macro|Proyecto)/,'Proyectos'],[/^Plaza/,'Locales comerciales'],[/^Bodega/,'Bodegas']];
const catDe=a=>a.cat||(FAM.find(f=>f[0].test(a.tipo))||[0,a.tipo])[1];
A.forEach(a=>a.cat=catDe(a));
const vec=(lon,lat)=>[Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)];
A.forEach(a=>a.v=vec(a.lon,a.lat));
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)}, dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const ang=(a,b)=>Math.acos(clamp(dot(a,b),-1,1)), toLL=v=>({lon:Math.atan2(v[0],v[2]),lat:Math.asin(clamp(v[1],-1,1))});
const slerp=(a,b,t)=>{const w=ang(a,b);if(w<1e-5)return b;const s=Math.sin(w);return norm(a.map((x,i)=>(x*Math.sin((1-t)*w)+b[i]*Math.sin(t*w))/s))};
const BANDA=a=>['Precio a consultar','Hasta 5 M','Entre 5 y 30 M','Más de 30 M'][a.banda]+(a.banda?' '+a.mon:'');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

const stage=$('#stage'), gc=$('#gl'), oc=$('#ov'), ox=oc.getContext('2d'), pinBox=$('#pins');
let W=innerWidth,H=innerHeight,HD=68,DPR=Math.min(devicePixelRatio||1,2);
const cam={lon:-55*rad,lat:14*rad,k:300,cx:0,cy:0,flat:0};
let view='inicio', dirty=true, anim=null, touched=false, sel=null, tour=null, filtro=new Set(), banda=0, arc=null, prevA=null, foco='', spin=!calm;
const visit=new Set();

/* ---------- encuadre por apartado ---------- */
const wide=()=>W>=1000, col=()=>view==='invertir'||view==='nosotros';
function frame(){
  if(view==='explorar'){
    if(wide()) return {cx:300+(W-300-(sel?344:0))/2,cy:HD+(H-HD-76)/2,r:Math.min(W-340,H-HD-100)*.455,fw:(W-340)/TAU};
    return {cx:W/2,cy:HD+112+(H-HD-112-84-(sel?H*.38:0))/2,r:Math.min(W-28,H-HD-214)*.48,fw:(W-8)/TAU};
  }
  if(col()){
    const b=$(view==='invertir'?'#bola':'#bola2').getBoundingClientRect(),r=Math.max(60,Math.min(b.width*.5,b.height*.5)-6);return {cx:b.left+b.width/2,cy:b.top+b.height/2,r};
  }
  if(W<760){const y=$('#inicio .in').getBoundingClientRect().bottom+10,r=Math.max(90,Math.min(W*.45,(H-y)/2-14));return {cx:W/2,cy:y+(H-y)/2,r}}
  const r=Math.min(W*.27,(H-HD)*.44);return {cx:W-r-Math.max(W*.05,(W-1280)/2),cy:HD+(H-HD)*.5,r};
}
const kMin=()=>{const f=frame();return cam.flat?f.fw:f.r*.92}, kMax=9000;
function resize(){
  W=innerWidth;H=innerHeight;HD=$('header').offsetHeight;DPR=Math.min(devicePixelRatio||1,2);
  for(const c of [gc,oc]){c.width=W*DPR;c.height=H*DPR}
  const f=frame();cam.cx=f.cx;cam.cy=f.cy;if(view!=='explorar')cam.k=f.r;else cam.k=Math.max(cam.k,kMin());
  anim=null;dirty=true;
}

/* ---------- proyección ---------- */
function proj(v){ // v: vector unidad -> [x,y,z]
  if(cam.flat){const p=toLL(v),dx=wrap(p.lon-cam.lon);return [cam.cx+cam.k*dx,cam.cy-cam.k*(merc(p.lat)-merc(cam.lat)),1]}
  const sl=Math.sin(cam.lon),cl=Math.cos(cam.lon),sp=Math.sin(cam.lat),cp=Math.cos(cam.lat);
  const x=v[0]*cl-v[2]*sl, z0=v[0]*sl+v[2]*cl, y=v[1]*cp-z0*sp, z=v[1]*sp+z0*cp;
  return [cam.cx+cam.k*x,cam.cy-cam.k*y,z];
}
function unproj(x,y){
  let px=(x-cam.cx)/cam.k,py=(cam.cy-y)/cam.k;
  if(cam.flat){return {lon:cam.lon+px,lat:2*Math.atan(Math.exp(merc(cam.lat)+py))-Math.PI/2}}
  const r2=px*px+py*py;if(r2>.96)return null;const z=Math.sqrt(1-r2),sp=Math.sin(cam.lat),cp=Math.cos(cam.lat);
  const Y=py*cp+z*sp,Z=z*cp-py*sp;return {lon:cam.lon+Math.atan2(px,Z),lat:Math.asin(clamp(Y,-1,1))};
}

/* ---------- WebGL ---------- */
const gl=gc.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true});
let ready=0,P1,P2,U1={},U2={},firsts,counts,vaoQ,vaoL;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o}
function prog(v,f,u,names){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);names.forEach(n=>u[n]=gl.getUniformLocation(p,n));return p}
const FS=`#version 300 es
precision highp float;uniform vec2 c;uniform float R,flt,dpr;uniform vec2 ll;uniform sampler2D tL,tA,tR,tX;out vec4 o;
const float PI=3.14159265;
float reg(vec2 d,float l,vec4 b,vec3 q,float w){vec2 e=min(d-b.xy,b.zw-d);float m=smoothstep(0.,.35,min(e.x,e.y))*w;if(m<=0.)return l;
 return mix(l,textureLod(tX,(q.yz+vec2(d.x-b.x,b.w-d.y)*q.x)/vec2(3640.,2430.),0.).r,m);}
void main(){vec2 p=(gl_FragCoord.xy-c)/R;float lon,lat,z=1.;float cov=1.;
 if(flt>.5){lon=ll.x+p.x;float m=log(tan(PI/4.+ll.y/2.))+p.y;lat=2.*atan(exp(m))-PI/2.;}
 else{float r=length(p);cov=clamp((1.-r)*R+.5,0.,1.);
  if(cov<=0.){float d=(r-1.);float h=exp(-d*9.)*.5+exp(-d*40.)*.25;h*=step(d,.6);o=vec4(vec3(.62,.77,.93)*h*.75,h*.75);return;}
  z=sqrt(max(1.-r*r,0.));float s=sin(ll.y),k=cos(ll.y);float Y=p.y*k+z*s,Z=z*k-p.y*s;lat=atan(Y,length(vec2(p.x,Z)));lon=ll.x+atan(p.x,Z);}
 vec2 uv=vec2(lon/(2.*PI)+.5,.5-lat/PI);float u1=fract(uv.x),u2=fract(uv.x+.5)-.5;uv.x=fwidth(u1)<=fwidth(u2)+1e-5?u1:u2;
 float l=texture(tL,uv).r;float wz=smoothstep(350.,700.,R/dpr);
 if(wz>0.){vec2 d=vec2(mod(lon+PI,2.*PI)-PI,lat)*57.2957795;
  l=reg(d,l,vec4(-85.,5.,-58.,28.),vec3(75.,0.,0.),wz);l=reg(d,l,vec4(-74.,-40.,-53.,-22.),vec3(75.,2040.,0.),wz);l=reg(d,l,vec4(-10.,35.6,4.6,44.),vec3(100.,2040.,1365.),wz);l=reg(d,l,vec4(18.,34.5,27.,42.),vec3(90.,0.,1740.),wz);l=reg(d,l,vec4(-116.,20.,-104.,30.),vec3(60.,825.,1740.),wz);}
 if(flt>.5&&lat<-1.05)l=0.;
 float f=max(fwidth(l),.004)*.75;float a=smoothstep(.5-f,.5+f,l);
 float lod=clamp(log2(16.*dpr*8192./(6.283*R)),0.,6.);float g=textureLod(tL,uv,lod).r;if(flt>.5&&lat<-1.05)g=0.;
 float t=clamp((texture(tR,uv).r*255.-95.)/125.,0.,1.);t=mix(t,.6,clamp((R/dpr-900.)/3500.,0.,.62));float q=smoothstep(.35,.65,texture(tA,uv).r);
 vec3 land=mix(mix(vec3(.02,.17,.35),vec3(.16,.40,.66),t),mix(vec3(0.,.16,.37),vec3(.07,.37,.68),t),q);
 vec3 sea=mix(vec3(1.),vec3(.84,.91,.98),clamp(g*1.5,0.,1.));
 float e=1.-z;sea=mix(sea,vec3(.74,.85,.96),e*e*.85);land=mix(land,vec3(0.,.1,.22),e*e*.3);
 if(flt<.5){float li=clamp(dot(normalize(vec3(p,z)),normalize(vec3(-.5,.6,.75))),0.,1.);land*=.88+.22*li;sea*=.955+.055*li;}
 vec3 col=mix(sea,land,a);o=vec4(col*cov+vec3(.62,.77,.93)*.5*(1.-cov),cov+.5*(1.-cov));}`;
const VL=`#version 300 es
in vec2 a;uniform vec2 c,res,ll;uniform float R,flt,off;out float vz;
float mc(float l){return log(tan(.785398163+clamp(l,-1.48,1.48)/2.));}
void main(){vec2 g=a/180.*.01745329252;vec2 s;if(flt>.5){s=vec2(g.x-ll.x+off,mc(g.y)-mc(ll.y));vz=1.;}
 else{float d=g.x-ll.x;vec3 v=vec3(cos(g.y)*sin(d),sin(g.y),cos(g.y)*cos(d));s=vec2(v.x,v.y*cos(ll.y)-v.z*sin(ll.y));vz=v.y*sin(ll.y)+v.z*cos(ll.y);}
 gl_Position=vec4((s*R+c)/res*2.-1.,0.,1.);}`;
const FL=`#version 300 es
precision highp float;in float vz;out vec4 o;void main(){if(vz<.03)discard;float al=.42*smoothstep(.03,.3,vz);o=vec4(vec3(.66,.82,.96)*al,al);}`;
function bytes(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}
function initGL(){
  P1=prog('#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',FS,U1,['c','R','flt','ll','tL','tA','tR','tX','dpr']);
  P2=prog(VL,FL,U2,['c','R','flt','ll','res','off']);
  vaoQ=gl.createVertexArray();gl.bindVertexArray(vaoQ);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const pts=new Int16Array(bytes(RP.pts)),lens=new Uint16Array(bytes(RP.lens));const idx=[];let o=0;
  for(const n of lens){for(let i=0;i<n-1;i++){ if(Math.abs(pts[(o+i)*2])>32390&&Math.abs(pts[(o+i+1)*2])>32390)continue; if(pts[(o+i)*2+1]<-10830)continue; idx.push(o+i,o+i+1)}o+=n}
  vaoL=gl.createVertexArray();gl.bindVertexArray(vaoL);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,pts,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.SHORT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.STATIC_DRAW);counts=idx.length;
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE),lim=Math.min(max,W<760?4096:8192);
  [['land','tL'],['asset','tA'],['relief','tR'],['atlas','tX']].forEach(([n],i)=>{const im=new Image();im.onload=()=>{
    let src=im;if(im.width>lim){src=document.createElement('canvas');src.width=lim;src.height=lim/2;src.getContext('2d').drawImage(im,0,0,lim,lim/2)}
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    ready++;dirty=true;if(ready===4)document.body.classList.add('listo')};im.src=RP.img[n]});
}
function drawGL(){
  if(!gl||ready<4)return;gl.viewport(0,0,gc.width,gc.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const c=[cam.cx*DPR,(H-cam.cy)*DPR],R=cam.k*DPR;
  gl.useProgram(P1);gl.uniform2fv(U1.c,c);gl.uniform1f(U1.R,R);gl.uniform1f(U1.flt,cam.flat);gl.uniform1f(U1.dpr,DPR);gl.uniform2f(U1.ll,cam.lon,cam.lat);gl.uniform1i(U1.tL,0);gl.uniform1i(U1.tA,1);gl.uniform1i(U1.tR,2);gl.uniform1i(U1.tX,3);gl.bindVertexArray(vaoQ);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(P2);gl.uniform2fv(U2.c,c);gl.uniform1f(U2.R,R);gl.uniform1f(U2.flt,cam.flat);gl.uniform2f(U2.ll,wrap(cam.lon),cam.lat);gl.uniform2f(U2.res,gc.width,gc.height);gl.bindVertexArray(vaoL);
  for(const o of cam.flat?[0,TAU,-TAU]:[0]){gl.uniform1f(U2.off,o);gl.drawElements(gl.LINES,counts,gl.UNSIGNED_INT,0)}
}

/* ---------- pines agrupados ---------- */
let groups=[],kClus=0,kJun='';
const centro=c=>norm([0,1,2].map(i=>activos().reduce((s,x)=>x.pais===c?s+x.v[i]:s,0)));
const activos=()=>A.filter(a=>(!filtro.size||filtro.has(a.cat))&&(!banda||a.banda===banda));
function regroup(force){
  const kk=cam.flat?cam.k/Math.cos(cam.lat):cam.k;const ps=anim&&anim.ps||[],jun=ps.join();if(jun!==kJun)force=true;kJun=jun;if(!force&&kClus&&Math.abs(Math.log(kk/kClus))<.14)return;kClus=kk;
  const thr=(W<760?40:46)/kk,old=groups,next=[];
  for(const a of activos()){let g=next.find(g=>g.items[0].pais===a.pais&&(ps.includes(a.pais)||ang(g.v,a.v)<thr))||!ps.includes(a.pais)&&next.find(g=>!ps.includes(g.items[0].pais)&&ang(g.v,a.v)<thr*(view==='invertir'&&foco?0:W<760?.85:.6));if(g){g.items.push(a);g.v=norm([0,1,2].map(i=>g.items.reduce((s,x)=>s+x.v[i],0)))}else next.push({items:[a],v:a.v})}
  groups=next.map(g=>{const key=g.items.map(a=>a.i).join();const o=old.find(o=>o.key===key);if(o)return o;
    const par=old.find(o=>o.items.some(x=>x===g.items[0]));const el=document.createElement('button');el.type='button';el.className='pin';
    const n=g.items.length,s=n>=20?52:n>=10?46:n>=5?40:n>1?34:20;el.style.setProperty('--s',s+'px');el.innerHTML=n>1?'<i>'+n+'</i>':'<i></i>';
    const nom=n>1?n+' activos en '+[...new Set(g.items.map(a=>RP.cn[a.pais]))].join(' y '):g.items[0].ref+', '+g.items[0].ciudad;
    el.setAttribute('aria-label',nom);el.dataset.t=nom;const G={key,items:g.items,v:g.v,from:par?par.v:g.v,t:par&&!calm?0:1,el,s};
    el.addEventListener('click',e=>{e.stopPropagation();if(view!=='explorar')go('explorar');openGroup(G)});pinBox.append(el);return G});
  old.forEach(o=>{if(!groups.includes(o))o.el.remove()});
}
let boxes=[];
function drawPins(){
  boxes=[];
  for(const g of groups){if(g.t<1){g.t=Math.min(1,g.t+.055);dirty=true}
    const e=1-(1-g.t)**3,v=g.t<1?slerp(g.from,g.v,e):g.v,[x,y,z]=proj(v);
    const on=z>.06&&x>-40&&x<W+40&&y>HD-10&&y<H+40,op=cam.flat?1:clamp((z-.06)*5,0,1);
    g.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';g.el.style.opacity=on?op:0;g.el.style.visibility=on?'visible':'hidden';
    g.el.classList.toggle('sel',!!sel&&sel.items.some(a=>g.items.includes(a))&&(sel.one==null||g.items.includes(sel.one)));
    g.el.classList.toggle('uno',!!sel&&!!sel.one);
    g.el.classList.toggle('apag',view==='invertir'&&!!foco&&!g.items.some(a=>a.pais===foco));
    if(on)boxes.push([x-g.s/2-3,y-g.s/2-3,x+g.s/2+3,y+g.s/2+3]);
  }
}

/* la línea sale del punto rojo que se ve y llega al punto rojo que se ve, aunque se agrupen por el camino */
const posDe=a=>{const g=groups.find(g=>g.items.includes(a));if(!g)return a.v;return g.t<1?slerp(g.from,g.v,1-(1-g.t)**3):g.v};
const cerca=(l,v)=>l.reduce((m,a)=>ang(a.v,v)<ang(m.v,v)?a:m);

/* ---------- nombres y vuelos ---------- */
RP.labels.forEach(l=>l.v=vec(l[1]*rad,l[2]*rad));RP.cities.forEach(l=>l.v=vec(l[1]*rad,l[2]*rad));
function drawOv(now){
  ox.setTransform(DPR,0,0,DPR,0,0);ox.clearRect(0,0,W,H);
  if(!col()&&document.body.classList.contains('listo')){
    const pd=cam.k*rad*(cam.flat?1/Math.cos(cam.lat):1),taken=boxes.slice();
    const put=(txt,x,y,f,al,left)=>{ox.font=f;const w=ox.measureText(txt).width,b=left?[x+7,y-8,x+11+w,y+8]:[x-w/2-4,y-9,x+w/2+4,y+9];
      for(const t of taken)if(!(b[2]<t[0]||b[0]>t[2]||b[3]<t[1]||b[1]>t[3]))return false;taken.push(b);ox.globalAlpha=al;ox.lineJoin='round';ox.lineWidth=3;ox.strokeStyle='rgba(0,50,100,.92)';ox.fillStyle='#fff';ox.textBaseline='middle';ox.textAlign=left?'left':'center';const X=left?x+9:x;ox.strokeText(txt,X,y);ox.fillText(txt,X,y);return true};
    const mx=pd>28?6:pd>13?4:pd>8?3:2;
    if(pd>2.7)for(const l of RP.labels){if(!l[4]&&l[3]>mx)continue;const [x,y,z]=proj(l.v);if(z<.55||x<0||x>W||y<HD||y>H)continue;
      const al=clamp((z-.5)*8,0,1),f=l[4]?'600 12.5px Poppins':'500 11px Poppins';for(const d of l[4]?[0,30,-30,44]:[0])if(put(T(l[0]),x,y+d,f,al))break}
    if(pd>24)for(const c of RP.cities){if(c[3]>(pd>50?6:3))continue;const [x,y,z]=proj(c.v);if(z<.3||x<0||x>W||y<HD||y>H)continue;if(put(T(c[0]),x,y,'500 11.5px Poppins',.95,1)){ox.beginPath();ox.arc(x,y,2.6,0,TAU);ox.fillStyle='#fff';ox.strokeStyle='#003F79';ox.lineWidth=1.5;ox.fill();ox.stroke()}}
    ox.globalAlpha=1;
  }
  if(arc){const age=now-arc.t0,e=ease(clamp(age/arc.d,0,1)),fade=clamp(1-(age-arc.d-(arc.va?100:300))/(arc.va?600:900),0,1);if(fade<=0)arc=null;else{
    dirty=true;const va=arc.va||posDe(arc.from),vb=arc.vb||posDe(arc.to),n=96,lift=cam.flat?0:Math.min(.16,ang(va,vb)*.13)*Math.min(1,(frame().r*1.2/cam.k)**2);const aw=ang(va,vb),bow=.12*aw*clamp(1-aw/.6,0,1),per=norm([va[1]*vb[2]-va[2]*vb[1],va[2]*vb[0]-va[0]*vb[2],va[0]*vb[1]-va[1]*vb[0]]);let pen=false,last=null;ox.beginPath();
    for(let i=0;i<=n;i++){const t=e*i/n,bo=bow*Math.sin(Math.PI*t),h=1+lift*Math.sin(Math.PI*t),q=proj(norm(slerp(va,vb,t).map((c,j)=>c+per[j]*bo))),x=cam.cx+(q[0]-cam.cx)*(cam.flat?1:h),y=cam.cy+(q[1]-cam.cy)*(cam.flat?1:h);
      const ve=cam.flat?!(last&&Math.abs(x-last[0])>cam.k*Math.PI):q[2]>0||Math.hypot(x-cam.cx,y-cam.cy)>cam.k;
      if(ve&&pen)ox.lineTo(x,y);else ox.moveTo(x,y);pen=cam.flat||ve;last=[x,y,ve]}
    ox.globalAlpha=fade;ox.lineCap=ox.lineJoin='round';ox.lineWidth=5.5;ox.strokeStyle='#fff';ox.stroke();ox.lineWidth=2.5;ox.strokeStyle='#D50926';ox.stroke();
    if(last[2]&&e<1){ox.beginPath();ox.arc(last[0],last[1],5.5,0,TAU);ox.fillStyle='#D50926';ox.fill();ox.lineWidth=2.5;ox.strokeStyle='#fff';ox.stroke()}ox.globalAlpha=1}}
}

/* ---------- animación de cámara ---------- */
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
function flyTo(lon,lat,k,o={}){
  const a=vec(cam.lon,cam.lat),lat2=cam.flat?clamp(lat,-1.2,1.2):clamp(lat,-1.35,1.35),b=vec(lon,lat2),w=ang(a,b),f=frame();vel=[0,0];
  const d=calm?1:o.viaje&&w>.03?clamp(1900+w*350,1900,2500):o.d||clamp(700+w*900+Math.abs(Math.log(k/cam.k))*170,700,2300);
  anim={t0:performance.now(),d,a,b,w,k0:cam.k,k1:k,cx0:cam.cx,cy0:cam.cy,cx1:f.cx,cy1:f.cy,dip:o.dip===false?0:Math.max(clamp(w*.9,0,.75),o.viaje&&w>.03?.5:0)*(Math.min(cam.k,k)>f.r*1.2?1:0),kl:f.r*.95};
  if(o.arc){const to=cerca(o.arc,b);arc=prevA&&prevA!==to&&!calm&&ang(prevA.v,to.v)>.004?{from:prevA,to,t0:anim.t0,d}:null;prevA=to;
    if(arc&&o.viaje){if(arc.from.pais===to.pais)arc=null;else{const va=centro(arc.from.pais),vb=centro(to.pais),s=ang(va,vb);arc.va=va;arc.vb=vb;anim.ps=[arc.from.pais,to.pais];
      /* salto corto: más despacio y alejándose lo justo para ver los dos países a la vez */
      if(s<.32){anim.d=arc.d=2800;anim.dip=1;anim.kl=Math.min(cam.k,k,Math.max(f.r*.95,.5*Math.min(W-(wide()?680:70),H-HD-(wide()?160:224+H*.38))/s))}}}}dirty=true;
}
let fy='';
function step(now){
  /* en «Invertir o vender» el globo ocupa su hueco en la columna: sube con la página y nada lo tapa */
  if(col()){const f=frame(),h=f.cx+'|'+f.cy+'|'+f.r;if(anim){anim.cx1=f.cx;anim.cy1=f.cy;anim.k1=f.r}else if(h!==fy||cam.k!==f.r){cam.cx=f.cx;cam.cy=f.cy;cam.k=f.r;dirty=true}fy=h}
  if(anim){const m=anim,t=clamp((now-m.t0)/m.d,0,1),e=ease(t),p=toLL(slerp(m.a,m.b,e));cam.lon=p.lon;cam.lat=p.lat;
    let lk=Math.log(m.k0)+(Math.log(m.k1)-Math.log(m.k0))*e;if(m.dip)lk-=m.dip*Math.sin(Math.PI*e)*Math.max(0,Math.min(Math.log(m.k0),Math.log(m.k1))-Math.log(m.kl));cam.k=Math.exp(lk);
    cam.cx=m.cx0+(m.cx1-m.cx0)*e;cam.cy=m.cy0+(m.cy1-m.cy0)*e;dirty=true;if(t>=1)anim=null;
  }else if(!drag){
    if(Math.hypot(...vel)>.00004){cam.lon+=vel[0];cam.lat=clamp(cam.lat+vel[1],-1.35,1.35);vel=vel.map(x=>x*.945);dirty=true}
    else if(spin&&!cam.flat&&(view==='inicio'||(view==='explorar'&&!touched)||view==='nosotros'||(view==='invertir'&&!foco))){cam.lon+=.0016;dirty=true}
  }
  if(dirty){dirty=false;if(view==='invertir'){const b=$('#irmapa');b.style.left=cam.cx+'px';b.style.top=cam.cy+cam.k+4+'px'}regroup();drawGL();drawPins();drawOv(now)}
  requestAnimationFrame(step);
}

/* ---------- gestos ---------- */
let drag=null,vel=[0,0];const ptr=new Map();
function stop(){touched=true;anim=null;vel=[0,0];pausa(true)}
function moveBy(dx,dy){const cs=cam.flat?1:Math.max(.35,Math.cos(cam.lat));const a=-dx/cam.k/cs,b=dy/cam.k*(cam.flat?Math.cos(cam.lat):1);cam.lon=wrap(cam.lon+a);cam.lat=clamp(cam.lat+b,cam.flat?-1.2:-1.35,cam.flat?1.25:1.35);vel=[a,b];dirty=true}
function zoomAt(x,y,f){const p=unproj(x,y);cam.k=clamp(cam.k*f,kMin(),kMax);const q=p&&unproj(x,y);if(q){cam.lon=wrap(cam.lon+p.lon-q.lon);cam.lat=clamp(cam.lat+p.lat-q.lat,-1.35,1.35)}dirty=true}
stage.addEventListener('pointerdown',e=>{if(e.target.closest('.pin')||col())return;stage.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);stop();drag=true;stage.classList.add('tirando');hint()});
stage.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId),n=[e.clientX,e.clientY];
  if(ptr.size===2&&view==='explorar'){const other=[...ptr].find(p=>p[0]!==e.pointerId)[1],d0=Math.hypot(o[0]-other[0],o[1]-other[1]),d1=Math.hypot(n[0]-other[0],n[1]-other[1]);zoomAt((n[0]+other[0])/2,(n[1]+other[1])/2,d1/d0);moveBy((n[0]-o[0])/2,(n[1]-o[1])/2)}
  else moveBy(n[0]-o[0],n[1]-o[1]);ptr.set(e.pointerId,n);last=performance.now()});
let last=0;
const up=e=>{ptr.delete(e.pointerId);if(!ptr.size){drag=null;stage.classList.remove('tirando');if(performance.now()-last>90||calm)vel=[0,0]}};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
stage.addEventListener('wheel',e=>{if(view!=='explorar')return;e.preventDefault();stop();hint();zoomAt(e.clientX,e.clientY,Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-120,120)*.0032))},{passive:false});
stage.addEventListener('dblclick',e=>{if(view!=='explorar')return;const p=unproj(e.clientX,e.clientY);if(p){stop();flyTo(p.lon,p.lat,Math.min(kMax,cam.k*2.4))}});
gc.addEventListener('keydown',e=>{const s=60,m={ArrowLeft:[s,0],ArrowRight:[-s,0],ArrowUp:[0,s],ArrowDown:[0,-s]}[e.key];if(view!=='explorar')return;if(m){e.preventDefault();stop();moveBy(...m)}else if(e.key==='+'||e.key==='-'){stop();zoomAt(cam.cx,cam.cy,e.key==='+'?1.4:1/1.4)}});
function hint(){$('#pista').classList.add('ido')}

/* ---------- selección y ficha ---------- */
const ficha=$('#ficha');
function fit(items){const v=norm([0,1,2].map(i=>items.reduce((s,x)=>s+x.v[i],0))),sp=Math.max(...items.map(a=>ang(a.v,v))),f=frame(),p=toLL(v);
  let k=sp<.0008?Math.max(2600,cam.k):clamp(Math.max(140,Math.min(W-(wide()?680:70),H-HD-(wide()?160:224+H*.38)))*.42/Math.sin(sp),f.r,6500);
  if(cam.flat)k*=Math.cos(p.lat);return {...p,k}}
function mark(p){if(visit.has(p))return;visit.add(p);paintPaises();if(visit.size===ORD.length)$('#paso').classList.add('fin')}
function openGroup(g,o={}){stopSoft();sel={items:g.items,one:g.items.length===1?g.items[0]:null,tit:g.tit};g.items.forEach(a=>mark(a.pais));const t=fit(g.items);flyTo(t.lon,t.lat,g.items.length===1?Math.max(t.k*.6,Math.min(cam.k,4000)):t.k,{arc:g.items});render()}
function openOne(a){stopSoft();mark(a.pais);sel={items:sel&&sel.items.includes(a)?sel.items:A.filter(x=>x.pais===a.pais),one:a};const k=(cam.flat?Math.cos(a.lat):1)*2400;flyTo(a.lon,a.lat,Math.max(k,Math.min(cam.k,5000)),{arc:[a]});render()}
function openPais(c,keep){const it=activos().filter(a=>a.pais===c);if(!it.length)return;if(!keep)stopSoft();mark(c);sel={items:it,one:null,tit:RP.cn[c]};const t=destino(it);flyTo(t.lon,t.lat,t.k,{arc:it,viaje:true});render()}
const destino=it=>{const t=fit(it);if(it.length===1)t.k=1500*(cam.flat?.8:1);return t};
function closeF(){endTour();sel=null;render();dirty=true;const f=frame();flyTo(cam.lon,cam.lat,cam.k,{d:400})}
function stopSoft(){touched=true;endTour();hint()}
function shiftLat(){}
const NOM=it=>{const p=[...new Set(it.map(a=>RP.cn[a.pais]))];return p.length>2?p.length+' países':p.join(' y ')};
function render(){
  dirty=true;ficha.hidden=!sel;paintPaises();if(!sel)return;
  if(sel.one){const a=sel.one,l=sel.items.length>1?sel.items:A.filter(x=>x.pais===a.pais),i=l.indexOf(a);
    ficha.innerHTML=cab([a.pais],a.ref,esc(a.ciudad),a)+'<dl><div><dt>Tipo</dt><dd>'+esc(a.tipo)+'</dd></div>'+(a.hab?'<div><dt>Tamaño</dt><dd>'+esc(a.hab)+'</dd></div>':'')+'<div><dt>Precio</dt><dd>'+esc(BANDA(a))+'</dd></div></dl><a class="btn btn-red" id="f-int" href="#invertir">Me interesa este activo</a>'+(l.length>1?'<div class="pasa"><button id="f-ant">Anterior</button><span>'+(i+1)+' de '+l.length+'</span><button id="f-sig">Siguiente</button></div><button class="lnk" id="f-vol">Ver los '+l.length+'</button>':'');
    $('#f-vol')&&($('#f-vol').onclick=()=>{sel={items:l,one:null};const t=fit(l);flyTo(t.lon,t.lat,t.k);render()});
    const mv=d=>()=>{sel.items=l;openOne(l[(i+d+l.length)%l.length])};if(l.length>1){$('#f-ant').onclick=mv(-1);$('#f-sig').onclick=mv(1)}
    $('#f-int').onclick=()=>window.interes(a,RP.cn[a.pais]);
  }else{
    const ps=[...new Set(sel.items.map(a=>a.pais))],ct=new Map();sel.items.forEach(a=>ct.set(a.cat,(ct.get(a.cat)||0)+1));
    ficha.innerHTML=cab(ps,sel.tit||NOM(sel.items),sel.items.length+(sel.items.length>1?' activos':' activo'))+'<p class="ctas-t">'+[...ct].sort((a,b)=>b[1]-a[1]).map(x=>'<span><b>'+x[1]+'</b> '+esc(x[1]===1&&UNO[x[0]]||x[0])+'</span>').join('')+'</p><ul class="lista">'+sel.items.map(a=>'<li><button data-a="'+a.i+'"><b>'+esc(a.ref)+'</b><span>'+esc(a.ciudad)+'</span><span>'+esc(a.tipo)+'</span><em>'+esc(BANDA(a))+'</em></button></li>').join('')+'</ul>';
    ficha.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>openOne(A[+b.dataset.a]));
  }
  ficha.querySelector('.x').onclick=closeF;ficha.scrollTop=0;
}
const UNO={'Hoteles y alojamientos':'Hotel o alojamiento','Hoteles por reformar':'Hotel por reformar','Terrenos':'Terreno','Proyectos':'Proyecto','Viñedos':'Viñedo','Locales comerciales':'Local comercial','Bodegas':'Bodega'};
const ban=c=>'<span class="ban" aria-hidden="true">'+(RP.ban[c]?'<svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice">'+RP.ban[c]+'</svg>':c)+'</span>';
/* silueta del país con sus activos en rojo; si no la hay, la cabecera se queda solo con la bandera */
function silueta(c,uno){const m=RP.sil[c];if(!m)return '';const P=a=>[(a.lon/rad-m.x)*m.kx,(m.y-a.lat/rad)*m.ky],l=activos().filter(a=>a.pais===c&&a!==uno);if(uno)l.push(uno);
  return '<svg class="sil" viewBox="-6 -6 '+(m.w+12)+' '+(m.h+12)+'" preserveAspectRatio="xMaxYMid meet" aria-hidden="true"><path d="'+m.d+'"/>'+l.map(a=>{const [x,y]=P(a);return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(a===uno?5:uno?2:3)+'"'+(uno&&a!==uno?' class="t"':'')+'/>'}).join('')+'</svg>'}
const cab=(ps,tit,sub,uno)=>'<div class="ct">'+(ps.length===1?silueta(ps[0],uno):'')+'<div class="bs-l">'+ps.map(ban).join('')+'</div>'+X+'<h2>'+esc(tit)+'</h2><p class="lug">'+sub+'</p></div>';
const X='<button class="x" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

/* ---------- países, filtros y botones ---------- */
const paisesDe=()=>{const h=[...new Set(A.map(a=>a.pais))];return ['VE','DO','US','MX','CO','AR','CL','PY','ES','GR'].filter(c=>h.includes(c)).concat(h.filter(c=>!'VE DO US MX CO AR CL PY ES GR'.split(' ').includes(c)))};
let ORD=paisesDe();
function paintPaises(){const ac=activos();
  $$('.paises').forEach(u=>u.innerHTML=ORD.map(c=>{const n=ac.filter(a=>a.pais===c).length,cur=sel&&sel.items.every(a=>a.pais===c);return '<button data-p="'+c+'"'+(n?'':' disabled')+(cur?' aria-current="true"':'')+' class="'+(visit.has(c)?'visto':'')+'">'+ban(c)+'<span>'+RP.cn[c]+'</span><b>'+n+'</b></button>'}).join(''));
  $('#tot').textContent=ac.length===A.length?A.length+' activos en '+ORD.length+' países':ac.length+' de '+A.length+' activos';
  $('#pn').textContent=visit.size?'Ha visitado '+visit.size+' de '+ORD.length+' países':'Elija un país y volamos hasta él';
  $('#pb').innerHTML=ORD.map((c,i)=>'<i class="'+(i<visit.size?'on':'')+'"></i>').join('');
}
$$('.paises').forEach(u=>u.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)openPais(b.dataset.p)}));
const tb=$('#t-btn'),tl=$('#t-lista');
window.tipos=()=>{const m=new Map();A.filter(a=>!banda||a.banda===banda).forEach(a=>m.set(a.cat,(m.get(a.cat)||0)+1));return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'es')).map(([n,c])=>({n,c,nuevo:A.some(a=>a.cat===n&&a.nuevo)}))};
function paintTipos(){const l=window.tipos(),OK='<span class="sello"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  tl.querySelector('div').innerHTML=[{n:'',c:l.reduce((s,x)=>s+x.c,0)},...l].map(x=>{const on=x.n?filtro.has(x.n):!filtro.size;return '<button type="button" role="checkbox" data-t="'+esc(x.n)+'" aria-checked="'+on+'" class="'+(on?'visto':'')+'">'+OK+'<span>'+(x.n?esc(x.n):'Todos los tipos')+(x.nuevo?' <em>Nuevo</em>':'')+'</span><b>'+x.c+'</b></button>'}).join('');
  tb.firstElementChild.textContent=!filtro.size?'Todos los tipos':filtro.size===1?[...filtro][0]:filtro.size+' tipos';tb.classList.toggle('on',!!filtro.size);}
const abreT=v=>{tl.hidden=!v;tb.setAttribute('aria-expanded',v);if(v)hint()};
tb.onclick=()=>abreT(tl.hidden);
tl.querySelector('div').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=b.dataset.t;if(!t)filtro.clear();else filtro.has(t)?filtro.delete(t):filtro.add(t);refil();[...tl.querySelectorAll('[data-t]')].find(x=>x.dataset.t===t).focus()};
document.addEventListener('pointerdown',e=>{if(!tl.hidden&&!e.target.closest('.tipos'))abreT(false)});
tl.parentElement.addEventListener('keydown',e=>{const l=[...tl.querySelectorAll('button')];if(e.key==='Escape'&&!tl.hidden){e.stopPropagation();abreT(false);tb.focus()}else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!tl.hidden){e.preventDefault();const i=l.indexOf(document.activeElement);l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus()}});
/* lo que hará la web real al publicar o retirar un activo: lista, mapa y formulario se ponen al día */
window.catalogo={add(x){if(x.nombrePais&&!RP.cn[x.pais])RP.cn[x.pais]=x.nombrePais;RP.act.push([x.ref,x.ciudad,x.pais,x.lat,x.lon,0,x.tipo,x.hab||'',x.banda||0,x.mon||'EUR']);const a={hab:'',banda:0,mon:'EUR',g:0,...x,i:A.length,lat:x.lat*rad,lon:x.lon*rad,nuevo:x.nuevo!==false};a.v=vec(a.lon,a.lat);a.cat=catDe(a);A.push(a);alDia()},
  quitaNuevos(){for(let i=A.length-1;i>=0;i--)if(A[i].nuevo){if(prevA===A[i])prevA=null;A.splice(i,1)}arc=null;filtro=new Set([...filtro].filter(t=>A.some(a=>a.cat===t)));alDia()}};
function alDia(){ORD=paisesDe();refil();paintTipos();dispatchEvent(new Event('catalogo'))}

$('#banda').onchange=e=>{banda=+e.target.value;refil()};
function refil(){paintTipos();if(sel){const k=activos();sel.items=sel.items.filter(a=>k.includes(a));if(!sel.items.length||(sel.one&&!k.includes(sel.one)))sel=null}regroup(true);render();paintPaises()}
$('#z-mas').onclick=()=>{touched=true;hint();pausa(true);flyTo(cam.lon,cam.lat,Math.min(kMax,cam.k*1.8),{d:350})};
$('#z-men').onclick=()=>{touched=true;hint();pausa(true);flyTo(cam.lon,cam.lat,Math.max(kMin(),cam.k/1.8),{d:350})};
$('#todo').onclick=()=>{stopSoft();closeF();const f=frame();flyTo(cam.flat?0:cam.lon,cam.flat?.3:.24,cam.flat?f.fw:f.r,{dip:false});touched=false};
$('#azar').onclick=()=>{let l=activos().filter(a=>!sel||a!==sel.one);if(sel&&sel.one){const o=l.filter(a=>a.pais!==sel.one.pais);if(o.length)l=o}if(l.length){const ps=[...new Set(l.map(a=>a.pais))],p=ps[Math.random()*ps.length|0];l=l.filter(a=>a.pais===p);openOne(l[Math.random()*l.length|0])}};
/* viaje guiado: si se toca el mapa o se desplaza la tarjeta se detiene, y a los 2 s sin tocar nada sigue por donde iba */
const espera=ms=>{tour.at=performance.now()+ms;clearTimeout(tour.tm);tour.tm=setTimeout(tour.nx,ms);bt()};
function endTour(){if(tour){clearTimeout(tour.tm);clearTimeout(tour.re);tour=null;bt()}}
function pausa(mov){if(!tour)return;if(!tour.pausa){tour.pausa=true;tour.queda=Math.max(1500,tour.at-performance.now());clearTimeout(tour.tm);bt()}
  if(mov)tour.mov=true;clearTimeout(tour.re);tour.re=setTimeout(sigue,2000)}
function sigue(){if(!tour)return;if(ptr.size||document.hidden){tour.re=setTimeout(sigue,2000);return}tour.pausa=false;let q=tour.queda;
  if(tour.mov&&sel){tour.mov=false;vel=[0,0];const t=destino(sel.items);flyTo(t.lon,t.lat,t.k,{dip:false,d:1100});q=Math.max(q,2600)}espera(q)}
const bt=()=>{const b=$('#viaje');b.setAttribute('aria-pressed',!!tour);b.querySelector('span').textContent=tour?tour.pausa?'Viaje en pausa':'Parar el viaje':'Viaje guiado'};
['wheel','touchmove'].forEach(n=>ficha.addEventListener(n,()=>pausa(),{passive:true}));
ficha.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))pausa()});
ficha.addEventListener('scroll',()=>{if(tour&&tour.pausa)pausa()},{passive:true});
$('#viaje').onclick=()=>{if(tour){endTour();return}touched=true;hint();prevA=null;arc=null;const l=ORD.filter(c=>activos().some(a=>a.pais===c));let i=0;
  tour={nx(){if(view!=='explorar'||i>=l.length){endTour();if(view==='explorar')$('#todo').click();return}openPais(l[i++],true);espera(calm?3000:(anim?anim.d:0)+2600)}};tour.nx()};
$$('[data-m]').forEach(b=>b.onclick=()=>setFlat(b.dataset.m==='plano'));
function setFlat(v){if(!!cam.flat===v)return;stopSoft();stage.classList.add('cambia');setTimeout(()=>{cam.flat=v?1:0;const f=frame(),ll=sel?toLL(norm([0,1,2].map(i=>sel.items.reduce((s,x)=>s+x.v[i],0)))):null;
  if(sel)cam.k=clamp(v?cam.k*Math.cos(cam.lat):cam.k/Math.cos(cam.lat),kMin(),kMax);else{cam.k=v?f.fw:f.r;cam.lat=v?.42:.24;if(v)cam.lon=-.1}
  $$('[data-m]').forEach(x=>x.setAttribute('aria-pressed',(x.dataset.m==='plano')===v));regroup(true);dirty=true;stage.classList.remove('cambia')},calm?0:200)}

/* ---------- apartados ---------- */
function go(v,push=true){
  if(!['inicio','explorar','invertir','nosotros'].includes(v))v='inicio';const ch=v!==view;view=v;document.body.dataset.v=v;
  if(push&&location.hash.slice(1)!==v)location.hash=v;$$('[data-nav]').forEach(a=>a.dataset.nav===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(v!=='explorar'){endTour();if(cam.flat){cam.flat=0;$$('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m==='globo'))}sel=null;render()}
  if(ch){scrollTo(0,0);const f=frame();if(v==='invertir')lugar(foco);else if(v==='nosotros'){foco='';regroup(true);flyTo(cam.lon,.24,f.r,{dip:false,d:900})}else flyTo(cam.lon,v==='inicio'?.24:cam.lat,f.r,{dip:false,d:1000})}
  regroup(true);dirty=true;
}
function lugar(c){foco=c;regroup(true);dirty=true;if(view!=='invertir')return;const f=frame(),it=A.filter(a=>a.pais===c);
  if(it.length){const p=toLL(norm([0,1,2].map(i=>it.reduce((s,x)=>s+x.v[i],0))));flyTo(p.lon,p.lat*.8,f.r,{dip:false,d:1300})}else flyTo(cam.lon,.3,f.r,{dip:false,d:900})}
function alMapa(){const c=view==='invertir'?foco:'';go('explorar');if(c)openPais(c)}
let movido=0;
stage.addEventListener('pointerdown',()=>movido=0,true);stage.addEventListener('pointermove',e=>{movido+=Math.abs(e.movementX)+Math.abs(e.movementY)},true);
stage.addEventListener('click',e=>{if(view!=='explorar'&&movido<8&&!e.target.closest('button')&&unproj(e.clientX,e.clientY))alMapa()});
stage.addEventListener('pointermove',e=>stage.classList.toggle('sobre',view!=='explorar'&&!!unproj(e.clientX,e.clientY)));
$('#irmapa').onclick=e=>{e.stopPropagation();alMapa()};
window.globo={go,lugar,pinta(){dirty=true},ban,filtra(t){banda=0;$('#banda').value='0';filtro=new Set([t]);refil();go('explorar')}};
addEventListener('hashchange',()=>go(location.hash.slice(1),false));
addEventListener('resize',resize);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sel&&!e.defaultPrevented)closeF()});
if(gl){try{initGL()}catch(e){console.error(e);document.body.classList.add('singl')}}else document.body.classList.add('singl');
resize();paintPaises();paintTipos();
const h0=location.hash.slice(1);if(h0&&h0!=='inicio'){go(h0,false);anim=null;const f=frame();cam.k=f.r;cam.cx=f.cx;cam.cy=f.cy}
regroup(true);document.fonts&&document.fonts.ready.then(()=>dirty=true);document.fonts&&document.fonts.load('600 12px Poppins').then(()=>dirty=true);
requestAnimationFrame(step);
window.__cam=cam;
}
