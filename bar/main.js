// El bar: carga, cámara por clics, puertas, fichas y juegos.
import*as THREE from'three';
import{build,BOARD,DOOR,ROOMS}from'./scene.js';
import{U,TEX,makeMats,mesh,chunks,makePost}from'./render.js';
import{CHALK}from'./textures.js';
import{FOTOS,NAME}from'./cuartos.js';
import{Tetris}from'./tetris.js';
import*as PI_ from'./pinta.js';
const $=i=>document.getElementById(i),cv=$('c'),V3=THREE.Vector3,CL=THREE.MathUtils.clamp,LERP=THREE.MathUtils.lerp,SS=THREE.MathUtils.smoothstep;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches,Q=new URLSearchParams(location.search);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),damp=(a,b,l,dt)=>a+(b-a)*(1-Math.exp(-l*dt)),tick=()=>new Promise(r=>setTimeout(r,0));
const prog=(p,t)=>{$('carga').firstChild.style.width=p*100+'%';if(t)$('entrar').textContent=t};
const byId=Object.fromEntries(ROOMS.map(r=>[r.id,r]));
/* a point given in the doorway's own frame (x to the side, z towards the bar) */
const inRoom=(r,x,y,z)=>new V3(x,y,z).applyAxisAngle(new V3(0,1,0),r.ry).add(new V3(r.x,0,r.z));

/* ---------- versión en texto ---------- */
const asText=on=>{document.body.classList.toggle('texto',on);$('bar3d').hidden=on;$('texto').hidden=!on;if(!on&&!started)boot()};
let started=false;
$('atexto').onclick=()=>{asText(true);scrollTo(0,0)};$('a3d').onclick=()=>asText(false);

let R,scene,cam,S,post,ready=false,fireM,dartG,solidG,hands=[],leaf={},rooms={},cubes={},halo,front,ball,bell,tet,mango;
const img=async u=>createImageBitmap(await(await fetch(u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
const tex=b=>{const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
async function init(){
  R=new THREE.WebGLRenderer({canvas:cv,antialias:false,preserveDrawingBuffer:Q.has('prueba'),powerPreference:'high-performance'});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.toneMapping=THREE.NoToneMapping;
  const gi=R.getContext().getExtension('WEBGL_debug_renderer_info'),gpu=gi?R.getContext().getParameter(gi.UNMASKED_RENDERER_WEBGL):'';if(/Intel|SwiftShader|Mali|Adreno/i.test(gpu)){q=.72;window.MS??=2}
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(60,1,.05,60);cam.rotation.order='YXZ';scene.background=new THREE.Color(.006,.011,.022);
  prog(.05,'Cargando luz…');const v='?v=5',P=['lm.webp','lmdir.webp','lmfire.webp','vtx.png'].map(n=>img('bar/'+n+v)),ph=document.querySelectorAll('#texto [data-item] img'),F=[...ph].map(e=>img(e.getAttribute('src')).then(b=>FOTOS[e.closest('article').dataset.item]=b).catch(()=>{}));
  const fonts=Promise.race([Promise.all(['"IM Fell English SC"','"IM Fell English"','"Cabin Sketch"'].map(f=>document.fonts.load('40px '+f).catch(()=>{}))),new Promise(r=>setTimeout(r,3500))]);
  let n=0;P.forEach(p=>p.then(()=>prog(.05+.1*++n)));const[lm,ld,lf,vx]=await Promise.all(P);await Promise.all(F);await fonts;
  prog(.5,'Puliendo la barra…');await tick();S=build();U.lm.value=tex(lm);U.ld.value=tex(ld);U.lf.value=tex(lf);
  const c=new OffscreenCanvas(vx.width,vx.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(vx,0,0);const d=g.getImageData(0,0,vx.width,vx.height).data,hh=vx.width*vx.height/2,vt=new Uint8Array(hh*4);for(let i=0;i<hh;i++){vt[i*4]=d[i*4];vt[i*4+1]=d[i*4+1];vt[i*4+2]=d[i*4+2];vt[i*4+3]=d[(i+hh)*4]}
  const mats=makeMats(R),G={};S.spots.pivots.door=new V3(DOOR.x0,0,.1);
  const group=k=>{if(!k)return scene;if(G[k])return G[k].in;const p=S.spots.pivots[k],a=new THREE.Group(),b=new THREE.Group();if(p){a.position.copy(p);b.position.copy(p).negate()}a.add(b);scene.add(a);G[k]=a;a.in=b;return b};
  let k=0;for(const b of S.buckets.values()){{const m=mesh(b,vt,mats);b.grp?group(b.grp).add(m):scene.add(...chunks(m))}prog(.5+.28*++k/S.buckets.size,'Pintando letreros…');if(k%8==0)await tick()}
  front=G.door;ball=G.ball;bell=G.bell;for(const r of ROOMS){leaf[r.id]=G['d_'+r.id];rooms[r.id]=G['r_'+r.id]}rooms.fuera.add(ball);rooms.cuenta.add(bell);
  mango=PI_.pluck(scene,new THREE.Box3(new V3(-1.66,1.452,PI_.TAP.z-.03),new V3(-1.58,1.66,PI_.TAP.z+.03)),new V3(-1.62,1.455,PI_.TAP.z));
  /* moving bits share one lit look */
  solidG=(geo,m,e=[.5,.38,.24])=>{const n=geo.attributes.position.count,q=geo.index?[...geo.index.array]:[...Array(n).keys()],enc=v=>Math.cbrt(v/6)*255;return mesh({pos:geo.attributes.position.array,nor:geo.attributes.normal.array,uv:geo.attributes.uv.array,idx:q,vi:Array(n).fill(0),lmuv:new Float32Array(n*2).fill(-1),mat:m},new Uint8Array([...e.map(enc),0]),mats)};
  const la=(m,p)=>{const g=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),14);g.rotateX(Math.PI/2);return solidG(g,m)};
  dartG=()=>{const G=new THREE.Group();G.add(la('ir',[[.0002,-.03],[.0011,-.004],[.0011,0]]),la('br',[[.0011,0],[.003,.004],[.0033,.012],[.0033,.044],[.0022,.05]]),la('bl',[[.0021,.05],[.0021,.092],[.0012,.096]]));for(let i=0;i<2;i++){const f=new THREE.Shape([[0,.092],[.018,.108],[.018,.13],[0,.134],[-.018,.13],[-.018,.108]].map(q=>new THREE.Vector2(...q)));const g=new THREE.ExtrudeGeometry(f,{depth:.0008,bevelEnabled:false});g.translate(0,0,-.0004);g.rotateX(Math.PI/2);g.rotateZ(i*Math.PI/2);G.add(solidG(g,'flight',[1.1,.9,.65]))}return G};
  for(const[l,w]of[[.052,.006],[.076,.004],[.082,.0015]]){const g=new THREE.BoxGeometry(.0012,l,w);g.translate(0,l*.42,0);const h=solidG(g,'bl');h.position.copy(S.spots.clock);h.position.x-=.002*hands.length;scene.add(h);hands.push(h)}
  /* fire: a few crossed sheets of moving noise */
  fireM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:U.time,o:{value:0}},vertexShader:'varying vec2 v;varying float s;void main(){v=uv;s=position.z*9.;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);s=instanceMatrix[3].x*7.+instanceMatrix[3].y*3.+instanceMatrix[3].z*11.;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'varying vec2 v;varying float s;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08;}void main(){vec2 p=v;float y=p.y;float sw=(fb(vec2(p.x*2.+s,y*1.6-t*1.5))-.5)*.55*y;float x=(p.x-.5+sw)*2.;float tongues=.55+.6*n(vec2(p.x*5.+s*3.,t*1.1+s));float f=fb(vec2(p.x*5.+s*5.,y*2.6-t*2.5));float w=1.-smoothstep(.15,.95,abs(x));float d=w*(1.15*tongues-y*1.35)+(f-.5)*1.0*(.25+y);d*=smoothstep(0.,.08,y);float a=smoothstep(.08,.55,d);vec3 c=mix(vec3(1.,.11,.008),vec3(1.,.34,.05),smoothstep(.12,.6,d));c=mix(c,vec3(1.,.62,.2),smoothstep(.6,1.1,d));gl_FragColor=vec4(c*a*.8,1.);}'});
  const fp=S.spots.fire,fi=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),fireM,4);[[0,.27,.66,.74],[.09,.23,.42,.56],[-.1,.21,.46,.6],[.03,.2,.34,.8]].forEach(([z,y,w,h],i)=>{const m=new THREE.Matrix4().compose(new V3(fp.x+(i-1.5)*.055,.185+h/2,fp.z+z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-Math.PI/2+(i-1.5)*.16,0)),new V3(w,h,1));fi.setMatrixAt(i,m)});fi.frustumCulled=false;fi.renderOrder=4;scene.add(fi);
  air();spill();scoreInit();tet=new Tetris(TEX.tetris,()=>burst(300,.05,.12,'lowpass'));
  prog(.82,'Encendiendo lámparas…');await tick();
  const cube=(p,s)=>{const t=new THREE.WebGLCubeRenderTarget(s,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),c=new THREE.CubeCamera(.05,60,t);c.position.copy(p);scene.add(c);c.update(R,scene);scene.remove(c);return t};
  const old=[];for(let r=0;r<2;r++){for(const id in rooms)rooms[id].visible=false;const a=[];for(const[u,p,s]of[[U.cA,U.pA,256],[U.cB,U.pB,256],[U.cC,U.pC,256],[U.cM,U.pM,512]]){a.push([u,cube(p.value,s)]);await tick()}a.forEach(([u,t])=>{u.value=t.texture;old.push(t)});U.env.value=1;prog(.86+.04*r)}old.slice(0,4).forEach(t=>t.dispose());
  U.env.value=0;for(const r of ROOMS){for(const id in rooms)rooms[id].visible=id==r.id;cubes[r.id]=cube(inRoom(r,0,1.45,r.e/2),256).texture;prog(.94+.01*ROOMS.indexOf(r));await tick()}U.env.value=1;
  for(const r of ROOMS){const u=mats('g_'+r.id).uniforms,a=inRoom(r,-r.hw,0,-.2),b=inRoom(r,r.hw,2.6,r.e);u.gC.value=cubes[r.id];u.gA.value.copy(a).min(b);u.gB.value.copy(a).max(b);u.gP.value.copy(inRoom(r,0,1.45,r.e/2));u.gOn.value=1}
  post=makePost(R);targets();ready=true;size();useRoom('casa');set(POSE.calle());prog(1,'Entrar');$('entrar').disabled=false;$('carga').style.visibility='hidden';requestAnimationFrame(loop)}

