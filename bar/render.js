// Materials, reflections, post-processing. All room light comes pre-computed from the light map.
import * as THREE from 'three';
import{makeTile,PIC}from'./textures.js';
export const U={lm:{value:null},ld:{value:null},lf:{value:null},cA:{value:null},cB:{value:null},cC:{value:null},cM:{value:null},pA:{value:new THREE.Vector3(.35,1.55,-4.2)},pB:{value:new THREE.Vector3(.7,1.5,-8.7)},pC:{value:new THREE.Vector3(.35,1.7,3.6)},pM:{value:new THREE.Vector3(-2.6,1.7,-4.5)},cR:{value:null},pR:{value:new THREE.Vector3()},aR:{value:new THREE.Vector3()},bR:{value:new THREE.Vector3()},hov:{value:0},env:{value:0},fire:{value:1},time:{value:0}};
const VS=`attribute vec2 lmuv;attribute vec4 vl;varying vec3 vP,vN;varying vec2 vU,vL;varying vec4 vE;invariant gl_Position;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vL=lmuv;vE=vl*vl*vl*6.;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`precision highp float;varying vec3 vP,vN;varying vec2 vU,vL;varying vec4 vE;
uniform sampler2D map,nrm,lm,ld,lf;uniform samplerCube cA,cB,cC,cM,cR;uniform vec3 pA,pB,pC,pM,tint,pR,aR,bR;
#if M==9
uniform samplerCube gC;uniform vec3 gP,gA,gB;uniform float gOn;
#endif
uniform vec2 rep;uniform float env,fire,time,metal,rMul,rAdd,nSt,glow,swap;
vec3 bp(vec3 p,vec3 r,vec3 c,vec3 a,vec3 b){vec3 t=max((b-p)/r,(a-p)/r);float d=min(min(t.x,t.y),t.z);return p+r*max(d,.05)-c;}
vec3 envm(vec3 p,vec3 r,float l){vec3 o=vec3(0.);r+=vec3(1e-5);if(p.x>3.78||p.z<-10.88)o=textureLod(cR,bp(clamp(p,aR+.01,bR-.01),r,pR,aR,bR),l*.8).rgb;else if(p.z>.16)o=textureLod(cC,bp(p,r,pC,vec3(-9.,-.12,.3),vec3(9.,9.,10.)),l).rgb;else{
 vec3 a=vec3(-3.7,0.,-10.8),b=vec3(3.7,2.95,0.);p=clamp(p,a+.01,b-.01);float k=1.-smoothstep(-7.2,-5.8,p.z);if(k<1.)o+=(1.-k)*textureLod(cA,bp(p,r,pA,a,b),l).rgb;if(k>0.)o+=k*textureLod(cB,bp(p,r,pB,a,b),l).rgb;}return o;}
