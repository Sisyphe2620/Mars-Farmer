/* Road-only navigation. Integer grid, four-neighbor shortest paths, compressed into turns. */
window.createMarsRoadNav=function(roads,W,H){
 const mask=new Uint8Array(W*H),points=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(roads.some(r=>x>=r.x+1&&x<=r.x+r.w-2&&y>=r.y+1&&y<=r.y+r.h-2)){mask[y*W+x]=1;points.push({x,y})}
 function onRoad(x,y){return Number.isFinite(x)&&Number.isFinite(y)&&roads.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)}
 function nearest(x,y){let best=null,d=Infinity;for(const p of points){const v=(p.x-x)**2+(p.y-y)**2;if(v<d){d=v;best=p}}return best}
 function path(x,y,tx,ty){
  const a=nearest(x,y),b=nearest(tx,ty);if(!a||!b)return null;
  const start=a.y*W+a.x,end=b.y*W+b.x,prev=new Int32Array(W*H);prev.fill(-1);prev[start]=start;
  const queue=[start];for(let i=0;i<queue.length&&prev[end]===-1;i++){const k=queue[i],cx=k%W,cy=Math.floor(k/W);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy;if(nx<0||nx>=W||ny<0||ny>=H)continue;const n=ny*W+nx;if(mask[n]&&prev[n]===-1){prev[n]=k;queue.push(n)}}}
  if(prev[end]===-1)return null;
  const raw=[];for(let k=end;;k=prev[k]){raw.push({x:k%W,y:Math.floor(k/W)});if(k===start)break}raw.reverse();
  const turns=[raw[0]];for(let i=1;i<raw.length-1;i++){const a=raw[i-1],b=raw[i],c=raw[i+1];if((a.x===b.x)!==(b.x===c.x))turns.push(b)}if(raw.length>1)turns.push(raw[raw.length-1]);return turns;
 }
 function go(actor,x,y){const p=path(actor.x,actor.y,x,y);if(!p)return false;const end=p[p.length-1];actor.route=p;actor.tx=end.x;actor.ty=end.y;return true}
 function stop(a){a.route=[];a.tx=a.x;a.ty=a.y;a.walk=false}
 function step(a,dt,speed=36){let remaining=Math.max(0,dt*speed);a.walk=false;while(a.route?.length){const p=a.route[0],dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy);if(d<1e-6){a.x=p.x;a.y=p.y;a.route.shift();continue}if(remaining<=0)break;a.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy>0?0:3);a.walk=true;const travel=Math.min(d,remaining);a.x+=dx/d*travel;a.y+=dy/d*travel;remaining-=travel;if(travel>=d){a.x=p.x;a.y=p.y;a.route.shift()}}if(!a.route?.length)a.walk=false}
 return {onRoad,nearest,path,go,stop,step};
};