/* damp air: halos round the lamps, drizzle in the street, dust indoors */
function air(){const L=S.lights.filter(l=>!l.fire),g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=[],c=[];for(const l of L){const o=l.p[2]>.3,m=Math.max(...l.c);if(l.p[0]<-3.3&&l.p[2]>-7.2&&l.p[2]<-1.5||l.d||l.p[0]>3.72||l.p[2]<-10.85)continue;const s=o?(m>4?2.6:1.1):m<.1?.09:Math.min(.55,.3+m*.2);a.push(...l.p,s);const k=(o?.05:m<.1?.1:.045)/m;c.push(...l.c.map(v=>v*k))}g.setAttribute('ip',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('ic',new THREE.InstancedBufferAttribute(new Float32Array(c),3));g.instanceCount=a.length/4;
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};const h=new THREE.Mesh(g,new THREE.ShaderMaterial({...add,vertexShader:'attribute vec4 ip;attribute vec3 ic;varying vec2 v;varying vec3 c;void main(){v=position.xy;c=ic;vec4 p=viewMatrix*vec4(ip.xyz,1.);p.xy+=position.xy*ip.w;p.z+=min(.12,ip.w);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 v;varying vec3 c;void main(){float r=length(v);float a=max(0.,1.-r);gl_FragColor=vec4(c*a*a*(.35+.65*a*a*a),1.);}'}));h.frustumCulled=false;h.renderOrder=5;scene.add(h);
  const N=900,P=new Float32Array(N*6),E=new Float32Array(N*2);for(let i=0;i<N;i++){const x=Math.random()*14-7,y=Math.random()*7,z=1.25+Math.random()*8;P.set([x,y,z,x,y,z],i*6);E[i*2+1]=1}const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(P,3));rg.setAttribute('e',new THREE.BufferAttribute(E,1));const rn=new THREE.LineSegments(rg,new THREE.ShaderMaterial({...add,uniforms:{t:U.time},vertexShader:'attribute float e;uniform float t;varying float a;void main(){vec3 p=position;float s=fract(sin(dot(p.xz,vec2(12.9,78.2)))*43758.5);p.y=mod(p.y-t*(6.+2.*s),7.)-.1+e*.16;p.x+=e*.012;float d=min(distance(p,vec3(-3.3,2.74,2.3)),distance(p,vec3(5.4,2.74,2.3)));a=.018+.34/(1.+d*d*1.6);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.82,.6)*a*.55,1.);}'}));rn.frustumCulled=false;rn.renderOrder=5;scene.add(rn);
  const M=260,D=new Float32Array(M*3);for(let i=0;i<M;i++)D.set([Math.random()*7-3.5,.4+Math.random()*2.4,-Math.random()*10.6],i*3);const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(D,3));const du=new THREE.Points(dg,new THREE.ShaderMaterial({...add,uniforms:{t:U.time},vertexShader:'uniform float t;varying float a;void main(){vec3 p=position;p+=vec3(sin(t*.11+p.y*9.),sin(t*.07+p.x*7.),cos(t*.09+p.z*5.))*.22;vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(5./-q.z,1.,4.);a=.10*smoothstep(.25,.9,-q.z)*(.5+.5*sin(t*.6+p.x*31.));}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.8,.52)*a*smoothstep(.5,.1,d),1.);}'}));du.frustumCulled=false;du.renderOrder=5;scene.add(du)}