float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}
#if M==4||M==9
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.3);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
vec2 gn(vec2 p){float a=vn(p);return vec2(vn(p+vec2(.35,0.))-a,vn(p+vec2(0.,.35))-a);}
float ldm(vec2 u){return 1.-smoothstep(.004,.03,lum(texture2D(map,u).rgb));}
#endif
void main(){vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.),V=normalize(cameraPosition-vP),n=N;float rg=.5,cav=1.;vec2 u=swap>.5?vU.yx:vU;u*=rep;
#ifdef CIRC
if(length(vU-.5)>.499)discard;
#endif
vec3 al=tint;
#ifdef HASMAP
al*=texture2D(map,u).rgb;
#endif
#ifdef HASNRM
vec4 t=texture2D(nrm,u);rg=t.z;cav=t.w;vec2 g=(t.xy*2.-1.)*nSt;vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(u),uy=dFdy(u);vec3 p1=cross(dy,N),p2=cross(N,dx);vec3 T=p1*ux.x+p2*uy.x,B=p1*ux.y+p2*uy.y;float iv=1./sqrt(max(max(dot(T,T),dot(B,B)),1e-20));n=normalize(T*iv*g.x+B*iv*g.y+N*sqrt(max(.05,1.-dot(g,g))));
#endif
#if M==0
if(vP.z>.45&&N.y>.8){vec2 w=vP.xz;float pd=sin(w.x*1.3+sin(w.y*1.9)*1.2)+sin(w.y*2.3+w.x*.7+sin(w.x*2.1))+.35*sin(w.x*7.+w.y*3.)+.3*sin(w.y*9.-w.x*4.);pd=smoothstep(.35,.85,pd);float rp=0.;vec2 rg2=vec2(0.);for(int i=0;i<2;i++){vec2 c=w*2.2+float(i)*7.3,id=floor(c);float hs1=fract(sin(dot(id,vec2(12.9,78.2))+float(i))*43758.5),tt=fract(time*.7+hs1);vec2 o=fract(c)-.5-(vec2(fract(hs1*17.),fract(hs1*31.))-.5)*.4;float l=length(o),q=sin((l-tt*.4)*70.)*smoothstep(.06,.0,abs(l-tt*.4))*(1.-tt);rg2+=o/max(l,.01)*q;}n=normalize(mix(n,N,pd*.96)+vec3(rg2.x,0.,rg2.y)*.10*pd);rg=mix(rg*.55+.05,.045,pd);al*=mix(.55,.3,pd);cav=mix(cav,1.,pd);}
#endif
rg=clamp(rg*rMul+rAdd,.05,1.);
{vec3 q=fwidth(N);rg=min(1.,sqrt(rg*rg+min(dot(q,q)*.6,.2)));}
vec3 E;vec3 L=N;float dl=0.;const vec3 FC=vec3(1.,.36,.085);
if(vL.x>=0.){vec3 c=texture2D(lm,vL).rgb;E=c*c*c*6.;float f=texture2D(lf,vL).r;E+=f*f*f*6.*fire*FC;L=texture2D(ld,vL).xyz*2.-1.;dl=length(L);L/=max(dl,1e-3);}
else{E=vE.rgb+vE.a*fire*FC;}
vec3 E0=E;
if(vL.x>=0.){float a=max(dot(N,L),.12),b=max(dot(n,L),0.);E*=mix(1.,clamp(b/a,0.,2.2),clamp(dl*1.1,0.,.9));}else{E*=.86+.14*n.y;}
E*=cav;
float nv=max(dot(n,V),.001);vec3 R=reflect(-V,n);
#if M==0
vec3 F0=mix(vec3(.042),al,metal);vec4 q=rg*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a4+q.zw;
float so=clamp(lum(E0)*9.+.03,0.,1.)*cav;if(vP.z>.45)so=mix(so,1.,.75);vec3 s=vec3(0.);
if(env>0.)s=envm(vP,R,8.*pow(rg,.75))*(F0*ab.x+ab.y)*mix(so,1.,metal*.35);
if(dl>0.){vec3 H=normalize(L+V);float a2=pow(max(rg,.16),4.),nh=max(dot(n,H),0.),d=nh*nh*(a2-1.)+1.;s+=E0*F0*min(a2/(d*d)*.25,6.)*clamp(dl*dl*1.4-.25,0.,1.)*max(dot(n,L),0.);}
vec3 c=al*E*(1.-metal)+s+al*glow;
if(env<.5)c+=al*E*metal*.8;
if(vP.z>.45){float fg=1.-exp(-max(0.,length(vP.xz-vec2(.35,2.5))-5.)*.16);c=mix(c,vec3(.0135,.0150,.0170),fg);}
gl_FragColor=vec4(min(c,vec3(20.)),1.);
#elif M==1
if(swap>.5){al*=.25+1.5*pow(.5+.5*sin(vP.z*90.+sin(vP.x*130.)*2.+time*.6),2.)*max(N.y,0.);}
gl_FragColor=vec4(al*glow*mix(1.,fire,swap),1.);
#elif M==2
float F=.04+.96*pow(1.-nv,5.);vec3 s=env>0.?envm(vP,R,.6):vec3(0.);float ed=pow(1.-nv,2.2);vec3 bk=env>0.?envm(vP,refract(-V,n,.8),2.5):vec3(0.);gl_FragColor=vec4(min(s*(F+.03),vec3(6.))*1.15+bk*ed*.22+vE.rgb*(pow(1.-nv,4.)*.75+.012),clamp(.02+ed*.2+F*.5,0.,.85));
#elif M==3
float F=.04+.96*pow(1.-nv,5.);vec3 s=envm(vP,R,1.2)*F;vec3 bk=envm(vP,normalize(refract(-V,n,.76)),1.2);float lv=smoothstep(.205,.215,vU.x);al=mix(al,vec3(.55,.56,.5)*(.4+al),lv*.75);vec3 dp=pow(al,vec3(.55+1.5*nv));gl_FragColor=vec4(min(s+dp*(bk*1.1+E*.5),vec3(8.)),1.);
#elif M==4
vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(u),uy=dFdy(u);vec3 p1=cross(dy,N),p2=cross(N,dx),T=normalize(p1*ux.x+p2*uy.x+1e-9),B=normalize(p1*ux.y+p2*uy.y+1e-9);
vec2 tx=3./vec2(textureSize(map,0));float ld0=ldm(u);vec2 lg=vec2(ldm(u+vec2(tx.x,0.))-ldm(u-vec2(tx.x,0.)),ldm(u+vec2(0.,tx.y))-ldm(u-vec2(0.,tx.y)));
vec2 wp=vec2(vP.x+vP.z,vP.y);float px=length(fwidth(wp));vec2 w=gn(wp*17.)*.5+gn(wp*75.)*.7/(1.+px*px*9000.);
bool fr=vP.z>-.3,out1=V.z<0.;vec3 pi=vP,pr=vP;if(fr){pi.z=out1?.31:-.02;pr.z=out1?-.02:.31;}
float etc=rMul<.9?1.:0.;vec3 bk=envm(pi,normalize(-V+vec3(w,0.)*(etc>.5?.03:.45)),etc>.5?6.*rMul:2.6);
vec3 gN=normalize(N+(T*w.x+B*w.y)*(etc>.5?.05:.3)),lN=normalize(N-(T*lg.x+B*lg.y)*.8);
float F=.04+.96*pow(1.-max(dot(gN,V),0.),5.);
vec3 gl=al*(E*(etc>.5?.3:.22)+bk*(etc>.5?.95:1.5)+glow)*(etc>.5?1.:.86+.5*vn(wp*9.))+min(envm(pr,reflect(-V,gN),3.),vec3(2.))*F;
vec3 le=vec3(.05,.052,.056)*E*(.4+.6*max(dot(lN,normalize(vec3(.1,.7,.5*sign(V.z)))),0.)*1.6)+envm(pr,reflect(-V,lN),4.)*.11;
gl_FragColor=vec4(min(mix(gl,le,ld0),vec3(10.)),1.);
#elif M==9
/* leaded glass: bends the view of the room behind, mirrors the one in front */
vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(u),uy=dFdy(u);vec3 p1=cross(dy,N),p2=cross(N,dx),T=normalize(p1*ux.x+p2*uy.x+1e-9),B=normalize(p1*ux.y+p2*uy.y+1e-9);
vec3 k=texture2D(nrm,u).rgb;vec2 g=k.xy*2.-1.;float fr=smoothstep(.12,.42,k.z),au=smoothstep(.72,.92,k.z);
vec2 tx=3./vec2(textureSize(map,0));float lead=ldm(u);vec2 lg=vec2(ldm(u+vec2(tx.x,0.))-ldm(u-vec2(tx.x,0.)),ldm(u+vec2(0.,tx.y))-ldm(u-vec2(0.,tx.y)));
vec2 wv=gn(u*vec2(7.,9.))*.16+gn(u*vec2(26.,33.))*.05,gr=gn(u*vec2(310.,395.))*fr;
vec2 s2=g+wv+gr*.25;vec3 gN=normalize(N+(T*s2.x+B*s2.y)*.42),lN=normalize(N-(T*lg.x+B*lg.y)*.8);
vec3 rd=normalize(-V-(T*s2.x+B*s2.y)*.62)+1e-5;float cv=max(dot(gN,V),0.),F=.05+.95*pow(1.-cv,5.);
vec3 bk=gOn>.5?textureLod(gC,bp(clamp(vP,gA+.02,gB-.02),rd,gP,gA,gB),mix(.4,4.6,fr)).rgb:vec3(.05,.035,.02);
vec3 rf=env>0.?envm(vP,reflect(-V,gN),mix(.3,4.,fr)):vec3(0.);
vec3 gl=al*(bk*rAdd+glow)+al*E*fr*.16+min(rf,vec3(6.))*F*1.5;
vec3 ga=vec3(.95,.66,.24)*min(1.,lum(al)*2.6)*(E*.6+(env>0.?envm(vP,reflect(-V,normalize(N+(T*gr.x+B*gr.y)*.5)),3.5):vec3(0.))*1.5);
vec3 le=vec3(.05,.052,.056)*E*(.4+.6*max(dot(lN,normalize(vec3(.1,.7,.2)+V*.4)),0.)*1.6)+(env>0.?envm(vP,reflect(-V,lN),4.):vec3(0.))*.13;
gl_FragColor=vec4(min(mix(mix(gl,ga,au),le,lead*(1.-au)),vec3(10.)),1.);
#elif M==5
gl_FragColor=vec4(textureLod(cM,bp(vP,R+1e-5,pM,vec3(-3.7,0.,-10.8),vec3(3.7,2.95,0.)),.0).rgb*al,1.);
#elif M==6
float F=.04+.96*pow(1.-nv,5.);vec3 c=N.y<-.05?vec3(1.,.74,.42)*2.6:al*(E*1.2+vec3(.55,.75,.35)*glow)+envm(vP,R,1.)*F;gl_FragColor=vec4(c,1.);
#elif M==7
float fr=pow(nv,1.3);gl_FragColor=vec4(al*glow*(.35+.9*fr),1.);
#elif M==8
float F=.04+.96*pow(1.-nv,5.);vec3 s=env>0.?envm(vP,R,.8):vec3(0.);gl_FragColor=vec4(s*(F+.02),.1+F*.5);
#endif
}`;
/* code: [shading, texture, tile metres, tint, metal, roughMul, roughAdd, normal, glow, swap uv] */
const W=[1.2,.75],D={
wd:[0,'wood',W,[1,1,1],0,1,.0,.4],pw1:[0,'plaster',[2.6,2.6],[.62,.42,.24],0,1,0,1],pw2:[0,'plaster',[2.6,2.6],[.62,.26,.16],0,1,0,1],pw3:[0,'plaster',[2.6,2.6],[.09,.23,.4],0,1,0,1],pw4:[0,'plaster',[2.6,2.6],[.15,.4,.2],0,1,0,1],pw5:[0,'plaster',[2.6,2.6],[.4,.11,.18],0,1,0,1],cab:[0,'paint',[1,1],[2,.6,5],0,1,.05,1],tetris:[0,'@tetris',0,[.8,.8,.8],0,2,0,1,.5],marq:[0,'@marq',0,[1,1,1],0,.4,0,1,.9],ball:[0,'@ball',0,[.9,.9,.9],0,.8],pi:[0,'wood',W,[.36,.24,.2],0,.55,.02,.15],ash:[0,'wood',W,[2.2,2.3,2.3],0,1,.2,.3],nick:[0,'brass',[.5,.5],[.9,1.2,2],1,1,.05,1],enam:[0,'@enam',0,[.85,.85,.85],0,.35],stain2:[4,'@stain2',0,[.85,.85,.85],0,1,0,1,.03],wm:[0,'wood',W,[1.1,1.02,.95],0,1,.4,.4],wp:[0,'wood',W,[1.05,1,.95],0,.42,.05,.12],wf:[0,'floor',[2.4,1.2],[1,1,1],0,1,0,1,0,1],wb:[0,'beam',[1.4,.8],[1,1,1],0,1,0,1],pl:[0,'plaster',[2.6,2.6],[.92,.9,.86],0,1,0,1],gp:[0,'paint',[1,1],[1,1,1],0,1,0,1],bk:[0,'brick',[1.8,1.2],[.8,.78,.8],0,1,0,1],bf:[0,'brick',[1.8,1.2],[1,1,1],0,1,0,1],
lg:[0,'leather',[.22,.22],[.02,.078,.042],0,1.1,0,.32],lr:[0,'leather',[.22,.22],[.17,.022,.018],0,1.1,0,.32],tl:[0,'tile',[1.2,1.2],[1,1,1],0,1,0,1],cb:[0,'cobble',[1.6,1.6],[1,1,1],0,.5,0,1],br:[0,'brass',[.5,.5],[1,1,1],1,1,.02,.1],irn:[0,'iron',[.4,.4],[1,1,1],.6,1,0,1],ir:[0,'iron',[.4,.4],[1,1,1],.6,1,0,1],st:[0,'stone',[1.8,1.8],[1,1,1],0,1,0,1],tin:[0,'tin',[1.2,1.2],[.95,.95,.95],0,1,0,1],
bl:[0,'plain',[.5,.5],[.012,.012,.013],0,.3,0,1],wh:[0,'plain',[.5,.5],[.72,.68,.58],0,.4,0,1],stout:[0,null,0,[.012,.005,.003],0,.2,0],cream:[0,'plain',[.1,.1],[.8,.66,.44],0,.8,0,2],gold:[0,'gold',[.4,.4],[1,1,1],.85,1,0,1],wax:[0,'plain',[.2,.2],[.82,.72,.5],0,.6,0,1,.12],paper:[0,'plain',[.3,.3],[.62,.53,.38],0,1,0,1],log:[0,'bark',[.5,.35],[1,1,1],0,1,0,1],soot:[0,'plain',[.4,.4],[.02,.016,.014],0,1,.1,1],book:[0,'plain',[.2,.2],[.12,.045,.03],0,.7,0,1],
leaf:[0,'leaf',[.3,.3],[1,1,1],0,1,0,1],flight:[0,null,0,[.75,.62,.12],0,1,0],petal:[0,null,0,[.5,.04,.05],0,1,0],fb:[0,'brick',[1.4,.93],[.03,.022,.019],0,1,.5,1],fid:[0,'wood',[.9,.5],[2.3,1.7,.9],0,.6,0,.5],jug:[0,'plain',[.4,.4],[.5,.4,.27],0,.35,0,0],wick:[0,'wicker',[.6,.4],[1,1,1],0,1,0,1,0,1],bar:[0,'stave',[1.86,.9],[1,1,1],0,1,0,1,0,1],sur:[0,'plain',[.3,.3],[.06,.008,.007],0,1,0,1],nut:[0,null,0,[.42,.24,.1],0,1,0],towel:[0,'@towel',0,[.8,.8,.8],0,2],news:[0,'@news',0,[.8,.8,.8],0,1.8],petal2:[0,null,0,[.75,.6,.45],0,1,0],wool:[0,'cloth',[.5,.5],[.075,.095,.135],0,1,0,1],tweed:[0,'cloth',[.5,.5],[.3,.225,.14],0,1,0,1],mat:[0,'cloth',[.6,.6],[.1,.07,.045],0,1,0,2],
glass:[2],pane:[8],mir:[5,null,0,[.62,.6,.56]],bg:[3,null,0,[.05,.15,.05]],ba:[3,null,0,[.27,.17,.055]],bc:[3,null,0,[.36,.35,.3]],shade:[6,null,0,[.02,.2,.1],0,1,0,1,.16],
lamp:[7,null,0,[1,.68,.36],0,1,0,1,3.4],lampG:[7,null,0,[1,.66,.3],0,1,0,1,2.2],bulb:[1,null,0,[1,.72,.4],0,1,0,1,9],strip:[1,null,0,[1,.6,.26],0,1,0,1,4],flame:[1,null,0,[1,.62,.2],0,1,0,1,8],ember:[1,null,0,[1,.17,.02],0,1,0,1,1.1,1],
sign:[0,'@sign',0,[1,1,1],.15,.7],mats:[0,'@mats',0,[1,1,1],0,1.6],art:[0,'@art',0,[.85,.85,.85],0,.5],music:[0,'@music',0,[.8,.8,.8],0,1.6],rug:[0,'@rug',0,[1,1,1],0,2],label:[0,'@label',0,[.85,.85,.85],0,1.3],tap:[0,'@tap',0,[1,1,1],0,.4],menu:[0,'@menu',0,[.9,.9,.9],0,1.4],clock:[0,'@clock',0,[1,1,1],0,.5],bodh:[0,'@bodh',0,[.9,.9,.9],0,1.3],board:[0,'@board',0,[.9,.9,.9],0,1.7],score:[0,'@score',0,[1,1,1],0,1.8],rules:[0,'@rules',0,[1,1,1],0,1.8],wc:[0,'@wc',0,[1,1,1],.6,.5],cead:[0,'@cead',0,[1,1,1],0,.7],
card:[0,'plain',[.2,.2],[.8,.75,.63],0,1.2,0,.6],pic:[0,'@pic',0,[1,1,1],0,.75],curt:[0,'cloth',[.5,.5],[.85,.72,.52],0,1,0,.7],curtr:[0,'cloth',[.5,.5],[.62,.11,.07],0,1,0,.7],curtg:[0,'cloth',[.5,.5],[.2,.32,.22],0,1,0,.7],tran:[4,'@tran',0,[1,1,1],0,1,0,1,.02],stain:[4,'@stain',0,[1,1,1],0,1,0,1,.05],fan:[4,'@fan',0,[.9,.85,.75],0,.6,0,1,.02],etch:[4,'@etch',0,[.72,.68,.56],0,.5,0,1,.0],etch2:[4,'@etch2',0,[.5,.45,.34],0,1,0,1,.0],winlit:[1,'@win',0,[1,.86,.7],0,1,0,1,.24],winoff:[0,'@win',0,[1,1,1],0,.3]};
const own=(k,g,rm)=>[0,'@'+k,0,[1,1,1],0,rm,0,1,g];
const OWN=m=>m.startsWith('g_')?[9,'@'+m,0,[1,1,1],0,1,1.5,1,.012]:m.startsWith('b_')||m.startsWith('p_')?own(m,.10,.6):m.startsWith('t_foto')?own(m,.03,.35):m.startsWith('t_')?own(m,.02,1.5):null;
export const TEX={};
export function makeMats(R){const T={},c={},big=new Set(['wood','floor','brick','cobble','tile','tin']),nst={floor:1,cobble:1};
  const tile=(k,t)=>T[k+t]||(T[k+t]=makeTile(R,k,big.has(k)?1024:512,t,nst[k]||1));
  return m=>{if(c[m])return c[m];const d=D[m]||OWN(m)||(console.warn('material?',m),D.wd);const[M,tx,ts,ti=[1,1,1],me=0,rm=1,ra=0,ns=1,gl=0,sw=0]=d;const u={...U,map:{value:null},nrm:{value:null},tint:{value:new THREE.Vector3(...ti)},rep:{value:new THREE.Vector2(1,1)},metal:{value:me},rMul:{value:rm},rAdd:{value:ra},nSt:{value:ns},glow:{value:gl},swap:{value:sw}},df={M};if(['board','clock','bodh'].includes(m))df.CIRC=1;
    if(M==9){u.nrm.value=PIC['n_'+m.slice(2)]();Object.assign(u,{gC:{value:null},gP:{value:new THREE.Vector3()},gA:{value:new THREE.Vector3()},gB:{value:new THREE.Vector3()},gOn:{value:0}})}
    if(tx&&tx[0]=='@'){TEX[tx.slice(1)]??=PIC[tx.slice(1)]();u.map.value=TEX[tx.slice(1)];df.HASMAP=1}else if(tx){const t=tile(tx,ts);u.map.value=t.map;u.nrm.value=t.nrm;u.rep.value.set(1/ts[0],1/ts[1]);df.HASMAP=1;df.HASNRM=1}
    const tr=M==2||M==8;const mt=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:u,defines:df,side:(M==0&&!['towel','wool','tweed','curt','curtr','curtg'].includes(m))||M==3||M==1?THREE.FrontSide:THREE.DoubleSide,transparent:tr,depthWrite:!tr,blending:tr?THREE.CustomBlending:THREE.NormalBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});return c[m]=mt}}
export function mesh(b,vtx,mats){const n=b.vi.length,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b.pos),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(b.nor),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b.uv),2));g.setAttribute('lmuv',new THREE.BufferAttribute(b.lmuv,2));const v=new Uint8Array(n*4);for(let i=0;i<n;i++)if(b.vi[i]>=0)v.set(vtx.subarray(b.vi[i]*4,b.vi[i]*4+4),i*4);g.setAttribute('vl',new THREE.BufferAttribute(v,4,true));g.setIndex(new THREE.BufferAttribute(new Uint32Array(b.idx),1));const m=new THREE.Mesh(g,mats(b.mat));m.name=b.mat;m.frustumCulled=false;if(b.mat=='glass')m.renderOrder=3;if(b.mat=='pane')m.renderOrder=2;return m}

/* the same mesh cut by area, so what is behind the camera is never sent to the GPU */
export function chunks(m){const g=m.geometry,p=g.attributes.position.array,ix=g.index.array,B=[[],[],[],[],[]];
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3;B[z>.4?0:x<-1.45?(z>-3.7?1:2):z>-5.2?3:4].push(ix[i],ix[i+1],ix[i+2])}
  return B.filter(q=>q.length).map(q=>{const h=new THREE.BufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(new THREE.BufferAttribute(new Uint32Array(q),1));const bx=new THREE.Box3(),v=new THREE.Vector3();for(const i of q)bx.expandByPoint(v.set(p[i*3],p[i*3+1],p[i*3+2]));h.boundingBox=bx;h.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());const o=new THREE.Mesh(h,m.material);o.name=m.name;o.renderOrder=m.renderOrder;return o})}

/* ---------- picture finishing: glow, tone, grain ---------- */
export function makePost(R){
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene(),cam=new THREE.Camera();sc.add(q);q.frustumCulled=false;
  const mk=(f,u)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+f});
  const dn=mk(`uniform sampler2D t;uniform vec2 p;uniform float f;vec3 S(vec2 o){vec3 c=texture2D(t,v+o*p).rgb;return f>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}void main(){vec3 c=S(vec2(0.))*.25+(S(vec2(1.,1.))+S(vec2(-1.,1.))+S(vec2(1.,-1.))+S(vec2(-1.,-1.)))*.125+(S(vec2(2.,0.))+S(vec2(-2.,0.))+S(vec2(0.,2.))+S(vec2(0.,-2.)))*.0625;if(f>.5){float m=max(c.r,max(c.g,c.b));c*=smoothstep(.5,2.2,m);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},p:{value:new THREE.Vector2},f:{value:0}});
  const up=mk(`uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,v).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i<2?1.:-1.,i==0||i==2?1.:-1.);c+=texture2D(t,v+o*p).rgb*.1875;}gl_FragColor=vec4(c*k,1.);}`,{t:{value:null},p:{value:new THREE.Vector2},k:{value:1}});up.blending=THREE.AdditiveBlending;up.transparent=true;up.blendSrc=THREE.OneFactor;up.blending=THREE.CustomBlending;up.blendDst=THREE.OneFactor;
  const fin=mk(`uniform sampler2D t,b;uniform float ex,bl,tm,fade;uniform vec2 r;
vec3 agx(vec3 c){const mat3 a=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);const mat3 A=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);const mat3 r2=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),r7=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
c=r2*c;c=a*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.12));c=mix(vec3(l),c,1.12);c=A*c;c=pow(max(c,0.),vec3(2.2));return clamp(r7*c,0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*bl;vec2 d=v-.5;c*=1.-dot(d,d)*.75;c*=vec3(.93,1.,1.17);c=agx(c*ex);c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+tm)-.5)*.018;gl_FragColor=vec4(c*fade,1.);}`,{t:{value:null},b:{value:null},ex:{value:3.8},bl:{value:.065},tm:{value:0},fade:{value:1},r:{value:new THREE.Vector2}});
  const HF={format:THREE.RGBFormat,internalFormat:'R11F_G11F_B10F',type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,colorSpace:THREE.NoColorSpace};let S,Bs=[],w=0,h=0;const pass=(m,t)=>{q.material=m;R.setRenderTarget(t);R.render(sc,cam)};
  return{fin,render(scene,camera,W,H){if(W!=w||H!=h){S?.dispose();Bs.forEach(b=>b.dispose());w=W;h=H;S=new THREE.WebGLRenderTarget(w,h,{...HF,samples:window.MS??4});Bs=[];for(let i=1;i<=5;i++)Bs.push(new THREE.WebGLRenderTarget(Math.max(2,w>>(i+1)),Math.max(2,h>>(i+1)),{...HF,depthBuffer:false}))}
    R.autoClear=true;R.setRenderTarget(S);R.clear();R.autoClear=false;R.render(scene,camera);let s=S;Bs.forEach((b,i)=>{dn.uniforms.t.value=s.texture;dn.uniforms.p.value.set((i?1:2)/s.width,(i?1:2)/s.height);dn.uniforms.f.value=i?0:1;pass(dn,b);s=b});R.autoClear=false;for(let i=4;i>0;i--){up.uniforms.t.value=Bs[i].texture;up.uniforms.p.value.set(1/Bs[i].width,1/Bs[i].height);up.uniforms.k.value=1;pass(up,Bs[i-1])}R.autoClear=true;
    fin.uniforms.t.value=S.texture;fin.uniforms.b.value=Bs[0].texture;pass(fin,null)}}}
