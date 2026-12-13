/* Pure logical camera. Existing world coordinates remain unchanged. */
window.createMarsWorldCamera=function(C){
 const W=C.viewWidth,S=C.pixelScale,min=-W*C.leftScreens,max=W*C.rightScreens;
 const ymax=(C.viewHeight||368)*(C.downScreens||0);let x=0,y=0,gesture=null;/* V0.44.0: the map also scrolls down by downScreens */
 const clampY=v=>Math.max(0,Math.min(ymax,Math.round(v*S)/S));
 const clamp=v=>Math.max(min,Math.min(max,Math.round(v*S)/S));
 function begin(id,sx,sy){if(gesture)return false;gesture={id,sx,sy,x,y,mode:"pending"};return true}
 function move(id,sx,sy){if(!gesture||gesture.id!==id)return false;const g=gesture,dx=sx-g.sx,dy=sy-g.sy;if(g.mode==="pending"&&Math.max(Math.abs(dx),Math.abs(dy))>=C.dragThreshold)g.mode=ymax>0||Math.abs(dx)>=Math.abs(dy)?"pan":"vertical";if(g.mode==="pan"){x=clamp(g.x-dx);if(ymax>0)y=clampY(g.y-dy)}return g.mode==="pan"}
 function end(id,sx,sy){if(!gesture||gesture.id!==id)return {tap:false,panned:false};move(id,sx,sy);const mode=gesture.mode;gesture=null;return {tap:mode==="pending",panned:mode==="pan"}}
 function cancel(id){if(gesture?.id===id)gesture=null}
 function sectorAt(wx){return wx<0?C.sectors.find(q=>q.side===-1):wx>=W?C.sectors.find(q=>q.side===1):null}
 function reset(){gesture=null;x=0;y=0}
 function pan(v,vy){x=clamp(v);if(vy!=null)y=clampY(vy);return x}
 return {begin,move,end,cancel,reset,pan,sectorAt,worldX:sx=>sx+x,worldY:sy=>sy+y,get x(){return x},get y(){return y},get ymax(){return ymax},get min(){return min},get max(){return max}};
};
