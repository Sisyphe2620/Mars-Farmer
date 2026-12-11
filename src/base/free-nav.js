/* V0.24.2 free walking with obstacle avoidance.
   Anywhere on the ground; full speed on roads, half speed off-road; big rocks and craters block and are walked around.
   Same interface as road-nav (go/stop/step/nearest/onRoad) plus timeLeft/inWorld, so farm jobs and offline settlement agree.
   getRoads(): built road rects (always walkable). getObstacles(): [{x,y,rx,ry}] ellipses in world coords. */
window.createMarsFreeNav=function(getRoads,getObstacles,bounds,offFactor=.5){
 const CELL=4,GX=Math.ceil((bounds.x1-bounds.x0)/CELL)+1,GY=Math.ceil((bounds.y1-bounds.y0)/CELL)+1;
 const onRoad=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&getRoads().some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);
 const inWorld=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=bounds.x0-1&&x<=bounds.x1+1&&y>=bounds.y0-1&&y<=bounds.y1+1;
 const factor=(x,y)=>onRoad(x,y)?1:offFactor;
 const clampP=(x,y)=>({x:Math.max(bounds.x0,Math.min(bounds.x1,x)),y:Math.max(bounds.y0,Math.min(bounds.y1,y))});
 // Obstacles: ellipses {x,y,rx,ry} (rocks, craters) or rects {rect:{x,y,w,h}} (building footprints).
 const blockedAt=(x,y)=>!onRoad(x,y)&&getObstacles().some(o=>o.rect?x>o.rect.x&&x<o.rect.x+o.rect.w&&y>o.rect.y&&y<o.rect.y+o.rect.h:((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2<1);
 // Grid cache, rebuilt when the road or obstacle list object changes.
 let gRoads=null,gObs=null,blocked=null,cost=null;
 function grid(){const r=getRoads(),o=getObstacles();if(r===gRoads&&o===gObs)return;gRoads=r;gObs=o;blocked=new Uint8Array(GX*GY);cost=new Float32Array(GX*GY);
  for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const x=bounds.x0+i*CELL,y=bounds.y0+j*CELL,k=j*GX+i;blocked[k]=blockedAt(x,y)?1:0;cost[k]=1/factor(x,y)}}
 const cx=i=>bounds.x0+i*CELL,cy=j=>bounds.y0+j*CELL,ci=x=>Math.max(0,Math.min(GX-1,Math.round((x-bounds.x0)/CELL))),cj=y=>Math.max(0,Math.min(GY-1,Math.round((y-bounds.y0)/CELL)));
 function freeCellNear(i,j){if(!blocked[j*GX+i])return [i,j];for(let r=1;r<40;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<GX&&b<GY&&!blocked[b*GX+a])return [a,b]}return [i,j]}
 // Segment checks by sampling: clear of obstacles, and its travel cost.
 function segClear(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/1.5));for(let k=1;k<n;k++){const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n;if(blockedAt(x,y))return false}return true}
 function segCost(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/1.5));let t=0;for(let k=0;k<n;k++){const x=a.x+(b.x-a.x)*(k+.5)/n,y=a.y+(b.y-a.y)*(k+.5)/n;t+=d/n/factor(x,y)}return t}
 function astar(si,sj,gi,gj){const N=GX*GY,g=new Float32Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1),closed=new Uint8Array(N),heap=[];
  const push=(k,f)=>{heap.push([f,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
  const s=sj*GX+si,e=gj*GX+gi;g[s]=0;push(s,0);
  while(heap.length){const [,k]=pop();if(closed[k])continue;closed[k]=1;if(k===e)break;const i=k%GX,j=(k-i)/GX;
   for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=GX||b>=GY)continue;const n=b*GX+a;if(closed[n]||(blocked[n]&&n!==e))continue;
    if(di&&dj&&(blocked[j*GX+a]||blocked[b*GX+i]))continue; // no corner cutting
    const step=(di&&dj?Math.SQRT2:1)*CELL*(cost[k]+cost[n])/2,ng=g[k]+step;if(ng<g[n]){g[n]=ng;prev[n]=k;push(n,ng+Math.hypot(a-gi,b-gj)*CELL)}}}
  if(prev[e]===-1&&s!==e)return null;const out=[];for(let k=e;;k=prev[k]){out.push({x:cx(k%GX),y:cy(Math.floor(k/GX))});if(k===s)break}return out.reverse()}
 function dens(a,b,out){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/3));for(let i=1;i<=n;i++)out.push({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n})}
 function plan(actor,p){grid();const start={x:actor.x,y:actor.y};
  // Fast path: a clear straight line that is no slower than any grid route.
  const [gi,gj]=freeCellNear(ci(p.x),cj(p.y));const goal=blocked[cj(p.y)*GX+ci(p.x)]?{x:cx(gi),y:cy(gj)}:p;
  const cells=astar(ci(start.x),cj(start.y),gi,gj);let pts=cells?[start,...cells.slice(1,-1),goal]:[start,goal];
  // String pulling: keep the farthest shortcut that is clear and not slower.
  const simple=[pts[0]];let i=0;while(i<pts.length-1){let best=i+1,acc=0;const along=[0];for(let k=i+1;k<pts.length;k++){acc+=segCost(pts[k-1],pts[k]);along[k-i]=acc}
   for(let k=pts.length-1;k>i+1;k--){if(segClear(pts[i],pts[k])&&segCost(pts[i],pts[k])<=along[k-i]+1e-6){best=k;break}}simple.push(pts[best]);i=best}
  const route=[];for(let k=1;k<simple.length;k++)dens(simple[k-1],simple[k],route);return {route,goal}}
 function go(actor,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return false;const p=clampP(x,y),{route,goal}=plan(actor,p);actor.route=route;actor.tx=goal.x;actor.ty=goal.y;return true}
 function stop(a){a.route=[];a.tx=a.x;a.ty=a.y;a.walk=false}
 // Facing with hysteresis: look ~14px ahead along the route and only switch between side/front views
 // when the other axis clearly dominates, so diagonal walks don't flicker between sprites.
 function facing(a){let lx=0,ly=0,x=a.x,y=a.y,d=0;for(const p of a.route){lx+=p.x-x;ly+=p.y-y;d+=Math.hypot(p.x-x,p.y-y);x=p.x;y=p.y;if(d>=14)break}
  const ax=Math.abs(lx),ay=Math.abs(ly),side=a.dir===1||a.dir===2,H=1.35;
  const horiz=side?!(ay>ax*H):ax>ay*H;return horiz?(lx<0?1:2):(ly>0?0:3)}
 function step(a,dt,speed=36){let time=Math.max(0,dt);a.walk=false;
  while(a.route?.length){const p=a.route[0],dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy);if(d<1e-6){a.x=p.x;a.y=p.y;a.route.shift();continue}if(time<=0)break;
   const v=speed*factor(a.x+dx/2,a.y+dy/2);a.dir=facing(a);a.walk=true;const travel=Math.min(d,time*v);a.x+=dx/d*travel;a.y+=dy/d*travel;time-=travel/v;if(travel>=d){a.x=p.x;a.y=p.y;a.route.shift()}}
  if(!a.route?.length)a.walk=false}
 function timeLeft(a,speed=36){let t=0,x=a.x,y=a.y;for(const p of a.route||[]){t+=Math.hypot(p.x-x,p.y-y)/factor((p.x+x)/2,(p.y+y)/2);x=p.x;y=p.y}return t/speed}
 // nearest(): reachable stand-in point (snapped out of obstacles) so restore checks match go().
 function nearest(x,y){grid();const p=clampP(x,y);if(!blocked[cj(p.y)*GX+ci(p.x)])return p;const [i,j]=freeCellNear(ci(p.x),cj(p.y));return {x:cx(i),y:cy(j)}}
 return {onRoad,inWorld,factor,blockedAt,nearest,go,stop,step,timeLeft};
};
