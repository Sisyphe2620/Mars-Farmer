/* Run node tests/offline-v155.js: deterministic wall clock, actual road paths, reload. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const html=read("index.html"),w={};let clock=1700000000000,checks=0;
const check=(v,m)=>{assert.ok(v,m);checks++};
class El{constructor(){this.children=[];this.style={};this.dataset={};this.attributes={};this.hidden=false;this.value="0";this.classList={toggle(){}};this.textContent="";this.disabled=false}append(...a){this.children.push(...a)}get firstChild(){return this.children[0]}setAttribute(k,v){this.attributes[k]=v}addEventListener(){}getBoundingClientRect(){return {left:0,top:0,width:364,height:556}}}
const extract=name=>JSON.parse(html.match(new RegExp("const "+name+"=(\\[[^\\n]+\\]);"))[1].replace(/([a-z]+):/g,'"$1":'));
const roads=extract("roads"),plots=extract("plots"),saved={};
const storage={getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},key="mars-farm-v014";
for(const p of ["data/farm-v14.js","src/farm/model.js","src/farm/road-nav.js","src/base/terminal.js","src/base/offline.js","src/farm/agri-robot.js"])new Function("window",read(p))(w);w.MarsFarmConfig.twoWaterings=false;/* V0.43: legacy one-watering flow; two waterings in tests/water-v430.js */
w.MarsFarmConfig.growthMs=[12000,16000,20000,24000];w.MarsFarmConfig.tutorialGrowthMs=0; // V0.30.0: logic tests keep the V0.14 timing fixture
const C=w.MarsFarmConfig,M=w.MarsFarmModel;
function boot(){
 const els={},doc={getElementById:id=>els[id]??(els[id]=new El()),createElement:()=>new El(),querySelector:()=>null,hidden:false};
 new Function("window","document","localStorage","Date",read("src/farm/ui.js"))(w,doc,storage,{now:()=>clock});
 const nav=w.createMarsRoadNav(roads,240,368),player={x:125,y:180,tx:125,ty:180,dir:0},$=id=>doc.getElementById(id);
 const ui=w.createMarsFarmUI({cv:new El(),c:{fillRect(){}},plots,player,draw(){},pixelRect(){},movingShadow(){},W:240,H:368,roadNav:nav},C,M);
 return {ui,player,nav,doc,$,tap:(x,y)=>{const r=ui.pointerUp({stopImmediatePropagation(){}},x,y),pop=doc.getElementById("base-stage").children.find(e=>e.id==="farm-cell-pop"),act=pop&&pop.children.find(e=>e.id==="farm-cell-act");if(pop&&!pop.hidden&&act&&!act.hidden&&!act.disabled)act.onclick();return r},tick(dt=.05){clock+=dt*1000;if(!ui.hasWork())nav.step(player,dt);ui.tick(dt,false)}};
}
const state=()=>JSON.parse(saved[key]);
function select(b,ids){b.$("farm-batch").onclick();b.$("farm-quick").onclick();for(const i of ids)b.$("farm-quick-grid").children[i].onclick();b.$("farm-confirm").onclick()}