/* warm light falling through a door as it opens */
function spill(){for(const r of ROOMS){const g=new THREE.PlaneGeometry(1.9,1.9);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{o:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float o;void main(){float y=v.y,w=.24+.2*(1.-y);float a=smoothstep(w,w-.16,abs(v.x-.5))*pow(max(y,0.),1.6);gl_FragColor=vec4(vec3(.5,.27,.11)*a*o*.5,1.);}'}));m.position.copy(inRoom(r,0,.012,.95));m.rotation.y=r.ry;m.renderOrder=4;m.visible=false;scene.add(m);r.spill=m;const k=new THREE.Mesh(new THREE.PlaneGeometry(1.1,2.2),new THREE.MeshBasicMaterial({color:0x040201}));k.position.copy(inRoom(r,0,1.08,-.16));k.rotation.y=r.ry;scene.add(k);r.dark=k;const s=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.5),new THREE.MeshBasicMaterial({color:0x080402}));s.position.copy(inRoom(r,0,-.006,0));s.rotation.set(-Math.PI/2,0,r.ry);scene.add(s)}}

/* ---------- what can be clicked ---------- */
const hot=[];const zone=(w,h,d,p,ry,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d));m.position.copy(p);m.rotation.y=ry;m.updateMatrixWorld();m.userData=o;hot.push(m);return m};
const label=id=>{const e=document.querySelector(`#texto [data-item="${id}"] h3`);return e?e.textContent.trim():{balon:'Patear el balón',campana:'Tocar la campana'}[id]};
function targets(){
  for(const r of ROOMS){const o={room:'hub',door:r.id,t:NAME(r.id)};zone(1.15,2.5,.16,inRoom(r,0,1.25,0),r.ry,o);if(r.ry)zone(.12,.42,.8,inRoom(r,.66,2.3,.43),r.ry,o)}
  for(const i of S.spots.items){i.ry=Math.atan2(i.n.x,i.n.z);i.t=label(i.id);zone(i.w+.08,i.h+.08,i.act?.24:.05,i.p,i.ry,{room:i.room,item:i.id,act:i.act,t:i.t,i})}
  zone(1.2,1.3,.1,new V3(BOARD.x,BOARD.y,BOARD.z),0,{room:'hub',go:'dardos',t:'Jugar dardos'});
  for(const z of[-3.55,-5.45])zone(.4,.75,.85,new V3(-1.62,1.42,z),0,{room:'hub',go:'grifos',t:'Servir una pinta'});
  zone(.7,1.2,1.5,new V3(-3.3,.75,-8.95),0,{room:'hub',go:'piano',t:'Tocar el piano'});zone(.16,.1,1.36,new V3(-3.125,.72,PX.z),0,{room:'piano',key:1,t:'Toca una tecla'});zone(.05,.34,.46,new V3(-3.35,.97,PX.z),0,{room:'piano',fn:piano,t:'Tocar la melodía'});zone(.6,.9,1,new V3(3.4,.5,-8.35),0,{room:'hub',fn:stoke,t:'Avivar el fuego'});
  zone(1.1,2.2,.3,new V3(.35,1.1,.1),0,{room:'calle',enter:1,t:'Entrar'});
  halo=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{o:{value:0},s:{value:new THREE.Vector2(1,1)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float o;uniform vec2 s;void main(){vec2 d=(.5-abs(v-.5))*s;float e=min(d.x,d.y);float a=smoothstep(0.,.05,e)*smoothstep(.14,.05,e);gl_FragColor=vec4(vec3(1.,.66,.28)*(a*.5+.035)*o,1.);}'}));halo.renderOrder=6;scene.add(halo)}

/* ---------- camera ---------- */
const cs={p:new V3(.35,1.64,5.4),yaw:0,pitch:.06,fov:60,sx:0,sy:0},off={x:0,y:0,tx:0,ty:0,dx:0,dy:0};let W=2,H=2,q=1,asp=1;
const panelW=()=>innerWidth>820?Math.min(430,innerWidth*.42):0,panelH=()=>innerWidth>820?0:innerHeight*.46;
const fovB=()=>asp<.8?74:asp<1.2?66:60;
/* stand square to a picture, far enough back to see it whole beside the card */
const facing=(p,n,w,h,o={})=>{const f=o.fov||46,pw=o.free?0:panelW(),ph=o.free?0:panelH(),vw=innerWidth-pw,vh=innerHeight-ph-(o.free?90:pw?60:70),t=Math.tan(f*Math.PI/360),d=CL(Math.max(h/2/t*innerHeight/vh,w/2/t*innerHeight/vw)*1.2,.45,o.max||2),y=o.y??p.y;return{p:new V3(p.x+n.x*d,CL(y,.7,2.1),p.z+n.z*d),yaw:Math.atan2(n.x,n.z),pitch:Math.atan2(p.y-CL(y,.7,2.1),d),fov:f,sx:pw/2,sy:ph?-ph/2+20:0}};
const POSE={
  calle:()=>({p:new V3(.35,1.6,asp<.8?6.4:5.4),yaw:0,pitch:asp<.8?.1:.13,fov:fovB(),lx:.12,ly:.06}),
  hub:()=>({p:new V3(-.35,1.62,-.62),yaw:asp<.8?-.42:asp<1.2?-.36:-.3,pitch:-.01,fov:fovB()+2,lx:asp<.8?.5:.34,ly:.1}),
  room:r=>({p:inRoom(r,0,1.56,asp<.8?-.55:-1.0),yaw:r.ry,pitch:r.id=='fuera'?-.13:-.02,fov:fovB(),lx:asp<.8?.75:.5,ly:.14}),
  dardos:()=>({p:new V3(BOARD.x,1.64,-8.12),yaw:0,pitch:.035,fov:asp<.8?40:30,lx:0,ly:0}),
  grifos:()=>pouring?POSE.cerca():POSE.lejos(),
  lejos:()=>({p:new V3(-.42,1.5,-3.42),yaw:Math.PI/2+.12,pitch:-.2,fov:asp<.8?64:50,lx:.1,ly:.05}),
  cerca:()=>({p:new V3(-1.04,1.37,-3.98),yaw:Math.PI/2+.22,pitch:-.12,fov:asp<.8?48:35,lx:.05,ly:.03}),
  piano:()=>({p:new V3(asp<.8?-2.5:-2.4,1.36,PX.z-(asp<.8?.1:0)),yaw:Math.PI/2,pitch:-.56,fov:asp<.8?56:52,lx:.22,ly:.12}),
  item:i=>({...facing(i.p,i.n,i.w,i.h,{max:!byId[i.room]?2.2:Math.abs(i.n.clone().applyAxisAngle(new V3(0,1,0),-byId[i.room].ry).x)>.7?byId[i.room].hw*2-.25:2.7}),lx:.03,ly:.02})};
let at={room:'calle',item:null},pose=null,trip=null,want=new Set();
const set=p=>{pose=p;cs.p.copy(p.p);cs.yaw=p.yaw;cs.pitch=p.pitch;cs.fov=p.fov;cs.sx=p.sx||0;cs.sy=p.sy||0};
const poseOf=a=>a.item?POSE.item(S.spots.items.find(i=>i.id==a.item)):byId[a.room]?POSE.room(byId[a.room]):POSE[a.room]();
/* the walk: a smooth line through the middle of the room, never through furniture */
const inside=()=>ROOMS.find(r=>{const v=cs.p.clone().sub(new V3(r.x,0,r.z)).applyAxisAngle(new V3(0,1,0),-r.ry);return v.z<.05&&v.z>r.e&&Math.abs(v.x)<r.hw});
/* the start is where the camera really is, so a click halfway through a walk just changes course */
function route(a,b){const P=[{p:cs.p.clone()}],r0=inside(),out=cs.p.z>.6,r1=byId[b.room],Fr=r=>inRoom(r,0,1.62,1.25);let e=P[0].p;
  if(r0){P.push({p:inRoom(r0,0,1.6,.25),yaw:r0.ry});e=Fr(r0);P.push({p:e,yaw:r0.ry})}
  if(a.room=='grifos'){e=new V3(.35,1.62,-3.4);P.push({p:e})}
  const end=pose=poseOf(b),t=r1?Fr(r1):end.p,rs=e.x>1.9&&t.x>1.9&&e.z>-7.2&&t.z>-7.2;
  if(out){e=new V3(.35,1.62,.9);P.push({p:e});if(b.room!='hub')P.push({p:e=new V3(.35,1.62,-.9)})}
  if(!rs){const mid=[[.9,-2.2],[.95,-4.4],[.85,-6.4]].filter(([,z])=>e.z>t.z?z<e.z-.9&&z>t.z+1.3:z>e.z+1.1&&z<t.z-.9);if(e.z<t.z)mid.reverse();for(const[x,z]of mid)P.push({p:new V3(x,1.62,z)})}
  if(r1){P.push({p:Fr(r1),yaw:r1.ry});P.push({p:inRoom(r1,0,1.6,.1),yaw:r1.ry})}
  P.push({p:end.p,yaw:end.yaw});
  const Pt=P.filter((x,i)=>!i||x.p.distanceTo(P[i-1].p)>.12);if(Pt.length<2)Pt.push({p:end.p.clone().add(new V3(.001,0,0)),yaw:end.yaw});
  const c=new THREE.CatmullRomCurve3(Pt.map(x=>x.p),false,'centripetal');c.arcLengthDivisions=300;const L=c.getLength(),ls=c.getLengths(300),y=Pt.map((x,i)=>({k:ls[Math.round(i/(Pt.length-1)*300)]/L,yaw:x.yaw}));return{c,L,y,T:CL(1.1+L/2.7,1.3,6.2),t:0}}
const yawAt=(R,k)=>{const Y=R.y;let i=0;while(i<Y.length-2&&Y[i+1].k<k)i++;const a=Y[i],b=Y[i+1],tan=()=>{const d=R.c.getTangentAt(CL(k+.06,0,1));return Math.atan2(-d.x,-d.z)};if(b.yaw==null)return a.yaw!=null&&i?a.yaw+wrap(tan()-a.yaw)*SS(k,a.k,b.k):tan();if(a.yaw!=null)return a.yaw+wrap(b.yaw-a.yaw)*SS(k,a.k,b.k);const f=SS(k,LERP(a.k,b.k,i?0:.05),b.k),s=tan();return s+wrap(b.yaw-s)*f};
async function go(room,item=null,o={}){
  if(!ready)return;if(at.room==room&&at.item==item)return;
  if(item&&trip&&!trip.lin&&at.room==room){trip.next=item;return}
  const from=at,to={room,item};closeCard();tag(null);$('aviso').classList.remove('on');off.dx=off.dy=0;$('marcador3d').hidden=room!='dardos';want=new Set([inside()?.id,room].filter(r=>byId[r]));
  if(byId[room]&&from.room!=room)useRoom(inside()?.id||room);
  at=to;bar();if(!o.hist&&from.room!=room&&room!='calle')history.pushState(null,'',byId[room]?'#'+room:location.pathname+location.search);
  if(calm){await fade(0);set(poseOf(to));land();fade(1);return}
  const near=from.room==room&&poseOf(to);if(near&&(byId[room]||cs.p.distanceTo(near.p)<4.5)){const p=near;trip={lin:1,a:{p:cs.p.clone(),yaw:cs.yaw+off.x,pitch:cs.pitch+off.y,fov:cs.fov,sx:cs.sx,sy:cs.sy},b:p,t:0,T:CL(.75+cs.p.distanceTo(p.p)*.45,.9,byId[room]?1.6:2.6)};off.x=off.y=0;pose=p}
  else{trip=route(from,to);trip.y0=cs.yaw+off.x;off.x=0;trip.pi=cs.pitch;trip.f0=cs.fov;trip.s0=[cs.sx,cs.sy];trip.to=to}
  if(item)setTimeout(()=>at==to&&openCard(item),calm?0:380)}
let hinted=false;
function land(){want=new Set([at.room].filter(r=>byId[r]));if(byId[at.room])useRoom(at.room);
  if(at.room=='hub'&&!hinted){hinted=true;say(touch?'Toca una puerta. Arrastra para mirar alrededor.':'Haz clic en una puerta. También funcionan los cuadros, los grifos, la diana, el piano y la chimenea.',7)}
  if(at.room=='dardos'&&!thrown.length&&!total)say('Haz clic en la diana donde quieras lanzar. Tienes tres dardos.',5);
  if(at.room=='grifos')setTimeout(pour,250);if(at.room=='piano'){say('Toca las teclas, o la partitura para oír la melodía.',5);setTimeout(piano,350)}if(calm&&at.item)openCard(at.item)}
const fade=v=>new Promise(r=>{const f=post.fin.uniforms.fade,a=f.value,t0=performance.now(),s=()=>{const k=Math.min(1,(performance.now()-t0)/220);f.value=LERP(a,v,k);k<1?requestAnimationFrame(s):r()};s()});
function useRoom(id){const r=byId[id];if(!r)return;U.cR.value=cubes[id];const a=inRoom(r,-r.hw,0,-.2),b=inRoom(r,r.hw,2.6,r.e);U.aR.value.copy(a).min(b);U.bR.value.copy(a).max(b);U.pR.value.copy(inRoom(r,0,1.45,r.e/2))}
let bobS=0,stepN=0,last0=new V3();
function sim(dt){
  if(trip){const t=trip;t.t+=dt;const u=Math.min(1,t.t/t.T),k=u*u*u*(u*(u*6-15)+10);
    if(t.lin){const{a,b}=t;cs.p.lerpVectors(a.p,b.p,k);cs.yaw=a.yaw+wrap(b.yaw-a.yaw)*k;cs.pitch=LERP(a.pitch,b.pitch,k);cs.fov=LERP(a.fov,b.fov,k);cs.sx=LERP(a.sx,b.sx||0,k);cs.sy=LERP(a.sy,b.sy||0,k)}
    else{const e=u<.5?2*u*u:1-2*(1-u)*(1-u),m=LERP(e,k,.35);cs.p.copy(t.c.getPointAt(CL(m,0,1)));const w=yawAt(t,m);t.y0+=wrap(w-t.y0)*(1-Math.exp(-(u>.8?9:4.2)*dt));cs.yaw=t.y0;cs.pitch=LERP(t.pi,pose.pitch,SS(u,.3,1));cs.fov=LERP(t.f0,pose.fov,SS(u,.1,1));cs.sx=LERP(t.s0[0],pose.sx||0,SS(u,0,.4));cs.sy=LERP(t.s0[1],pose.sy||0,SS(u,0,.4));
      const L=byId[t.to.room];if(L&&cs.p.distanceTo(inRoom(L,0,1.6,0))<2.2)useRoom(t.to.room)}
    if(u>=1){if(!t.lin)cs.yaw=t.y0;trip=null;if(!t.quiet)land();if(t.next)go(at.room,t.next)}}
  else if(pose){cs.yaw+=wrap(pose.yaw-cs.yaw)*(1-Math.exp(-5*dt));cs.p.lerp(pose.p,1-Math.exp(-5*dt));for(const k of['pitch','fov','sx','sy'])cs[k]=damp(cs[k],pose[k]||0,5,dt)}
  const lx=trip?0:pose?.lx||0,ly=trip?0:pose?.ly||0;off.x=damp(off.x,CL(off.tx*lx+off.dx,-1.1,1.1),trip?3:4,dt);off.y=damp(off.y,CL(off.ty*ly+off.dy,-.5,.5),4,dt);
  const mv=cs.p.distanceTo(last0);last0.copy(cs.p);if(trip&&!trip.lin&&mv<.5){bobS+=mv;const k=Math.floor(bobS/.78);if(k!=stepN){stepN=k;foot()}}
  /* doors */
  for(const r of ROOMS){const l=leaf[r.id],c=inRoom(r,0,1.6,0),open=want.has(r.id)&&(at.room==r.id&&!trip||cs.p.distanceTo(c)<2.5),T=open?1.78:hover?.door==r.id?.2:0,o=l.rotation.y;if(open!=!!r.o){r.o=open;if(started2)creak()}l.rotation.y=damp(o,T,open?3:3.4,dt);if(l.rotation.y<.002)l.rotation.y=0;rooms[r.id].visible=l.rotation.y>.004;r.dark.visible=!rooms[r.id].visible;r.spill.visible=l.rotation.y>.01;r.spill.material.uniforms.o.value=Math.min(1,l.rotation.y/1.3)}
  const nf=at.room!='calle'&&cs.p.z<2.9&&cs.p.z>-.35&&!!trip;if(nf!=!!front.o){front.o=nf;creak()}front.rotation.y=damp(front.rotation.y,nf?1.75:at.room=='calle'&&hover?.enter?.18:0,2.8,dt);
  halo.material.uniforms.o.value=damp(halo.material.uniforms.o.value,hover?.i&&!trip?1:0,9,dt);
  props(dt);const inn=cs.p.z<.1;if(inn!=wasIn){wasIn=inn;room(inn)}}
let wasIn=false,started2=false;
function place(){const a=calm?0:1,b=bobS/.78*Math.PI,k=trip&&!trip.lin?a:0,br=calm?0:Math.sin(T*.5)*.004;cam.position.set(cs.p.x+Math.cos(cs.yaw)*Math.sin(b)*.01*k,cs.p.y+Math.abs(Math.sin(b))*.016*k+br,cs.p.z);cam.rotation.set(cs.pitch+off.y,cs.yaw+off.x,0);cam.fov=cs.fov;cam.aspect=asp;if(Math.abs(cs.sx)>.5||Math.abs(cs.sy)>.5)cam.setViewOffset(innerWidth,innerHeight,cs.sx,-cs.sy,innerWidth,innerHeight);else if(cam.view)cam.clearViewOffset();cam.updateProjectionMatrix()}
function size(){const pr=Math.min(devicePixelRatio||1,innerWidth<800?2:1.5);W=Math.max(2,Math.round(innerWidth*pr*q));H=Math.max(2,Math.round(innerHeight*pr*q));R.setSize(W,H,false);const a=asp;asp=innerWidth/innerHeight;if(!trip&&at&&a!=asp)pose=poseOf(at)}
addEventListener('resize',()=>{if(ready){size();if(!trip)set(poseOf(at))}});

/* ---------- pointer ---------- */
const ray=new THREE.Raycaster();let hover=null,pt=null,mouse=null;
const pick=(x,y)=>{cam.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);return ray.intersectObjects(hot.filter(m=>m.userData.room==at.room&&(!at.item||m.userData.item!=at.item)),false)[0]?.object.userData||null};
function tag(h,x=0,y=0){const changed=hover!=h;hover=h;cv.classList.toggle('toca',!!h);const e=$('cerca');e.classList.toggle('on',!!h&&!touch);if(!h)return;if(changed){e.textContent=h.t;if(h.i){const i=h.i;halo.position.copy(i.p).addScaledVector(i.n,i.act?.15:.05);halo.rotation.set(0,i.ry,0);halo.scale.set(i.w+.26,i.h+.26,1);halo.material.uniforms.s.value.set(i.w+.26,i.h+.26)}}const w=e.offsetWidth;e.style.transform=`translate(${CL(x+18,8,innerWidth-w-8)}px,${CL(y+20,8,innerHeight-50)}px)`}
cv.addEventListener('pointerdown',e=>{if(pt)return;pt={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!ready)return;if(e.pointerType!='touch'){off.tx=-(e.clientX/innerWidth*2-1);off.ty=-(e.clientY/innerHeight*2-1);mouse=[e.clientX,e.clientY]}
  if(pt&&e.pointerId==pt.id){const dx=e.clientX-pt.x,dy=e.clientY-pt.y;pt.x=e.clientX;pt.y=e.clientY;pt.d+=Math.abs(dx)+Math.abs(dy);if(pt.d>7&&!trip&&at.room!='dardos'){const k=cs.fov/innerHeight*Math.PI/180*1.3,m=at.item?.12:at.room=='calle'?.25:1;off.dx=CL(off.dx+dx*k,-m,m);off.dy=CL(off.dy+dy*k,-m*.4,m*.4)}}});
cv.addEventListener('webglcontextlost',()=>{asText(true);$('a3d').hidden=true});
cv.addEventListener('pointerleave',()=>{mouse=null;off.tx=off.ty=0;tag(null)});
const end=e=>{if(!pt||e.pointerId!=pt.id)return;const tap=pt.d<9&&e.type=='pointerup';pt=null;if(tap&&ready&&!trip)click(e.clientX,e.clientY)};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
function click(x,y){if(at.room=='dardos'){dart(x,y);return}if(at.room=='grifos'){pour();return}const h=pick(x,y);if(h?.key){sound();key(x,y);return}if(!h){if(at.item)go(at.room);return}act(h)}
function act(h){sound();if(h.enter)enter();else if(h.door)go(h.door);else if(h.go)go(h.go);else if(h.fn)h.fn();else if(h.act)(h.item=='balon'?kick:ring)();else go(at.room,h.item)}
addEventListener('keydown',e=>{if(!ready||$('bar3d').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  if(at.item=='arcade'&&tet.play){const k={ArrowLeft:'l',ArrowRight:'r',ArrowDown:'d',ArrowUp:'u',Space:'x'}[e.code];if(k){e.preventDefault();tet.key(k);return}}
  if(e.code=='Escape')back();else if(at.item&&e.code=='ArrowRight')step(1);else if(at.item&&e.code=='ArrowLeft')step(-1)});

/* ---------- buttons and cards ---------- */
const PARED=[...document.querySelectorAll('#paredes article')].map(e=>e.dataset.item);/* the walk round the walls follows the order in index.html */
const cards=r=>{const L=S.spots.items.filter(i=>i.room==r&&!i.act&&i.t);return r=='hub'?L.sort((a,b)=>PARED.indexOf(a.id)-PARED.indexOf(b.id)):L};
function bar(){const n=$('nav');n.textContent='';n.classList.toggle('on',at.room!='calle');const add=(t,f,c)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{sound();f()};if(c)b.setAttribute('aria-current','true');n.append(b);return b};
  if(byId[at.room]){for(const i of cards(at.room))add(i.t,()=>go(at.room,i.id),at.item==i.id)}else if(at.room=='grifos')add('Otra ronda',pour);else if(at.room=='piano')add('Tocar la melodía',piano);else{for(const r of ROOMS)add(NAME(r.id),()=>go(r.id));add('El piano',()=>go('piano'))}
  n.style.visibility=at.item?'hidden':'';
  const v=$('volver');v.hidden=at.room=='hub'&&!at.item||at.room=='calle';v.textContent=innerWidth<520?'Volver':at.item&&byId[at.room]?('Volver a '+NAME(at.room).replace(/^(El|La|Los|Fuera) /,q=>q.toLowerCase())).replace(' a el ',' al '):'Volver al bar'}
const back=()=>at.item?go(at.room):at.room!='hub'&&at.room!='calle'&&go('hub');$('volver').onclick=back;$('cerrar').onclick=back;
const step=d=>{const L=cards(at.room),i=L.findIndex(x=>x.id==at.item);go(at.room,L[(i+d+L.length)%L.length].id)};$('ant').onclick=()=>step(-1);$('sig').onclick=()=>step(1);
let cardT=0;
function openCard(id){const s=document.querySelector(`#texto [data-item="${id}"]`);if(!s)return;clearTimeout(cardT);const f=$('ficha'),b=$('fichain');b.innerHTML=s.innerHTML;b.scrollTop=0;b.querySelectorAll('img').forEach(i=>i.remove());$('pasar').hidden=cards(at.room).length<2;f.hidden=false;f.offsetWidth;f.classList.add('on');$('cerrar').focus({preventScroll:true});
  if(id=='arcade'){const m=document.createElement('div');m.className='mandos';for(const[k,t,n]of[['l','◀','Izquierda'],['u','⟳','Girar'],['r','▶','Derecha'],['x','▼','Soltar']]){const c=document.createElement('button');c.textContent=t;c.setAttribute('aria-label',n);c.onclick=()=>{tet.start();tet.key(k)};m.append(c)}const p=document.createElement('p');p.textContent=touch?'Usa los botones.':'Usa las flechas. Espacio suelta la pieza.';const j=document.createElement('button');j.textContent='Jugar';j.onclick=()=>{sound();tet.start(1);j.textContent='Empezar de nuevo';j.blur()};b.append(m,p,j)}}
function closeCard(){const f=$('ficha');f.classList.remove('on');clearTimeout(cardT);cardT=setTimeout(()=>{if(!f.classList.contains('on'))f.hidden=true},600);tet?.stop()}
let sayT=0;const say=(t,s=3)=>{const e=$('aviso');e.textContent=t;e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),s*1000)};
function enter(){if(at.room!='calle'||trip)return;sound();started2=true;$('intro').classList.add('fuera');setTimeout(()=>$('intro').hidden=true,800);const h=location.hash.slice(1);go(byId[h]?h:'hub',null,{hist:1})}
$('entrar').onclick=enter;
addEventListener('popstate',()=>{if(at.room=='calle'||!ready)return;const h=location.hash.slice(1),t=byId[h]?h:'hub',f=()=>trip?setTimeout(f,200):go(t,null,{hist:1});f()});

/* ---------- little things that answer back ---------- */
let bv=0,bx=0,bp=0,br=0,shake=0,flare=0,pints=[],pouring=null,rondas=0;
function kick(){sound();bv=2.6+Math.random();br=(Math.random()<.5?-1:1)*(5+Math.random()*3);tone(140,60,.12,.4);burst(500,.05,.3,'lowpass')}
function ring(){sound();shake=1;for(const[f,g]of[[2093,.14],[4190,.05],[5650,.025]])tone(f,f*.998,1.6,g);say('¡Última llamada!',2)}
function stoke(){sound();flare=1;for(let i=0;i<9;i++)setTimeout(()=>burst(1500+Math.random()*2500,.03,.12),i*70+Math.random()*50)}
/* the piano: 52 white keys from C1; a black one follows every key but E and B */
const PX={x:-3.7,z:-8.95,w:1.34/52},SEMI=[0,2,4,5,7,9,11],teclas=[];
function note(i,black){const f=440*2**((24+12*Math.floor(i/7)+SEMI[i%7]+(black?1:0)-69)/12);tone(f,f,1.5,.13,'triangle');tone(f*2,f*2,.7,.03);tone(f*3,f*3,.3,.012);burst(1800,.012,.03);
  let m=teclas.find(m=>!m.visible);if(!m){m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.renderOrder=4;scene.add(m);teclas.push(m)}
  m.material.color.setRGB(.34,.17,.05);m.material.opacity=1;m.visible=true;const z=PX.z+.67-(i+.5+(black?.5:0))*PX.w;m.scale.set(black?.086:.048,black?.011:PX.w*.92,1);m.position.set(PX.x+(black?.55:.619),black?.7525:.7405,z)}
function key(x,y){cam.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);const o=ray.ray,at_=h=>{const t=(h-o.origin.y)/o.direction.y;return[o.origin.x+o.direction.x*t-PX.x,PX.z-(o.origin.z+o.direction.z*t)+.67]};
  let[d,l]=at_(.751);const b=Math.round(l/PX.w)-1;if(d<.594&&b>=0&&b<51&&[0,1,3,4,5].includes(b%7)&&Math.abs(l-(b+1)*PX.w)<.0075){note(b,1);return}
  [d,l]=at_(.738);note(CL(Math.floor(l/PX.w),0,51),0)}
