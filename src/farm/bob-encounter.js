/* Small, non-blocking base encounter. Distances in logical world pixels. */
window.createMarsBobEncounter=function(C){
 let armed=true,anchor=null,start=null;
 function reset(){armed=true;anchor=null;start=null}
 function update(t,p,r){
  const d=Math.hypot(p.x-r.x,p.y-r.y);
  if(start!==null&&t-start>=C.duration)start=null;
  if(!armed&&d>=C.exit&&anchor&&Math.hypot(p.x-anchor.x,p.y-anchor.y)>=C.exit){armed=true;anchor=null}
  if(armed&&start===null&&d<=C.enter){armed=false;anchor={x:p.x,y:p.y};start=t}
 }
 function visible(t){if(start===null)return [];const a=t-start;if(a<0||a>=C.duration)return [];return [...(a<C.firstEnd?["astronaut"]:[]),...(a>=C.replyDelay?["robot"]:[])]}
 function draw(c,t,p,r,W){
  const speakers=visible(t);if(!speakers.length)return;
  const w=43,h=13;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const boxes=speakers.map(who=>{const actor=who==="astronaut"?p:r;return {who,actor,x:clamp(Math.round(actor.x-w/2),2,W-w-2),y:Math.round(actor.y-(who==="astronaut"?35:27))}});
  if(boxes.length===2){const [a,b]=boxes;if(a.x<b.x+w+2&&b.x<a.x+w+2&&a.y<b.y+h+2&&b.y<a.y+h+2){
   // Put side by side whenever possible; the upper fallback keeps both readable.
   const mid=clamp(Math.round((p.x+r.x)/2),w+4,W-w-4);
   if(p.x<=r.x){a.x=mid-w-2;b.x=mid+2}else{b.x=mid-w-2;a.x=mid+2}
   a.y=Math.min(a.y,b.y);b.y=a.y;
  }}
  c.save();
  for(const b of boxes){const {x,y,actor,who}=b;const ink="#4d3836",paper=who==="astronaut"?"#f3dfbc":"#d9e7b8";
   const tail=clamp(Math.round(actor.x),x+4,x+w-5),tipY=Math.round(actor.y-(who==="astronaut"?24:16));
   c.fillStyle=ink;c.fillRect(x+1,y,w-2,h);c.fillRect(x,y+1,w,h-2);
   c.beginPath();c.moveTo(tail-4,y+h-1);c.lineTo(tail+4,y+h-1);c.lineTo(Math.round(actor.x),Math.max(y+h+2,tipY));c.closePath();c.fill();
   c.fillStyle=paper;c.fillRect(x+2,y+1,w-4,h-2);c.fillRect(x+1,y+2,w-2,h-4);
   c.beginPath();c.moveTo(tail-2,y+h-2);c.lineTo(tail+2,y+h-2);c.lineTo(Math.round(actor.x),Math.max(y+h,tipY-2));c.closePath();c.fill();
   c.fillStyle=ink;c.font="bold 8px monospace";c.textAlign="center";c.textBaseline="middle";c.fillText("Hi, Bob",x+w/2,y+h/2+.5);
  }c.restore();
 }
 return {update,visible,draw,reset};
};