// Run the real foreground clock, including repeated warehouse trips.
let s=M.fresh();s.opened=true;s.guide=false;s.tiles.forEach((q,i)=>{if(i<8)Object.assign(q,{phase:"growing",crop:0,wateredAt:clock-60000})});
saved[key]=JSON.stringify(s);let b=boot();select(b,[0,1,2,3]);check(state().work.queue.length===4,"four mature queued");for(let i=0;i<6000&&b.ui.hasWork();i++)b.tick();
check(!b.ui.hasWork()&&state().stock[0]===8&&state().harvested===4,"four foreground warehouse round trips");
check(!state().work&&b.player.x===191&&b.player.y===335,"queue cleared only after final delivery");
s=M.fresh();s.opened=true;s.guide=false;s.harvested=8;s.harvestMask=1;s.batchDone=true;
s.tiles[0]={phase:"dry",crop:0,wateredAt:0};s.tiles[4]={phase:"dry",crop:1,wateredAt:0};saved[key]=JSON.stringify(s);b=boot();
check(!b.ui.robotActor(),"not auto unlocked");
check(!b.$("farm-robot").hidden&&!b.$("sophie-screen").hidden&&state().robotGuide==="open","first unlock reopens collapsed Sophie");b.$("farm-hint").onclick();check(b.$("farm-hint").textContent.includes("机器人"),"intro");
b.$("farm-robot").onclick();check(!b.$("farm-robot-panel").hidden&&!b.$("sophie-terminal").hidden&&state().robotGuide==="activate","robot panel and Sophie coexist");
b.$("farm-robot-activate").onclick();check(!state().agri.enabled&&b.ui.robotActor()&&state().robotGuide==="assign","activate before dispatch");check(!b.$("farm-robot-confirm").hidden&&b.$("farm-robot-switch").hidden,"assignment confirmation");
clock+=60000;b=boot();check(state().agri.count===0&&state().tiles[0].phase==="dry"&&state().robotGuide==="assign"&&!b.$("sophie-screen").hidden,"assignment survives reload no premature irrigation");
b.$("farm-robot").onclick();check(state().agri.mask===0&&b.$("farm-robot-count").textContent.includes("0 / 4"),"first assignment explicitly empty");check(b.$("farm-robot-confirm").disabled,"zero assignments cannot confirm");b.$("farm-robot-confirm").onclick();check(state().robotGuide==="assign","empty confirm ignored");
b.$("farm-robot-plots").children[0].onclick();b.$("farm-robot-confirm").onclick();check(state().agri.enabled&&state().robotGuide==="practice"&&b.$("farm-robot-panel").hidden,"confirm starts robot and closes panel");check(!b.$("sophie-screen").hidden,"practice guide open");
clock+=60000;b=boot();
check(state().tiles[0].phase==="growing"&&state().tiles[4].phase==="dry","assigned plots only offline");check(state().agri.count===1&&state().tiles[0].wateredAt<clock,"historical irrigation");check(state().robotGuide==="done"&&!b.$("sophie-screen").hidden,"completion after real water");b.$("farm-hint").onclick();check(b.$("farm-hint").textContent.includes("第一次自动浇水完成"),"completion message");b=boot();check(state().agri.count===1&&b.$("sophie-screen").hidden,"no duplicate water or repeat tutorial");
b.$("farm-robot").onclick();b.$("farm-robot-plots").children[1].onclick();b.$("farm-robot-switch").onclick();b.$("farm-robot-close").onclick();clock+=60000;b=boot();check(state().tiles[4].phase==="dry","switch off persists");
b.$("farm-robot").onclick();b.$("farm-robot-switch").onclick();b.$("farm-robot-close").onclick();b.tap(75,185);for(let i=0;i<1500&&b.ui.hasWork();i++)b.tick();check(state().tiles[4].phase==="growing"&&state().agri.count===1,"manual priority no double water");
check(state().stock.every(n=>n===0),"irrigation no stock credit");check(state().tiles[1].phase==="tilled","no unapproved planting");
// Fresh unlock on an actual manual batch completion, not just on load.
s=M.fresh();s.opened=true;s.guide=false;s.harvested=6;s.harvestMask=1;s.tiles[0]={phase:"growing",crop:0,wateredAt:clock-60000};s.tiles[1]={phase:"growing",crop:0,wateredAt:clock-60000};saved[key]=JSON.stringify(s);b=boot();
check(b.$("farm-robot").hidden&&b.$("sophie-screen").hidden,"locked button absent");
select(b,[0,1]);for(let i=0;i<6000&&b.ui.hasWork();i++)b.tick();check(state().harvested===8&&state().harvestMask===1&&state().training.every(n=>n===0)&&state().robotGuide==="open"&&!b.$("farm-robot").hidden&&!b.$("sophie-screen").hidden,"actual unlock automatically expands with one crop and no training");
b.$("farm-guide").onclick();b.tick(.3);check(b.$("sophie-screen").hidden,"manual collapse respected during same step");b.$("farm-robot").onclick();check(!b.$("sophie-screen").hidden,"next step reopens");
b.$("farm-robot-activate").onclick();b.$("farm-robot-all").onclick();check(state().agri.mask===15&&!b.$("farm-robot-confirm").disabled,"select all shortcut can start");b.$("farm-robot-confirm").onclick();b.$("farm-hint").onclick();check(b.$("farm-hint").textContent.includes("播下"),"no dry crop prompts sowing");b.tap(28,185);for(let i=0;i<1500&&b.ui.hasWork();i++)b.tick();check(state().robotGuide==="practice"&&state().tiles[0].phase==="dry","plant does not finish tutorial");for(let i=0;i<1500&&state().robotGuide!=="done";i++)b.tick();check(state().robotGuide==="done"&&state().agri.count===1,"actual foreground irrigation completes");
// Boundary and old-save behavior.
s=M.fresh();s.opened=true;s.harvested=7;s.batchDone=true;check(!M.robotReady(s),"seven not enough");s.harvested=8;s.batchDone=false;check(!M.robotReady(s),"batch required");s.batchDone=true;check(M.robotReady(s),"eight and batch sufficient");
s.harvested=8;s.guide=false;saved[key]=JSON.stringify(s);b=boot();check(state().robotGuide==="open"&&!b.$("farm-robot").hidden&&!b.$("sophie-screen").hidden,"existing qualified save unlocks on reload");
b.$("farm-robot").onclick();b.$("farm-robot-activate").onclick();s=state();s.harvested=4;saved[key]=JSON.stringify(s);b=boot();check(b.ui.robotActor()&&state().agri.unlocked,"previously activated robot preserved below new threshold");
// Exact user scenario: select all four individually, then start and water all four regions.
s=M.fresh();s.opened=true;s.harvested=8;s.batchDone=true;s.guide=false;for(const id of [0,4,8,12])s.tiles[id]={phase:"dry",crop:0,wateredAt:0};saved[key]=JSON.stringify(s);b=boot();
b.$("farm-robot").onclick();b.$("farm-robot-activate").onclick();
check(b.$("farm-robot-confirm").disabled,"empty initial selection");
for(const k of [0,1,2,3]){b.$("farm-robot-plots").children[k].onclick();check(!b.$("farm-robot-confirm").disabled,"selection "+(k+1)+" enables start");check(b.$("farm-robot-count").textContent.includes((k+1)+" / 4"),"visible selection count")}
check(state().agri.mask===15&&b.$("farm-robot-plots").children.every(p=>p.attributes["aria-pressed"]==="true"),"four individually selected");
b.$("farm-robot-all").onclick();check(state().agri.mask===0&&b.$("farm-robot-confirm").disabled,"clear all");
b.$("farm-robot-all").onclick();check(state().agri.mask===15&&!b.$("farm-robot-confirm").disabled,"all selected again");
b.$("farm-robot-confirm").onclick();check(state().agri.enabled&&state().robotGuide==="practice","all four start");
clock+=120000;b=boot();check(state().agri.count===4&&[0,4,8,12].every(id=>state().tiles[id].phase==="growing"),"all four regions actually irrigated");
check(html.indexOf('class="farm-robot-footer"')<html.indexOf('id="farm-robot-confirm"')&&read("src/farm/crt-v141.css").includes(".farm-robot-footer{flex:none"),"start in non-scrolling footer");
// Lv.2 upgrade from an existing Lv.1 save; actual automatic planting, watering and seed conservation.
s=state();s.agri.count=7;s.robotGuide="done";s.guide=false;s.agri.enabled=false;s.tiles.forEach((q,i)=>{Object.assign(q,{phase:i<12?"tilled":"raw",crop:null,wateredAt:0})});s.seeds=[2,4,0,6];saved[key]=JSON.stringify(s);b=boot();
b.$("farm-robot").onclick();check(b.$("farm-robot-upgrade").disabled&&b.$("farm-robot-upgrade").hidden,"upgrade locked at seven");
s=state();s.agri.count=8;saved[key]=JSON.stringify(s);b=boot();check(state().robot2Guide==="upgrade"&&!b.$("sophie-screen").hidden,"Lv2 unlock opens Sophie");
b.$("farm-robot").onclick();check(!b.$("farm-robot-upgrade").disabled&&!b.$("farm-robot-upgrade").hidden,"upgrade enabled at eight");check(html.indexOf('id="farm-robot-upgrade"')>html.indexOf('class="farm-robot-footer"'),"upgrade in fixed footer");b.$("farm-robot-upgrade").onclick();check(state().agri.level===2&&!state().agri.enabled&&state().robot2Guide==="plan","upgrade preserves count and awaits plan");
check(b.$("farm-robot-confirm").disabled,"no planting plan blocks start");
const plan=k=>b.$("farm-robot-plan-rows").children[k].children[1];for(const [k,crop] of [[0,0],[1,1],[2,2],[3,3]]){plan(k).value=String(crop);plan(k).onchange()}
check(state().agri.plan.join()==="0,1,2,3"&&!b.$("farm-robot-confirm").disabled,"four independent plans");
clock+=60000;b=boot();check(state().agri.sown===0&&state().agri.level===2&&state().robot2Guide==="plan","reload before confirmation no sowing");
b.$("farm-robot").onclick();b.$("farm-robot-confirm").onclick();check(state().agri.enabled&&state().robot2Guide==="practice","confirm plan starts");
clock+=120000;b=boot();s=state();check(s.agri.sown===6&&s.agri.count===14&&s.seeds.slice(0,4).join()==="0,0,0,6","six sowings and six irrigations exactly once");
check(s.tiles.slice(0,4).filter(q=>q.crop===0&&q.phase==="growing").length===2&&s.tiles.slice(4,8).every(q=>q.crop===1&&q.phase==="growing"),"planned crops correct");
check(s.tiles.slice(8,12).every(q=>q.phase==="tilled")&&s.tiles.slice(12).every(q=>q.phase==="raw"),"shortage and raw ground untouched");
check(s.robot2Guide==="done"&&s.stock.every(n=>n===0),"real sowing completes lesson, no auto harvest");
b=boot();check(state().agri.sown===6,"reload no duplicate production");
b.$("farm-robot").onclick();b.$("farm-robot-switch").onclick();b.$("farm-robot-close").onclick();check(!state().agri.enabled,"pause Lv2");clock+=120000;b=boot();check(state().agri.sown===6,"pause persisted");
b.$("farm-robot").onclick();b.$("farm-robot-switch").onclick();b.$("farm-robot-close").onclick();
const harvestedId=s.tiles.findIndex(q=>q.crop===0&&q.phase==="growing"),x=28+(harvestedId%2)*18,y=185+Math.floor(harvestedId/2)*11;
b.tap(x,y);for(let i=0;i<6000&&b.ui.hasWork();i++)b.tick();check(state().harvested===9&&state().stock[0]===2,"manual harvest actual warehouse delivery");
clock+=120000;b=boot();s=state();check(s.agri.sown===7&&s.seeds[0]===0&&s.tiles.slice(0,4).filter(q=>q.crop===0&&q.phase==="growing").length===2,"returned seed replanted in correct region");
// Real road path, 30-second idle boundary, indoor rendering, wake and offline replay.
s=M.fresh();s.opened=true;s.harvested=8;s.batchDone=true;s.guide=false;s.robotGuide="done";
s.agri={unlocked:true,enabled:true,mask:1,at:clock,held:false,count:1,level:1,actor:{x:28,y:173,tx:28,ty:173,dir:0,route:[],walk:false},task:null};
saved[key]=JSON.stringify(s);b=boot();check(!!b.ui.robotActor(),"legacy idle robot visible");
b.tick(29.9);b.ui.checkpoint();check(state().agri.idleMs>=29900-1&&!state().agri.returning&&!state().agri.inside,"wait 29.9 seconds at field");
b.tick(.1);b.ui.checkpoint();check(state().agri.returning&&!state().agri.inside&&b.ui.robotActor(),"return starts after 30 seconds");
const door=b.nav.nearest(C.agri.home.x,C.agri.home.y);check(state().agri.actor.route.at(-1).x===door.x&&state().agri.actor.route.at(-1).y===door.y,"road route leads to station entrance");
b.tick(1);b.ui.checkpoint();const mid=state();check(mid.agri.returning&&mid.agri.actor.x!==28,"walks instead of teleport");
b=boot();check(state().agri.returning&&b.ui.robotActor(),"return restored mid-route");
clock+=30000;b=boot();check(state().agri.inside&&!state().agri.returning&&!b.ui.robotActor(),"offline arrival inside and sprite hidden");
check(state().agri.actor.x===door.x&&state().agri.actor.y===door.y,"inside anchored at station door");
b.$("farm-robot").onclick();check(b.$("farm-robot-status").textContent.includes("工作站待命"),"station standby status");b.$("farm-robot-close").onclick();
b.tap(28,185);for(let i=0;i<6000&&b.ui.hasWork();i++)b.tick();b.tick(.1);b.ui.checkpoint();check(!state().agri.inside&&b.ui.robotActor()&&state().agri.task?.op==="water","manual sow wakes indoor robot");
clock+=30000;b=boot();check(state().tiles[0].phase==="growing"&&state().agri.count===2,"wake completes irrigation");
clock+=60000;b=boot();check(state().agri.inside&&!b.ui.robotActor(),"returns again after next idle interval");
s=state();s.tiles[1]={phase:"dry",crop:0,wateredAt:0};s.agri.enabled=false;saved[key]=JSON.stringify(s);clock+=60000;b=boot();check(state().agri.inside&&state().tiles[1].phase==="dry","paused indoor robot does not wake");
b.$("farm-robot").onclick();b.$("farm-robot-switch").onclick();b.$("farm-robot-close").onclick();b.tick(.1);b.ui.checkpoint();check(!state().agri.inside&&state().agri.task?.id===1,"resume wakes robot");
clock+=60000;b=boot();check(state().agri.count===3,"resumed work done");
// New task interrupts return, no full round trip or timer carryover.
s=state();s.agri.inside=false;s.agri.returning=false;s.agri.idleMs=30000;s.agri.actor={x:28,y:173,tx:28,ty:173,dir:0,route:[],walk:false};s.agri.task=null;saved[key]=JSON.stringify(s);b=boot();check(state().agri.returning,"return scheduled");
s=state();s.tiles[2]={phase:"dry",crop:1,wateredAt:0};saved[key]=JSON.stringify(s);b=boot();check(!state().agri.returning&&state().agri.task?.id===2&&state().agri.idleMs===0,"new dry crop interrupts return");
// Lv.2 sowing is also a wake trigger; no seed stock means standby instead.
clock+=60000;b=boot();s=state();s.agri.level=2;s.agri.plan=[2,-1,-1,-1];s.robot2Guide="done";s.tiles[3]={phase:"tilled",crop:null,wateredAt:0};s.seeds[2]=0;saved[key]=JSON.stringify(s);clock+=60000;b=boot();check(state().agri.inside&&state().tiles[3].phase==="tilled","Lv2 no seeds stays inside");
s=state();s.seeds[2]=1;saved[key]=JSON.stringify(s);b=boot();check(!state().agri.inside&&state().agri.task?.op==="plant","Lv2 new available seed wakes robot");
clock+=60000;b=boot();check(state().tiles[3].crop===2&&state().tiles[3].phase==="growing"&&state().seeds[2]===0,"Lv2 sow and water after wake");
console.log("Agricultural robot and foreground batch assertions:",checks);
