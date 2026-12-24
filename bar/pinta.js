// La pinta: vaso inclinado bajo el grifo, primer servido, reposo con cascada y remate con cúpula de crema.
import*as THREE from'three';
import{canvas,SERIF}from'./textures.js';
const V3=THREE.Vector3,CL=THREE.MathUtils.clamp,LERP=THREE.MathUtils.lerp,SS=THREE.MathUtils.smoothstep;
export const TAP={x:-1.722,y:1.345,z:-3.82,tray:1.1026},H=.15;
const r=t=>.029+.011*Math.min(1,t*1.5)+(t>.62&&t<.86?.0035*Math.sin((t-.62)/.24*3.14):0),pr=(d,a,b,n)=>[...Array(n+1).keys()].map(i=>{const t=a+(b-a)*i/n;return new THREE.Vector2(r(t)-d,t*H)});
const NO=`float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}`;
/* the liquid is the inside of the glass cut by a level plane: where the cut shows the far wall, that is the surface */
const liquid=()=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{lvl:{value:0},sl:{value:0},cz:{value:0},ft:{value:0},su:{value:1},sf:{value:0},t:{value:0}},
  vertexShader:'varying vec3 vP,vO,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vO=position;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 vP,vO,vN;uniform float lvl,sl,cz,ft,su,sf,t;${NO}
