/* Lv.1 irrigation / Lv.2 planned sowing / Lv.3 harvest and warehouse delivery. */
window.createMarsAgri=function(s,C,M,nav,cells,service,reserved,now){
 const conf=C.agri,home={...nav.nearest(conf.home.x,conf.home.y)};
 const ready=()=>M.robotReady(s);
 const old=s.agri;
 const valid=old&&old.unlocked===true&&ready()&&Number.isInteger(old.mask)&&old.mask>=0&&old.mask<=15;
 const r=valid?old:{unlocked:false,enabled:false,mask:15,at:now,held:false,actor:{...home,dir:0,route:[],tx:home.x,ty:home.y,walk:false},task:null,count:0};
 const a=r.actor;
 if(!a||!nav.onRoad(a.x,a.y)||!Array.isArray(a.route)||!a.route.every(p=>nav.onRoad(p.x,p.y))){r.actor={...home,dir:0,route:[],tx:home.x,ty:home.y,walk:false};r.task=null}
 if(!Number.isFinite(r.at)||r.at<0||r.at>now)r.at=now;
 if(!Number.isSafeInteger(r.count)||r.count<0)r.count=0;
 r.level=[2,3].includes(r.level)?r.level:1;
 r.plan=Array.from({length:4},(_,k)=>Number.isInteger(r.plan?.[k])&&r.plan[k]>=0&&r.plan[k]<C.names.length?r.plan[k]:-1);
 if(!Number.isSafeInteger(r.sown)||r.sown<0)r.sown=0;
 if(!Number.isSafeInteger(r.reaped)||r.reaped<0)r.reaped=0;
 r.harvestOn=r.level===3&&r.harvestOn!==false;
 let depot=nav.nearest(conf.warehouse.x,conf.warehouse.y);
  // V0.25: workstation / warehouse can be placed freely; refresh the road points they map to.
  function rehome(){const h=nav.nearest(conf.home.x,conf.home.y);if(h){const atHome=r.inside;home.x=h.x;home.y=h.y;if(atHome){actor.x=h.x;actor.y=h.y}}depot=nav.nearest(conf.warehouse.x,conf.warehouse.y)}
 // Optional per-cell control. Legacy masks and plans remain valid for old saves/tutorials.
 const cleanIds=v=>Array.isArray(v)?[...new Set(v.filter(id=>Number.isInteger(id)&&cells.some(q=>q.id===id)))]:[];
 if(r.scope==="all"||r.scope==="custom"){r.managed=cleanIds(r.managed);r.excluded=cleanIds(r.excluded);r.cellPlan=r.cellPlan&&typeof r.cellPlan==="object"?r.cellPlan:{};}
 else {delete r.scope;delete r.managed;delete r.excluded;delete r.cellPlan}
 r.waterOn=r.waterOn!==false;r.plantOn=r.plantOn!==false;
 function covered(id){return r.scope==="all"?true:r.scope==="custom"?r.managed.includes(id)&&!r.excluded.includes(id):!!(r.mask&(1<<Math.floor(id/4)))}
 function cropFor(id){const v=r.cellPlan?.[id];return Number.isInteger(v)&&v>=-1&&v<C.names.length?v:r.plan[Math.floor(id/4)%4]??-1} // V0.32.0: plots 5-8 follow the plans of plots 1-4
 function initScope(){if(r.scope)return;r.scope=r.mask===15?"all":"custom";r.managed=cells.filter(q=>coveredLegacy(q.id)&&s.tiles[q.id].phase!=="raw").map(q=>q.id);r.excluded=[];r.cellPlan={}}
 function coveredLegacy(id){return !!(r.mask&(1<<Math.floor(id/4)))}
 function change(at,fn){if(!r.unlocked)return;advance(at);initScope();fn();r.mask=r.scope==="all"?15:cells.reduce((m,q)=>covered(q.id)?m|(1<<Math.floor(q.id/4)):m,0)&15;if(r.task&&!eligible(r.task))stop()}
 function setScope(mode,at){if(!["all","custom"].includes(mode))return;change(at,()=>{if(mode==="custom"&&r.scope==="all"){r.managed=cells.filter(q=>s.tiles[q.id].phase!=="raw").map(q=>q.id);r.excluded=[]}r.scope=mode})}
 function setCoverage(ids,include,at){change(at,()=>{if(r.scope==="all"){r.managed=cells.filter(q=>s.tiles[q.id].phase!=="raw").map(q=>q.id);r.excluded=[];r.scope="custom"}for(const id of cleanIds(ids)){if(include){if(!r.managed.includes(id))r.managed.push(id);r.excluded=r.excluded.filter(x=>x!==id)}else{r.managed=r.managed.filter(x=>x!==id);if(!r.excluded.includes(id))r.excluded.push(id)}}})}
 function includeMissing(at){if(r.scope!=="custom")return;setCoverage(cells.filter(q=>s.tiles[q.id].phase!=="raw"&&!covered(q.id)&&!r.excluded.includes(q.id)).map(q=>q.id),true,at)}
 function setCellPlan(ids,crop,at){if(r.level<2||!Number.isInteger(crop)||crop< -1||crop>=C.names.length)return;change(at,()=>{for(const id of cleanIds(ids))r.cellPlan[id]=crop})}
 function setCapability(op,on,at){if(!r.unlocked||!["water","plant","harvest"].includes(op)||op==="plant"&&r.level<2||op==="harvest"&&r.level<3)return;advance(at);r[op+"On"]=!!on;if(r.task&&!eligible(r.task))stop()}

 const actor=r.actor;
 r.idleMs=Number.isFinite(r.idleMs)?Math.max(0,Math.min(conf.idleReturnMs,r.idleMs)):0;
 r.inside=r.inside===true&&actor.x===home.x&&actor.y===home.y&&!r.task;
 const routeEnd=actor.route.at(-1);r.returning=r.returning===true&&!r.inside&&!r.task&&!!routeEnd&&routeEnd.x===home.x&&routeEnd.y===home.y;
 if(r.inside)nav.stop(actor);
 function jobFor(id,at=r.at){if(!Number.isInteger(id)||id<0||id>=cells.length||!covered(id)||reserved(id))return null;
  const tile=s.tiles[id],crop=cropFor(id);
  if(r.harvestOn&&M.action(tile,at)==="harvest")return {id,op:"harvest",crop:tile.crop};
  if(r.waterOn&&M.action(tile,at)==="water")return {id,op:"water",crop:tile.crop};/* V0.43.2: also the 2nd watering (thirsty middle stage) */
  if(r.level>=2&&r.plantOn&&tile.phase==="tilled"&&crop>=0&&s.seeds[crop]>0)return {id,op:"plant",crop};
  return null}
 function eligible(j,at=r.at){const q=j&&jobFor(j.id,at);return !!q&&q.op===j.op&&q.crop===j.crop}
 function duration(j){return j.op==="harvest"?conf.harvestSeconds:j.op==="plant"?conf.plantSeconds:conf.waterSeconds}
 if(r.task&&!r.task.op){r.task.op="water";r.task.crop=s.tiles[r.task.id]?.crop}
 if(r.task&&(!eligible(r.task)||!["walk",r.task.op,...(r.task.op==="harvest"?["deliver"]:[])].includes(r.task.phase)||!Number.isFinite(r.task.elapsed)||r.task.elapsed<0||r.task.elapsed>duration(r.task))){r.task=null;nav.stop(actor)}
 // V0.48.0 harvest goes to the nearest warehouse (by road-point distance from the robot), remembered on the task.
 function nearestDepot(){const L=(conf.warehouses?.length?conf.warehouses:[conf.warehouse]).map(p=>nav.nearest(p.x,p.y)).filter(Boolean);let b=null,bd=Infinity;for(const p of L){const d=Math.hypot(p.x-actor.x,p.y-actor.y);if(d<bd){bd=d;b=p}}return b||depot}
 if(r.task?.phase==="deliver"){const end=actor.route.at(-1),dp=Number.isFinite(r.task.dx)?{x:r.task.dx,y:r.task.dy}:depot;if(!dp||((!end||end.x!==dp.x||end.y!==dp.y)&&(actor.x!==dp.x||actor.y!==dp.y))){r.task=null;nav.stop(actor)}}
 if(r.unlocked)s.agri=r;else delete s.agri;
 function stop(){r.task=null;r.returning=false;nav.stop(actor)}
 function activate(at,startEnabled=true){if(!ready()||r.unlocked)return false;r.unlocked=true;r.enabled=!!startEnabled;if(!startEnabled)r.mask=0;r.at=at;r.held=false;s.agri=r;return true}
 function enabled(v,at){if(!r.unlocked)return;advance(at);r.enabled=!!v;r.at=at;if(!v)stop()}
 function setMask(mask,at){if(!r.unlocked||!Number.isInteger(mask)||mask<0||mask>15)return;advance(at);r.mask=mask;if(r.scope){delete r.scope;delete r.managed;delete r.excluded;}if(r.task&&!eligible(r.task))stop()}
 function assign(k,at){if(Number.isInteger(k)&&k>=0&&k<4)setMask(r.mask^(1<<k),at)}
 function canUpgrade(){return r.unlocked&&r.level===1&&r.count>=conf.upgradeWaters}
 function upgrade(at){if(!canUpgrade())return false;advance(at);r.level=2;r.enabled=false;r.at=at;stop();return true}
 function canUpgradeHarvest(){return r.unlocked&&r.level===2&&r.sown>=conf.upgradeSows}
 function upgradeHarvest(at){if(!canUpgradeHarvest())return false;advance(at);r.level=3;r.harvestOn=true;r.at=at;stop();return true}
 function setPlan(k,crop,at){if(r.level<2||!Number.isInteger(k)||k<0||k>=4||!Number.isInteger(crop)||crop< -1||crop>=4)return false;advance(at);r.plan[k]=crop;if(r.cellPlan)for(const q of cells)if(Math.floor(q.id/4)===k)delete r.cellPlan[q.id];if(r.task&&!eligible(r.task))stop();return true}
 function hasPlan(){return cells.some(q=>covered(q.id)&&cropFor(q.id)>=0)}
 function distance(){let d=0,x=actor.x,y=actor.y;for(const p of actor.route){d+=Math.hypot(p.x-x,p.y-y);x=p.x;y=p.y}return d}
 function advance(at){
  if(!r.unlocked||at<r.at)return false;
  // V0.24.1: in the story the robot needs its workstation (and farmland) built first; time passes without work.
  const baseOk=!globalThis.MarsBaseHas||(globalThis.MarsBaseHas("robot")&&globalThis.MarsBaseHas("farmland"));
  // V0.40.1 story upgrade: the robot drives back into its workstation and stays inside until the upgrade finishes (then the park hook sends it back to its fields).
  if(r.upg&&baseOk&&!r.held){if(r.task)stop();let ch=false;if(!r.inside){const dt=Math.max(0,at-r.at)/1000;r.returning=false;
    if(Math.hypot(actor.x-home.x,actor.y-home.y)<.5){actor.x=home.x;actor.y=home.y;nav.stop(actor);r.inside=true}
    else{const end=actor.route.at(-1);if(!end||Math.hypot(end.x-home.x,end.y-home.y)>.5)nav.go(actor,home.x,home.y);if(distance()<=dt*conf.speed||!actor.route.length){actor.x=home.x;actor.y=home.y;nav.stop(actor);r.inside=true}else nav.step(actor,dt,conf.speed)}ch=true}
   r.at=at;return ch}
  if(!r.enabled||r.held||!baseOk){r.at=at;return false}
  let changed=false;
  let events=0;
  window.MarsOffline.run(r.at,at,(cursor,budget)=>{
   if(++events>240)return null; // bounded catch-up; avoid unlimited farming economy
   if(r.task&&!eligible(r.task,cursor)){stop();changed=true}
   if(!r.task){
    const candidates=cells.filter(q=>!globalThis.MarsPlotOn||globalThis.MarsPlotOn(Math.floor(q.id/4))).map(q=>jobFor(q.id,cursor)).filter(Boolean).sort((a,b)=>(a.op==="water"?0:a.op==="harvest"?1:2)-(b.op==="water"?0:b.op==="harvest"?1:2)||Math.hypot(cells[a.id].x-actor.x,cells[a.id].y-actor.y)-Math.hypot(cells[b.id].x-actor.x,cells[b.id].y-actor.y)||a.id-b.id);
    for(const j of candidates){const p=service(cells[j.id]);if(nav.go(actor,p.x,p.y)){r.task={...j,phase:"walk",elapsed:0};r.idleMs=0;r.returning=false;r.inside=false;changed=true;break}}
    if(!r.task){
     const wake=r.harvestOn?Math.min(Infinity,...cells.filter(q=>covered(q.id)&&!reserved(q.id)&&s.tiles[q.id].phase==="growing").map(q=>(M.readyAt?M.readyAt(s.tiles[q.id]):s.tiles[q.id].wateredAt+(M.growMs?M.growMs(s.tiles[q.id]):C.growthMs[s.tiles[q.id].crop]))-cursor).filter(ms=>ms>0)):Infinity;
     // V0.39.0 story: robots wait beside their own fields, or outside the workstation when they have none (never hide inside).
     const park=globalThis.MarsAgriPark?.(r);
     if(park){r.inside=false;r.returning=false;r.idleMs=0;const pt=nav.nearest(park.x,park.y)||park;
      if(Math.hypot(actor.x-pt.x,actor.y-pt.y)<.5){nav.stop(actor);return wake<=budget?wake:null}
      const end=actor.route.at(-1);if(!end||Math.hypot(end.x-pt.x,end.y-pt.y)>.5){if(!nav.go(actor,pt.x,pt.y)){nav.stop(actor);return wake<=budget?wake:null}changed=true}
      const ms=distance()/conf.speed*1000,used=Math.min(ms,budget,wake);nav.step(actor,used/1000,conf.speed);changed=true;
      if(used+1e-6<ms)return used+1e-6<budget?used:null;actor.x=pt.x;actor.y=pt.y;nav.stop(actor);return used}
     if(r.inside)return wake<=budget?wake:null;
     if(!r.returning){
      const remaining=Math.max(0,conf.idleReturnMs-r.idleMs),wait=Math.min(remaining,budget,wake);
      r.idleMs+=wait;
      if(wake<=remaining&&wake<=budget)return wake;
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
   const j=r.task,work=j.phase===j.op,ms=work?Math.max(0,(duration(j)-j.elapsed)*1000):distance()/conf.speed*1000,used=Math.min(ms,budget);
   if(work)j.elapsed+=used/1000;else nav.step(actor,used/1000,conf.speed);
   if(used+1e-6<ms)return null;
   if(j.phase==="walk"){j.phase=j.op;j.elapsed=0;actor.dir=cells[j.id].y>=actor.y?0:3;nav.stop(actor)}
   else if(j.phase==="harvest"){const d=nearestDepot();if(d&&nav.go(actor,d.x,d.y)){j.phase="deliver";j.elapsed=0;j.dx=d.x;j.dy=d.y}else stop()}
   else {if(eligible(j,cursor+used)&&M.apply(s,j.id,j.op,j.crop,cursor+used)){if(j.op==="water")r.count++;else if(j.op==="plant")r.sown++;else r.reaped++}r.idleMs=0;stop()}
   changed=true;return used;
  });
  r.at=at;return changed;
 }
 function pause(v,at){if(!r.unlocked)return;if(v&&!r.held)advance(at);r.held=!!v;r.at=at}
 return {r,actor,rehome,ready,activate,enabled,assign,setMask,advance,pause,canUpgrade,upgrade,canUpgradeHarvest,upgradeHarvest,setPlan,hasPlan,covered,cropFor,setScope,setCoverage,includeMissing,setCellPlan,setCapability};
};
