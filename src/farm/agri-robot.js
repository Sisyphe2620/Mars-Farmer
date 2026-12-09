/* Lv.1 agricultural robot. One independent actor; only assigned dry tiles. */
window.createMarsAgri=function(s,C,M,nav,cells,service,reserved,now){
 const conf=C.agri,home=nav.nearest(conf.home.x,conf.home.y);
 const ready=()=>M.robotReady(s);
 const old=s.agri;
 const valid=old&&old.unlocked===true&&ready()&&Number.isInteger(old.mask)&&old.mask>=0&&old.mask<=15;
 const r=valid?old:{unlocked:false,enabled:false,mask:15,at:now,held:false,actor:{...home,dir:0,route:[],tx:home.x,ty:home.y,walk:false},task:null,count:0};
 const a=r.actor;
 if(!a||!nav.onRoad(a.x,a.y)||!Array.isArray(a.route)||!a.route.every(p=>nav.onRoad(p.x,p.y))){r.actor={...home,dir:0,route:[],tx:home.x,ty:home.y,walk:false};r.task=null}
 if(!Number.isFinite(r.at)||r.at<0||r.at>now)r.at=now;
 if(!Number.isSafeInteger(r.count)||r.count<0)r.count=0;
 const actor=r.actor;
 function eligible(id){return Number.isInteger(id)&&id>=0&&id<cells.length&&!!(r.mask&(1<<Math.floor(id/4)))&&s.tiles[id].phase==="dry"&&!reserved(id)}
 if(r.task&&(!eligible(r.task.id)||!["walk","water"].includes(r.task.phase)||!Number.isFinite(r.task.elapsed)||r.task.elapsed<0||r.task.elapsed>conf.waterSeconds)){r.task=null;nav.stop(actor)}
 if(r.unlocked)s.agri=r;else delete s.agri;
 function stop(){r.task=null;nav.stop(actor)}
 function activate(at,startEnabled=true){if(!ready()||r.unlocked)return false;r.unlocked=true;r.enabled=!!startEnabled;if(!startEnabled)r.mask=0;r.at=at;r.held=false;s.agri=r;return true}
 function enabled(v,at){if(!r.unlocked)return;advance(at);r.enabled=!!v;r.at=at;if(!v)stop()}
 function setMask(mask,at){if(!r.unlocked||!Number.isInteger(mask)||mask<0||mask>15)return;advance(at);r.mask=mask;if(r.task&&!eligible(r.task.id))stop()}
 function assign(k,at){if(Number.isInteger(k)&&k>=0&&k<4)setMask(r.mask^(1<<k),at)}
 function distance(){let d=0,x=actor.x,y=actor.y;for(const p of actor.route){d+=Math.hypot(p.x-x,p.y-y);x=p.x;y=p.y}return d}
 function advance(at){
  if(!r.unlocked||at<r.at)return false;
  if(!r.enabled||r.held){r.at=at;return false}
  let changed=false;
  window.MarsOffline.run(r.at,at,(cursor,budget)=>{
   if(r.task&&!eligible(r.task.id)){stop();changed=true}
   if(!r.task){
    const candidates=cells.filter(q=>eligible(q.id)).sort((a,b)=>Math.hypot(a.x-actor.x,a.y-actor.y)-Math.hypot(b.x-actor.x,b.y-actor.y)||a.id-b.id);
    for(const q of candidates){const p=service(q);if(nav.go(actor,p.x,p.y)){r.task={id:q.id,phase:"walk",elapsed:0};changed=true;break}}
    if(!r.task)return null;
   }
   const j=r.task,water=j.phase==="water",ms=water?Math.max(0,(conf.waterSeconds-j.elapsed)*1000):distance()/conf.speed*1000,used=Math.min(ms,budget);
   if(water)j.elapsed+=used/1000;else nav.step(actor,used/1000,conf.speed);
   if(used+1e-6<ms)return null;
   if(!water){j.phase="water";j.elapsed=0;actor.dir=cells[j.id].y>=actor.y?0:3;nav.stop(actor)}
   else {if(eligible(j.id)&&M.apply(s,j.id,"water",s.tiles[j.id].crop,cursor+used))r.count++;stop()}
   changed=true;return used;
  });
  r.at=at;return changed;
 }
 function pause(v,at){if(!r.unlocked)return;if(v&&!r.held)advance(at);r.held=!!v;r.at=at}
 return {r,actor,ready,activate,enabled,assign,setMask,advance,pause};
};