let tune=0;function piano(){sound();if(performance.now()<tune)return;
  /* [white key, black?, beats] */
  const N=[[29,0,1],[31,1,1],[33,0,1],[31,1,1],[34,0,1],[33,0,1],[31,1,1],[29,0,1],[30,0,1],[31,1,1],[30,0,1],[27,0,1],[26,0,1],[27,0,1],[29,0,2]];tune=performance.now()+N.length*190+500;let t=0;N.forEach(([i,b,d],k)=>{setTimeout(()=>{note(i,b);if(k%4==0)note([15,18,16,15][k/4],0)},t);t+=190*d})}
/* the camera leans in while the pint is poured and draws back when it is served */
const lean=(p,T)=>{if(calm){set(p);return}trip={lin:1,quiet:1,a:{p:cs.p.clone(),yaw:cs.yaw+off.x,pitch:cs.pitch+off.y,fov:cs.fov,sx:cs.sx,sy:cs.sy},b:p,t:0,T};off.x=off.y=0;pose=p};
function pour(){if(pouring||at.room!='grifos')return;sound();if(pints.length>=5){pints.forEach(p=>scene.remove(p));pints=[]}pouring=PI_.begin(scene,solidG,pints.length);lean(POSE.cerca(),1.7)}
function pouringStep(dt){const p=pouring,t0=p.t,B=PI_.BEATS;p.t+=dt;const at_=(s,f)=>{if(t0<s&&p.t>=s)f()};mango.rotation.z=.62*PI_.pose(p);
  at_(B.A-.1,()=>burst(240,.09,.3,'lowpass'));at_(B.A+.1,()=>{burst(850,2.8,.055,'bandpass',.7);burst(420,2.8,.04,'lowpass')});at_(B.B+.1,()=>{burst(240,.08,.3,'lowpass');if(at.room=='grifos')say('Se deja reposar. No hay prisa.',2.8)});at_(B.C,()=>burst(1000,1.5,.05,'bandpass',.7));at_(B.D,()=>{burst(320,.1,.25,'lowpass');if(at.room=='grifos'&&!trip)lean(POSE.lejos(),2)});
  if(p.t>=B.F+.6){scene.remove(p.s);pints.push(p.g);pouring=null;rondas++;tone(900,700,.06,.1);if(at.room=='grifos')say(rondas==1?'Primera ronda servida.':`Rondas: ${rondas}`,2.2)}}
