// Horno de luz: mide con rayos la luz que llega a cada punto de la escena y la guarda en bar/*.webp y vtx.png.
//   ?scene=/ruta/scene.js  otra escena      ?dry=1  no guarda      ?q=0.25  borrador rápido
// Corre en todos los núcleos del procesador. Hay que abrirlo con tools/servidor.py.
const Q=new URLSearchParams(location.search),q=+(Q.get('q')||1),out=document.getElementById('l'),bar=document.getElementById('p');
const log=(...a)=>{out.textContent+=a.join(' ')+'\n'},rest=()=>new Promise(r=>setTimeout(r,0));
const{build,ALB}=await import(Q.get('scene')||'/bar/scene.js');const VW=1024,t0=performance.now(),el=()=>((performance.now()-t0)/1000).toFixed(0)+'s';
const F=n=>new Float32Array(new SharedArrayBuffer(n*4)),J=n=>new Int32Array(new SharedArrayBuffer(n*4));
function tree(X,P,n){ /* binned surface-area split */
  const c=new Float32Array(n*3),bb=new Float32Array(n*6),id=J(n);for(let i=0;i<n;i++){id[i]=i;for(let a=0;a<3;a++){const x=P[X[i*3]*3+a],y=P[X[i*3+1]*3+a],z=P[X[i*3+2]*3+a];bb[i*6+a]=Math.min(x,y,z);bb[i*6+3+a]=Math.max(x,y,z);c[i*3+a]=(bb[i*6+a]+bb[i*6+3+a])/2}}
  const N=F(n*12),K=J(n*4),NB=16;let used=1;const st=[[0,0,n]],cn=new Int32Array(NB),cb=new Float32Array(NB*6),ra=new Float32Array(NB);
  const area=(b,o)=>{const x=b[o+3]-b[o],y=b[o+4]-b[o+1],z=b[o+5]-b[o+2];return x<0?0:x*y+y*z+z*x},grow=(d,o,s,p)=>{for(let a=0;a<3;a++){if(s[p+a]<d[o+a])d[o+a]=s[p+a];if(s[p+3+a]>d[o+3+a])d[o+3+a]=s[p+3+a]}},E=[1e9,1e9,1e9,-1e9,-1e9,-1e9],tmp=new Float32Array(6);
  while(st.length){const[k,a,b]=st.pop(),o=k*6;N.set(E,o);const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=a;i<b;i++){const t=id[i];grow(N,o,bb,t*6);for(let x=0;x<3;x++){const v=c[t*3+x];if(v<lo[x])lo[x]=v;if(v>hi[x])hi[x]=v}}
    const m=b-a;let best=m*area(N,o),ax=-1,cut=0;if(m>2)for(let x=0;x<3;x++){const w=hi[x]-lo[x];if(w<1e-7)continue;cn.fill(0);for(let i=0;i<NB;i++)cb.set(E,i*6);for(let i=a;i<b;i++){const t=id[i],h=Math.min(NB-1,(c[t*3+x]-lo[x])/w*NB|0);cn[h]++;grow(cb,h*6,bb,t*6)}
      tmp.set(E);let s=0;for(let i=NB-1;i>0;i--){grow(tmp,0,cb,i*6);s+=cn[i];ra[i]=s*area(tmp,0)}tmp.set(E);s=0;for(let i=0;i<NB-1;i++){grow(tmp,0,cb,i*6);s+=cn[i];if(!s||s==m)continue;const v=s*area(tmp,0)+ra[i+1]+area(N,o)*.8;if(v<best){best=v;ax=x;cut=i}}}
    let mid;if(ax<0){if(m<=8){K[k*2]=a;K[k*2+1]=m;continue}mid=a+b>>1}else{const w=hi[ax]-lo[ax];let i=a,j=b-1;while(i<=j){const t=id[i];if(Math.min(NB-1,(c[t*3+ax]-lo[ax])/w*NB|0)<=cut)i++;else{id[i]=id[j];id[j--]=t}}mid=i}
    const L=used;used+=2;K[k*2]=L;K[k*2+1]=0;st.push([L,a,mid],[L+1,mid,b])}
  const V=F(n*9);for(let i=0;i<n;i++){const t=id[i]*3,p=X[t]*3,r=X[t+1]*3,s=X[t+2]*3;for(let a=0;a<3;a++){V[i*9+a]=P[p+a];V[i*9+3+a]=P[r+a]-P[p+a];V[i*9+6+a]=P[s+a]-P[p+a]}}return{N,K,V,I:id}}