void main(){float d=lvl+sl*(vP.z-cz)-vP.y;if(d<0.)discard;vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float a=atan(vO.z,vO.x),y=vO.y/.15;
vec3 cream=vec3(.30,.195,.098)*(.86+.14*n(vec2(a*60.,vO.y*1900.))),tan=vec3(.074,.029,.0095);
if(!gl_FrontFacing){gl_FragColor=vec4(mix(tan*1.25,vec3(.33,.22,.115),smoothstep(0.,.006,ft)),1.);return;}
float nv=max(dot(N,V),0.),lam=.5+.5*max(dot(N,normalize(vec3(.62,.6,.5))),0.);
vec3 dark=mix(vec3(.0035,.0014,.0008),vec3(.085,.011,.003),clamp(pow(1.-nv,2.6)*.7+smoothstep(.22,.0,y)*.22,0.,1.));
float w=n(vec2(a*3.,vO.y*26.+t*.5)),st=n(vec2(a*11.+w*1.5,vO.y*46.+t*2.1+w*2.))*.65+n(vec2(a*26.,vO.y*120.+t*3.6))*.35;
float k=su*smoothstep(sf-.22,sf+.26,y+(w-.5)*.16);vec3 c=mix(dark,tan*lam*1.25,clamp(k*(.35+.95*st),0.,1.));
c=mix(c,cream*lam,smoothstep(ft+.0012,ft-.0012,d+(n(vec2(a*22.,t*.4))-.5)*.0016*su));gl_FragColor=vec4(c,1.);}`});
const stream=()=>new THREE.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:`varying vec2 v;varying vec3 vN,vP;uniform float t;void main(){v=uv;vec3 p=position;p.xz*=mix(1.25,.82,smoothstep(1.,.55,uv.y))*(1.+.10*sin(uv.y*34.+t*38.));vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 v;varying vec3 vN,vP;uniform float t;${NO}void main(){float nv=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.);float s=n(vec2(v.x*12.,v.y*9.+t*16.));vec3 c=mix(vec3(.045,.016,.005),vec3(.012,.004,.0012),nv)+vec3(.062,.020,.005)*s*s+vec3(.3,.16,.07)*pow(nv,60.)*.12;gl_FragColor=vec4(c,1.);}`});
let mark;
export function glass(solid){const g=new THREE.Group(),lat=(p,s=40)=>new THREE.LatheGeometry(p,s),E=[.16,.12,.075];
  const out=pr(0,0,1,16),inn=pr(.0022,.05,1,14);
  const liq=new THREE.Mesh(lat([new THREE.Vector2(0,.0065),...inn.map(p=>new THREE.Vector2(Math.max(0,p.x-.0002),p.y))]),liquid());liq.frustumCulled=false;
  const dome=solid(lat([[0,0],[.0374,0],[.0379,.0022],[.0365,.0046],[.030,.0064],[.018,.0074],[0,.0078]].map(p=>new THREE.Vector2(...p))),'cream',[.50,.36,.21]);dome.position.y=H-.0035;dome.visible=false;
  mark??=canvas(512,256,(q,w,h)=>{q.clearRect(0,0,w,h);q.fillStyle=q.strokeStyle='#fff';q.textAlign='center';q.font=`104px ${SERIF}`;q.fillText('Arellano',w/2,172);q.lineWidth=4;q.beginPath();q.moveTo(90,204);q.lineTo(w-90,204);q.stroke();for(let i=0;i<3;i++){const a=i*2.094-1.571;q.beginPath();q.arc(w/2+Math.cos(a)*17,52+Math.sin(a)*17,14,0,7);q.fill()}q.fillRect(w/2-2,58,4,32)});
  const dec=new THREE.Mesh(new THREE.LatheGeometry(pr(-.0005,.56,.86,8),20,Math.PI/2-.62,1.24),new THREE.MeshBasicMaterial({map:mark,color:new THREE.Color(.42,.26,.085),transparent:true,depthWrite:false}));dec.renderOrder=4;
  g.add(liq,dome,solid(lat([new THREE.Vector2(0,.001),new THREE.Vector2(.0275,0),...out]),'glass',E),dec);g.liq=liq;g.u=liq.material.uniforms;g.dome=dome;return g}
/* seconds: in, first pour, rest, top up, serve */
const A=.8,B=4.3,C=7.6,D=9.2,F=11;
export const BEATS={A,B,C,D,F};
export function begin(scene,solid,n){const g=glass(solid),s=new THREE.Mesh(new THREE.CylinderGeometry(.0044,.0036,1,14,24,true),stream());s.frustumCulled=false;s.visible=false;g.rotation.order='XYZ';scene.add(g,s);
  const z1=-3.12-n*.12;return{g,s,t:0,n,said:0,path:new THREE.CatmullRomCurve3([new V3(TAP.x,TAP.tray,TAP.z),new V3(-1.6,TAP.tray+.004,TAP.z-.07),new V3(-1.27,1.089,TAP.z-.02),new V3(-1.17,1.087,z1)],false,'centripetal')}}
/* returns how far the handle is pulled (0..1) */
export function pose(p){const{g,s}=p,t=p.t,u=g.u,a=.64*SS(t,.15,A)*(1-SS(t,2.3,B-.15)),sn=Math.sin(a),cs=Math.cos(a);
  const in_=1-SS(t,0,A);g.rotation.x=a;
  if(t<D)g.position.set(TAP.x+in_*.16,TAP.tray+.027*sn+in_*.0,TAP.z-H*sn*.96-in_*.12);else g.position.copy(p.path.getPoint(SS(t,D+.15,F)));
  const f1=SS(t,A+.1,B),f1l=CL((t-A-.1)/(B-A-.1),0,1),f2=CL((t-C)/(D-C-.25),0,1),h=t<C?LERP(-.016*sn/.6,.116,LERP(f1l,f1,.4)):LERP(.116,H-.0012,f2);
  u.lvl.value=g.position.y+h*cs;u.cz.value=g.position.z;u.t.value=t;
  u.su.value=SS(t,A,A+.6)*(1-SS(t,C-.7,C+.2)*.94)+.35*SS(t,C,C+.3)*(1-SS(t,D-.2,F));u.sf.value=t<B?-.4:LERP(-.4,1.25,SS(t,B-.4,C));
  u.ft.value=t<B?LERP(.002,.007,f1):LERP(.007,.0185,SS(t,B,C))+(t>C?.003*f2:0);
  u.sl.value=t>D?.09*Math.sin((t-D)*15)*Math.sin(Math.PI*CL((t-D)/(F-D+.5),0,1)):t>A&&t<B?.04*Math.sin(t*21):0;
  g.liq.visible=t>A+.1;g.dome.visible=t>D-.45;g.dome.scale.y=Math.max(.01,SS(t,D-.45,D));
  const on=t>A+.05&&t<B||t>C&&t<D-.2;s.visible=on;
  if(on){let y=u.lvl.value;if(sn>.06){const R=.034,q=(H*sn*.96-R*cs)/sn;y=Math.max(y,g.position.y+q*cs-R*sn)}const k=t<B?SS(t,A+.05,A+.25):SS(t,C,C+.2),L=(TAP.y+.004-y)*k;s.scale.set(t>C?.8:1,Math.max(.002,L),t>C?.8:1);s.position.set(TAP.x,TAP.y+.004-L/2,TAP.z);s.material.uniforms.t.value=t}
  return t<C-.4?SS(t,A-.25,A+.1)*(1-SS(t,B-.15,B+.15)):.55*SS(t,C-.2,C+.05)*(1-SS(t,D-.35,D-.05))}
/* lift some triangles out of the baked mesh into a piece that can move, keeping their baked light */
export function pluck(scene,box,pivot){const g=new THREE.Group(),b=new THREE.Group(),v=new V3();g.position.copy(pivot);b.position.copy(pivot).negate();g.add(b);const L=[];scene.traverse(o=>{if(o.isMesh&&o.geometry.index&&o.geometry.attributes.lmuv&&o.parent==scene)L.push(o)});
  for(const o of L){const p=o.geometry.attributes.position,ix=o.geometry.index.array,yes=[],no=[],isin=i=>box.containsPoint(v.fromBufferAttribute(p,i));for(let i=0;i<ix.length;i+=3)(isin(ix[i])&&isin(ix[i+1])&&isin(ix[i+2])?yes:no).push(ix[i],ix[i+1],ix[i+2]);if(!yes.length)continue;o.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(no),1));const h=new THREE.BufferGeometry();for(const k in o.geometry.attributes)h.setAttribute(k,o.geometry.attributes[k]);h.setIndex(new THREE.BufferAttribute(new Uint32Array(yes),1));const m=new THREE.Mesh(h,o.material);m.name=o.name;m.frustumCulled=false;b.add(m)}
  scene.add(g);return g}