function props(dt){
  bv-=9.8*dt*.8;bp+=bv*dt;if(bp<0){bp=0;if(bv<-.7){bv*=-.62;tone(120,70,.07,.12)}else bv=0}br=damp(br,0,.9,dt);if(ball){ball.position.y=.11+bp;ball.rotation.x+=br*dt;ball.rotation.y+=br*.4*dt}
  shake=damp(shake,0,2.2,dt);if(bell)bell.rotation.z=Math.sin(T*38)*.07*shake;flare=damp(flare,0,.8,dt);
  if(pouring)pouringStep(dt);for(const m of teclas)if(m.visible){m.material.opacity-=dt*2.6;m.visible=m.material.opacity>0}}

/* ---------- darts ---------- */
const ORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];let thrown=[],total=0,busy=false,rounds=[],flying=null;
function scoreInit(){const t=TEX.score,W=512,H=1220;const tick=(x,y,n)=>0;const draw=()=>{const g=t.g;g.fillStyle='#141816';g.fillRect(0,0,W,H);let s=5;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let i=0;i<260;i++){g.save();g.fillStyle=`rgba(220,225,215,${r()*.032})`;g.translate(r()*W,r()*H);g.rotate(-.5+r()*.3);g.fillRect(-130,-12,260,16+r()*24);g.restore()}g.textAlign='center';g.fillStyle='#e6e2d4';g.font=`78px ${CHALK}`;g.fillText('Dardos',W/2,115);g.strokeStyle='rgba(230,226,212,.7)';g.lineWidth=5;g.beginPath();g.moveTo(70,150);g.quadraticCurveTo(256,160,440,146);g.moveTo(256,180);g.lineTo(252,800);g.stroke();g.font=`60px ${CHALK}`;const L=['1º','2º','3º'];for(let i=0;i<3;i++){g.fillStyle='#b9d8b0';g.fillText(L[i],150,270+i*130);g.fillStyle='#e6e2d4';g.fillText(thrown[i]?.n??'–',360,270+i*130)}g.beginPath();g.moveTo(70,620);g.lineTo(440,612);g.stroke();g.fillStyle='#ecd98f';g.fillText('Turno',150,710);g.fillText(thrown.reduce((a,b)=>a+b.v,0),360,710);g.fillStyle='#e6e2d4';g.font=`54px ${CHALK}`;g.fillText('Mejor turno',W/2,900);g.font=`110px ${CHALK}`;g.fillStyle='#e8b9a0';g.fillText(Math.max(0,...rounds),W/2,1030);t.needsUpdate=true;hud()};scoreInit.draw=draw;draw()}
const hud=()=>{$('marcador3d').textContent=[0,1,2].map(i=>thrown[i]?.n??'–').join('  ·  ')+'   =  '+thrown.reduce((a,b)=>a+b.v,0)};
const val=(x,y)=>{const r=Math.hypot(x,y)*1000,s=ORD[Math.round(((Math.atan2(x,y)/(Math.PI*2)+1)%1)*20)%20];return r<6.35?[50,'Bull']:r<16?[25,'25']:r>170?[0,'0']:r>162?[s*2,'D'+s]:r>99&&r<107?[s*3,'T'+s]:[s,''+s]};
function dart(px,py){if(busy||flying)return;sound();cam.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2(px/innerWidth*2-1,1-py/innerHeight*2),cam);const o=ray.ray,zf=BOARD.z,t=(zf-o.origin.z)/o.direction.z;let x=o.origin.x+o.direction.x*t,y=o.origin.y+o.direction.y*t;if(!(t>0)||Math.abs(x-BOARD.x)>.62||Math.abs(y-BOARD.y)>.62){say('Apunta a la diana.',2);return}
  const g=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.283*Math.random());x+=g()*.0075;y+=g()*.0085;const d=dartG();d.scale.setScalar(1.25);scene.add(d);flying={d,a:new V3(cs.p.x+.17,cs.p.y-.13,cs.p.z-.45),b:new V3(x,y,zf),t:0,T:.36};whoosh()}