const run=async()=>{
  if(!self.crossOriginIsolated)throw Error('Abre esta página con tools/servidor.py');
  const S=build(),side=S.side,mapN=side*side,VH=Math.ceil(S.nv/VW),tot=mapN+VW*VH;log('escena',S.charts.length,'piezas,',S.nv,'vertices, mapa',side);
  let n=0,m=0;const Bs=[...S.buckets.values()].filter(b=>!S.NOOCC.has(b.mat));for(const b of Bs){n+=b.vi.length;m+=b.idx.length}
  const Ps=new Float32Array(n*3),A=F(n*3),M=J(n),C=F(Bs.length*3),X=J(m);let v=0,k=0;Bs.forEach((b,z)=>{Ps.set(b.pos,v*3);C.set(ALB[b.mat]||[.3,.26,.2],z*3);for(let i=0;i<b.vi.length;i++){A[(v+i)*3]=b.lmuv[i*2];A[(v+i)*3+1]=b.lmuv[i*2+1];A[(v+i)*3+2]=b.vi[i];M[v+i]=z}for(let i=0;i<b.idx.length;i++)X[k+i]=b.idx[i]+v;v+=b.vi.length;k+=b.idx.length});
  const T=tree(X,Ps,m/3);log('arbol',m/3,'triangulos',el());await rest();
  const P=F(tot*4),NN=F(tot*4),E=F(tot*4),D=F(tot*4),DD=F(tot*4),B=F(tot*4),BD=F(tot*4),BK=F(tot),ls=[];
  for(const c of S.charts)for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){const s=Math.min(.985,Math.max(.015,x/(c.w-1))),t=Math.min(.985,Math.max(.015,y/(c.h-1))),j=(c.y+y)*side+c.x+x,i=j*4;P[i]=c.o.x+c.u.x*s+c.v.x*t;P[i+1]=c.o.y+c.u.y*s+c.v.y*t;P[i+2]=c.o.z+c.u.z*s+c.v.z*t;NN[i]=c.n.x;NN[i+1]=c.n.y;NN[i+2]=c.n.z;ls.push(j)}
  for(const b of S.buckets.values())for(let i=0;i<b.vi.length;i++)if(b.vi[i]>=0){const j=mapN+b.vi[i];for(let a=0;a<3;a++){P[j*4+a]=b.pos[i*3+a];NN[j*4+a]=b.nor[i*3+a]||0}ls.push(j)}
  const list=J(ls.length);list.set(ls);const Ls=S.lights,L=F(Ls.length*12);Ls.forEach((l,i)=>L.set([...l.p,l.r,...l.c.map(c=>l.fire?0:c),l.fire?l.c[0]:0,...(l.d||[0,0,0]),l.d?l.cos:-2],i*12));
  const nw=Math.max(1,(navigator.hardwareConcurrency||4)-1),ws=[];for(let i=0;i<nw;i++){const w=new Worker('rayos.js');ws.push(w);w.postMessage({init:{...T,X,A,C,M,E,side,mapN,P,NN,list,L,D,DD,B,BD,BK}});await new Promise((r,x)=>{w.onmessage=r;w.onerror=e=>x(Error(e.message))})}log(ls.length,'puntos,',Ls.length,'luces,',nw,'hilos',el());
  const pass=(mode,n,p0,p1)=>new Promise((ok,no)=>{let at=0,live=nw;const CH=2048,go=w=>{if(at>=ls.length){if(!--live)ok();return}w.postMessage({mode,n:Math.max(1,Math.round(n*q)),from:at,to:Math.min(ls.length,at+CH),seed:mode*100+n+at%977});at+=CH;bar.value=p0+(p1-p0)*at/ls.length;window.PROG=bar.value};for(const w of ws){w.onmessage=()=>go(w);w.onerror=e=>no(Error(e.message));go(w)}});
  const sum=()=>{for(let i=0;i<tot*4;i++)E[i]=D[i]+B[i]};
  await pass(0,8,0,.15);sum();log('directa',el());await pass(1,24,.15,.3);sum();await pass(1,24,.3,.45);sum();log('rebotes',el());await pass(1,96,.45,1);log('final',el());
  /* bounced light changes slowly: a gentle blur inside each piece removes the grain without touching shadows */
  const good=j=>BK[j]<.22;for(const c of S.charts){const w=c.w,h=c.h;if(w<4&&h<4)continue;for(const src of[B,BD])for(const[dx,dy]of[[1,0],[0,1]]){const t=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let ww=0;const o=(y*w+x)*4;const j0=(c.y+y)*side+c.x+x;for(let k=-3;k<=3;k++){const xx=x+k*dx,yy=y+k*dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const j=(c.y+yy)*side+c.x+xx;if(!good(j)&&k)continue;const a=(B[j*4+1]+B[j*4+3]+1e-4)/(B[j0*4+1]+B[j0*4+3]+1e-4),g=Math.exp(-k*k*.16)*(a>1.7||a<.59?.05:1);ww+=g;for(let z=0;z<4;z++)t[o+z]+=src[j*4+z]*g}for(let z=0;z<4;z++)t[o+z]/=ww}for(let y=0;y<h;y++)src.set(t.subarray(y*w*4,(y+1)*w*4),((c.y+y)*side+c.x)*4)}}
  sum();const W=DD;for(let i=0;i<tot*4;i++)W[i]+=BD[i];
  /* points buried inside something borrow from their neighbours; then a gutter round each piece */
  let bad=0,all=0;for(const c of S.charts){const w=c.w,h=c.h,ok=new Uint8Array(w*h),at=(x,y)=>((c.y+y)*side+c.x+x)*4;let any=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const g=good(at(x,y)/4);ok[y*w+x]=g;any+=g}bad+=w*h-any;all+=w*h;
    if(any)for(let it=0;it<400&&any<w*h;it++){const add=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!ok[y*w+x]){const s=[0,0,0,0,0,0,0,0];let k=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=w||Y>=h||!ok[Y*w+X])continue;const a=at(X,Y);for(let z=0;z<4;z++){s[z]+=E[a+z];s[4+z]+=W[a+z]}k++}if(k)add.push([x,y,s.map(v=>v/k)])}if(!add.length)break;for(const[x,y,s]of add){const a=at(x,y);E.set(s.slice(0,4),a);W.set(s.slice(4),a);ok[y*w+x]=1;any++}}
    for(let y=-2;y<h+2;y++)for(let x=-2;x<w+2;x++){if(x>=0&&y>=0&&x<w&&y<h)continue;const a=at(x,y),b=at(Math.min(w-1,Math.max(0,x)),Math.min(h-1,Math.max(0,y)));for(let z=0;z<4;z++){E[a+z]=E[b+z];W[a+z]=W[b+z]}}}
  log('tapados',(100*bad/all).toFixed(1)+'%');
  const enc=v=>Math.min(255,Math.round(Math.cbrt(Math.max(0,v||0)/6)*255)),canv=(w,h,f)=>{const c=new OffscreenCanvas(w,h),g=c.getContext('2d'),d=g.createImageData(w,h);for(let i=0;i<w*h;i++){f(i,d.data);d.data[i*4+3]=255}g.putImageData(d,0,0);return c},hs=side>>1,vh=VW*VH;
  const lm=canv(side,side,(i,d)=>{for(let z=0;z<3;z++)d[i*4+z]=enc(E[i*4+z])}),ld=canv(side,side,(i,d)=>{const w=W[i*4+3];for(let z=0;z<3;z++)d[i*4+z]=w>1e-9?Math.round((Math.max(-1,Math.min(1,W[i*4+z]/w))*.5+.5)*255):128}),
    lf=canv(hs,hs,(i,d)=>{const x=i%hs*2,y=(i/hs|0)*2;let s=0;for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])s+=E[((y+b)*side+x+a)*4+3];d[i*4]=d[i*4+1]=d[i*4+2]=enc(s/4)}),
    vx=canv(VW,VH*2,(i,d)=>{if(i<vh)for(let z=0;z<3;z++)d[i*4+z]=enc(E[(mapN+i)*4+z]);else d[i*4]=d[i*4+1]=d[i*4+2]=enc(E[(mapN+i-vh)*4+3])});
  window.OUT={lm,ld,lf,vx,S};ws.forEach(w=>w.terminate());
  if(!Q.get('dry'))for(const[n,c,o]of[['lm.webp',lm,{type:'image/webp',quality:.93}],['lmdir.webp',ld,{type:'image/webp',quality:.86}],['lmfire.webp',lf,{type:'image/webp',quality:.9}],['vtx.png',vx,{type:'image/png'}]]){const b=await c.convertToBlob(o);const r=await fetch('/bar/'+n,{method:'POST',body:b});log(n,(b.size/1024|0)+' KB',r.status)}
  bar.value=1;window.DONE=1;log('listo',el())};
run().catch(e=>{log('ERROR',e.message);console.error(e);window.DONE=-1});
