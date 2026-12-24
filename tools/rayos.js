// Un trabajador del horno: lanza rayos contra el árbol de triángulos y acumula la luz de su franja.
let G;const ST=new Int32Array(128),LU=[.3,.6,.1];let s0=1;
const rn=()=>{s0^=s0<<13;s0^=s0>>>17;s0^=s0<<5;return(s0>>>0)*2.3283064365386963e-10};
let hT=0,hI=-1,hU=0,hV=0,hB=false;
function trace(ox,oy,oz,dx,dy,dz,tmax,any){const{N,K,V}=G,ix=1/(dx||1e-12),iy=1/(dy||1e-12),iz=1/(dz||1e-12);let sp=0,n=0;hT=tmax;hI=-1;
  for(;;){const k=K[n*2+1];if(k>0){for(let i=K[n*2],e=i+k;i<e;i++){const p=i*9,ax=V[p+3],ay=V[p+4],az=V[p+5],bx=V[p+6],by=V[p+7],bz=V[p+8],px=dy*bz-dz*by,py=dz*bx-dx*bz,pz=dx*by-dy*bx,d=ax*px+ay*py+az*pz;if(d>-1e-14&&d<1e-14)continue;const f=1/d,tx=ox-V[p],ty=oy-V[p+1],tz=oz-V[p+2],u=(tx*px+ty*py+tz*pz)*f;if(u<0||u>1)continue;const qx=ty*az-tz*ay,qy=tz*ax-tx*az,qz=tx*ay-ty*ax,v=(dx*qx+dy*qy+dz*qz)*f;if(v<0||u+v>1)continue;const t=(bx*qx+by*qy+bz*qz)*f;if(t>1e-5&&t<hT){hT=t;hI=i;hU=u;hV=v;hB=d<0;if(any)return true}}
      if(!sp)break;n=ST[--sp];continue}
    const L=K[n*2],R=L+1;let a=L*6,x0=(N[a]-ox)*ix,x1=(N[a+3]-ox)*ix,y0=(N[a+1]-oy)*iy,y1=(N[a+4]-oy)*iy,z0=(N[a+2]-oz)*iz,z1=(N[a+5]-oz)*iz,l0,l1;l0=Math.max(x0<x1?x0:x1,y0<y1?y0:y1,z0<z1?z0:z1,0);l1=Math.min(x0>x1?x0:x1,y0>y1?y0:y1,z0>z1?z0:z1,hT);
    a+=6;x0=(N[a]-ox)*ix;x1=(N[a+3]-ox)*ix;y0=(N[a+1]-oy)*iy;y1=(N[a+4]-oy)*iy;z0=(N[a+2]-oz)*iz;z1=(N[a+5]-oz)*iz;const r0=Math.max(x0<x1?x0:x1,y0<y1?y0:y1,z0<z1?z0:z1,0),r1=Math.min(x0>x1?x0:x1,y0>y1?y0:y1,z0>z1?z0:z1,hT),hl=l0<=l1,hr=r0<=r1;
    if(hl&&hr){if(l0<=r0){ST[sp++]=R;n=L}else{ST[sp++]=L;n=R}}else if(hl)n=L;else if(hr)n=R;else{if(!sp)break;n=ST[--sp]}}
  return hI>=0}
const e4=[0,0,0,0];
/* light arriving where the last ray landed, times the colour of that surface */
function look(){const{A,C,I,E,side,mapN}=G,t=I[hI]*3;const w=1-hU-hV,a=G.X[t],b=G.X[t+1],c=G.X[t+2];let r=0,g=0,l=0,f=0;
  if(A[a*3]>=0){const x=Math.min(side-1,(A[a*3]*w+A[b*3]*hU+A[c*3]*hV)*side|0),y=Math.min(side-1,(A[a*3+1]*w+A[b*3+1]*hU+A[c*3+1]*hV)*side|0),i=(y*side+x)*4;r=E[i];g=E[i+1];l=E[i+2];f=E[i+3]}
  else for(const[v,k]of[[a,w],[b,hU],[c,hV]]){const i=(mapN+A[v*3+2])*4;r+=E[i]*k;g+=E[i+1]*k;l+=E[i+2]*k;f+=E[i+3]*k}
  const q=G.M[a]*3;e4[0]=r*C[q];e4[1]=g*C[q+1];e4[2]=l*C[q+2];e4[3]=f*C[q]}