function flight(dt){const f=flying;if(!f)return;f.t+=dt;const k=Math.min(1,f.t/f.T),p=new V3().lerpVectors(f.a,f.b,k);p.y+=.11*4*k*(1-k);const slope=.11*4*(1-2*k);const dir=new V3().subVectors(f.b,f.a);dir.y+=slope;f.d.position.copy(p);f.d.rotation.set(0,0,0);f.d.lookAt(p.clone().sub(dir));f.d.rotateZ(k*4);
  if(k>=1){const x=f.b.x-BOARD.x,y=f.b.y-BOARD.y,[v,n]=val(x,y),onB=Math.hypot(x,y)<BOARD.r;f.d.position.z+=onB?.018:.022+(Math.hypot(x,y)<.36?-.03:-.075);flying=null;thud(onB);thrown.push({v,n,d:f.d});scoreInit.draw();
    if(thrown.length==3){busy=true;const s=thrown.reduce((a,b)=>a+b.v,0);total++;rounds.push(s);say(s>=100?`¡${s}! La casa invita.`:`${s} puntos en el turno.`,3);setTimeout(()=>{thrown.forEach(q=>scene.remove(q.d));thrown=[];busy=false;scoreInit.draw()},3400)}else say(n=='Bull'?'¡Bull! 50 puntos':v?(n[0]=='T'?`Triple ${n.slice(1)}: ${v}`:n[0]=='D'?`Doble ${n.slice(1)}: ${v}`:`${v} puntos`):'Fuera de los números',1.8)}}


