// La máquina: juega sola hasta que alguien toma los mandos.
const SH=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]]],CO=['#35c4e8','#ffd43b','#b36bff','#4ac267','#f0524f','#4d7dff','#ff9a2e'],W=10,H=18,rot=s=>s[0].map((_,x)=>s.map(r=>r[x]).reverse());
export class Tetris{
  constructor(tex,thud){this.t=tex;this.thud=thud;this.play=false;this.acc=0;this.reset()}
  reset(){this.g=Array.from({length:H},()=>Array(W).fill(0));this.pts=0;this.over=0;this.next()}
  next(){this.k=Math.random()*7|0;this.s=SH[this.k];this.x=(W-this.s[0].length)>>1;this.y=0;if(this.hit(this.s,this.x,0))this.over=1;else if(!this.play)this.plan()}
  hit(s,x,y){return s.some((r,j)=>r.some((v,i)=>v&&(x+i<0||x+i>=W||y+j>=H||this.g[y+j]?.[x+i])))}
  drop(s,x){let y=0;while(!this.hit(s,x,y+1))y++;return y}
  plan(){let best=1e9,s=this.s;for(let r=0;r<4;r++){for(let x=0;x<=W-s[0].length;x++){if(this.hit(s,x,0))continue;const y=this.drop(s,x),g=this.g.map(a=>[...a]);s.forEach((a,j)=>a.forEach((v,i)=>{if(v)g[y+j][x+i]=1}));const G=g.filter(a=>a.some(v=>!v)),n=H-G.length;let ho=0,hs=0,b=0,p=-1;for(let i=0;i<W;i++){let t=G.findIndex(a=>a[i]),h=t<0?0:G.length-t;if(t>=0)for(let j=t;j<G.length;j++)if(!G[j][i])ho++;hs+=h;if(p>=0)b+=Math.abs(p-h);p=h}const c=.51*hs+.9*ho+.18*b-.76*n;if(c<best){best=c;this.goal={s,x}}}s=rot(s)}}
  lock(){this.s.forEach((r,j)=>r.forEach((v,i)=>{if(v)this.g[this.y+j][this.x+i]=this.k+1}));const G=this.g.filter(r=>r.some(v=>!v)),n=H-G.length;while(G.length<H)G.unshift(Array(W).fill(0));this.g=G;this.pts+=[0,100,300,500,800][n]+10;if(this.play)this.thud();this.next()}
  start(again){if(again||!this.play){this.play=true;this.reset();this.draw()}}
  stop(){if(this.play){this.play=false;this.reset()}}
  key(k){if(!this.play||this.over)return;if(k=='l'&&!this.hit(this.s,this.x-1,this.y))this.x--;if(k=='r'&&!this.hit(this.s,this.x+1,this.y))this.x++;if(k=='u'){const s=rot(this.s);for(const d of[0,-1,1,-2])if(!this.hit(s,this.x+d,this.y)){this.s=s;this.x+=d;break}}if(k=='d')this.down();if(k=='x'){this.y=this.drop2();this.lock()}this.draw()}
  drop2(){let y=this.y;while(!this.hit(this.s,this.x,y+1))y++;return y}
  down(){if(this.hit(this.s,this.x,this.y+1))this.lock();else this.y++}
  tick(dt){this.acc+=dt;const st=this.play?Math.max(.12,.6-this.pts/9000):.07;if(this.acc<st)return;this.acc=0;if(this.over){if(!this.play)this.reset();else if(this.over++==1)this.draw();return}if(!this.play){const g=this.goal;if(g){if(this.s!=g.s&&this.y>0)this.s=g.s;if(this.x<g.x)this.x++;else if(this.x>g.x)this.x--;if(this.hit(this.s,this.x,this.y)){this.over=1;return}}}this.down();this.draw()}
  draw(){const c=this.t.g,b=28,ox=14,oy=42;c.fillStyle='#05060f';c.fillRect(0,0,420,560);c.fillStyle='#0d1030';c.fillRect(ox,oy,W*b,H*b);const cell=(x,y,k)=>{c.fillStyle=CO[k];c.fillRect(ox+x*b+1,oy+y*b+1,b-2,b-2);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(ox+x*b+1,oy+y*b+1,b-2,5);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(ox+x*b+1,oy+y*b+b-6,b-2,5)};this.g.forEach((r,y)=>r.forEach((v,x)=>v&&cell(x,y,v-1)));if(!this.over)this.s.forEach((r,j)=>r.forEach((v,i)=>v&&cell(this.x+i,this.y+j,this.k)));
    c.fillStyle='#ffd43b';c.font='900 21px "Arial Black",Impact,sans-serif';c.textAlign='left';c.fillText('RÉCORD',306,72);c.font='900 17px "Arial Black",Impact,sans-serif';c.fillText('1,088,848',306,96);c.fillStyle='#fff';c.font='900 21px "Arial Black",Impact,sans-serif';c.fillText('PUNTOS',306,152);c.fillText(this.pts.toLocaleString('en'),306,178);if(this.over&&this.play){c.fillStyle='rgba(0,0,0,.75)';c.fillRect(ox,230,W*b,90);c.fillStyle='#fff';c.textAlign='center';c.fillText('FIN DEL JUEGO',ox+W*b/2,284)}this.t.needsUpdate=true}
}
