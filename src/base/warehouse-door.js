/* Shared warehouse shutter: visual state, no inventory mutations. */
window.createMarsWarehouseDoor=function(C){
 let openness=0,latched=false,empty=0;
 const near=(v,r)=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.hypot(v.x-C.x,v.y-C.y)<=r;
 function update(dt,visitors=[]){
  dt=Number.isFinite(dt)?Math.max(0,dt):0;
  const approaching=visitors.some(v=>v.delivering&&near(v,C.approachRadius));
  const occupied=visitors.some(v=>near(v,C.holdRadius));
  if(approaching||(latched&&occupied)){latched=true;empty=0}
  else if(latched){empty+=dt;if(empty>=C.closeDelay){latched=false;dt=Math.max(0,empty-C.closeDelay);empty=0}else dt=0}
  openness=Math.max(0,Math.min(1,openness+(latched?dt/C.openSeconds:-dt/C.closeSeconds)));
  return openness
 }
 function draw(ctx,atlas,sprite,x,y,S){
  if(openness<=0)return;
  // Lift original shutter pixels, preserving the fixed original doorframe.
  const q=C.spriteRect,dx=(Math.round(x*S-sprite.anchor[0])+q.x)/S,dy=(Math.round(y*S-sprite.anchor[1])+q.y)/S;
  const lift=Math.round(q.h*openness);
  if(!lift)return;
  ctx.fillStyle="#292329";ctx.fillRect(dx,dy,q.w/S,q.h/S);
  ctx.fillStyle="#403438";ctx.fillRect(dx,dy+(q.h-2)/S,q.w/S,2/S);
  const remaining=q.h-lift;
  if(remaining>0)ctx.drawImage(atlas,sprite.x+q.x,sprite.y+q.y+lift,q.w,remaining,dx,dy,q.w/S,remaining/S);
 }
 return {update,draw,openness:()=>openness,state:()=>openness===0?(latched?"opening":"closed"):openness===1?(latched?"open":"closing"):(latched?"opening":"closing")};
};
