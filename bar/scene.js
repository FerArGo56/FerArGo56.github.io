// El bar, solo geometria. Lo usan la pagina y el horno de luz (tools/hornear.html).
// OJO: si cambias algo aqui hay que volver a hornear la luz.
// Metres. +y up, you walk towards -z. The room is x -3.7..3.7, z 0..-10.8; the street is z > 0.3.
import * as THREE from 'three';
const V3=THREE.Vector3,M4=THREE.Matrix4;
export const ROOM={x0:-3.7,x1:3.7,z0:-10.8,z1:0,h:2.95};
export const BOARD={x:.3,y:1.73,z:-10.68,r:.2255};
export const DOOR={x0:-.17,x1:.87,h:2.12};
/* una puerta por seccion: donde esta, hacia donde mira, y el tamano de su cuarto (hw = medio ancho, e = fondo) */
export const ROOMS=[
 {id:'casa',x:3.7,z:-2.55,ry:-Math.PI/2,hw:.98,e:-3.4,wall:'pw1'},
 {id:'turnos',x:3.7,z:-4.6,ry:-Math.PI/2,hw:.98,e:-3.4,wall:'pw2'},
 {id:'menu',x:3.7,z:-6.62,ry:-Math.PI/2,hw:.98,e:-3.4,wall:'pw3'},
 {id:'fuera',x:-1.56,z:-10.8,ry:0,hw:1.3,e:-3.4,wall:'pw4'},
 {id:'cuenta',x:2.75,z:-10.8,ry:0,hw:1.2,e:-3.4,wall:'pw5'}];
export function rng(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}

// average colour of each material (linear), for bounced light
export const ALB={pw1:[.36,.2,.09],pw2:[.38,.13,.06],pw3:[.06,.12,.15],pw4:[.09,.2,.07],pw5:[.24,.06,.07],cab:[.01,.03,.14],tetris:[.05,.05,.1],card:[.6,.56,.47],irn:[.03,.03,.032],curt:[.6,.48,.33],curtr:[.3,.06,.045],curtg:[.12,.2,.14],ash:[.35,.24,.13],nick:[.5,.5,.5],pi:[.05,.02,.012],enam:[.3,.3,.25],stain2:[.2,.2,.1],petal2:[.6,.45,.3],wool:[.05,.06,.08],tweed:[.16,.12,.075],mat:[.06,.045,.03],wm:[.17,.085,.043],wd:[.15,.075,.038],wp:[.15,.075,.038],wf:[.2,.115,.06],wb:[.075,.042,.025],pl:[.62,.5,.33],gp:[.02,.075,.05],bk:[.2,.085,.055],bf:[.2,.08,.05],lg:[.03,.085,.045],lr:[.16,.025,.02],tl:[.3,.23,.16],cb:[.09,.09,.095],br:[.6,.4,.16],ir:[.03,.03,.032],st:[.28,.27,.25],tin:[.5,.42,.29],bl:[.02,.02,.02],wh:[.7,.66,.58],stout:[.01,.005,.004],cream:[.75,.6,.4],gold:[.6,.4,.12],bg:[.03,.08,.03],ba:[.12,.05,.01],bc:[.2,.2,.18],wax:[.75,.65,.45],mir:[.5,.48,.44],leaf:[.03,.08,.02],petal:[.4,.05,.05],fid:[.3,.1,.03],jug:[.4,.33,.24],wick:[.3,.18,.08],bar:[.22,.12,.06],sur:[.05,.012,.01],nut:[.4,.25,.12],towel:[.3,.3,.28],shade:[.02,.12,.07],rug:[.18,.05,.04],paper:[.5,.42,.3],log:[.05,.03,.02],book:[.15,.08,.05],fb:[.05,.03,.02],soot:[.012,.011,.01]};
const NOOCC=new Set(['glass','lamp','bulb','lampG','strip','flame','pane','paneF','stain','tran','irn','winlit','ember']);