/* ---------- sound, all synthesised, starts with the first click ---------- */
const S0=()=>cs.p;
let A=null,mast,wetIn,amb,out,on=true,noiseB;
function sound(){if(A){A.resume();return}try{A=new AudioContext()}catch{return}mast=A.createGain();mast.gain.value=on?.8:0;mast.connect(A.destination);noiseB=A.createBuffer(1,A.sampleRate*3,A.sampleRate);const d=noiseB.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=b*.97+w*.03;d[i]=w*.5+b*3}
  const ir=A.createBuffer(2,A.sampleRate*.7,A.sampleRate);for(let c=0;c<2;c++){const e=ir.getChannelData(c);for(let i=0;i<e.length;i++)e[i]=(Math.random()*2-1)*Math.pow(1-i/e.length,3.5)}const rv=A.createConvolver();rv.buffer=ir;wetIn=A.createGain();wetIn.gain.value=.22;wetIn.connect(rv).connect(mast);
  const lp=(f,g,t='lowpass')=>{const n=A.createBufferSource();n.buffer=noiseB;n.loop=true;const q=A.createBiquadFilter();q.type=t;q.frequency.value=f;const v=A.createGain();v.gain.value=g;n.connect(q).connect(v).connect(mast);n.start();return v.gain};out=lp(900,.05);amb=lp(170,.03);setInterval(()=>{const st=S0();if(!A||A.state!='running'||document.hidden)return;const dst=Math.hypot(st.x-3.4,st.z+8.35),g=st.z<.1?CL(1.5/(dst+1),0,.8):.02;if(Math.random()<.5)burst(1800+Math.random()*2500,.012+Math.random()*.02,g*.16*Math.random());},110);setInterval(()=>{const st=S0();if(A?.state=='running'&&!document.hidden&&st.z<0)burst(2600,.012,.05/(1+Math.hypot(st.x-3.3,st.z+8.35)))},1000);room(wasIn)}