function run({mode,n,from,to,seed}){const{P,NN,list,L,D,DD,B,BD,BK}=G,nl=L.length/12;s0=(seed*7919+from*31+17)|0||1;
  for(let q=from;q<to;q++){const j=list[q],i=j*4,nx=NN[i],ny=NN[i+1],nz=NN[i+2],ox=P[i]+nx*.0025,oy=P[i+1]+ny*.0025,oz=P[i+2]+nz*.0025;let r=0,g=0,b=0,f=0,X=0,Y=0,Z=0,W=0,bk=0;
    if(mode==0){for(let k=0;k<nl;k++){const o=k*12,vx=L[o]-ox,vy=L[o+1]-oy,vz=L[o+2]-oz,R=L[o+3],d2=vx*vx+vy*vy+vz*vz,mx=Math.max(L[o+4],L[o+5],L[o+6],L[o+7]);if(mx/d2<.004||vx*nx+vy*ny+vz*nz<-R)continue;const m=mx/d2>.25?n:Math.max(1,n>>2),cs0=L[o+11];
        for(let h=0;h<m;h++){const z=rn()*2-1,a=rn()*6.2831853,c=Math.sqrt(1-z*z)*R,wx=vx+Math.cos(a)*c,wy=vy+Math.sin(a)*c,wz=vz+z*R,l=Math.sqrt(wx*wx+wy*wy+wz*wz),ux=wx/l,uy=wy/l,uz=wz/l,cs=ux*nx+uy*ny+uz*nz;if(cs<=0)continue;let e=cs/Math.max(l*l,.0006)/m*.3183099;if(cs0>-1.5){let t=(-(ux*L[o+8]+uy*L[o+9]+uz*L[o+10])-cs0)/((1-cs0)*.5);if(t<=0)continue;if(t<1)e*=t*t*(3-2*t)}
          if(l-R-.004>0&&trace(ox,oy,oz,ux,uy,uz,l-R-.004,true))continue;const y=(L[o+4]*.3+L[o+5]*.6+L[o+6]*.1+L[o+7]*.5)*e;r+=L[o+4]*e;g+=L[o+5]*e;b+=L[o+6]*e;f+=L[o+7]*e;X+=ux*y;Y+=uy*y;Z+=uz*y;W+=y}}
      D[i]=r;D[i+1]=g;D[i+2]=b;D[i+3]=f;DD[i]=X;DD[i+1]=Y;DD[i+2]=Z;DD[i+3]=W}
    else{let tx,ty,tz;if(Math.abs(ny)<.9){tx=-nz;ty=0;tz=nx}else{tx=0;ty=nz;tz=-ny}let l=1/Math.hypot(tx,ty,tz);tx*=l;ty*=l;tz*=l;const bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx,m=Math.max(1,Math.round(Math.sqrt(n/2))),p=Math.max(1,Math.round(n/m)),K=1/(m*p);
      for(let u=0;u<m;u++)for(let v=0;v<p;v++){const r1=(u+rn())/m,a=(v+rn())/p*6.2831853,c=Math.sqrt(r1),ca=Math.cos(a)*c,sa=Math.sin(a)*c,cz=Math.sqrt(1-r1),dx=tx*ca+bx*sa+nx*cz,dy=ty*ca+by*sa+ny*cz,dz=tz*ca+bz*sa+nz*cz;let e0,e1,e2,e3;
        if(!trace(ox,oy,oz,dx,dy,dz,1e9,false)){e0=.021;e1=.034;e2=.058;e3=0}else if(hB){if(hT<.6)bk++;continue}else{look();[e0,e1,e2,e3]=e4}
        r+=e0;g+=e1;b+=e2;f+=e3;const y=e0*.3+e1*.6+e2*.1+e3*.5;X+=dx*y;Y+=dy*y;Z+=dz*y;W+=y}
      B[i]=r*K;B[i+1]=g*K;B[i+2]=b*K;B[i+3]=f*K;BD[i]=X*K;BD[i+1]=Y*K;BD[i+2]=Z*K;BD[i+3]=W*K;BK[j]=bk*K}}}
onmessage=e=>{if(e.data.init){G=e.data.init;postMessage('ok');return}run(e.data);postMessage('ok')};