export function build(){
  const rnd=rng(4242),buckets=new Map(),charts=[],lights=[],solid=[],spots={items:[]};
  let nv=0,grp='',stack=[new M4()],T=stack[0];
  const bucket=m=>{const k=grp+'/'+m;let b=buckets.get(k);if(!b){b={mat:m,grp,pos:[],nor:[],uv:[],lm:[],vi:[],idx:[]};buckets.set(k,b)}return b};
  const tmp=new V3(),nm=new THREE.Matrix3();
  const put=(b,p,n,u,v,ch,s,t,vi)=>{b.pos.push(p.x,p.y,p.z);b.nor.push(n.x,n.y,n.z);b.uv.push(u,v);b.lm.push(ch,s,t);b.vi.push(vi);return b.pos.length/3-1};
  const mat4=(x,y,z,o={})=>{const m=new M4().makeRotationFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0,o.ord||'XYZ'));if(o.s)m.scale(new V3(o.s,o.s,o.s));m.setPosition(x,y,z);return new M4().multiplyMatrices(T,m)};
  const tr=(x,y,z,ry,fn)=>{stack.push(T);T=mat4(x,y,z,{ry});fn();T=stack.pop()};
  const E=[new V3(1,0,0),new V3(0,1,0),new V3(0,0,1)];

  /* box with softened edges; every face gets its own piece of the light map */
  const bx=(m,w,h,d,x,y,z,o={})=>{
    const b=bucket(m),M=mat4(x,y,z,o),S=[w/2,h/2,d/2],bev=Math.min(o.b??.005,Math.min(...S)*.45);nm.getNormalMatrix(M);
    const den=o.den||44,skip=o.skip||'',ru=o.fix?0:rnd()*7,rv=o.fix?0:rnd()*7,F={};
    const long=w>=h&&w>=d?0:h>=d?1:2,P=a=>new V3(...a).applyMatrix4(M),N=a=>new V3(...a).applyMatrix3(nm).normalize();
    for(let k=0;k<3;k++)for(const sg of[-1,1]){const key='xyz'[k],kk=sg>0?key.toUpperCase():key,a=(k+1)%3,c=(k+2)%3;
      const ha=S[a]-bev,hc=S[c]-bev;const pt=(i,j)=>{const q=[0,0,0];q[k]=sg*S[k];q[a]=i*ha;q[c]=j*hc;return q};
      const n=[0,0,0];n[k]=sg;const wn=N(n);let ch=-1;
      if(!skip.includes(kk)){const O=P(pt(-1,-1)),U=P(pt(1,-1)).sub(O),W=P(pt(-1,1)).sub(O);charts.push({o:O,u:U,v:W,n:wn,w:Math.min(700,Math.max(2,Math.ceil(U.length()*den)+1)),h:Math.min(700,Math.max(2,Math.ceil(W.length()*den)+1))});ch=charts.length-1}
      /* texture direction: along the longest side, or upright for walls */
      const uvOf=q=>{if(o.fix){const g=P(q);return Math.abs(wn.y)>.7?[g.x,-g.z]:Math.abs(wn.x)>.7?[-g.z*Math.sign(wn.x),g.y]:[g.x*Math.sign(wn.z),g.y]}
        const g=o.gr??long;let ua=g==k?(S[a]>S[c]?a:c):g;const va=3-k-ua;return[q[ua]+ru+k*1.3,q[va]+rv+k*.77]};
      const cs=[[-1,-1],[1,-1],[1,1],[-1,1]];
      F[kk]={k,sg,a,c,pt,n,wn,ch,uvOf};
      if(ch>=0){const id=cs.map(([i,j])=>{const q=pt(i,j),t=uvOf(q);return put(b,P(q),wn,t[0],t[1],ch,(i+1)/2,(j+1)/2,-1)});sg>0?b.idx.push(id[0],id[1],id[2],id[0],id[2],id[3]):b.idx.push(id[0],id[2],id[1],id[0],id[3],id[2])}}
    if(bev<=.0005||o.b===0)return;
    /* chamfers */
    const quad=(pts,ns,A,sts)=>{if(A.ch<0)return;const id=pts.map((q,i)=>{const t=A.uvOf(q);return put(b,P(q),N(ns[i]),t[0],t[1],A.ch,sts[i][0],sts[i][1],-1)});
      const e1=P(pts[1]).sub(P(pts[0])),e2=P(pts[2]).sub(P(pts[0]));const f=e1.cross(e2).dot(N([0,1,2].map(i=>ns[0][i]+ns[2][i])))>0;
      if(pts.length==4)f?b.idx.push(id[0],id[1],id[2],id[0],id[2],id[3]):b.idx.push(id[0],id[2],id[1],id[0],id[3],id[2]);else f?b.idx.push(id[0],id[1],id[2]):b.idx.push(id[0],id[2],id[1])};
    for(let e=0;e<3;e++){const p=(e+1)%3,q=(e+2)%3;for(const sp of[-1,1])for(const sq of[-1,1]){
      let A=F[sp>0?'xyz'[p].toUpperCase():'xyz'[p]],C=F[sq>0?'xyz'[q].toUpperCase():'xyz'[q]];let ax=p,s1=sp,s2=sq,ay=q;
      if(A.ch<0){[A,C]=[C,A];ax=q;ay=p;s1=sq;s2=sp}if(A.ch<0||C.ch<0)continue;
      const mk=(on,t)=>{const r=[0,0,0];r[e]=t*(S[e]-bev);if(on==0){r[ax]=s1*S[ax];r[ay]=s2*(S[ay]-bev)}else{r[ay]=s2*S[ay];r[ax]=s1*(S[ax]-bev)}return r};
      const st=t=>{const s=[0,0];s[A.a==e?0:1]=(t+1)/2;s[A.a==e?1:0]=(s2+1)/2;return s};
      quad([mk(0,-1),mk(0,1),mk(1,1),mk(1,-1)],[A.n,A.n,C.n,C.n],A,[st(-1),st(1),st(1),st(-1)])}}
    for(const i of[-1,1])for(const j of[-1,1])for(const k of[-1,1]){const A=F[i>0?'X':'x'],C=F[j>0?'Y':'y'],D=F[k>0?'Z':'z'];if(A.ch<0||C.ch<0||D.ch<0)continue;
      quad([[i*S[0],j*(S[1]-bev),k*(S[2]-bev)],[i*(S[0]-bev),j*S[1],k*(S[2]-bev)],[i*(S[0]-bev),j*(S[1]-bev),k*S[2]]],[A.n,C.n,D.n],A,Array(3).fill([(j+1)/2,(k+1)/2]))}
  };
  const bb=(m,x0,x1,y0,y1,z0,z1,o)=>bx(m,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,o);

  /* anything else: light stored per vertex */
  const ge=(m,g,M,o={})=>{const b=bucket(m),W=new M4().multiplyMatrices(T,M);nm.getNormalMatrix(W);const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,base=b.pos.length/3,p=new V3,n=new V3;const fl=W.determinant()<0;
    for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(W);n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();put(b,p,n,U?U.getX(i)*(o.us||1):0,U?U.getY(i)*(o.vs||1):0,-1,0,0,nv++)}
    const I=g.index?g.index.array:[...Array(P.count).keys()];for(let i=0;i<I.length;i+=3)fl?b.idx.push(base+I[i],base+I[i+2],base+I[i+1]):b.idx.push(base+I[i],base+I[i+1],base+I[i+2])};
  /* turned shape: profile of [radius,height], split where the angle is sharp */
  const la=(m,pr,x,y,z,o={})=>{if(pr[0][1]>pr.at(-1)[1]+1e-6&&m!='glass')pr=[...pr].reverse();if(m=='jug'){const c=new THREE.CatmullRomCurve3(pr.map(p=>new V3(p[0],p[1],0)),false,'centripetal').getPoints(pr.length*4);pr=c.map(p=>[Math.max(0,p.x),p.y])}const seg=o.seg||20,pos=[],nor=[],uv=[],idx=[];let len=0;const nrm=[];
    for(let i=0;i<pr.length-1;i++){const dx=pr[i+1][0]-pr[i][0],dy=pr[i+1][1]-pr[i][1],l=Math.hypot(dx,dy)||1;nrm.push([dy/l,-dx/l,l])}
    const row=(p,n,l)=>{const s=pos.length/3;for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,c=Math.cos(a),q=Math.sin(a);pos.push(p[0]*c,p[1],p[0]*q);nor.push(n[0]*c,n[1],n[0]*q);o.pl?uv.push(p[0]*c,p[0]*q):uv.push(o.uv01?j/seg:l,o.uv01?l:j/seg*Math.max(.05,o.ur||p[0])*6.283)}return s};
    let prev=-1;for(let i=0;i<nrm.length;i++){const n=nrm[i],sm=k=>k>=0&&k<nrm.length&&nrm[k][0]*n[0]+nrm[k][1]*n[1]>.72,av=k=>{const a=n[0]+nrm[k][0],b=n[1]+nrm[k][1],l=Math.hypot(a,b);return[a/l,b/l]};
      const r0=prev>=0&&sm(i-1)?prev:row(pr[i],n,len);len+=n[2];const r1=row(pr[i+1],sm(i+1)?av(i+1):n,len);prev=r1;
      for(let j=0;j<seg;j++){const a=r0+j,b=r1+j;if(pr[i][0]>1e-5)idx.push(a,b,a+1);if(pr[i+1][0]>1e-5)idx.push(a+1,b,b+1)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m0=new M4().makeRotationFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0));if(o.s)m0.scale(new V3(o.s,o.s,o.s));if(o.sc)m0.scale(new V3(...o.sc));m0.setPosition(x,y,z);ge(m,g,m0)};
  const cy=(m,r,l,x,y,z,o={})=>{const c=Math.min(r*.3,l*.3,.006);la(m,[[0,0],[r-c,0],[r,c],[r,l-c],[r-c,l],[0,l]],x,y,z,o)};
  const rodX=(m,r,l,x,y,z,o={})=>cy(m,r,l,x,y,z,{rz:-Math.PI/2,...o}),rodZ=(m,r,l,x,y,z,o={})=>cy(m,r,l,x,y,z,{rx:Math.PI/2,...o});
  /* flat picture, uv 0..1 */
  const pn=(m,w,h,x,y,z,ry=0,o={})=>{const b=bucket(m),M=mat4(x,y,z,{ry,rx:o.rx,ord:'YXZ'});nm.getNormalMatrix(M);const n=new V3(0,0,1).applyMatrix3(nm).normalize(),q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>new V3(i*w/2,j*h/2,0).applyMatrix4(M)),den=o.den||44;
    charts.push({o:q[0],u:q[1].clone().sub(q[0]),v:q[3].clone().sub(q[0]),n,w:Math.max(2,Math.ceil(w*den)+1),h:Math.max(2,Math.ceil(h*den)+1)});const R=o.r||[0,0,1,1];
    const id=q.map((p,i)=>{const s=[0,1,1,0][i],t=[0,0,1,1][i];return put(b,p,n,R[0]+s*(R[2]-R[0]),R[1]+t*(R[3]-R[1]),charts.length-1,s,t,-1)});b.idx.push(id[0],id[1],id[2],id[0],id[2],id[3])};
  const sph=(m,r,x,y,z,o={})=>ge(m,new THREE.SphereGeometry(r,o.seg||16,o.seg||12),new M4().compose(new V3(x,y,z),new THREE.Quaternion(),new V3(...(o.sc||[1,1,1]))));
  const light=(x,y,z,r,c,k,o={})=>{const p=new V3(x,y,z).applyMatrix4(T);lights.push({p:[p.x,p.y,p.z],r,c:c.map(q=>q*k),...o})};
  const WARM=[1,.64,.34],AMB=[1,.53,.21],SOFT=[1,.72,.44];
  const block=(x0,x1,z0,z1)=>solid.push([x0,x1,z0,z1]);

  /* raised-and-fielded panel, facing +z of the current frame, origin bottom centre */
  const panel=(w,h,x,y,z,m='wd')=>{const f=.022;bx(m,w,f,.03,x,y+f/2,z+.008,{b:.006});bx(m,w,f,.03,x,y+h-f/2,z+.008,{b:.006});bx(m,f,h-2*f,.03,x-w/2+f/2,y+h/2,z+.008,{b:.006});bx(m,f,h-2*f,.03,x+w/2-f/2,y+h/2,z+.008,{b:.006});bx(m,w-2*f-.05,h-2*f-.05,.02,x,y+h/2,z,{b:.009})};
  /* wainscot of length L along x, facing +z */
  const wains=(L,H,o={})=>{bx('wd',L,H,.03,0,H/2,.015,{skip:'z'});bx('wd',L,.13,.05,0,.065,.025,{skip:'z',b:.01});bx('wd',L,.035,.075,0,H+.012,.036,{skip:'z',b:.012});bx('wd',L,.05,.045,0,H-.03,.024,{skip:'z',b:.012});const n=Math.max(1,Math.round(L/.48)),w=L/n;for(let i=0;i<n;i++)panel(w-.07,H-.31,-L/2+w*(i+.5),.18,.032)};
  const pint=(x,z,y,full=1,k=0)=>{const H=.15,R=t=>.029+.011*Math.min(1,t*1.5)+(t>.62&&t<.86?.0035*Math.sin((t-.62)/.24*3.14):0);const pts=[];for(let i=0;i<=10;i++)pts.push([R(i/10),i/10*H]);
    la('glass',[[0,.001],...pts,[pts[10][0]-.0015,.15]],x,y,z,{seg:24});la('glass',[[0,.0],[.027,0],[.0275,.007],[0,.0085]],x,y,z,{seg:20});if(full>.05){const top=.012+full*.122,cr=full>.8?.019:.007;const q=[[0,.009]];for(let i=0;i<=8;i++){const yy=.009+(top-cr-.009)*i/8;q.push([R(yy/H)-.0022,yy])}la('stout',[...q,[0,top-cr]],x,y,z,{seg:24});const a=R((top-cr)/H)-.0022,b=R(top/H)-.0022;la('cream',[[a,top-cr],[b,top-.002],[b-.004,top+.0015],[0,top+.001]],x,y,z,{seg:24})}
    else la('cream',[[.0,.0095],[.026,.0095],[.026,.012],[0,.0125]],x,y,z,{seg:20})};
  const tumbler=(x,y,z,o={})=>la('glass',[[0,.002],[.03,.002],[.037,.09],[.035,.09],[.0285,.012],[0,.012]],x,y,z,{seg:16,...o});
  const candle=(x,y,z)=>{la('glass',[[0,.001],[.03,.001],[.036,.02],[.034,.085],[.037,.095]],x,y,z,{seg:18});cy('wax',.024,.04,x,y+.004,z,{seg:14});la('flame',[[0,0],[.0055,.008],[.0042,.02],[0,.038]],x,y+.05,z,{seg:8});light(x,y+.068,z,.012,AMB,.055)};
  const mat=(x,y,z,ry)=>pn('mats',.094,.094,x,y+.0022,z,ry,{rx:-Math.PI/2,r:rnd()<.5?[0,0,.5,1]:[.5,0,1,1]});

  /* framed pictures: the frame takes the shape of the picture; (h) is the picture's height, mt the card margin */
  const PX={"3":[0.00379,0.6267,0.17759,0.99466,0.6658],"7":[0.18517,0.6267,0.37207,0.99466,0.7158],"2":[0.37966,0.67524,0.52862,0.99466,0.6576],"4":[0.53621,0.68495,0.86655,0.99466,1.5],"6":[0.00379,0.30631,0.22379,0.61602,1.0],"8":[0.23138,0.30631,0.45138,0.61602,1.0],"9":[0.45897,0.30631,0.63414,0.61602,0.7969],"10":[0.64172,0.30631,0.86172,0.61602,1.0],"1":[0.00379,0.00534,0.27828,0.29563,1.33],"5":[0.28586,0.00534,0.65414,0.29563,1.7833],"3b":[0.664,0.00534,0.8013,0.29563,0.6658],"2b":[0.81,0.00534,0.9456,0.29563,0.6576]},walls=[];
  const hang=(k,h,x,y,z,ry,f='pi',mt=.045,id)=>tr(x,y,z,ry,()=>{const r=PX[k],w=h*r[4],W=w+2*mt,Hh=h+2*mt,t=.034;for(const s of[-1,1]){bx(f,W+2*t,t,.03,0,s*(Hh/2+t/2),.015,{b:.009});bx(f,t,Hh,.03,s*(W/2+t/2),0,.015,{b:.009})}if(mt)bx('card',W,Hh,.01,0,0,.006,{b:0,skip:'xXyYz'});pn('pic',w,h,0,0,.0125,0,{r:r.slice(0,4)});if(id){const p=new V3(0,0,0).applyMatrix4(T);spots.items.push({room:'hub',id:'cuadro-'+id,p,n:new V3(0,0,1).applyMatrix4(T).sub(p),w:W,h:Hh})}
    const c=new V3(0,0,0).applyMatrix4(T),n=Math.abs(Math.sin(ry))>.5;if(!grp&&c.y<2.95)walls.push(['cuadro '+k,(n?'x':'z')+Math.round(n?c.x:c.z),n?c.z:c.x,c.y,W+2*t,Hh+2*t])});
  /* ============ SHELL ============ */
  const {x0,x1,z0,h:H}=ROOM;
  bb('wf',x0,x1,-.06,0,z0,0,{fix:1,b:0,skip:'xXyzZ',den:46});
  bb('tl',-.95,1.5,-.03,.004,-1.55,-.02,{fix:1,b:.002,skip:'y'});bx('br',2.45,.006,.03,.275,.005,-1.56,{b:.002});
  bb('pl',x0-.2,x0,0,H,z0,0,{fix:1,b:0,skip:'xyYzZ'});{let a=0;for(const d of ROOMS.filter(d=>d.ry)){bb('pl',x1,x1+.2,0,H,d.z+.5,a,{fix:1,b:0,skip:'XyYzZ'});bb('pl',x1,x1+.2,2.1,H,d.z-.5,d.z+.5,{fix:1,b:0,skip:'XyYzZ'});a=d.z-.5}bb('pl',x1,x1+.2,0,H,z0,a,{fix:1,b:0,skip:'XyYzZ'})}
  {let a=x0-.2;for(const d of ROOMS.filter(d=>!d.ry)){bb('pl',a,d.x-.5,0,H,z0-.2,z0,{fix:1,b:0,skip:'xXyYz'});bb('pl',d.x-.5,d.x+.5,2.1,H,z0-.2,z0,{fix:1,b:0,skip:'xXyYz'});a=d.x+.5}bb('pl',a,x1+.2,0,H,z0-.2,z0,{fix:1,b:0,skip:'xXyYz'})}
  bb('tin',x0-.2,x1+.2,H,H+.1,z0-.2,.3,{fix:1,b:0,skip:'xXYzZ',den:34});
  for(let i=0;i<8;i++)bb('wb',x0,x1,H-.2,H+.01,-.75-i*1.34-.09,-.75-i*1.34+.09,{b:.014,skip:'xXY'});
  bb('wb',.1,.34,H-.27,H,z0,0,{b:.016,skip:'Y'});
  for(const s of[-1,1])bx('wd',.09,.1,10.8,s*3.655,H-.05,-5.4,{b:.03,skip:'Y'});

  /* front wall: inside skin + shopfront outside. Openings: left window, door, right window */
  const L=[-3.15,-.72],Rr=[1.42,3.15],D=DOOR,sill=.92,top=2.42;
  const frame=(m,a,b,H2,o)=>{bb(m,-3.9,L[0],0,H2,a,b,o);bb(m,L[1],D.x0-.06,0,H2,a,b,o);bb(m,D.x1+.06,Rr[0],0,H2,a,b,o);bb(m,Rr[1],3.9,0,H2,a,b,o);for(const w of[L,Rr]){bb(m,w[0],w[1],0,sill,a,b,o);bb(m,w[0],w[1],top,H2,a,b,o)}bb(m,D.x0-.06,D.x1+.06,2.66,H2,a,b,o)};
  frame('pl',0,.14,H,{fix:1,b:.003});frame('gp',.14,.3,2.72,{b:.004});
  for(const w of[[-3.7,L[1]],[Rr[0],3.7]])tr((w[0]+w[1])/2,0,-.001,Math.PI,()=>wains(w[1]-w[0],sill-.02));
  for(const w of[L,Rr]){const c=(w[0]+w[1])/2,W=w[1]-w[0];bb('wd',w[0]-.08,w[1]+.08,sill-.03,sill+.015,-.12,.14,{b:.012});
    for(const [zz,m] of[[-.01,'wd'],[.31,'gp']]){bx(m,.09,top-sill+.1,.05,w[0]-.03,(top+sill)/2,zz,{b:.012});bx(m,.09,top-sill+.1,.05,w[1]+.03,(top+sill)/2,zz,{b:.012});bx(m,W+.16,.1,.06,c,top+.03,zz,{b:.014})}
    const n=W>2?4:3;for(let i=0;i<=n;i++)bx('gp',.035,top-sill,.05,w[0]+W*i/n,(top+sill)/2,.16,{b:.008});bx('gp',W,.04,.05,c,2.02,.16,{b:.008});bx('gp',W,.035,.05,c,sill+.017,.16,{b:.008});bx('gp',W,.035,.05,c,top-.017,.16,{b:.008});
    pn('pane',W,2.02-sill,c,(2.02+sill)/2,.16);for(let i=0;i<n;i++){const k=(n==4?i==1||i==2:i==1)?1:0;pn('tran',W/n-.03,top-2.06,w[0]+W*(i+.5)/n,(top+2.04)/2,.161,0,{r:[k/2,0,k/2+.5,1]})}
    bb('gp',w[0]-.1,w[1]+.1,sill-.05,sill,.28,.42,{b:.012});tr(c,0,.3,0,()=>{for(let i=0;i<n;i++)panel(W/n-.08,sill-.34,-W/2+W*(i+.5)/n,.22,.012,'gp')})}
  /* door frame and fanlight */
  for(const x of[D.x0-.03,D.x1+.03])bb('gp',x-.03,x+.03,0,2.66,-.03,.33,{b:.008});bb('gp',D.x0-.06,D.x1+.06,D.h+.01,D.h+.07,-.03,.33,{b:.008});bb('gp',D.x0-.06,D.x1+.06,2.6,2.66,-.03,.33,{b:.008});
  pn('fan',D.x1-D.x0,2.6-D.h-.07,.35,(2.6+D.h+.07)/2,.12);bb('st',D.x0-.1,D.x1+.1,-.1,.012,-.02,.55,{b:.012});
  /* pilasters, fascia, cornice */
  for(const x of[-3.62,-.45,1.14,3.62]){bb('gp',x-.13,x+.13,0,2.7,.29,.37,{b:.01});bb('gp',x-.16,x+.16,0,.3,.29,.4,{b:.014});bb('gp',x-.17,x+.17,2.55,2.7,.29,.42,{b:.02});for(const d of[-.06,0,.06])bx('gp',.028,2.05,.02,x+d,1.45,.372,{b:.009});if(Math.abs(x)>3){bb('gp',x-.15,x+.15,2.7,3.36,.29,.44,{b:.02});la('gold',[[0,0],[.05,.004],[.06,.012],[.04,.02],[.02,.03],[0,.033]],x,3.03,.44,{rx:Math.PI/2,seg:24})}}
  bb('gp',-3.9,3.9,2.7,3.38,.1,.36,{b:.01});pn('sign',6.95,.56,0,3.03,.362,0,{den:36});bb('gp',-3.95,3.95,3.38,3.46,.1,.5,{b:.02});bb('gp',-4,4,3.46,3.55,.1,.6,{b:.03});bb('gp',-3.9,3.9,2.66,2.71,.1,.44,{b:.014});
  /* upper storey */
  const WX=[-6.6,-2.3,0,2.3,6.6],ww=.96,wy=4.3,wh=1.6;
  bb('bk',-9,9,3.55,wy,0,.3,{fix:1,b:0,den:14,skip:'xXyz'});bb('bk',-9,9,wy+wh,8,0,.3,{fix:1,b:0,den:14,skip:'xXYz'});
  for(let i=0;i<=WX.length;i++)bb('bk',i?WX[i-1]+ww/2:-9,i<WX.length?WX[i]-ww/2:9,wy,wy+wh,0,.3,{fix:1,b:0,den:16,skip:'yYz'});
  /* a gathered curtain, tied back; its light is what comes through from the room */
  const drape=(m,sd,o={})=>{const nu=44,nv=26,pos=[],uv=[],idx=[],ph=rnd()*6,tie=o.tie??.36;
    for(let j=0;j<=nv;j++){const t=j/nv,q=t>tie?Math.pow((t-tie)/(1-tie),.8):Math.pow((tie-t)/tie,.7)*.3,W=ww*((o.a??.17)+((o.w??.46)-(o.a??.17))*q),amp=.012+.016*Math.min(1,W/(ww*.3))*(.5+.5*(1-t));
      for(let i=0;i<=nu;i++){const u=i/nu;pos.push(sd*(ww/2-.02-u*W),.02+t*(wh-.09)-(t>tie?.05*Math.sin(Math.PI*(t-tie)/(1-tie))*u:0),-.27+amp*Math.sin(u*(o.f||7)*6.283+ph+Math.sin(t*4+u*5)*.5)+.008*Math.sin(u*31+t*7));uv.push(u*.8,t*1.6)}}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;sd>0?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const flip=(g.attributes.normal.array.reduce((a,v,i)=>i%3==2?a+v:a,0)>0)!=!!o.out;if(flip){for(let i=0;i<idx.length;i+=3){const k=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=k}g.setIndex(idx);g.computeVertexNormals()}ge(m,g,new M4())};
  const sash=(y0,y1,z)=>{const o={b:.004,den:46},x=ww/2-.05,q={b:.003,den:46};bb('wh',-x,-x+.042,y0,y1,z,z+.034,o);bb('wh',x-.042,x,y0,y1,z,z+.034,o);bb('wh',-x+.042,x-.042,y0,y0+.045,z,z+.034,o);bb('wh',-x+.042,x-.042,y1-.04,y1,z,z+.034,o);
    for(const i of[-1,1])bb('wh',i*.137-.009,i*.137+.009,y0+.045,y1-.04,z+.004,z+.03,q);const m=(y0+y1)/2;bb('wh',-x+.042,x-.042,m-.009,m+.009,z+.005,z+.029,q);pn('pane',2*x-.08,y1-y0-.08,0,m,z+.016,0,{den:6})};
  WX.forEach((x,k)=>tr(x,wy,.3,0,()=>{const lit=k!=2,o={b:.006,den:40};
    bb('wh',-ww/2,-ww/2+.055,0,wh,-.21,-.09,o);bb('wh',ww/2-.055,ww/2,0,wh,-.21,-.09,o);bb('wh',-ww/2+.055,ww/2-.055,wh-.055,wh,-.21,-.09,o);sash(.785,wh-.05,-.145);sash(.0,.83,-.185);
    bb('st',-ww/2-.1,ww/2+.1,-.12,0,-.2,.11,{b:.012,den:20});for(let i=-2;i<=2;i++){const a=(ww+.24)/5;bb('st',(i-.5)*a+.003,(i+.5)*a-.003,wh-(i?0:.012),wh+(i?.22:.27),-.2,i?.018:.045,{b:.007,den:20})}
    /* the room behind */
    const R={b:0,den:12,fix:1};bb('pl',-1.05,1.05,-.5,wh+.35,-1.75,-1.7,{...R,skip:'xXyYz'});bb('pl',-1.1,-1.05,-.5,wh+.35,-1.7,-.3,{...R,skip:'xyYzZ'});bb('pl',1.05,1.1,-.5,wh+.35,-1.7,-.3,{...R,skip:'XyYzZ'});bb('pl',-1.05,1.05,wh+.35,wh+.4,-1.7,-.3,{...R,skip:'xXYzZ'});bb('wm',-1.05,1.05,-.55,-.5,-1.7,-.3,{...R,skip:'xXyzZ'});
    if(lit){if(k%2){light(.12,.62,-.85,.05,[1,.62,.31],.85);la('lampG',[[.12,.5],[.065,.7]],.12,0,-.85,{seg:24});la('br',[[.05,.1],[.05,.12],[.012,.15],[.012,.5]],.12,0,-.85,{seg:14});bb('wm',-.3,.5,.06,.1,-1.1,-.6,{b:.006,den:12})}else{light(0,wh-.12,-1.0,.06,[1,.66,.36],1.1);sph('lampG',.085,0,wh-.12,-1.0,{seg:20});cy('ir',.006,.4,0,wh-.04,-1.0,{seg:6})}
      hang([5,4,5,'3b',4][k],.36,-.42,1.02,-1.695,0,'gold',0)}
    const cm=['curt','curt','curtg','curtr','curt'][k],co=[{w:.47,a:.16},{w:.47,a:.17},{w:.5,a:.3,out:1,tie:.02,f:9},{w:.44,a:.17},{w:.5,a:.4,tie:.03,f:9}][k];for(const sd of[-1,1])drape(cm,sd,co);rodX('br',.009,ww-.02,-ww/2+.01,wh-.065,-.25,{seg:8});
    /* window box */
    if(k>0&&k<4){bb('gp',-.4,.4,.0,.13,-.075,.095,{b:.008,den:24});bb('stout',-.38,.38,.12,.125,-.06,.08,{b:0,den:8,skip:'xXyzZ'});for(let i=0;i<250;i++){const fl=i%5==0,dr=i%4==1&&!fl,gx=(rnd()-.5)*.8,gz=dr?.09+rnd()*.05:-.05+rnd()*.14,gy=dr?.14-rnd()*rnd()*.2:.13+rnd()*.09+(fl?.03:0);ge(fl?((k+i)%3?'petal':'petal2'):'leaf',new THREE.SphereGeometry(fl?.017:.03,fl?7:5,4),new M4().compose(new V3(gx,gy,gz),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd()*1.6-.8,rnd()*6.28,rnd()*1.6-.8+(dr?1.1:0))),fl?new V3(1,.75,1):new V3(1,.1,.5)))}}}));
  /* string course, eaves, gutter */
  bb('st',-9,9,6.75,6.87,.28,.36,{b:.012,den:10,skip:'xX'});bb('st',-9,9,7.7,7.82,.28,.4,{b:.015,den:10,skip:'xX'});bb('st',-9,9,7.82,8.02,.2,.5,{b:.02,den:10,skip:'xXz'});rodX('ir',.055,18,-9,7.9,.56,{seg:10});for(const x of[-4.35,4.35]){cy('ir',.04,7.9,x,0,.36,{seg:12});for(const y of[1.2,3.2,5.2,7])cy('ir',.052,.05,x,y,.36,{seg:12})}
  bb('bk',-9,-3.9,0,3.56,0,.3,{fix:1,b:0,den:20,skip:'xyYz'});bb('bk',3.9,9,0,3.56,0,.3,{fix:1,b:0,den:20,skip:'XyYz'});
  for(const x of[-6.4,6.4]){bb('wd',x-.5,x+.5,0,2.1,.29,.33,{b:.01,den:20});tr(x,0,.33,0,()=>{for(const i of[-1,1]){panel(.38,.75,i*.23,.2,.005);panel(.38,.85,i*.23,1.1,.005)}});bb('st',x-.65,x+.65,2.1,2.35,.28,.38,{b:.015,den:16});sph('br',.03,x+.36,1.05,.36)}
  /* street */
  const farw=(x,y,z,ry,k)=>tr(x,y,z,ry,()=>{const o={b:.008,den:8};for(const i of[-1,1])bb('wh',i>0?.42:-.49,i>0?.49:-.42,-.8,.8,0,.075,o);bb('wh',-.42,.42,.735,.8,0,.075,o);pn(k?'winlit':'winoff',.84,1.54,0,-.03,.012,0,{r:[k/4,0,(k+1)/4,1],den:6});const q={b:.003,den:6};for(const i of[-1,1])bb('wh',i*.14-.011,i*.14+.011,-.8,.735,.014,.04,q);for(const v of[-.42,.36])bb('wh',-.42,.42,v-.011,v+.011,.014,.04,q);bb('wh',-.42,.42,-.05,.0,.014,.055,q);bb('wh',-.42,.42,-.8,-.745,.014,.05,q);bb('st',-.6,.6,-.94,-.8,0,.14,{b:.01,den:8});bb('st',-.6,.6,.8,1.0,0,.03,{b:.008,den:8})});
  bb('st',-9,9,-.25,0,.3,2.0,{fix:1,b:.02,den:26,skip:'xXyz'});bb('cb',-9,9,-.4,-.12,2.0,9,{fix:1,b:0,den:24,skip:'xXyzZ'});bb('st',-9,9,-.25,0,9,10,{fix:1,b:.02,den:12,skip:'xXyZ'});
  bb('bk',-9,9,0,8,10,10.3,{fix:1,b:0,den:10,skip:'xXyZ'});for(let i=0;i<6;i++)for(const y of[1.7,4.7]){const x=-7.4+i*2.9;farw(x,y,10,Math.PI,(i*7+Math.round(y))%5<2?1+i%3:0)}
  for(const s of[-1,1])bb('bk',s*9-.15,s*9+.15,-.3,8,.3,10,{fix:1,b:0,den:8,skip:'yYzZ'});
  for(const s2 of[-1,1])tr(s2*8.85,0,5.2,-s2*Math.PI/2,()=>{for(const x of[-2.6,.2,3])for(const y of[1.7,4.7]){farw(x,y,0,0,(x+y+s2*3)*7%3<1.2?1+Math.round(Math.abs(x+y))%3:0)}});
  for(const dx of[-.15,5.65]){bb('gp',dx-.42,dx+.42,0,2.1,9.93,10,{b:.01,den:14});tr(dx,0,9.93,Math.PI,()=>{for(const i of[-1,1]){panel(.3,.7,i*.19,.2,.004,'gp');panel(.3,.85,i*.19,1.1,.004,'gp')}sph('br',.028,.3,1.05,.04)});pn('winlit',.8,.3,dx,2.32,9.94,Math.PI,{r:[.33,.62,.42,.72],den:8});bb('st',dx-.52,dx+.52,2.5,2.66,9.86,10,{b:.015,den:12});for(const i of[-1,1])bb('st',dx+i*.47-.05,dx+i*.47+.05,0,2.5,9.9,10,{b:.01,den:12});bb('st',dx-.55,dx+.55,0,.14,9.6,10,{b:.015,den:14})}
  for(const x of[2.75,-5.95])cy('ir',.05,8,x,0,9.9,{seg:10});
  /* lamp post */
  for(const lx of[-3.3,5.4])tr(lx,0,2.3,0,()=>{la('ir',[[.13,0],[.13,.08],[.09,.12],[.09,.5],[.11,.54],[.05,.62],[.042,2.5],[.07,2.54],[.03,2.6],[.03,2.75]],0,-.12,0);la('ir',[[.1,2.63],[.11,2.65],[.04,2.68]],0,0,0);la('lampG',[[.085,2.66],[.15,3.02]],0,0,0,{seg:6});la('ir',[[.17,3.02],[.18,3.05],[.06,3.2],[.02,3.24],[.02,3.32],[0,3.33]],0,0,0,{seg:6});sph('lamp',.05,0,2.86,0);light(0,2.86,0,.06,[1,.68,.38],8)});
  for(const x of[-2.2,.35,2.5]){la('irn',[[.012,0],[.012,.5]],x,3.5,.6,{rx:1.25,seg:10});la('irn',[[.02,.09],[.05,.07],[.12,0],[.115,-.004],[.045,.062]],x,3.62,1.08,{rx:.5,seg:22});sph('bulb',.032,x,3.625,1.07);light(x,3.6,1.06,.04,WARM,2.6,{d:[0,-.88,-.47],cos:.25})}
  /* hanging baskets by the door */
  for(const x of[-.45,1.14]){la('wick',[[0,-.15],[.07,-.135],[.13,-.08],[.165,0],[.172,.012],[.16,.012],[0,.0]],x,2.17,.62,{seg:24});for(let i=0;i<230;i++){const a=rnd()*6.28,q=Math.sqrt(rnd()),fl=i%6==0,dr=i%3==1&&!fl;const r=dr?.17+rnd()*.05:q*.19,gx=x+Math.cos(a)*r,gz=.62+Math.sin(a)*r,gy=dr?2.17-rnd()*rnd()*.26:2.2+(1-q*q)*.12+rnd()*.03+(fl?.012:0);ge(fl?(i%12?'petal':'petal2'):'leaf',new THREE.SphereGeometry(fl?.019:.036,fl?7:5,4),new M4().compose(new V3(gx,gy,gz),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd()*1.4-.7,rnd()*6.28,rnd()*1.4-.7+(dr?1.1:0))),fl?new V3(1,.7,1):new V3(1,.1,.52)))}la('ir',[[.006,0],[.006,.38]],x,2.33,.62,{seg:6});rodZ('ir',.008,.34,x,2.71,.3,{seg:6})}

  /* door leaf (moves) */
  grp='door';tr(D.x0,0,.1,0,()=>{const w=D.x1-D.x0,o={b:.008};bb('gp',0,.12,.01,D.h,-.022,.022,o);bb('gp',w-.12,w,.01,D.h,-.022,.022,o);bb('gp',.12,w-.12,.01,.24,-.022,.022,o);bb('gp',.12,w-.12,.92,1.04,-.022,.022,o);bb('gp',.12,w-.12,D.h-.13,D.h,-.022,.022,o);bb('gp',.12,w-.12,.24,.92,-.01,.01,o);
    for(const s of[0,Math.PI])tr(w/2,0,0,s,()=>{panel(w-.34,.56,0,.3,.012,'gp')});pn('etch',w-.24,D.h-1.17,w/2,(D.h-.13+1.04)/2,0);for(const s of[-1,1]){la('br',[[0,0],[.028,0],[.028,.006],[.012,.012],[.012,.035],[.026,.045],[.03,.06],[.022,.074],[0,.078]],w-.06,1.0,s*.022,{rx:s*Math.PI/2,seg:18});bb('br',.13,w-.13,.03,.2,s*.0225-.001,s*.0225+.001,{b:.001})}bx('br',.24,.05,.006,w/2,.98,.025,{b:.002})});grp='';

  /* ============ BAR ============ */
  const Bz0=-7.1,Bz1=-1.95,bl=Bz1-Bz0,bc=(Bz0+Bz1)/2;
  bb('wd',-1.78,-1.22,0,1.03,Bz0,Bz1,{b:.004,skip:'yY'});bb('wp',-1.9,-1.04,1.035,1.085,Bz0-.06,Bz1+.06,{b:.02,gr:2,den:60});bb('wd',-1.24,-1.09,.975,1.036,Bz0-.02,Bz1+.02,{b:.02,gr:2});
  tr(-1.22,0,bc,Math.PI/2,()=>{bx('wd',bl,.14,.05,0,.07,.02,{b:.01,skip:'z'});const n=8,w=bl/n;for(let i=0;i<n;i++)panel(w-.13,.68,-bl/2+w*(i+.5),.21,.004);for(let i=0;i<=n;i++){const x=-bl/2+w*i;bx('wd',.075,.83,.045,x,.555,.018,{b:.012});bx('wd',.1,.09,.075,x,.93,.03,{b:.02});bx('wd',.1,.1,.06,x,.19,.026,{b:.014})}});
  tr(-1.5,0,Bz1,0,()=>panel(.44,.7,0,.2,.004));tr(-1.5,0,Bz0,Math.PI,()=>panel(.44,.7,0,.2,.004));
  rodZ('br',.021,bl,-.98,.17,Bz0,{seg:16});for(let i=0;i<6;i++){const z=Bz0+.2+i*(bl-.4)/5;rodX('br',.011,.2,-1.2,.17,z,{seg:10});sph('br',.03,-.98,.17,z)}block(-1.95,-.92,Bz0-.1,Bz1+.1);block(-3.7,-3.18,Bz0-.02,Bz1+.02);
  /* back bar */
  bb('wd',-3.7,-3.22,0,.92,Bz0,Bz1,{b:.005,skip:'xy'});bb('wd',-3.7,-3.18,.92,.965,Bz0-.02,Bz1+.02,{b:.014,gr:2});
  tr(-3.22,0,bc,Math.PI/2,()=>{for(let i=0;i<9;i++){const w=bl/9;panel(w-.05,.66,-bl/2+w*(i+.5),.17,.004);sph('br',.012,-bl/2+w*(i+.5)+.18,.55,.03,{seg:8})}});
  const bays=3,bw=bl/bays;bb('mir',-3.695,-3.67,.96,2.3,Bz0,Bz1,{b:0,skip:'xyYzZ'});bb('wd',-3.7,-3.3,2.28,2.42,Bz0-.03,Bz1+.03,{b:.012});bb('wd',-3.7,-3.24,2.42,2.5,Bz0-.08,Bz1+.08,{b:.025});bb('wd',-3.7,-3.2,2.5,2.55,Bz0-.11,Bz1+.11,{b:.014});
  for(let i=0;i<=bays;i++){const z=Bz0+bw*i;bb('wd',-3.7,-3.34,.96,2.3,z-.04,z+.04,{b:.008});la('wd',[[.034,0],[.034,.05],[.02,.07],[.026,.2],[.028,.7],[.02,1.18],[.026,1.2],[.034,1.24],[.034,1.32]],-3.32,.962,z,{seg:16});la('gold',[[0,0],[.028,.003],[.034,.01],[.012,.022],[0,.024]],-3.3,2.35,z,{rz:-Math.PI/2,seg:16})}
  const bottle=(x,y,z,k,s=1)=>{const G=['bg','ba','bc','ba','bg','bc','ba','bg','bc'][k%9],hs=[[.036,.18,.29],[.04,.16,.27],[.037,.19,.3],[.043,.13,.22],[.034,.2,.31],[.046,.12,.21],[.033,.17,.32],[.041,.2,.29],[.039,.11,.2]][k%9],[r,b,t]=hs,R=(rnd()-.5)*.6;la(G,[[0,0],[r-.004,0],[r,.005],[r,b],[r*.82,b+.025],[r*.42,b+.05],[.0125,b+.065],[.012,t-.02],[.015,t-.018],[.015,t],[0,t]],x,y,z,{seg:14,s});
    const c=Math.floor(rnd()*8);const g=new THREE.CylinderGeometry((r+.0006)*s,(r+.0006)*s,b*.55*s,12,1,true,Math.PI/2-1.15,2.3),U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,(c%4+U.getX(i))/4,(Math.floor(c/4)+U.getY(i))/2);ge('label',g,new M4().makeRotationY(R).setPosition(x,y+b*.46*s,z));cy(k%3?'bl':'gold',.0155*s,.035*s,x,y+(t-.028)*s,z,{seg:10})};
  for(let i=0;i<bays;i++){const a=Bz0+bw*i+.045,b=a+bw-.09;[1.32,1.66,2].forEach((y,j)=>{bb('wd',-3.67,-3.4,y-.022,y,a,b,{b:.004});bx('br',.006,.016,b-a,-3.398,y+.012,(a+b)/2,{b:.002});bx('strip',.012,.006,b-a-.06,-3.42,y-.026,(a+b)/2,{b:0});for(const q of[.17,.5,.83])light(-3.44,y-.04,a+(b-a)*q,.05,AMB,.13)});
    [.966,1.322,1.662,2.002].forEach((y,j)=>{let z=a+.07,kk=Math.floor(rnd()*9);const mx=j==3?.86:1;while(z<b-.05){if(rnd()>.45)kk=Math.floor(rnd()*9);const k=kk;if(rnd()<.88)bottle(-3.53+(rnd()-.5)*.03,y,z,k,mx);if(j<1&&rnd()<.5)bottle(-3.4+(rnd()-.5)*.02,y,z+.045,Math.floor(rnd()*9));z+=.088+rnd()*.02}})
  }
  bx('strip',.012,.006,bl-.1,-3.42,2.275,bc,{b:0});for(let i=0;i<6;i++)light(-3.44,2.26,Bz0+bl*(i+.5)/6,.05,AMB,.13);
  /* sign over the back bar */
  /* canopy with hanging glasses */
  bb('wd',-1.98,-1.2,2.2,2.26,Bz0+.3,Bz1-.3,{b:.012,gr:2});bb('wd',-2.02,-1.16,2.26,2.36,Bz0+.26,Bz1-.26,{b:.022,gr:2});for(const z of[Bz0+.6,bc,Bz1-.6])for(const x of[-1.9,-1.28])cy('br',.011,.6,x,2.36,z,{seg:10});
  for(let r=0;r<3;r++){const x=-1.86+r*.13;for(const d of[-.022,.022])bb('br',x+d-.003,x+d+.003,2.183,2.19,Bz0+.4,Bz1-.4,{b:.001});for(let i=0;i<34;i++)if(rnd()<.8)la('glass',[[.03,0],[.031,-.003],[.005,-.008],[.004,-.07],[.02,-.085],[.034,-.12],[.034,-.15],[.029,-.18]],x,2.183,Bz0+.5+i*.125,{seg:14})}
  /* pendants over the bar */
  const pend=(x,y,z,yt,k=1)=>{la('br',[[.045,0],[.05,.012],[.02,.03],[.006,.035],[.006,yt-y-.02],[.05,yt-y-.012],[.055,yt-y]],x,y+.17,z-0,{seg:14});la('shade',[[.13,0],[.128,.03],[.105,.085],[.06,.13],[.035,.17],[.034,.17],[.058,.126],[.1,.08],[.123,.028],[.126,0]],x,y,z,{seg:28});la('br',[[.131,-.004],[.134,0],[.131,.006]],x,y,z,{seg:28});sph('bulb',.034,x,y+.04,z);light(x,y+.02,z,.05,WARM,1.15*k)};
  for(let i=0;i<4;i++)pend(-1.33,1.86,Bz0+.72+i*(bl-1.44)/3,2.02,.85);
  /* beer engine: brass T-tower with pump handles */
  for(const z of[-3.55,-5.45]){la('br',[[.07,0],[.07,.012],[.045,.03],[.032,.06],[.03,.28],[.045,.3]],-1.62,1.085,z-.2,{seg:20});la('br',[[.07,0],[.07,.012],[.045,.03],[.032,.06],[.03,.28],[.045,.3]],-1.62,1.085,z+.2,{seg:20});rodZ('br',.042,.72,-1.62,1.42,z-.36,{seg:20});for(const s of[-1,1])sph('br',.05,-1.62,1.42,z+s*.36);
    for(let i=0;i<4;i++){const q=z-.27+i*.18;rodX('br',.012,.09,-1.72,1.415,q,{seg:10});la('br',[[.011,0],[.012,.06]],-1.722,1.345,q,{seg:10});la(i%2?'bl':'wh',[[.009,0],[.012,.02],[.017,.09],[.021,.14],[.016,.165],[0,.172]],-1.62,1.46,q,{seg:16});la('gold',[[.0125,0],[.0125,.012]],-1.62,1.475,q,{seg:12});pn('tap',.062,.062,-1.574,1.42,q,Math.PI/2,{r:[i/4,0,(i+1)/4,1]})}
    bb('br',-1.84,-1.66,1.085,1.1,z-.36,z+.36,{b:.004});for(let i=0;i<12;i++)bx('bl',.14,.002,.02,-1.75,1.1015,z-.32+i*.058,{b:0})}
  /* things on the bar */
  [[-1.25,-2.5,1],[-1.2,-4.35,.45],[-1.27,-4.62,1],[-1.22,-6.3,0]].forEach(([x,z,f])=>{mat(x,1.085,z,rnd()*.8);pint(x,z,1.088,f)});candle(-1.4,1.085,-3.0);candle(-1.35,1.085,-6.0);tumbler(-1.42,1.085,-4.8);tumbler(-1.33,1.085,-4.93);mat(-1.18,1.085,-3.45,.3);mat(-1.2,1.085,-5.2,-.4);
  {const g=new THREE.PlaneGeometry(1,1,40,14),P=g.attributes.position,L=.66;for(let i=0;i<P.count;i++){const u=(P.getX(i)+.5)*L,v=P.getY(i)*.27,e=.45,w=.004*Math.sin(u*31+v*22)+.003*Math.sin(v*61+u*9);u<e?P.setXYZ(i,-1.475+u,1.0915+Math.abs(w),-v+u*.05):P.setXYZ(i,-1.475+e+.012+w*2+(u-e)*.03,1.088-(u-e),-v+u*.05+.012*Math.sin(v*40)*(u-e)*4)}g.computeVertexNormals();ge('towel',g,new M4().makeTranslation(0,0,-5.75))}la('wd',[[0,.005],[.06,.004],[.085,.03],[.09,.05],[.084,.05],[.07,.02],[0,.014]],-1.36,1.085,-2.8,{seg:22});for(let i=0;i<22;i++){const a=rnd()*6.3,r=rnd()*.055;sph('nut',.009,-1.36+Math.cos(a)*r,1.107+rnd()*.012,-2.8+Math.sin(a)*r,{seg:7,sc:[1.3,1,1]})}
  for(const[z,r]of[[-2.2,.25],[-6.75,-.2]])tr(-1.3,1.085,z,Math.PI/2+r,()=>{bx('bl',.14,.2,.006,0,.105,0,{rx:-.2,b:.002});pn('menu',.13,.19,0,.106,.0045,0,{rx:-.2});bx('wd',.15,.018,.05,0,.009,0,{b:.004})});
  /* till */
  tr(-3.42,.965,-6.55,Math.PI/2,()=>{bx('br',.36,.09,.32,0,.045,0,{b:.01});bx('br',.34,.16,.18,0,.17,-.06,{b:.03});for(let r=0;r<4;r++)for(let c=0;c<7;c++)cy('wh',.013,.012,-.13+c*.043,.1+r*.028,.13-r*.032,{rx:.7,seg:10});bx('wh',.22,.05,.01,0,.215,.035,{b:.003});bx('br',.3,.05,.1,0,.27,-.06,{b:.022})});

  /* stools */
  const stool=(x,z,m='lg',h=.74,ry=0)=>tr(x,0,z,ry,()=>{la(m,[[0,h+.045],[.08,h+.043],[.135,h+.03],[.16,h+.005],[.162,h-.012],[.155,h-.022],[0,h-.024]],0,0,0,{seg:30});la('wd',[[.15,h-.024],[.158,h-.03],[.158,h-.052],[.15,h-.06],[0,h-.06]],0,0,0,{seg:30});for(let i=0;i<30;i++){const a=i/30*6.283;sph('br',.0055,Math.cos(a)*.162,h-.013,Math.sin(a)*.162,{seg:6})}
    const lg=[[.016,0],[.018,.03],[.013,.05],[.02,.12],[.021,.2],[.014,.23],[.022,.27],[.022,.34],[.015,.38],[.018,h*.75],[.022,h-.04]];for(let i=0;i<4;i++){const a=i*Math.PI/2+.785,t=.115;la('wd',lg,Math.cos(a)*.185,0,Math.sin(a)*.185,{seg:12,rz:Math.cos(a)*t,rx:-Math.sin(a)*t})}
    for(const [y,r] of[[.3,.15],[.2,.165]])for(let i=0;i<4;i++){if((y>.25)==(i%2==0))continue;const a=i*Math.PI/2;const L2=r*1.414;tr(Math.cos(a)*r*.707,y*h/.74,Math.sin(a)*r*.707,-a,()=>rodZ('wd',.011,L2,0,0,-L2/2,{seg:10}))}});
  for(let i=0;i<6;i++){const z=-2.45-i*.84,x=-.66+(i==3?.13:0)+(rnd()-.5)*.04;stool(x,z,'lg',.74,rnd());block(x-.2,x+.2,z-.2,z+.2)}

  /* ============ BOOTHS ============ */
  const tuft=(w,h,x,y,z,o,m)=>{const g=new THREE.PlaneGeometry(w,h,Math.round(w/.026),Math.round(h/.026)),P=g.attributes.position,nx=Math.round(w/.17),ny=Math.round(h/.17);const f=(a,b)=>{const u=(a/w+.5)*nx,v=(b/h+.5)*ny,d=Math.abs(Math.cos((u+v)*Math.PI/2*1)*Math.cos((u-v)*Math.PI/2)),e=Math.min(1,Math.min(w/2-Math.abs(a),h/2-Math.abs(b))/.04);return .042*Math.pow(d,.42)*Math.sqrt(Math.max(0,e))+.012*Math.sqrt(Math.max(0,e))};
    for(let i=0;i<P.count;i++)P.setZ(i,f(P.getX(i),P.getY(i)));const U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,P.getX(i),P.getY(i));g.computeVertexNormals();const M=new M4().makeRotationFromEuler(new THREE.Euler(o.rx||0,o.ry||0,0,'YXZ')).setPosition(x,y,z);ge(m,g,M);
    for(let i=0;i<=nx*2;i++)for(let j=1;j<ny*2;j++){const u=i/2,v=j/2,d=Math.abs(Math.cos((u+v)*Math.PI/2)*Math.cos((u-v)*Math.PI/2));if(d<.01&&Number.isInteger(u+v)&&u>.2&&u<nx-.2){const p=new V3((u/nx-.5)*w,(v/ny-.5)*h,.014).applyMatrix4(M);sph(m,.009,p.x,p.y,p.z,{seg:7})}}};
  /* a settee by the window, and a small table between each pair of doors */
  const rt=(x,z,R=.36)=>tr(x,0,z,0,()=>{la('ir',[[.2,0],[.2,.012],[.06,.04],[.028,.08],[.024,.36],[.036,.4],[.024,.44],[.026,.66],[.12,.705],[.12,.715]],0,0,0,{seg:24});la('wp',[[0,.715],[R-.02,.715],[R,.725],[R,.742],[R-.01,.75],[0,.75]],0,0,0,{seg:44,pl:1})});
  tr(3.7,0,-1.0,-Math.PI/2,()=>{bb('wd',-.78,.78,0,.36,.02,.52,{b:.006});for(let i=0;i<3;i++)panel(.44,.26,-.5+i*.5,.06,.524);bx('lg',1.54,.12,.52,0,.42,.3,{b:.035,gr:0,den:40});tuft(1.54,.62,0,.8,.1,{rx:-.1},'lg');bx('wd',1.6,.05,.1,0,1.15,.06,{b:.015});for(const e of[-1,1])bx('wd',.05,.62,.5,e*.8,.5,.28,{b:.012})});
  rt(2.55,-1.05);mat(2.43,.75,-.95,.3);pint(2.43,-.95,.753,1);mat(2.7,.75,-1.12,.8);pint(2.7,-1.12,.753,.55);candle(2.56,.75,-1.2);stool(1.95,-1.3,'lg',.46,.4);
  rt(3.3,-3.575,.3);pint(3.25,-3.47,.752,1);candle(3.36,.75,-3.66);tumbler(3.2,.75,-3.68);
  rt(3.3,-5.61,.3);pint(3.22,-5.7,.752,.6);candle(3.36,.75,-5.52);pint(3.35,-5.72,.752,1);
  for(const[a,b]of[[-1.99,0],[-4.04,-3.11],[-6.06,-5.16]])tr(3.7,0,(a+b)/2,-Math.PI/2,()=>wains(b-a,1.2));

  /* wall sconces */
  const sconce=(x,y,z,ry)=>tr(x,y,z,ry,()=>{la('br',[[0,0],[.05,.002],[.055,.01],[.03,.02],[0,.024]],0,0,0,{rx:Math.PI/2,seg:20});rodZ('br',.007,.1,0,0,0,{seg:8});la('br',[[.007,0],[.007,.05],[.028,.06],[.03,.066]],0,0,.1,{seg:14});la('lamp',[[.03,.066],[.05,.09],[.056,.12],[.045,.16],[.03,.19],[.034,.2]],0,0,.1,{seg:18});light(0,.13,.115,.06,WARM,.42)});
  for(const z of[-3.575,-5.61])sconce(3.7,2.02,z,-Math.PI/2);sconce(-3.7,2,-1.0,Math.PI/2);sconce(-3.7,2.05,-7.75,Math.PI/2);sconce(-3.7,2.05,-10.0,Math.PI/2);sconce(1.8,2.05,-10.8,0);

  /* ============ FIREPLACE ============ */
  tr(3.7,0,-8.35,-Math.PI/2,()=>{const d=.46,W=1.9,ow=.86,oh=.82;const o={fix:1,b:.004};
    bx('bf',(W-ow)/2,H,d,-(W+ow)/4,H/2,d/2,{...o,skip:'zyY'});bx('bf',(W-ow)/2,H,d,(W+ow)/4,H/2,d/2,{...o,skip:'zyY'});bx('bf',ow,H-oh,d,0,(H+oh)/2,d/2,{...o,skip:'zY'});bx('fb',ow,oh,.02,0,oh/2,.02,{b:0,fix:1});bx('fb',.02,oh,d,-ow/2+.0,oh/2,d/2-.02,{b:0,fix:1});bx('fb',.02,oh,d,ow/2,oh/2,d/2-.02,{b:0,fix:1});bx('soot',ow,.02,d,0,oh,d/2-.02,{b:0});
    bx('st',W+.1,.05,1.0,0,.025,.5,{b:.012});
    /* surround */
    for(const s of[-1,1]){bx('wd',.2,1.18,.1,s*(ow/2+.17),.64,d+.05,{b:.012});bx('wd',.24,.16,.13,s*(ow/2+.17),.13,d+.06,{b:.012});bx('wd',.13,.7,.02,s*(ow/2+.17),.62,d+.1,{b:.008});la('wd',[[0,0],[.05,.004],[.055,.014],[.03,.024],[.015,.03],[0,.03]],s*(ow/2+.17),1.13,d+.1,{rx:Math.PI/2,seg:20});bx('ir',.085,oh+.04,.03,s*(ow/2+.018),oh/2+.05,d+.006,{b:.01})}
    bx('ir',ow+.14,.095,.03,0,oh+.035,d+.006,{b:.01});bx('wd',ow+.14,.24,.09,0,oh+.21,d+.045,{b:.012});panel(ow-.1,.17,0,oh+.125,d+.092);bx('wd',W-.32,.04,.2,0,1.25,d+.09,{b:.016});bx('wd',W-.2,.05,.27,0,1.295,d+.11,{b:.014});
    /* grate and logs */
    bx('ir',.6,.02,.28,0,.14,.26,{b:.004});for(let i=0;i<9;i++)bx('ir',.016,.16,.016,-.28+i*.07,.2,.4,{b:.004});bx('ir',.62,.02,.02,0,.275,.4,{b:.004});for(const s of[-1,1])la('ir',[[.022,.05],[.022,.3],[.012,.32],[.026,.35],[.02,.385],[0,.39]],s*.31,0,.4,{seg:12});
    const lg=(r,l,x,y,z,ry,rz)=>tr(x,y,z,ry,()=>la('log',[[0,0],[r*.96,0],[r,.01],[r*1.03,l*.4],[r*.97,l*.7],[r,l-.01],[r*.95,l],[0,l]],0,0,0,{rz:Math.PI/2+rz,seg:14}));lg(.052,.5,.25,.2,.2,.05,.02);lg(.048,.46,.23,.2,.32,-.08,-.03);lg(.045,.42,.2,.29,.25,.25,.08);for(let i=0;i<60;i++)sph(i%3?'ember':'log',.016+rnd()*.016,-.24+rnd()*.48,.155+rnd()*.012,.14+rnd()*.24,{seg:6,sc:[1.3,.7,1]});
    light(-.12,.36,.27,.09,[1,.36,.08],1.5,{fire:1});light(.13,.33,.27,.09,[1,.36,.08],1.9,{fire:1});light(0,.5,.28,.09,[1,.4,.1],1.5,{fire:1});spots.fire=new V3(0,.2,.25).applyMatrix4(T);
    /* mantel things */
    const my=1.32,mz=d+.1;bx('wd',.3,.26,.13,0,my+.13,mz,{b:.012});la('wd',[[0,0],[.13,0],[.15,.02],[.15,.124],[.146,.13],[0,.13]],0,my+.26,mz-.065,{rx:Math.PI/2,seg:28,sc:[1,1,1]});la('br',[[.105,0],[.115,.006],[.112,.014],[.1,.016]],0,my+.19,mz+.064,{rx:Math.PI/2,seg:32});pn('clock',.2,.2,0,my+.19,mz+.068);spots.clock=new V3(0,my+.19,mz+.0705).applyMatrix4(T);
    for(const s of[-1,1]){la('br',[[.05,0],[.05,.01],[.02,.02],[.012,.05],[.018,.09],[.01,.13],[.022,.15],[.022,.165]],s*.42,my,mz,{seg:18});cy('wax',.0105,.14,s*.42,my+.165,mz,{seg:10});la('flame',[[0,0],[.0055,.008],[.0042,.02],[0,.036]],s*.42,my+.31,mz,{seg:8});light(s*.42,my+.33,mz,.012,AMB,.05);la('jug',[[0,0],[.045,0],[.06,.03],[.066,.08],[.05,.13],[.034,.16],[.038,.19],[.033,.19],[.03,.16],[0,.15]],s*.68,my,mz,{seg:24})}
    hang(4,.58,0,2.14,d+.003,0,'gold',0,'azteca');bx('br',.5,.02,.02,0,2.56,d+.12,{b:.006});bx('bulb',.44,.008,.012,0,2.548,d+.12,{b:0});light(0,2.53,d+.13,.05,WARM,.3,{d:[0,-1,0],cos:-.2});
    /* companion set, basket */
    la('ir',[[.09,0],[.09,.012],[.015,.03],[.008,.05],[.008,.6],[.02,.63],[0,.65]],-.82,.05,.72,{seg:16});for(const i of[-1,1]){cy('br',.006,.5,-.82+i*.05,.09,.75,{seg:8});sph('br',.014,-.82+i*.05,.6,.75,{seg:10})}
    la('wick',[[0,.01],[.19,.0],[.22,.1],[.23,.24],[.22,.25],[.2,.1],[0,.05]],.8,.05,.74,{seg:26});for(let i=0;i<9;i++)lg(.04+rnd()*.012,.34,.8+.17+(rnd()-.5)*.05,.17+Math.floor(i/4)*.075,.62+(i%4)*.075,rnd()*.4-.2,0)});
  block(3.0,3.7,-9.4,-7.3);
  pn('rug',1.25,2.1,2.0,.006,-8.35,0,{rx:-Math.PI/2});
  /* barrel table and low stools by the fire */
  const barrel=(x,z,h=.92)=>tr(x,0,z,rnd()*3,()=>{const p=[];for(let i=0;i<=10;i++){const t=i/10;p.push([.24+.065*Math.sin(t*Math.PI),t*h])}la('bar',[[0,0],...p,[.225,h],[.225,h-.02],[0,h-.02]],0,0,0,{seg:32,ur:.296});for(const t of[.05,.2,.8,.95]){const r=.2425+.065*Math.sin(t*Math.PI);la('ir',[[r,-.02],[r+.004,-.019],[r+.004,.019],[r,.02]],0,t*h,0,{seg:32})}});
  barrel(-3.2,-10.35,.9);la('wp',[[0,.0],[.3,0],[.32,.012],[.32,.03],[.305,.04],[0,.04]],-3.2,.9,-10.35,{seg:44,pl:1});pint(-3.1,-10.28,.94,1);pint(-3.3,-10.4,.94,.7);
  stool(2.15,-7.75,'lr',.46,.3);stool(2.2,-9.0,'lr',.46,.9);block(1.95,2.4,-9.2,-8.8);block(1.95,2.35,-7.95,-7.5);
  /* ============ PIANO CORNER (left, back) ============ */
  tr(-3.7,0,-8.95,Math.PI/2,()=>{const W=1.46;bx('pi',W,.62,.36,0,.31,.2,{b:.01});bx('pi',W,.6,.3,0,.93,.16,{b:.012});bx('pi',W+.05,.03,.36,0,1.245,.18,{b:.01});bx('pi',W,.13,.32,0,.655,.5,{b:.012});for(const s of[-1,1]){bx('pi',.05,.12,.34,s*(W/2-.025),.75,.5,{b:.02});la('pi',[[.03,0],[.035,.05],[.022,.08],[.034,.2],[.03,.45],[.04,.56],[.04,.6]],s*(W/2-.06),0,.6,{seg:16});panel(.4,.4,s*.45,.78,.312,'pi');la('br',[[.03,0],[.032,.008],[.01,.014],[.008,.06]],s*.5,1.02,.32,{rx:Math.PI/2,seg:12});cy('wax',.01,.1,s*.5,1.02,.385,{seg:8})}panel(.4,.4,0,.78,.312,'pi');
    bx('wh',W-.12,.018,.14,0,.729,.575,{b:.003,den:80});for(let i=0;i<52;i++){const x=-(W-.12)/2+(i+.5)*(W-.12)/52;bx('bl',.0012,.003,.14,x+(W-.12)/104,.738,.575,{b:0});if([0,1,3,4,5].includes(i%7))bx('bl',.012,.014,.088,x+(W-.12)/104,.744,.55,{b:.003})}bx('lr',W-.12,.004,.02,0,.74,.5,{b:0});bx('paper',.4,.28,.004,0,.96,.35,{rx:-.2,b:0});pn('music',.4,.28,0,.96,.353,0,{rx:-.2});bx('pi',.5,.02,.05,0,.81,.36,{b:.006});
    la('jug',[[0,0],[.04,0],[.06,.04],[.05,.1],[.03,.14],[.04,.16],[.036,.16],[.026,.14],[0,.13]],-.5,1.26,.18,{seg:20});for(let i=0;i<5;i++)bx('book',.03+rnd()*.02,.19+rnd()*.05,.14,.3+i*.05,1.37,.16,{b:.003,rz:i==4?-.12:0})});
  block(-3.7,-2.95,-9.75,-8.15);stool(-2.65,-8.95,'lr',.5,.2);block(-2.85,-2.4,-9.15,-8.75);
  /* instruments on the wall: bodhran and fiddle */
  tr(-3.7,0,0,Math.PI/2,()=>{la('wd',[[.225,0],[.235,0],[.235,.09],[.225,.09]],9.45,1.86,.01,{rx:Math.PI/2,seg:44});pn('bodh',.455,.455,9.45,1.86,.1);
    const s=new THREE.Shape();for(const f of[[0,-.178],[.075,-.18,.108,-.14,.103,-.095],[.1,-.065,.082,-.056,.088,-.038],[.05,-.03,.05,.028,.079,.044],[.069,.06,.085,.075,.083,.1],[.08,.15,.05,.175,0,.176]])f.length==2?s.moveTo(...f):s.bezierCurveTo(...f);for(const f of[[-.05,.175,-.08,.15,-.083,.1],[-.085,.075,-.069,.06,-.079,.044],[-.05,.028,-.05,-.03,-.088,-.038],[-.082,-.056,-.1,-.065,-.103,-.095],[-.108,-.14,-.075,-.18,0,-.178]])s.bezierCurveTo(...f);const g=new THREE.ExtrudeGeometry(s,{depth:.03,bevelSize:.006,bevelThickness:.008,bevelSegments:3,curveSegments:24});const M=new M4().makeRotationZ(-.25).setPosition(8.55,1.75,.03);ge('fid',g,M);tr(8.55,1.75,.03,0,()=>{const q=(m,w,h,d,x,y,z)=>{const p=new V3(x,y,0).applyAxisAngle(new V3(0,0,1),-.25);bx(m,w,h,d,p.x,p.y,z,{rz:-.25,b:.003})};q('bl',.026,.3,.012,0,.17,.048);q('fid',.02,.12,.02,0,.36,.045);q('bl',.03,.11,.006,0,-.12,.05);q('wax',.05,.006,.02,0,-.035,.052);for(const d of[-.006,-.002,.002,.006])q('br',.001,.42,.001,d,.1,.063);for(const d of[-1,1]){q('bl',.05,.006,.006,d*.012,.36+d*.015,.05);{const c=new THREE.CatmullRomCurve3([[.032,.022],[.026,.027],[.026,.015],[.034,-.012],[.036,-.03],[.030,-.034]].map(([u,v])=>new V3(d*u,v-.012,0)));ge('bl',new THREE.TubeGeometry(c,20,.0022,5),new M4().makeRotationZ(-.25).scale(new V3(1,1,.3)).setPosition(0,0,.0445))}}})});
  
  tr(-3.7,0,-9.0,Math.PI/2,()=>wains(3.6,1.2));tr(-3.7,0,-.97,Math.PI/2,()=>wains(1.94,1.2));

  /* ============ BACK WALL AND DARTS ============ */
  tr(-2.89,0,z0,0,()=>wains(1.54,1.2));tr(.595,0,z0,0,()=>wains(3.19,1.2));tr(3.505,0,z0,0,()=>wains(.39,1.2));
  const BD=BOARD;tr(BD.x,BD.y,z0,0,()=>{bx('wm',1.3,1.3,.03,0,0,.015,{b:.01,gr:1,den:130});for(const s of[-1,1]){bx('wd',1.34,.05,.05,0,s*.65,.025,{b:.012});bx('wd',.05,1.34,.05,s*.65,0,.025,{b:.012})}la('sur',[[.362,.0],[.362,.055],[.355,.062],[.24,.062],[.232,.055],[.232,0]],0,0,.03,{rx:Math.PI/2,seg:64});la('bl',[[0,0],[BD.r,0],[BD.r+.001,.004],[BD.r+.001,.084],[BD.r-.003,.0885],[0,.0885]],0,0,.03,{rx:Math.PI/2,seg:64});pn('board',BD.r*2,BD.r*2,0,0,.12,0,{den:160});
    for(const s of[-1,1])tr(s*.67,0,.05,s*-.42,()=>{bx('wd',.5,1.1,.025,s*.25,0,0,{b:.008});if(s>0)pn('score',.42,1.0,s*.25,0,.0135);else pn('rules',.42,1.0,s*.25,0,.0135)});
    bx('br',.5,.03,.04,0,.86,.28,{b:.01});for(const s of[-1,1])bx('br',.012,.012,.27,s*.15,.86,.14,{b:.003});bx('bulb',.44,.01,.02,0,.842,.28,{b:0});for(const s of[-1,0,1])light(s*.17,.83,.34,.03,SOFT,.95,{d:[0,-.93,-.36],cos:.62})});
  bx('br',.95,.006,.045,BD.x,.004,-8.31,{b:.002});
  /* small ledge with darts, chalk sign */

  pn('cead',1.3,.26,-2.92,2.3,z0+.012);
  /* brass chandelier near the oche */
  tr(.22,2.2,-7.25,0,()=>{la('br',[[0,-.1],[.02,-.08],[.045,-.03],[.03,.03],[.012,.07],[.012,.5]],0,0,0,{seg:18});for(let i=0;i<6;i++){const a=i/6*6.283;tr(0,0,0,a,()=>{const c=new THREE.CatmullRomCurve3([new V3(.02,-.02,0),new V3(.14,-.09,0),new V3(.27,-.04,0),new V3(.3,.04,0)]);ge('br',new THREE.TubeGeometry(c,14,.008,8),new M4());la('br',[[.008,0],[.03,.01],[.034,.016]],.3,.04,0,{seg:14});la('lamp',[[.022,.018],[.045,.04],[.052,.075],[.04,.11],[.028,.135],[.033,.145]],.3,.04,0,{seg:16});light(.3,.115,0,.05,WARM,.3)})}});
  /* coat stand by the door */
  tr(-2.9,0,-.55,0,()=>{la('wd',[[.2,0],[.2,.02],[.05,.06],[.024,.1],[.024,1.7],[.035,1.74],[0,1.8]],0,0,0,{seg:16});for(let i=0;i<4;i++){const a=i*1.57;la('wd',[[.012,0],[.012,.17],[.02,.19],[0,.2]],0,1.62,0,{rz:-Math.cos(a)*.95,rx:Math.sin(a)*.95,seg:10})}});block(-3.2,-2.6,-.85,-.25);
  const coat=(m,x,y,z,ry,H2,w)=>{const g=new THREE.PlaneGeometry(1,1,48,26),P=g.attributes.position;for(let i=0;i<P.count;i++){const a=(P.getX(i)+.5)*6.283,t=.5-P.getY(i),sh=Math.min(1,t*5.5),r=(.022+(w-.022)*Math.pow(sh,.7)+.045*t)*(1+.16*t*Math.sin(a*7+1.3*Math.sin(t*3))+.05*Math.sin(a*3+t*6));P.setXYZ(i,Math.cos(a)*r,-t*H2,-Math.sin(a)*r*.52)}g.computeVertexNormals();const U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*1.0,U.getY(i)*H2);ge(m,g,new M4().makeRotationY(ry).setPosition(x,y,z))};
  tr(-2.9,0,-.55,0,()=>{coat('wool',.16,1.74,0,1.4,.98,.15);coat('tweed',-.12,1.74,.12,-.5,.86,.16);la('tweed',[[0,1.8],[0,1.8]].length?[[.0,-.0],[.135,0],[.14,.012],[.1,.03],[.09,.05],[.04,.072],[0,.076]]:[],0,1.76,-.13,{seg:26,sc:[1,1,1.25]})});
  bx('mat',1.02,.014,.62,.35,.012,-.42,{b:.005});

  pn('enam',.34,.45,-3.688,2.0,-7.41,Math.PI/2,{r:[0,0,.5,1],den:52.5});pn('enam',.4,.53,-3.688,1.9,-10.42,Math.PI/2,{r:[.5,0,1,1]});
  
  
  /* tip jar and folded menus on the bar */
  la('glass',[[0,.002],[.045,.002],[.05,.01],[.05,.1],[.04,.115],[.042,.13]],-1.55,1.085,-6.35,{seg:22});for(let i=0;i<26;i++){const a=rnd()*6.28,q=Math.sqrt(rnd())*.036;cy(i%3?'br':'nick',.011,.002,-1.55+Math.cos(a)*q,1.089+i*.0011,-6.35+Math.sin(a)*q,{rx:rnd()*.5-.25,rz:rnd()*.5-.25,seg:12})}
  { const R=-Math.PI/2,I=3.695;
    hang(9,.5,I,1.9,-.42,R,'pi',.045,'marquard');hang(7,.5,I,1.92,-1.12,R,'pi',.045,'friaca');hang(6,.36,I,1.52,-3.575,R,'pi',.045,'americano');hang(10,.36,I,1.52,-5.61,R,'pi',.045,'harp');hang(8,.42,1.8,1.6,z0+.004,0,'pi',.045,'maracana');
    hang(3,.58,-I,1.93,-1.46,-R,'gold',.045,'taberna');hang('3b',.3,1.13,1.75,-.004,Math.PI,'pi',.02);hang(2,.36,-.45,1.75,-.004,Math.PI,'pi',.0,'grifos');
    /* nothing may touch anything else on the same wall */
    for(const[n,w,a,y,W,h]of[['lampara','x4',-3.575,2.14,.12,.3],['lampara','x4',-5.61,2.14,.12,.3],['lampara','x-4',-1,2.12,.12,.3],['lampara','x-4',-7.75,2.17,.12,.3],['letrero','x-4',-7.45,2,.4,.53],['contrabarra','x-4',-4.52,1.8,5.42,1.7],['lampara','z-11',1.8,2.17,.12,.3],['marco','z0',1.45,1.7,.18,1.6],['marco','z0',-.72,1.7,.18,1.6],['puerta','z0',.35,1.3,1.16,2.7],...ROOMS.map(d=>['cuarto',d.ry?'x4':'z-11',d.ry?d.z:d.x,1.3,1.2,2.6]),['chimenea','x4',-8.35,1.5,1.9,2.9]])walls.push([n,w,a,y,W,h]);
    for(let i=0;i<walls.length;i++)for(let j=0;j<i;j++){const p=walls[i],q=walls[j];if(p[1]==q[1]&&(p[0][0]=='c'&&p[0][1]=='u'||q[0][1]=='u')&&Math.abs(p[2]-q[2])<(p[4]+q[4])/2+.02&&Math.abs(p[3]-q[3])<(p[5]+q[5])/2+.02&&!(p[0]=='chimenea'&&q[0]=='cuadro 4'))console.warn('CHOQUE',p.join(' '),'|',q.join(' '))}}
  /* ============ THE FIVE DOORS AND THEIR ROOMS ============ */
  spots.pivots={};
  const at=(x,y,z)=>new V3(x,y,z).applyMatrix4(T);
  /* something you can click: remembered with its place, size and facing */
  const mark=(room,id,w,h,o={})=>spots.items.push({room,id,p:at(0,0,0),n:at(0,0,1).sub(at(0,0,0)),w,h,...o});
  const framed=(room,id,tex,w,h,x,y,z,ry,o={})=>tr(x,y,z,ry,()=>{const f=o.f||'pi',t=o.t||.036;for(const s of[-1,1]){bx(f,w+2*t,t,.034,0,s*(h/2+t/2),.017,{b:.009});bx(f,t,h,.034,s*(w/2+t/2),0,.017,{b:.009})}pn(tex,w,h,0,0,.012,0,{den:64});mark(room,id,w,h)});
  const dir=(ry,x,y,z)=>{const v=new V3(x,y,z).applyAxisAngle(new V3(0,1,0),ry).normalize();return[v.x,v.y,v.z]};
  ROOMS.forEach((d,ix)=>tr(d.x,0,d.z,d.ry,()=>{const{id,hw,e,wall:P}=d;
    /* frame, name over the door, hanging sign */
    for(const s of[-1,1]){bx('wd',.1,2.12,.07,s*.525,1.06,.02,{b:.014});bx('wd',.05,1.7,.02,s*.525,1.15,.06,{b:.008});bx('wd',.13,.2,.09,s*.525,.1,.03,{b:.012});bb('wd',s>0?.46:-.5,s>0?.5:-.46,0,2.1,-.215,0,{b:.004})}
    bb('wd',-.46,.46,2.06,2.1,-.215,0,{b:.004});bx('wd',1.2,.1,.09,0,2.15,.03,{b:.016});bx('wd',1.12,.27,.035,0,2.335,.018,{b:.008});pn('p_'+id,1.02,.204,0,2.335,.037,0,{den:60});bx('wd',1.26,.05,.13,0,2.49,.055,{b:.016});
    if(d.ry){tr(.66,2.3,0,0,()=>{bx('ir',.016,.016,.82,0,.235,.42,{b:.003});la('ir',[[0,0],[.045,0],[.045,.012],[0,.014]],0,.235,.0,{rx:Math.PI/2,seg:18});for(const z of[.16,.7])bx('ir',.006,.05,.006,0,.2,z,{b:0});bx('gp',.03,.36,.7,0,0,.43,{b:.008});for(const s of[-1,1])pn('b_'+id,.66,.32,s*.0165,0,.43,s*Math.PI/2,{den:60});
      /* its own little lamp */
      la('ir',[[.028,0],[.032,.05],[.012,.075],[0,.076]],.3,.33,.46,{seg:16});sph('bulb',.017,.3,.33,.46,{seg:10});const q=dir(d.ry,-.8,-.75,0);light(.3,.31,.46,.02,SOFT,.4,{d:q,cos:.45})})}
    else light(0,2.62,.5,.03,SOFT,.32,{d:dir(d.ry,0,-.6,-.8),cos:.4});
    /* the leaf (moves; opens into the room) */
    grp='d_'+id;spots.pivots[grp]=at(-.46,0,-.1);tr(-.455,0,-.1,0,()=>{const w=.91,h=2.05,o={b:.008};bb('wd',0,.11,.012,h,-.022,.022,o);bb('wd',w-.11,w,.012,h,-.022,.022,o);bb('wd',.11,w-.11,.012,.24,-.022,.022,o);bb('wd',.11,w-.11,.93,1.05,-.022,.022,o);bb('wd',.11,w-.11,h-.12,h,-.022,.022,o);bb('wd',.11,w-.11,.24,.93,-.01,.01,o);
      for(const s of[0,Math.PI])tr(w/2,0,0,s,()=>{panel(w-.3,.6,0,.285,.012);pn('g_'+id,w-.22,.88,0,1.49,.004,0,{den:50});for(const k of[-1,1]){bx('wd',.02,.88,.02,k*(w/2-.12),1.49,.012,{b:.005});bx('wd',w-.22,.02,.02,0,1.49+k*.43,.012,{b:.005})}bb('br',-w/2+.12,w/2-.12,.03,.17,.0225,.0245,{b:.001})});
      for(const s of[-1,1])la('br',[[0,0],[.028,0],[.028,.006],[.012,.012],[.012,.035],[.026,.045],[.03,.06],[.022,.074],[0,.078]],w-.055,1.0,s*.022,{rx:s*Math.PI/2,seg:18})});
    /* the room: floor, walls, panelling, ceiling, lamps */
    grp='r_'+id;const H2=2.6,L=-e-.2,mz=(e-.2)/2;
    bb('wf',-hw,hw,-.05,0,e,0,{fix:1,b:0,skip:'xXyzZ',den:40});bb('tin',-hw,hw,H2,H2+.05,e,-.2,{fix:1,b:0,skip:'xXYzZ',den:18});
    bb(P,-hw,hw,0,H2,e-.05,e,{fix:1,b:0,skip:'xXyYz'});bb(P,-hw-.05,-hw,0,H2,e,-.2,{fix:1,b:0,skip:'xyYzZ',den:32});bb(P,hw,hw+.05,0,H2,e,-.2,{fix:1,b:0,skip:'XyYzZ',den:32});
    bb(P,-hw,-.5,0,H2,-.22,-.2,{fix:1,b:0,skip:'xXyYZ',den:16});bb(P,.5,hw,0,H2,-.22,-.2,{fix:1,b:0,skip:'xXyYZ',den:16});bb(P,-.5,.5,2.1,H2,-.22,-.2,{fix:1,b:0,skip:'xXyYZ',den:16});
    tr(0,0,e,0,()=>wains(hw*2,.88));tr(-hw,0,mz,Math.PI/2,()=>wains(L,.88));tr(hw,0,mz,-Math.PI/2,()=>wains(L,.88));
    for(const z of[-1.15,-2.35])bb('wb',-hw,hw,H2-.13,H2+.01,z-.06,z+.06,{b:.012,skip:'xXY'});for(const s of[-1,1])bx('wd',.06,.07,L,s*(hw-.03),H2-.035,mz,{b:.02,skip:'Y'});bx('wd',2*hw,.07,.06,0,H2-.035,e+.03,{b:.02,skip:'Y'});
    {const w=hw*1.3;bx('br',w,.028,.04,0,2.49,e+.36,{b:.01});for(const s of[-1,1])bx('br',.012,.012,.35,s*w*.32,2.5,e+.18,{b:.003});bx('bulb',w-.08,.01,.02,0,2.473,e+.36,{b:0});for(const s of[-1,0,1])light(s*w*.38,2.45,e+.38,.03,SOFT,.95,{d:dir(d.ry,0,-.86,-.5),cos:.42})}
    pend(0,2.12,-.95,2.6,.5);
    const side=s=>s>0?-Math.PI/2:Math.PI/2;
    if(id=='casa'){framed(id,'bio','t_bio',1.2,.9,0,1.78,e,0,{f:'wd',t:.06});framed(id,'datos','t_datos',.62,.84,-hw,1.55,-2.35,side(-1),{f:'gold'});framed(id,'marcador','t_marcador',.62,.84,hw,1.55,-2.35,side(1));
      sconce(-hw,1.82,-1.55,side(-1));sconce(hw,1.82,-1.55,side(1));
      bb('wp',-.62,.62,.9,.94,e,e+.3,{b:.01});for(const s of[-1,1])bx('wd',.04,.16,.22,s*.5,.81,e+.12,{b:.01});
      for(let i=0;i<9;i++)bx(['book','lr','lg','book','gp'][i%5],.028+rnd()*.022,.2+rnd()*.07,.15,-.52+i*.047,1.06,e+.13,{b:.003});pint(.2,e+.15,.942,1);candle(.4,.94,e+.16);la('jug',[[0,0],[.045,0],[.06,.03],[.066,.08],[.05,.13],[.034,.16],[.038,.19],[.033,.19],[.03,.16],[0,.15]],.02,.94,e+.14,{seg:22});
      stool(-.62,-2.75,'lg',.46,.3);pn('rug',.9,1.5,0,.006,-2.1,0,{rx:-Math.PI/2})}
    if(id=='turnos'){[0,1,2,3].forEach(i=>framed(id,'turno'+i,'t_turno'+i,.5,.66,(i%2?1:-1)*.31,i<2?2.0:1.25,e,0,{t:.03}));
      tr(-hw,0,-2.5,Math.PI/2,()=>{bx('wd',.9,.12,.03,0,1.72,.015,{b:.01});for(let i=0;i<4;i++)la('br',[[.01,0],[.012,.05],[.02,.06],[0,.068]],-.33+i*.22,1.72,.03,{rx:Math.PI/2,seg:12});coat('wool',-.33,1.72,.1,0,.85,.13);coat('mat',.11,1.72,.1,.2,.8,.12)});
      tr(hw,0,-2.5,-Math.PI/2,()=>{bx('wd',.42,.8,.13,0,1.6,.065,{b:.014});la('br',[[.15,0],[.16,.008],[.155,.018],[.14,.02]],0,1.78,.13,{rx:Math.PI/2,seg:32});pn('clock',.29,.29,0,1.78,.135);bx('bl',.2,.05,.03,0,1.5,.14,{b:.006});bx('paper',.12,.14,.004,0,1.4,.135,{b:0});bx('br',.24,.03,.05,0,1.29,.15,{b:.006})});
      sconce(-hw,1.85,-1.5,side(-1));sconce(hw,1.85,-1.5,side(1));
      bb('wp',.42,.94,.88,.92,e+.0,e+.34,{b:.01});la('nick',[[0,0],[.038,0],[.045,.02],[.05,.13],[.04,.17],[.026,.2],[.026,.225],[0,.23]],.6,.92,e+.17,{seg:26});tumbler(.74,.92,e+.14);tumbler(.83,.92,e+.2);barrel(-.6,-2.95,.72);pint(-.55,-2.9,.72,1)}
    if(id=='menu'){[0,1,2,3,4].forEach(i=>framed(id,'plato'+i,'t_plato'+i,.5,.62,i<3?(i-1)*.6:(i-3.5)*.6,i<3?2.02:1.3,e,0,{t:.028,f:i<3?'pi':'pi'}));
      sconce(-hw,1.85,-2.1,side(-1));sconce(hw,1.85,-2.1,side(1));framed(id,'','t_carta',.6,.8,-hw,1.5,-2.75,side(-1),{f:'gold'});spots.items.pop();hang('3b',.36,hw,1.5,-2.75,side(1),'pi',.03);
      rt(0,-2.75,.34);candle(0,.75,-2.85);pint(-.16,-2.7,.752,1);pint(.17,-2.68,.752,.7);tr(0,.755,-2.62,0,()=>{bx('paper',.2,.003,.27,0,0,0,{b:0});pn('menu',.19,.26,0,.0025,0,0,{rx:-Math.PI/2})})}
    if(id=='fuera'){framed(id,'foto1','t_foto1',.72,.96,.62,1.68,e,0,{f:'gold'});framed(id,'foto0','t_foto0',.5,.84,-.14,1.66,e,0);
      /* arcade cabinet */
      tr(-.85,0,-2.92,.3,()=>{const c='cab';for(const s of[-1,1]){bx(c,.03,1.0,.66,s*.31,.5,0,{b:.006});bx(c,.03,.85,.42,s*.31,1.4,-.12,{b:.006})}bx('bl',.6,.86,.03,0,.45,.28,{b:.004});bx('bl',.6,.05,.34,0,.98,.17,{rx:.12,b:.01});bx('bl',.6,.8,.03,0,1.32,-.09,{rx:-.2,b:0});tr(0,1.33,-.065,0,()=>{pn('tetris',.42,.56,0,0,0,0,{rx:-.2,den:20});mark(id,'arcade',.55,.72)});for(const s of[-1,1])bx('bl',.085,.62,.03,s*.255,1.33,-.055,{rx:-.2,b:.006});
        bx(c,.62,.24,.36,0,1.78,-.05,{b:.012});pn('marq',.56,.18,0,1.78,.132,0,{den:20});sph('lr',.022,-.15,1.1,.19);cy('ir',.006,.09,-.15,1.0,.19,{seg:8});for(let i=0;i<3;i++)cy(['petal','gold','lg'][i],.018,.02,.05+i*.07,1.0,.2-i*.01,{rx:.12,seg:16});light(0,1.35,.12,.12,[.35,.5,1],.09)});
      /* the cup on its plinth */
      tr(.95,0,-2.85,-.3,()=>{bx('wd',.34,.9,.34,0,.45,0,{b:.014});bx('wd',.4,.05,.4,0,.92,0,{b:.014});cy('bl',.1,.08,0,.945,0,{seg:28});la('nick',[[0,0],[.08,0],[.075,.02],[.03,.05],[.02,.09],[.03,.12],[.085,.2],[.105,.3],[.095,.36],[.075,.4],[.085,.42],[.08,.42],[.07,.4],[0,.38]],0,1.025,0,{seg:34});for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3([new V3(s*.09,1.2,0),new V3(s*.17,1.24,0),new V3(s*.18,1.36,0),new V3(s*.09,1.4,0)]);ge('nick',new THREE.TubeGeometry(c,16,.008,8),new M4())}});
      grp='ball';spots.pivots.ball=at(.02,.11,-3.12);sph('ball',.11,.02,.11,-3.12,{seg:36});tr(.02,.11,-3.12,0,()=>mark(id,'balon',.24,.24,{act:1}));grp='r_'+id;
      sconce(-hw,1.85,-1.7,side(-1));sconce(hw,1.85,-1.7,side(1));hang('2b',.6,hw,1.6,-2.6,side(1),'pi',.03);pn('rug',1.1,1.8,.15,.006,-1.9,0,{rx:-Math.PI/2})}
    if(id=='cuenta'){framed(id,'ticket','t_ticket',.78,1.16,0,1.77,e,0,{f:'wd',t:.05});framed(id,'cv','t_cv',.56,.76,-hw,1.55,-2.4,side(-1),{f:'gold'});framed(id,'github','t_github',.6,.36,hw,1.78,-2.4,side(1));framed(id,'linkedin','t_linkedin',.6,.36,hw,1.3,-2.4,side(1));
      bb('wd',-.95,.95,0,.96,-2.98,-2.6,{b:.006});bb('wp',-1.02,1.02,.96,1.01,-3.02,-2.5,{b:.018});tr(0,0,-2.6,0,()=>{for(let i=0;i<4;i++)panel(.42,.66,-.7+i*.467,.16,.004)});
      pint(-.55,-2.72,1.013,1);mat(-.55,1.01,-2.72,.2);candle(-.75,1.01,-2.8);tumbler(.72,1.01,-2.75);
      grp='bell';spots.pivots.bell=at(.42,1.01,-2.7);tr(.42,1.01,-2.7,0,()=>{cy('bl',.07,.02,0,0,0,{seg:28});la('br',[[.062,.024],[.064,.03],[.055,.056],[.03,.074],[0,.08]],0,0,0,{seg:32});cy('br',.008,.018,0,.078,0,{seg:12});tr(0,.05,0,0,()=>mark(id,'campana',.2,.18,{act:1}))});grp='r_'+id;
      sconce(-hw,1.85,-1.6,side(-1));sconce(hw,1.85,-1.6,side(1))}
    grp=''}));
  /* walls you can't cross */
  block(-9,D.x0-.02,-.02,.4);block(D.x1+.02,9,-.02,.4);
  /* pack the light map */
  let side=2048;const order=charts.map((c,i)=>i).sort((a,b)=>charts[b].h-charts[a].h);
  const pack=()=>{let x=0,y=0,rh=0;for(const i of order){const c=charts[i],w=c.w+4,h=c.h+4;if(x+w>side){x=0;y+=rh;rh=0}if(y+h>side)return false;c.x=x+2;c.y=y+2;x+=w;rh=Math.max(rh,h)}return true};
  while(!pack())side+=256;
  for(const b of buckets.values()){const n=b.vi.length,o=new Float32Array(n*2);for(let i=0;i<n;i++){const c=b.lm[i*3];if(c<0){o[i*2]=-1;continue}const q=charts[c];o[i*2]=(q.x+.5+b.lm[i*3+1]*(q.w-1))/side;o[i*2+1]=(q.y+.5+b.lm[i*3+2]*(q.h-1))/side}b.lmuv=o}
  return{buckets,charts,lights,solid,side,nv,spots,NOOCC};
}