const burst=(f,d,g,t='bandpass',Q=1)=>{if(!A)return;const n=A.createBufferSource();n.buffer=noiseB;const q=A.createBiquadFilter();q.type=t;q.frequency.value=f;q.Q.value=Q;const v=A.createGain(),z=A.currentTime;v.gain.setValueAtTime(g,z);v.gain.exponentialRampToValueAtTime(.0001,z+d);n.connect(q).connect(v);v.connect(mast);v.connect(wetIn);n.start(z,Math.random()*2,d+.05)};
const tone=(f,f2,d,g,w='sine')=>{if(!A)return;const o=A.createOscillator(),v=A.createGain(),z=A.currentTime;o.type=w;o.frequency.setValueAtTime(f,z);o.frequency.exponentialRampToValueAtTime(f2,z+d);v.gain.setValueAtTime(.0001,z);v.gain.linearRampToValueAtTime(g,z+.008);v.gain.exponentialRampToValueAtTime(.0001,z+d);o.connect(v);v.connect(mast);v.connect(wetIn);o.start(z);o.stop(z+d+.02)};
const foot=()=>{const i=cam.position.z<.1;burst(i?240:900,.09,i?.4:.14,'lowpass');if(i){tone(95,58,.09,.16);if(Math.random()<.14)tone(240,310,.2,.012,'sawtooth')}},whoosh=()=>burst(1400,.16,.07),thud=b=>{burst(b?420:900,.07,.6,'lowpass');tone(b?170:240,70,.09,.35)},creak=()=>{if(!A)return;tone(190,260,.5,.014,'sawtooth');burst(300,.2,.16,'lowpass')},room=i=>{if(!A)return;const t=A.currentTime;out.setTargetAtTime(i?.006:.05,t,.5);amb.setTargetAtTime(i?.05:.012,t,.5)};
$('sonido').onclick=()=>{on=!on;$('sonido').textContent='Sonido: '+(on?'sí':'no');$('sonido').setAttribute('aria-pressed',on);if(mast)mast.gain.setTargetAtTime(on?.8:0,A.currentTime,.05)};
document.addEventListener('visibilitychange',()=>{if(A)document.hidden?A.suspend():A.resume()});

/* ---------- frame ---------- */
let T=0,last=0,acc=0,nf=0,lastQ=0,flick=1;
const frameAt=(w,h)=>{U.time.value=T%600;const n=T*(calm?.25:1);flick=.93+.13*Math.sin(n*7.3)*Math.sin(n*3.1+1)+.07*Math.sin(n*17.7+2)*Math.sin(n*5.3)+flare*.9;U.fire.value=flick;const d=new Date,s=d.getSeconds(),m=d.getMinutes()+s/60,hh=d.getHours()%12+m/60;[hh/12,m/60,s/60].forEach((a,i)=>hands[i]&&hands[i].rotation.set(a*Math.PI*2,0,0));post.fin.uniforms.tm.value=(T*60%97)|0;post.render(scene,cam,w,h)};
/* sharpness follows the speed of the machine; resizing wipes the canvas, so it must happen before the frame is drawn, never after */
function nitidez(t,raw){if(raw>=200||Q.has('fijo'))return;acc+=raw;if(++nf<60)return;const a=acc/nf;acc=nf=0;window.FPS=1000/a;
  if(a>30&&q>.6){q=Math.max(.6,q*.88);lastQ=t+30000;size()}else if(a<17.5&&q<1&&t-lastQ>10000){q=Math.min(1,q*1.06);lastQ=t;size()}}
function loop(t){requestAnimationFrame(loop);const raw=t-last;last=t;if(window.HOLD||document.hidden||$('bar3d').hidden)return;nitidez(t,raw);const dt=Math.min(.05,raw/1000);T+=dt;sim(dt);flight(dt);if(at.room=='fuera'&&rooms.fuera.visible)tet.tick(dt);place();if(!trip&&mouse&&!pt&&at.room!='dardos')tag(pick(...mouse),...mouse);cv.classList.toggle('punteria',at.room=='dardos');frameAt(W,H);}
if(Q.has('prueba'))window.dbg={go,pick,click,cs,get S(){return S},at:()=>at,trip:()=>trip,get q(){return q},enter,R:()=>R,scene:()=>scene,cam:()=>cam,U,leaf,frame:(w,h)=>{place();frameAt(w,h)},tet:()=>tet,step(s){window.HOLD=1;for(let i=0;i<s*60;i++){T+=1/60;sim(1/60);flight(1/60)}place()},
  ui(){window.HOLD=1;size();place();frameAt(W,H);},async shot(n,w=1280,h=720){window.HOLD=1;R.setSize(w,h,false);frameAt(w,h);const b=await new Promise(r=>cv.toBlob(r,'image/png'));await fetch('/shots/'+n+'.png',{method:'POST',body:b});size();return b.size}};
function boot(){started=true;init().catch(e=>{console.error(e);started=true;asText(true);$('a3d').hidden=true})}
boot();
