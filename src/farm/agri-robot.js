/* Lv.1 irrigation / Lv.2 planned sowing. One actor, shared farm inventory. */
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
 r.level=r.level===2?2:1;
 r.plan=Array.from({length:4},(_,k)=>Number.isInteger(r.plan?.[k])&&r.plan[k]>=0&&r.plan[k]<4?r.plan[k]:-1);
 if(!Number.isSafeInteger(r.sown)||r.sown<0)r.sown=0;
 // Optional per-cell control. Legacy masks and plans remain valid for old saves/tutorials.
 const cleanIds=v=>Array.isArray(v)?[...new Set(v.filter(id=>Number.isInteger(id)&&cells.some(q=>q.id===id)))]:[];
 if(r.scope==="all"||r.scope==="custom"){r.managed=cleanIds(r.managed);r.excluded=cleanIds(r.excluded);r.cellPlan=r.cellPlan&&typeof r.cellPlan==="object"?r.cellPlan:{};}
 else {delete r.scope;delete r.managed;delete r.excluded;delete r.cellPlan}
 r.waterOn=r.waterOn!==false;r.plantOn=r.plantOn!==false;
 function covered(id){return r.scope==="all"?true:r.scope==="custom"?r.managed.includes(id)&&!r.excluded.includes(id):!!(r.mask&(1<<Math.floor(id/4)))}
 function cropFor(id){const v=r.cellPlan?.[id];return Number.isInteger(v)&&v>=-1&&v<C.names.length?v:r.plan[Math.floor(id/4)]??-1}
 function initScope(){if(r.scope)return;r.scope=r.mask===15?"all":"custom";r.managed=cells.filter(q=>coveredLegacy(q.id)&&s.tiles[q.id].phase!=="raw").map(q=>q.id);r.excluded=[];r.cellPlan={}}
 function coveredLegacy(id){return !!(r.mask&(1<<Math.floor(id/4)))}
 function change(at,fn){if(!r.unlocked)return;advance(at);initScope();fn();r.mask=r.scope==="all"?15:cells.reduce((m,q)=>covered(q.id)?m|(1<<Math.floor(q.id/4)):m,0)&15;if(r.task&&!eligible(r.task))stop()}
 function setScope(mode,at){if(!["all","custom"].includes(mode))return;change(at,()=>{if(mode==="custom"&&r.scope==="all"){r.managed=cells.filter(q=>s.tiles[q.id].phase!=="raw").map(q=>q.id);r.excluded=[]}r.scope=mode})}
 function setCoverage(ids,include,at){change(at,()=>{if(r.scope==="all"){r.managed=cells.filter(q=>s.tiles[q.id].phase!=="raw").map(q=>q.id);r.excluded=[];r.scope="custom"}for(const id of cleanIds(ids)){if(include){if(!r.managed.includes(id))r.managed.push(id);r.excluded=r.excluded.filter(x=>x!==id)}else{r.managed=r.managed.filter(x=>x!==id);if(!r.excluded.includes(id))r.excluded.push(id)}}})}
 function includeMissing(at){if(r.scope!=="custom")return;setCoverage(cells.filter(q=>s.tiles[q.id].phase!=="raw"&&!covered(q.id)&&!r.excluded.includes(q.id)).map(q=>q.id),true,at)}
 function setCellPlan(ids,crop,at){if(r.level!==2||!Number.isInteger(crop)||crop< -1||crop>=C.names.length)return;change(at,()=>{for(const id of cleanIds(ids))r.cellPlan[id]=crop})}
 function setCapability(op,on,at){if(!r.unlocked||!["water","plant"].includes(op)||op==="plant"&&r.level!==2)return;advance(at);r[op+"On"]=!!on;if(r.task&&!eligible(r.task))stop()}

 const actor=r.actor;
 r.idleMs=Number.isFinite(r.idleMs)?Math.max(0,Math.min(conf.idleReturnMs,r.idleMs)):0;
 r.inside=r.inside===true&&actor.x===home.x&&actor.y===home.y&&!r.task;
 const routeEnd=actor.route.at(-1);r.returning=r.returning===true&&!r.inside&&!r.task&&!!routeEnd&&routeEnd.x===home.x&&routeEnd.y===home.y;
 if(r.inside)nav.stop(actor);
 function jobFor(id){if(!Number.isInteger(id)||id<0||id>=cells.length||!covered(id)||reserved(id))return null;
  const tile=s.tiles[id],crop=cropFor(id);
  if(r.waterOn&&tile.phase==="dry")return {id,op:"water",crop:tile.crop};
  if(r.level===2&&r.plantOn&&tile.phase==="tilled"&&crop>=0&&s.seeds[crop]>0)return {id,op:"plant",crop};
  return null}
 function eligible(j){const q=j&&jobFor(j.id);return !!q&&q.op===j.op&&q.crop===j.crop}
 function duration(j){return j.op==="plant"?conf.plantSeconds:conf.waterSeconds}
 if(r.task&&!r.task.op){r.task.op="water";r.task.crop=s.tiles[r.task.id]?.crop}
 if(r.task&&(!eligible(r.task)||!["walk",r.task.op].includes(r.task.phase)||!Number.isFinite(r.task.elapsed)||r.task.elapsed<0||r.task.elapsed>duration(r.task))){r.task=null;nav.stop(actor)}
 if(r.unlocked)s.agri=r;else delete s.agri;
 function stop(){r.task=null;r.returning=false;nav.stop(actor)}
 function activate(at,startEnabled=true){if(!ready()||r.unlocked)return false;r.unlocked=true;r.enabled=!!startEnabled;if(!startEnabled)r.mask=0;r.at=at;r.held=false;s.agri=r;return true}
 function enabled(v,at){if(!r.unlocked)return;advance(at);r.enabled=!!v;r.at=at;if(!v)stop()}
 function setMask(mask,at){if(!r.unlocked||!Number.isInteger(mask)||mask<0||mask>15)return;advance(at);r.mask=mask;if(r.scope){delete r.scope;delete r.managed;delete r.excluded;}if(r.task&&!eligible(r.task))stop()}
 function assign(k,at){if(Number.isInteger(k)&&k>=0&&k<4)setMask(r.mask^(1<<k),at)}
 function canUpgrade(){return r.unlocked&&r.level===1&&r.count>=conf.upgradeWaters}
 function upgrade(at){if(!canUpgrade())return false;advance(at);r.level=2;r.enabled=false;r.at=at;stop();return true}
 function setPlan(k,crop,at){if(r.level!==2||!Number.isInteger(k)||k<0||k>=4||!Number.isInteger(crop)||crop< -1||crop>=4)return false;advance(at);r.plan[k]=crop;if(r.cellPlan)for(const q of cells)if(Math.floor(q.id/4)===k)delete r.cellPlan[q.id];if(r.task&&!eligible(r.task))stop();return true}
 function hasPlan(){return cells.some(q=>covered(q.id)&&cropFor(q.id)>=0)}
 function distance(){let d=0,x=actor.x,y=actor.y;for(const p of actor.route){d+=Math.hypot(p.x-x,p.y-y);x=p.x;y=p.y}return d}
 function advance(at){
  if(!r.unlocked||at<r.at)return false;
  if(!r.enabled||r.held){r.at=at;return false}
  let changed=false;
  window.MarsOffline.run(r.at,at,(cursor,budget)=>{
   if(r.task&&!eligible(r.task)){stop();changed=true}
   if(!r.task){
    const candidates=cells.map(q=>jobFor(q.id)).filter(Boolean).sort((a,b)=>(a.op==="water"?0:1)-(b.op==="water"?0:1)||Math.hypot(cells[a.id].x-actor.x,cells[a.id].y-actor.y)-Math.hypot(cells[b.id].x-actor.x,cells[b.id].y-actor.y)||a.id-b.id);
    for(const j of candidates){const p=service(cells[j.id]);if(nav.go(actor,p.x,p.y)){r.task={...j,phase:"walk",elapsed:0};r.idleMs=0;r.returning=false;r.inside=false;changed=true;break}}
    if(!r.task){
     if(r.inside)return null;
     if(!r.returning){
      const remaining=Math.max(0,conf.idleReturnMs-r.idleMs),wait=Math.min(remaining,budget);
      r.idleMs+=wait;
      if(wait<remaining)return null;
      if(!nav.go(actor,home.x,home.y))return null;
      r.returning=true;changed=true;return wait;
     }
     const ms=distance()/conf.speed*1000,used=Math.min(ms,budget);
     nav.step(actor,used/1000,conf.speed);
     if(used+1e-6<ms)return null;
     actor.x=home.x;actor.y=home.y;nav.stop(actor);r.returning=false;r.inside=true;changed=true;return used;
    }
   }
   const j=r.task,work=j.phase!=="walk",ms=work?Math.max(0,(duration(j)-j.elapsed)*1000):distance()/conf.speed*1000,used=Math.min(ms,budget);
   if(work)j.elapsed+=used/1000;else nav.step(actor,used/1000,conf.speed);
   if(used+1e-6<ms)return null;
   if(!work){j.phase=j.op;j.elapsed=0;actor.dir=cells[j.id].y>=actor.y?0:3;nav.stop(actor)}
   else {if(eligible(j)&&M.apply(s,j.id,j.op,j.crop,cursor+used)){if(j.op==="water")r.count++;else r.sown++}r.idleMs=0;stop()}
   changed=true;return used;
  });
  r.at=at;return changed;
 }
 function pause(v,at){if(!r.unlocked)return;if(v&&!r.held)advance(at);r.held=!!v;r.at=at}
 return {r,actor,ready,activate,enabled,assign,setMask,advance,pause,canUpgrade,upgrade,setPlan,hasPlan,covered,cropFor,setScope,setCoverage,includeMissing,setCellPlan,setCapability};
};
