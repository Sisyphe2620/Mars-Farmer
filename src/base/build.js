/* V0.23.0 base construction + story progress. Pure state; rendering and input live in index.html. */
window.createMarsBaseBuild=function createMarsBaseBuild(C,storage,farmLegacyKey){
 const byKey=Object.fromEntries(C.catalog.map(i=>[i.key,i]));
 function fresh(mode){return {version:1,mode,introDone:mode!=="story",ore:mode==="story"?(C.startOre||0):0,coins:0,wins:0,built:{},pos:{},multi:{},paved:[],sites:[],chapters:[],seen:[],chv:2,startAt:Date.now(),announce:null}}
 function load(){
  try{const a=JSON.parse(storage.getItem(C.saveKey));if(a&&a.version===1){const s=fresh(a.mode==="story"?"story":"test");
   s.introDone=!!a.introDone||s.mode==="test";if(a.mineBox&&Number.isFinite(a.mineBox.n)&&Number.isFinite(a.mineBox.t))s.mineBox={n:Math.max(0,Math.floor(a.mineBox.n)),t:+a.mineBox.t};for(const k of ["ore","coins","wins"])s[k]=Math.max(0,Math.floor(a[k])||0);
   for(const k of Object.keys(a.built||{}))if(byKey[k])s.built[k]=true;
   const rectOk=r=>r&&[r.x,r.y,r.w,r.h].every(Number.isFinite)&&r.w>0&&r.h>0&&r.w<2000&&r.h<2000;
   s.paved=(Array.isArray(a.paved)?a.paved:[]).filter(rectOk).map(r=>({x:r.x,y:r.y,w:r.w,h:r.h}));
   const ptOk=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
   for(const [k,list] of Object.entries(a.multi||{}))if(byKey[k]?.multi&&Array.isArray(list))s.multi[k]=list.filter(ptOk).slice(0,byKey[k].maxLate?.max||byKey[k].max||Infinity).map(p=>({x:Math.round(p.x),y:Math.round(p.y)}));
   // V0.28.3: water became a multi item; an old single build keeps its spot.
   for(const k of Object.keys(s.built))if(byKey[k].multi&&byKey[k].place.length&&!s.multi[k]?.length){const p=a.pos?.[k];s.multi[k]=[Number.isFinite(p?.x)&&Number.isFinite(p?.y)?{x:Math.round(p.x),y:Math.round(p.y)}:{x:byKey[k].place[0][1],y:byKey[k].place[0][2]}]}
   for(const [k,p] of Object.entries(a.pos||{}))if((byKey[k]?.place.length||byKey[k]?.area)&&Number.isFinite(p?.x)&&Number.isFinite(p?.y))s.pos[k]={x:Math.round(p.x),y:Math.round(p.y)};
   s.sites=(Array.isArray(a.sites)?a.sites:[]).filter(q=>byKey[q?.key]&&(byKey[q.key].repeat||byKey[q.key].multi||!s.built[q.key])&&(Number.isFinite(q.finishAt)||Number.isFinite(q.dur))).map(q=>({key:q.key,dur:Number.isFinite(q.dur)?+q.dur:(+q.finishAt-(+q.startAt||+q.finishAt-(byKey[q.key].buildMs||20000))),startAt:Number.isFinite(q.finishAt)?(+q.startAt||q.finishAt-(byKey[q.key].buildMs||20000)):null,finishAt:Number.isFinite(q.finishAt)?+q.finishAt:null,...(byKey[q.key].repeat?{rects:(q.rects||[]).filter(rectOk)}:{}),...(byKey[q.key].multi&&ptOk(q.pos)?{pos:{x:q.pos.x,y:q.pos.y}}:{})})).filter(q=>!byKey[q.key].repeat||q.rects.length);
   s.chapters=(Array.isArray(a.chapters)?a.chapters:[]).filter(Number.isInteger);s.seen=(Array.isArray(a.seen)?a.seen:[]).filter(Number.isInteger);/* V0.35.0: chapter 3「自己种的饭」was inserted; older saves shift completed chapters ≥3 up by one */if(a.chv!==2){const up=n=>n>=3?n+1:n;s.chapters=s.chapters.map(up);s.seen=s.seen.map(up)}s.chv=2;if(Number.isInteger(a.wsLevel)&&a.wsLevel>=1&&a.wsLevel<=3)s.wsLevel=a.wsLevel;if(Array.isArray(a.diary))s.diary=a.diary.filter(q=>q&&typeof q.text==='string'&&Number.isFinite(q.at)).slice(-300);if(a.chv!==2&&s.diary)for(const d of s.diary)if(d.ch>=3)d.ch++;if(Number.isInteger(a.diaryMask))s.diaryMask=a.diaryMask;if(a.bought&&typeof a.bought==='object'){s.bought={};for(const [k,v] of Object.entries(a.bought))if(byKey[k]?.buy&&Number.isInteger(v)&&v>=0)s.bought[k]=Math.min(v,byKey[k].max+(byKey[k].maxPerStation||0)*Math.max(0,(s.multi.robot||[]).length-1))}if(a.orders&&Array.isArray(a.orders.offers))s.orders={offers:a.orders.offers.filter(q=>q&&Number.isInteger(q.id)&&Array.isArray(q.items)&&q.items.every(x=>Number.isInteger(x.crop)&&x.crop>=0&&x.crop<(C.orders.price.length)&&Number.isInteger(x.qty)&&x.qty>0)&&Number.isFinite(q.coins)),next:+a.orders.next||0,seq:a.orders.seq|0,shipped:a.orders.shipped|0};if(Number.isFinite(a.startAt))s.startAt=+a.startAt;/* V0.47.0 seed lab */if(a.lab&&typeof a.lab==="object"){const L=a.lab,ok3=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isInteger(n)&&n>=1&&n<=5);s.lab={known:(Array.isArray(L.known)?L.known:[]).filter(k=>C.lab?.crops?.[k]),tries:{},trial:L.trial&&C.lab?.crops?.[L.trial.crop]&&ok3(L.trial.set)&&Number.isFinite(L.trial.end)?{crop:L.trial.crop,set:L.trial.set.slice(),end:+L.trial.end}:null,last:L.last&&ok3(L.last.set)&&ok3(L.last.res?.map(x=>x+3))?{crop:L.last.crop,set:L.last.set.slice(),res:L.last.res.slice(),ok:!!L.last.ok}:null};for(const [k,v] of Object.entries(L.tries||{}))if(C.lab?.crops?.[k]&&Number.isInteger(v))s.lab.tries[k]=v}
   if(a.announce&&typeof a.announce.text==="string")s.announce={text:a.announce.text,at:+a.announce.at||0};if(a.wipe===true&&s.mode==="story")s.wipe=true;return s}}catch(_){}
  // No base save yet: an existing farm save is a pre-story player, so keep the full test layout.
  let legacy=false;try{legacy=!!storage.getItem(farmLegacyKey)}catch(_){}
  return fresh(legacy?"test":"story");
 }
 let s=load();
 if(s.mode==="story"&&s.wipe){const keys=[];try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&k.startsWith("mars")&&k!==C.saveKey&&k!==C.backupKey&&!k.startsWith("mars-slot-"))keys.push(k)}}catch(_){}for(const k of keys)try{storage.removeItem(k)}catch(_){}delete s.wipe}
 const save=()=>{try{storage.setItem(C.saveKey,JSON.stringify(s))}catch(_){}};save();
 const story=()=>s.mode==="story";
 const has=key=>!story()||!!byKey[key]?.start||!!s.built[key];
 const chapter=()=>{for(const ch of C.chapters)if(!s.chapters.includes(ch.n))return ch.n;return C.chapters.length+1};
 // Built roads: the start road plus every paved segment (test layout: all).
 function roads(){const out=(C.startRoads||[]).map(r=>({...r}));for(const i of C.catalog)if(i.roads&&has(i.key))out.push(...i.roads.map(r=>({...r})));out.push(...s.paved.map(r=>({...r})));return out}
 // Farmland (area items) can be moved too: pos = top-left of the first area rect.
 function areaOf(key,pos){const i=byKey[key];if(!i?.area)return [];
  if(i.multi){const a=i.area[0],one=p=>({x:p.x,y:p.y,w:a.w,h:a.h});if(pos)return [one(pos)];if(!story())return (i.testArea||i.area).map(r=>({...r}));return [...(s.multi[key]||[]),...s.sites.filter(q=>q.key===key&&q.pos).map(q=>q.pos)].map(one)}
  const p=pos||s.pos[key];if(!p)return i.area.map(r=>({...r}));const dx=p.x-i.area[0].x,dy=p.y-i.area[0].y;return i.area.map(r=>({...r,x:r.x+dx,y:r.y+dy}))}
 const roadCost=rects=>Math.max(1,Math.ceil(rects.reduce((n,r)=>n+Math.max(r.w,r.h),0)/(byKey.road?.orePer||8)));
 // V0.25: free placement. pos = chosen anchor of the first sprite; the rest keep their relative offsets.
 // Multi items (e.g. solar panels): one sprite per build, any number of them.
 function placeOf(key,pos){const i=byKey[key];if(!i?.place.length)return [];
  if(i.multi&&story()){const one=p=>[i.place[0][0],p.x,p.y,i.place[0][3]];if(pos)return [one(pos)];return [...(s.multi[key]||[]),...s.sites.filter(q=>q.key===key&&q.pos).map(q=>q.pos)].map(one)}
  const p=pos||s.pos[key];if(!p)return i.place.map(q=>[...q]);const dx=p.x-i.place[0][1],dy=p.y-i.place[0][2];return i.place.map(([id,x,y,l])=>[id,x+dx,y+dy,l])}
 function placed(){const out=[];for(const i of C.catalog)if(has(i.key)){const list=i.multi&&story()&&i.place.length?(s.multi[i.key]||[]).map(p=>[i.place[0][0],p.x,p.y,i.place[0][3]]):placeOf(i.key);for(const p of list)out.push([...p,i.key])}return out}
 // V0.28.2: Bob builds one site at a time; a site's clock starts only when Bob arrives (arrive()).
 function sites(now){return s.sites.map(q=>({key:q.key,pos:q.pos?{...q.pos}:null,place:q.pos&&byKey[q.key].multi?placeOf(q.key,q.pos):placeOf(q.key),rects:q.rects||null,waiting:q.startAt==null,progress:q.startAt==null?0:Math.max(0,Math.min(1,(now-q.startAt)/Math.max(1,q.finishAt-q.startAt))),left:q.startAt==null?q.dur:Math.max(0,q.finishAt-now)}))}
 function arrive(now){if(s.sites.some(q=>q.startAt!=null))return false;const q=s.sites[0];if(!q)return false;q.startAt=now;q.finishAt=now+q.dur;save();return true}
 // V0.35.0 power. Supply: base + solar/methane (built). Use: built buildings + construction sites (reserved). Only story mode counts.
 const P=C.power||{base:0,supply:{},use:{}};
 const nBuilt=k=>byKey[k]?.multi?(s.multi[k]||[]).length:(has(k)?1:0);
 function powerSupply(){return P.base+Object.entries(P.supply).reduce((a,[k,v])=>a+v*nBuilt(k),0)}
 function powerUse(){let u=0;for(const [k,v] of Object.entries(P.use))u+=v*(nBuilt(k)+s.sites.filter(q=>q.key===k).length);return u}
 const powerOk=k=>!story()||!(P.use[k])||powerUse()+P.use[k]<=powerSupply();
 // V0.28.3: farmland costs nothing but each plot needs water supply (waterPer plots per built water station).
 const count=k=>(s.multi[k]||[]).length+s.sites.filter(q=>q.key===k).length;
 const waterCap=()=>(s.multi.water||[]).length*(byKey.water?.waterPer||2);
 // V0.40.0: repeatable buildings get dearer — costTiers (farmland: first `per` free, then first,×2,×4… per block of `per`), costGrow (×grow per one already built or queued).
 function costOf(i){const c=i.cost||{};if(!story()||!i.multi)return c;const n=count(i.key);if(i.costTiers){const t=Math.floor(n/i.costTiers.per);return t<1?{}:{ore:i.costTiers.first*2**(t-1)}}if(i.costGrow){const f=i.costGrow**n,o={};for(const [k,v] of Object.entries(c))o[k]=Math.round(v*f);return o}return c}
 const buyMax=i=>i.max+(i.maxPerStation?i.maxPerStation*Math.max(0,nBuilt("robot")-1):0),buyCost=i=>i.costs[Math.min(i.costs.length-1,s.bought?.[i.key]|0)]||{};
 function status(i){
  if(i.needFlag&&!flags[i.needFlag]&&!has(i.key)&&!s.sites.some(q=>q.key===i.key)&&story()&&i.chapter<=chapter())return "gated";
  if(i.buy){if(!story()||i.chapter>chapter())return "locked";if(!has(i.needKey||"robot"))return "needs";const n=s.bought?.[i.key]|0;if(n>=buyMax(i))return "built";const c=buyCost(i);return (c.ore||0)>s.ore||(c.coins||0)>s.coins?"poor":"ok"}
  if(i.repeat){if(i.chapter>chapter())return "locked";return s.ore>=1?"ok":"poor"}
  if(i.multi&&story()){if(i.chapter>chapter())return "locked";if(maxOf(i)&&count(i.key)>=maxOf(i))return "built";if(i.needWater&&count(i.key)>=waterCap())return "water";if(!powerOk(i.key))return "power";const c=costOf(i);return (c.ore||0)>s.ore||(c.coins||0)>s.coins?"poor":"ok"}
  if(has(i.key))return "built";if(s.sites.some(q=>q.key===i.key))return "building";
  if(i.chapter>chapter())return "locked";if(i.needs&&!has(i.needs)&&story())return "needs";if(!powerOk(i.key))return "power";const c=i.cost||{};
  if((c.ore||0)>s.ore||(c.coins||0)>s.coins)return "poor";return "ok"}
 function view(){return C.catalog.filter(i=>!i.start&&!(i.preset&&story()&&!has(i.key))).map(i=>({key:i.key,name:i.name,desc:i.desc||"",cost:i.buy?buyCost(i):costOf(i),chapter:i.chapter,status:status(i),count:i.multi?(s.multi[i.key]||[]).length:i.buy?(s.bought?.[i.key]|0):0,power:P.use[i.key]||0,supply:P.supply[i.key]||0,needsName:i.needs?byKey[i.needs].name:(i.buy?byKey[i.needKey||"robot"]?.name||"":""),lockText:status(i)==="gated"?i.needText:status(i)==="locked"?"第"+i.chapter+"章「"+(C.chapters[i.chapter-1]?.name||"")+"」解锁":""}))}
 function start(key,now,pos){const i=byKey[key];if(!i||status(i)!=="ok")return false;
  if(i.repeat){const rects=(pos?.rects||[]).map(r=>({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.w),h:Math.round(r.h)})).filter(r=>r.w>0&&r.h>0);if(!rects.length)return false;const cost=roadCost(rects);if(cost>s.ore)return false;
   s.ore-=cost;const len=rects.reduce((n,r)=>n+Math.max(r.w,r.h),0);s.sites.push({key,dur:Math.max(4000,len*(i.msPer||120)),startAt:null,finishAt:null,rects});save();return true}
  if(i.multi&&story()){if(!pos)return false;const c=costOf(i);s.ore-=c.ore||0;s.coins-=c.coins||0;s.sites.push({key,dur:i.buildMs||20000,startAt:null,finishAt:null,pos:{x:Math.round(pos.x),y:Math.round(pos.y)}});save();return true}
  if(pos&&(i.place.length||i.area))s.pos[key]={x:Math.round(pos.x),y:Math.round(pos.y)};const c=i.cost||{};s.ore-=c.ore||0;s.coins-=c.coins||0;s.sites.push({key,dur:i.buildMs||20000,startAt:null,finishAt:null});save();return true}
 function evaluate(now,farm){let changed=false;for(const ch of C.chapters){if(s.chapters.includes(ch.n))continue;if(ch.n!==chapter())break;
   if(ch.need.every(has)&&Object.entries(ch.needCount||{}).every(([k,v])=>nBuilt(k)>=v)&&(farm?.harvested||0)>=(ch.harvest||0)){s.chapters.push(ch.n);s.announce={text:"第"+ch.n+"章「"+ch.name+"」完成。\n"+ch.done,at:now};addDiary("第"+ch.n+"章「"+ch.name+"」完成。"+ch.done,"chapter",now,ch.n);changed=true}else break}
  return changed}
 function tick(now,farm){if(!story())return [];const done=s.sites.filter(q=>q.finishAt!=null&&q.finishAt<=now);if(done.length){for(const q of done){if(q.rects)s.paved.push(...q.rects);else{if(q.pos&&byKey[q.key].multi){(s.multi[q.key]||=[]).push(q.pos);if(byKey[q.key].place.length&&!s.pos[q.key])s.pos[q.key]={...q.pos}}s.built[q.key]=true}}s.sites=s.sites.filter(q=>!(q.finishAt!=null&&q.finishAt<=now))}
  const ch=evaluate(now,farm);if(done.length||ch)save();return done.map(q=>q.key)}
 const cap=kind=>{const st=C.store||{};if(!has("warehouse"))return st.base?.[kind]??Infinity;return (st.warehouse?.[kind]??Infinity)+(st.warehouseExtra?.[kind]||0)*Math.max(0,nBuilt("warehouse")-1)};
 // V0.40.0 auto mining box (story): 1 ore per everyMs while the box has room, offline too; capacity = perCart × (1 + bought carts).
 const MA=C.mineAuto||{everyMs:300000,perCart:20};
 function mineBox(now=Date.now()){if(!story()||!has("mining")){s.mineBox={n:0,t:now};return {n:0,cap:0,carts:0}}const b=s.mineBox||(s.mineBox={n:0,t:now}),carts=1+(s.bought?.minecart|0),capN=MA.perCart*carts;
  if(b.n>=capN){b.n=capN;b.t=now}else{const k=Math.floor(Math.max(0,now-b.t)/MA.everyMs);if(k>0){b.n=Math.min(capN,b.n+k);b.t=b.n>=capN?now:b.t+k*MA.everyMs;save()}}return {n:b.n,cap:capN,carts,next:b.n>=capN?0:b.t+MA.everyMs-now}}
 function collectMine(now=Date.now()){const m=mineBox(now);if(!m.n)return 0;const add=Math.max(0,Math.min(m.n,cap("ore")-s.ore));if(!add)return 0;const full=m.n>=m.cap;s.ore+=add;s.mineBox.n-=add;if(full)s.mineBox.t=now;save();return add}
 // Ore beyond the storage cap is not collected.
 function miningWin(first){if(!story())return 0;const n=Math.max(0,Math.min(C.orePerWin+(first?C.oreFirstClear:0),cap("ore")-s.ore));s.ore+=n;s.wins++;save();return n}
 function step(farm){if(!story()||!s.introDone)return null;
  for(const k of ["mining","solar","water","farmland"])if(!has(k))return k;
  if(!farm?.opened)return "seeds";
  // V0.27: the farm guide wants the robot but the workstation is not built yet.
  if(farm.robotReady&&!has("robot"))return "robotStation";
  return null}
 function message(now,farm){if(!story()||!s.introDone)return null;
  if(s.announce&&now-s.announce.at<C.announceMs)return s.announce.text;
  const id=step(farm);if(!id)return null;const site=s.sites.find(q=>q.key===id);
  if(site)return site.startAt==null?"Bob 正在赶往「"+byKey[id].name+"」的工地，到了就开工。":"施工中："+byKey[id].name+"。进度条在工地上方。\n施工交给 Bob，你可以先去做别的事。";
  if(id==="robotStation"){const it=byKey.robot,c=it.cost?.ore||0,ch=chapter();
   if(ch<it.chapter){const miss=(C.chapters[ch-1]?.need||[]).filter(k=>!has(k)).map(k=>byKey[k].name);return "农业机器人已经准备好了，但它需要一座纳米机器人工作站。\n工作站属于第"+it.chapter+"章，先完成第"+ch+"章："+(miss.length?"还差 "+miss.join("、"):"把第一批作物收进库存")+"。"}
   const base="农业机器人已经准备好了，但它需要一个家。点击底部「建造」，建一座纳米机器人工作站（矿石 "+c+"）。";
   return s.ore<c?base+"\n矿石还差 "+(c-s.ore)+" 块——"+(has("mining")?"点击采掘站进入矿石拓荒，派纳米挖矿机器人去挖。":"先建一座采掘站。"):base}
  if(id==="farmland"&&byKey.farmland.needWater&&waterCap()<=count("farmland"))return "水资源提取站还没完工，农田需要它供水。等 Bob 建好水站再开垦。";
  const msg=C.steps.find(q=>q.id===id)?.msg||null;
  if(msg&&id!=="seeds"){const c=byKey[id].cost?.ore||0;if(s.ore<c)return msg+"\n（需要矿石 "+c+"，当前 "+s.ore+"。"+(has("mining")?"点击采掘站进入矿石拓荒补充。":"")+"）"}
  return msg}
 // V0.33.0 diary: story events (buildings, chapters, first harvests, shipments) with their Mars day.
 function addDiary(text,kind,now,ch){if(!story())return;s.diary||=[];s.diary.push({at:now,sol:sol(now),text,kind,...(ch?{ch}:{})});if(s.diary.length>300)s.diary.splice(0,s.diary.length-300);save()}
 // V0.34.0 gates set by the farm (e.g. the robot workstation opens after the harvest milestone).
 const flags={};function setFlag(k,v){flags[k]=!!v}
 // V0.36.0 workstation level + robot upgrade pricing.
 const ST=C.station||{levels:{},robotUp:{}};const stationLevel=()=>s.wsLevel|0||1;
 function stationNext(){const n=stationLevel()+1,l=ST.levels[n];if(!l)return null;return {level:n,cost:{ore:l.ore||0,coins:l.coins||0},chapter:l.chapter,ok:has("robot")&&chapter()>=l.chapter&&s.ore>=(l.ore||0)&&s.coins>=(l.coins||0)}}
 function upgradeStation(){const n=stationNext();if(!n?.ok)return false;s.ore-=n.cost.ore;s.coins-=n.cost.coins;s.wsLevel=n.level;save();return true}
 function robotUpInfo(to){const u=ST.robotUp[to];if(!u)return null;const need=stationLevel()<to;return {to,ms:u.ms,cost:{ore:u.ore||0,coins:u.coins||0},needStation:need,ok:!need&&s.ore>=(u.ore||0)&&s.coins>=(u.coins||0)}}
 function payRobotUp(to){const q=robotUpInfo(to);if(!q?.ok)return null;s.ore-=q.cost.ore;s.coins-=q.cost.coins;save();return q}
 function setStationLevel(n){if(n>stationLevel()){s.wsLevel=n;save()}}
 // V0.32.0 purchases (extra agri robots): pay the n-th price, no construction site.
 function buy(key){const i=byKey[key];if(!i?.buy||status(i)!=="ok")return false;s.bought||={};const n=s.bought[key]|0,c=buyCost(i);s.ore-=c.ore||0;s.coins-=c.coins||0;s.bought[key]=n+1;save();return true}
 // V0.32.0: some caps rise in a later chapter (water 2→4, farmland 4→8).
 function maxOf(i){return i.maxLate&&chapter()>=i.maxLate.chapter?i.maxLate.max:i.max}
 // V0.31.0 Earth supply orders. Offers are generated from the crops the player has harvested (mask bits); shipping takes produce and pays coins.
 const O=C.orders;const ordersOn=()=>!!O&&story()&&chapter()>=O.unlockChapter;
 const orderLevel=()=>has("trade")&&has("padRepair")?1:0;
 function rng(n){const v=Math.sin(n*12.9898+78.233)*43758.5453;return v-Math.floor(v)}
 const BOX=6,box6=q=>Math.max(BOX,Math.round(q/BOX)*BOX);
 function genOrder(mask){const o=s.orders,lv=orderLevel(),crops=O.price.map((_,k)=>k).filter(k=>mask&(1<<k));if(!crops.length)crops.push(0);o.seq++;const r=k=>rng(o.seq*7+k);
  /* V0.47.0: from the lab chapter on, some orders ask for a lab crop (an unresearched one first) */const L=C.lab,labCrops=L?Object.keys(L.crops).map(Number):[],fresh=labCrops.filter(k=>!labKnown(k)),wantNew=L&&chapter()>=L.orderChapter&&has("lab")&&labCrops.length&&!o.offers.some(q=>q.items.some(x=>!labKnown(x.crop)&&labCrops.includes(x.crop)))&&r(11)<L.newCropChance;
  if(wantNew){const pool=fresh.length?fresh:labCrops,crop=pool[Math.floor(r(12)*pool.length)],qty=box6(L.orderQty[0]+(L.orderQty[1]-L.orderQty[0])*r(13)),items=[{crop,qty}];return {id:o.seq,items,coins:Math.round(qty*O.price[crop]*(has("trade")?O.tradeBonus:1)),seeds:{crop,n:O.seedBonus}}}
  const pick=[crops[Math.floor(r(1)*crops.length)]];if(crops.length>1&&r(2)>.5){const rest=crops.filter(k=>k!==pick[0]);pick.push(rest[Math.floor(r(3)*rest.length)])}
  const [lo,hi]=O.qty[lv],items=pick.map((crop,i)=>({crop,qty:box6((lo+(hi-lo)*r(4+i))/(pick.length>1?1.6:1))}));/* V0.45.0: whole boxes of 6 */
  const coins=Math.round(items.reduce((a,q)=>a+q.qty*O.price[q.crop],0)*(has("trade")?O.tradeBonus:1)),seed=crops[Math.floor(r(9)*crops.length)];
  return {id:o.seq,items,coins,seeds:{crop:seed,n:O.seedBonus}}}
 function orderTick(now,mask){if(!ordersOn())return false;s.orders||={offers:[],next:0,seq:0,shipped:0};const o=s.orders,lv=orderLevel();let changed=false;
  for(const q of o.offers)if(q.items.some(x=>x.qty%BOX)){const before=q.items.reduce((a,x)=>a+x.qty,0);for(const x of q.items)x.qty=box6(x.qty);q.coins=Math.round(q.coins*q.items.reduce((a,x)=>a+x.qty,0)/Math.max(1,before));changed=true}/* V0.45.0: old offers rounded to whole boxes */
  while(o.offers.length<O.maxOffers[lv]&&now>=o.next){o.offers.push(genOrder(mask|0));o.next=o.offers.length<O.maxOffers[lv]?now:now+O.cooldownMs[lv];changed=true}
  if(changed)save();return changed}
 function ship(id,now,take){const o=s.orders;if(!o)return null;const i=o.offers.findIndex(q=>q.id===id);if(i<0)return null;const q=o.offers[i];if(!take(q.items))return null;
  o.offers.splice(i,1);o.shipped++;s.coins+=q.coins;o.next=Math.max(o.next,now+O.cooldownMs[orderLevel()]);s.launchAt=now;save();return q}
 // V0.45.0 packing result: a won game ships the whole order (coins + seeds); a lost one trades only the packed boxes (coins pro rata, no seeds). `items` = units actually boxed.
 // V0.47.0 seed lab incubator: pick a lab crop, set temperature / light / water (1–5), wait trialMs; each setting comes back low / right / high. Success unlocks the crop.
 const LC=()=>C.lab||{crops:{}};
 function labState(){return s.lab||(s.lab={known:[],tries:{},trial:null,last:null})}
 function labKnown(k){return !!s.lab?.known?.includes(k)}
 function labStart(crop,set,now){const L=LC(),l=labState();if(!has("lab")||!L.crops[crop]||labKnown(crop)||l.trial)return {ok:false,why:"busy"};if(!(Array.isArray(set)&&set.length===3&&set.every(n=>Number.isInteger(n)&&n>=1&&n<=5)))return {ok:false};if(s.coins<L.trialCoins)return {ok:false,why:"coins"};s.coins-=L.trialCoins;l.trial={crop,set:set.slice(),end:now+L.trialMs};save();return {ok:true}}
 function labCheck(now){const l=s.lab;if(!l?.trial||now<l.trial.end)return null;const t=l.trial,want=LC().crops[t.crop].best,res=t.set.map((v,i)=>Math.sign(v-want[i])),ok=res.every(x=>x===0);l.trial=null;l.tries[t.crop]=(l.tries[t.crop]|0)+1;l.last={crop:t.crop,set:t.set,res,ok};if(ok&&!l.known.includes(t.crop))l.known.push(t.crop);save();return {...l.last,seeds:ok?LC().firstSeeds:0}}
 // V0.48.0 demolish: removes the latest copy, refunds C.demolish.refund of what that copy cost. ctx (from index): plotEmpty(k), produce (stored crops), robots (agri robots).
 function demolishInfo(key,ctx={}){const i=byKey[key],D=C.demolish||{};if(!story()||!i||!(D.keys||[]).includes(key)||!has(key)||s.sites.some(q=>q.key===key))return {ok:false,why:"不能拆除"};
  const n=nBuilt(key),cur=C.chapters.find(ch=>ch.n===chapter());if(cur&&!s.chapters.includes(cur.n)&&(cur.need||[]).includes(key)&&n-1<((cur.needCount||{})[key]||1))return {ok:false,why:"本章任务需要它"};
  const after=k=>k===key?n-1:nBuilt(k),why=t=>({ok:false,why:t});
  if((key==="water"||key==="warehouse"||key==="robot")&&n<=1)return why("至少要留一座");
  if(key==="water"&&(s.multi.farmland||[]).length>(n-1)*(i.waterPer||2))return why("剩下的水站不够灌溉农田");
  if(key==="farmland"&&ctx.plotEmpty&&!ctx.plotEmpty(n-1))return why("这块田里还有作物");
  if(key==="warehouse"){const st=C.store||{},capA=kd=>(st.warehouse?.[kd]??Infinity)+(st.warehouseExtra?.[kd]||0)*Math.max(0,n-2);if(s.ore>capA("ore")||(ctx.produce||0)>capA("produce"))return why("拆了放不下现有库存")}
  if(key==="robot"){const pi=byKey.robotPlus;if(pi&&(s.bought?.robotPlus|0)>pi.max+(pi.maxPerStation||0)*Math.max(0,n-2))return why("机器人太多，工作站不够")}
  if(Object.values(byKey).some(j=>j.needs===key&&has(j.key)))return why("有建筑依赖它");if(key==="mining"&&(s.bought?.minecart|0)>0)return why("矿车还在用它");if(key==="lab"&&s.lab?.trial)return why("培育箱正在使用");
  if((P.supply[key]||0)>0&&powerSupply()-P.supply[key]<powerUse())return why("拆了会断电");
  let cost;if(i.multi){const L=s.multi[key];const last=L.pop();cost=costOf(i);L.push(last)}else cost=i.cost||{};
  const r=D.refund??.5,refund={ore:Math.floor((cost.ore||0)*r),coins:Math.floor((cost.coins||0)*r)};return {ok:true,refund}}
 function demolish(key,ctx){const q=demolishInfo(key,ctx);if(!q.ok)return q;const i=byKey[key];if(i.multi){const L=s.multi[key];L.pop();if(!L.length){delete s.multi[key];delete s.pos[key]}else if(i.place.length)s.pos[key]={...L[0]}}else delete s.pos[key];
  if(!i.multi||!(s.multi[key]||[]).length)delete s.built[key];s.ore=Math.min(cap("ore"),s.ore+q.refund.ore);s.coins+=q.refund.coins;addDiary("拆除了一座"+i.name+"，回收"+[q.refund.ore?q.refund.ore+" 矿石":"",q.refund.coins?q.refund.coins+" 银河币":""].filter(Boolean).join("、")+"。","build",Date.now());save();return q}
 function labBuy(crop){const L=LC();if(!labKnown(crop)||s.coins<L.seedPack.coins)return false;s.coins-=L.seedPack.coins;save();return L.seedPack.n}
 function shipPacked(id,now,items,take){const o=s.orders;if(!o)return null;const i=o.offers.findIndex(q=>q.id===id);if(i<0)return null;const q=o.offers[i],got={};for(const x of items)got[x.crop]=(got[x.crop]||0)+x.qty;
  // V0.45.1: order crops count toward the order (pro rata if short); every extra box is sold at the plain Earth price.
  let need=0,inOrder=0,extra=0;for(const x of q.items){need+=x.qty;const u=Math.min(x.qty,got[x.crop]||0);inOrder+=u;got[x.crop]=(got[x.crop]||0)-u}for(const [c,n] of Object.entries(got))if(n>0)extra+=n*(O.price[c]||1);
  const won=inOrder>=need,total=items.reduce((a,x)=>a+x.qty,0);if(total&&!take(items))return null;o.offers.splice(i,1);if(total)o.shipped++;const coins=(won?q.coins:Math.round(q.coins*inOrder/Math.max(1,need)))+Math.round(extra);s.coins+=coins;o.next=Math.max(o.next,now+O.cooldownMs[orderLevel()]);if(total)s.launchAt=now;save();return {...q,items,coins,won,extra:Math.round(extra),seeds:won?q.seeds:null}}
 const addCoins=n=>{s.coins=Math.max(0,s.coins+(n|0));save()},setCoins=n=>{s.coins=Math.max(0,n|0);save()};
 // V0.30.0 goal card: the current chapter's next missing building (or its harvest requirement), with chapter progress.
 function goal(farm){if(!story()||!s.introDone)return null;const ch=chapter(),def=C.chapters[ch-1];if(!def)return null;
  const cnt=Object.entries(def.needCount||{}),cntMiss=cnt.filter(([k,v])=>nBuilt(k)<v),miss=def.need.filter(k=>!has(k)),total=def.need.length+cnt.length+(def.harvest?1:0),harvestDone=!def.harvest||(farm?.harvested|0)>=def.harvest,done=def.need.length-miss.length+cnt.length-cntMiss.length+(def.harvest&&harvestDone?1:0);
  const open=miss.filter(k=>!(byKey[k].needFlag&&!flags[byKey[k].needFlag])),k=open.find(k=>!s.sites.some(q=>q.key===k))||open[0];if(!k&&miss.length){const it=byKey[miss[0]];return {ch,chapter:def.name,key:"gate",building:false,text:"完成收获里程碑，解锁"+it.name.replace("纳米","")+"",cost:{},done,total}}
  if(k){const it=byKey[k],building=s.sites.some(q=>q.key===k);return {ch,chapter:def.name,key:k,building,text:(building?"等待建成「":"建造「")+it.name+"」",cost:{...costOf(it)},done,total}}
  if(cntMiss.length){const [k,v]=cntMiss[0],it=byKey[k],building=s.sites.some(q=>q.key===k);return {ch,chapter:def.name,key:k,building:false,text:(k==="farmland"?"开垦农田":"建造「"+it.name+"」")+" "+nBuilt(k)+"/"+v,cost:{...costOf(it)},done,total}}
  if(!harvestDone)return {ch,chapter:def.name,key:"harvest",text:def.harvest>1?"累计收获作物 "+(farm?.harvested|0)+"/"+def.harvest+" 格":"把第一批作物收进库存",cost:{},done,total};
  return null}
 // V0.29.0: chapter-end cutscenes play once per completed chapter (story mode only).
 const pendingCutscene=list=>story()?(s.chapters.find(n=>list.includes(n)&&!s.seen.includes(n))??null):null;
 function markSeen(n){if(!s.seen.includes(n)){s.seen.push(n);save()}}
 const sol=now=>Math.max(1,Math.floor((now-s.startAt)/86400000)+1);
 function finishIntro(){s.introDone=true;save()}
 // Starting the story backs up every Mars save so the full test layout can be restored later.
 function newStory(o){const keys=[];try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&k.startsWith("mars")&&k!==C.backupKey&&!k.startsWith("mars-slot-"))keys.push(k)}}catch(_){}
  const backup={};for(const k of keys)backup[k]=storage.getItem(k);
  try{if(!o?.noBackup&&(!story()||!storage.getItem(C.backupKey)))storage.setItem(C.backupKey,JSON.stringify(backup))}catch(_){}
  for(const k of keys)try{storage.removeItem(k)}catch(_){}
  s=fresh("story");s.wipe=true;save()}
 function restoreTest(){let backup=null;try{backup=JSON.parse(storage.getItem(C.backupKey))}catch(_){}
  const keys=[];try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&k.startsWith("mars")&&k!==C.backupKey&&!k.startsWith("mars-slot-"))keys.push(k)}}catch(_){}
  if(backup){for(const k of keys)try{storage.removeItem(k)}catch(_){}for(const [k,v] of Object.entries(backup))try{storage.setItem(k,v)}catch(_){}}
  s=load();if(s.mode!=="test"){s=fresh("test");}save()}
 return {get state(){return s},demolishInfo,demolish,labState,labKnown,labStart,labCheck,labBuy,shipPacked,addCoins,setCoins,costOf,mineBox,collectMine,stationLevel,stationNext,upgradeStation,robotUpInfo,payRobotUp,setStationLevel,waterCap,goal,count,powerSupply,powerUse,buy,maxOf,addDiary,setFlag,ordersOn,orderTick,ship,orderLevel,story,has,roads,cap,placeOf,areaOf,roadCost,arrive,chapter,placed,sites,view,start,tick,miningWin,step,message,finishIntro,pendingCutscene,markSeen,sol,newStory,restoreTest,item:k=>byKey[k],save};
};
