/* V0.24.0 free walking for the astronaut: anywhere on the ground, full speed on roads, half speed off-road.
   Same interface as road-nav (go/stop/step/nearest/onRoad) plus timeLeft/inWorld, so farm jobs and offline settlement stay consistent.
   getRoads() returns the currently built road rects; roadNav() returns a road-only nav used to find faster road detours. */
window.createMarsFreeNav=function(getRoads,roadNav,bounds,offFactor=.5){
 const onRoad=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&getRoads().some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);
 const inWorld=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=bounds.x0-1&&x<=bounds.x1+1&&y>=bounds.y0-1&&y<=bounds.y1+1;
 const factor=(x,y)=>onRoad(x,y)?1:offFactor;
 const clampP=(x,y)=>({x:Math.max(bounds.x0,Math.min(bounds.x1,x)),y:Math.max(bounds.y0,Math.min(bounds.y1,y))});
 function dens(a,b,out){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/3));for(let i=1;i<=n;i++)out.push({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n})}
 function cost(from,route){let t=0,x=from.x,y=from.y;for(const p of route){t+=Math.hypot(p.x-x,p.y-y)/factor((p.x+x)/2,(p.y+y)/2);x=p.x;y=p.y}return t}
 function plan(actor,p){const straight=[];dens(actor,p,straight);let best=straight,bc=cost(actor,straight);
  const nav=roadNav?.();if(nav){const a=nav.nearest(actor.x,actor.y),b=nav.nearest(p.x,p.y);const path=a&&b?nav.path(a.x,a.y,b.x,b.y):null;
   if(path){const r=[];dens(actor,a,r);let prev=a;for(const q of path.slice(1)){dens(prev,q,r);prev=q}dens(prev,p,r);const rc=cost(actor,r);if(rc<bc){best=r;bc=rc}}}
  return best}
 function go(actor,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return false;const p=clampP(x,y);actor.route=plan(actor,p);actor.tx=p.x;actor.ty=p.y;return true}
 function stop(a){a.route=[];a.tx=a.x;a.ty=a.y;a.walk=false}
 function step(a,dt,speed=36){let time=Math.max(0,dt);a.walk=false;
  while(a.route?.length){const p=a.route[0],dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy);if(d<1e-6){a.x=p.x;a.y=p.y;a.route.shift();continue}if(time<=0)break;
   const v=speed*factor(a.x+dx/2,a.y+dy/2);a.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy>0?0:3);a.walk=true;const travel=Math.min(d,time*v);a.x+=dx/d*travel;a.y+=dy/d*travel;time-=travel/v;if(travel>=d){a.x=p.x;a.y=p.y;a.route.shift()}}
  if(!a.route?.length)a.walk=false}
 const timeLeft=(a,speed=36)=>cost(a,a.route||[])/speed;
 return {onRoad,inWorld,factor,nearest:(x,y)=>clampP(x,y),go,stop,step,timeLeft};
};
