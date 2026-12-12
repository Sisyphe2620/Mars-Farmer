/* V0.23.0 construction & story model (pure Node simulation). Run: node tests/build-v230.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
new Function("window",read("data/base-build.js"))(w);new Function("window",read("src/base/build.js"))(w);
const C=w.MarsBaseBuildConfig;
// V0.28.2: a site's clock starts when Bob arrives; this helper lets Bob arrive at each queued site in turn.
function fin(b,T,F){let now=T;for(let g=0;g<60&&b.state.sites.length;g++){if(!b.state.sites.some(q=>q.startAt!=null))b.arrive(now);const q=b.state.sites.find(x=>x.startAt!=null);now=Math.max(now,q.finishAt);b["tick"](now,F)}return b["tick"](Math.max(T,now),F)}
function store(init={}){const m=new Map(Object.entries(init));return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}}
// Fresh player -> story with intro; legacy farm player -> full test layout.
let st=store(),b=w.createMarsBaseBuild(C,st,"mars-farm-v014");
check(b.story()&&!b.state.introDone&&b.state.ore===C.startOre&&C.startOre===60,"fresh player starts story with 60 ore");
check(b.has("pad")&&b.has("habitat")&&!b.has("mining")&&!b.has("farmland")&&!b.has("warehouse")&&b.item("habitat").name==="生活基地","start: pad + habitat base only");
check(b.cap("ore")===80&&b.cap("produce")===20,"habitat base storage is small");
check(b.placed().map(p=>p[0]).sort().join()==="B01_01,B15_00","two start sprites placed");
check(JSON.stringify(b.roads())===JSON.stringify(C.startRoads),"only the pad-to-habitat road at start");
check(b.message(0,{})===null,"no step message during intro");b.finishIntro();
check(b.step({})==="mining"&&b.message(0,{}).includes("Bob")&&b.message(0,{}).includes("60 块矿石"),"welcome: Sophie introduces Bob and stock");
const legacy=w.createMarsBaseBuild(C,store({"mars-farm-v014":"{}"}),"mars-farm-v014");
check(!legacy.story()&&legacy.has("tower")&&legacy.has("farmland")&&legacy.placed().length===C.catalog.reduce((n,i)=>n+i.place.length,0)&&legacy.message(0,{})===null,"legacy save keeps full test layout");
check(legacy.roads().length===C.startRoads.length+C.catalog.reduce((n,i)=>n+(i.roads?.length||0),0),"test layout has every road");
// Chapter 1: initial stock covers the essentials.
check(b.view().filter(v=>v.status!=="locked").every(v=>v.chapter===1)&&b.view().find(v=>v.key==="robot").lockText.includes("第2章"),"later chapters locked");
const essentials=["mining","solar","water","farmland"];check(essentials.reduce((n,k)=>n+(b.item(k).cost.ore||0),0)<=C.startOre,"start ore covers the four essentials");
let clock=1000;for(const k of essentials){check(b.step({})===k,"step "+k);check(b.start(k,clock,k==="solar"?{x:95,y:110}:k==="farmland"?{x:17,y:179}:k==="water"?{x:183,y:197}:undefined),"start "+k);check(b.message(clock+1,{}).includes("Bob 正在赶往")&&b.sites(clock)[0].waiting&&b.sites(clock+99999)[0].progress===0,"waits for Bob "+k);check(b.arrive(clock)&&b.message(clock+1,{}).startsWith("施工中："+b.item(k).name),"progress message "+k);clock+=b.item(k).buildMs;fin(b,clock,{});check(b.has(k),"built "+k)}
check(b.state.ore===60-essentials.reduce((n,k)=>n+(b.item(k).cost.ore||0),0),"ore spent");check(b.step({opened:false})==="seeds"&&b.step({opened:true})===null,"seeds step hands over to farm guide");
// Roads: paved segments join the network.
b.state.ore=4;check(!b.start("roadMain",clock),"4 ore not enough for a road");check(b.miningWin(true)===C.orePerWin+C.oreFirstClear,"mining win pays ore");
check(b.start("roadMain",clock)&&!b.roads().some(r=>r.x===119),"road under construction not yet paved");clock+=b.item("roadMain").buildMs;fin(b,clock,{});check(b.roads().some(r=>r.x===119&&r.h===190),"road paved");
check(b.item("warehouse").chapter===2&&b.item("water").chapter===1,"water in ch1, warehouse in ch2");
b.state.ore=75;check(b.miningWin(false)===5&&b.state.ore===80,"ore beyond the habitat cap is not collected");b.state.ore=24;
check(b.chapter()===1,"chapter 1 needs a harvest");fin(b,clock,{opened:true,harvested:1});
check(b.chapter()===2&&b.message(clock+1,{opened:true}).includes("第1章「你好，火星」完成")&&b.message(clock+C.announceMs+1,{opened:true})===null,"chapter 1 complete announcement");
check(b.view().find(v=>v.key==="robot").status!=="locked"&&b.view().find(v=>v.key==="trade").status==="locked","chapter 2 unlocked only");
// Chapters 2-3 ore only; chapter 4 needs coins.
check(b.view().find(v=>v.key==="robot").status==="gated"&&!b.start("robot",clock),"workstation waits for the harvest milestone");b.setFlag("robotReady",true);for(const k of ["warehouse","robot","pig"]){b.state.ore+=100;b.start(k,clock,{warehouse:{x:191,y:326},robot:{x:182,y:268}}[k])}/* V0.40.0: warehouse & workstation are multi */clock+=60000;fin(b,clock,{harvested:1});check(b.chapter()===3,"chapter 2 done");check(b.cap("ore")===300&&b.cap("produce")===200,"warehouse expands storage");
check(b.view().filter(v=>v.chapter<=3).every(v=>!v.cost.coins),"chapters 1-3 ore only (no coin deadlock)");
// V0.35.0 chapter 3「自己种的饭」: methane station + 6 plots + 60 harvests.
check(b.chapter()===3&&!b.ordersOn(),"chapter 3 before trade");b.state.ore+=300;check(b.start("methane",clock),"methane station (needs the pig pen)");clock+=60000;fin(b,clock,{harvested:1});check(b.powerSupply()===19,"methane adds 8 power");for(const [x,y] of [[100,230],[130,230]])check(b.start("water",clock,{x,y}),"more water stations once powered");clock+=60000;fin(b,clock,{harvested:1});for(let k=0;k<5;k++)b.start("farmland",clock,{x:-200+k*45,y:300});clock+=60000;fin(b,clock,{harvested:30});check(b.chapter()===3&&b.goal({harvested:30}).text.includes("30/60"),"needs 60 harvests");fin(b,clock+1,{harvested:60});check(b.chapter()===4&&b.ordersOn(),"chapter 3 done, orders open");
for(const k of ["trade","padRepair"]){b.state.ore+=100;b.start(k,clock)}clock+=60000;fin(b,clock,{harvested:1});check(b.chapter()===5&&b.has("trade"),"chapter 4 done");
b.state.ore=999;check(b.view().find(v=>v.key==="tower").status==="poor"&&C.catalog.filter(i=>i.chapter===5).every(i=>i.cost.coins>0),"chapter 5 needs coins");
// Legacy road coverage: start + all segments reproduce the original home network.
{const home=JSON.parse(read("index.html").match(/const roads=(\[[^\n]+\]);/)[1].replace(/([a-z]+):/g,'"$1":'));const all=legacy.roads();const cover=(x,y)=>all.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);check(home.every(r=>{for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.h;y++)if(!cover(x,y))return false;return true}),"segments cover the legacy road network")}
// V0.25 free placement: chosen anchor moves every sprite of the item; legacy layout unchanged.
{const q=w.createMarsBaseBuild(C,store(),"mars-farm-v014");q.finishIntro();check(q.placeOf("solar").length===0&&JSON.stringify(q.placeOf("mining"))===JSON.stringify(C.catalog.find(i=>i.key==="mining").place),"default place; no panels yet");
 check(!q.start("solar",0)&&q.start("solar",0,{x:60,y:250})&&q.sites(1)[0].place.length===1&&q.sites(1)[0].place[0][2]===250,"one solar panel per build");check(q.start("solar",0,{x:90,y:250}),"another panel can be queued");fin(q,99999,{});
 check(q.placed().filter(p=>p[0]==="B03_00").map(p=>p[1]).join()==="60,90"&&q.view().find(v=>v.key==="solar").count===2&&q.view().find(v=>v.key==="solar").status==="ok","panels built where placed, repeatable");
 check(legacy.placeOf("solar").length===2,"test layout keeps both legacy panels");
 const st2=store();const q2=w.createMarsBaseBuild(C,st2,"mars-farm-v014");q2.finishIntro();q2.start("mining",0,{x:-80,y:300});const q3=w.createMarsBaseBuild(C,st2,"mars-farm-v014");check(q3.placeOf("mining")[0][1]===-80,"position persists");
 check(legacy.placeOf("warehouse")[0][1]===191,"test layout keeps legacy positions")}
// V0.26 free roads (repeatable) and movable farmland.
{const q=w.createMarsBaseBuild(C,store(),"mars-farm-v014");q.finishIntro();
 check(q.view().some(v=>v.key==="road"&&v.status==="ok")&&!q.view().some(v=>/^road[A-Z]/.test(v.key)),"story shows free road, hides preset segments");
 const rects=[{x:10,y:250,w:92,h:12},{x:90,y:250,w:12,h:52}];check(q.roadCost(rects)===Math.ceil((92+52)/8),"road cost by length");
 const ore=q.state.ore;check(q.start("road",0,{rects})&&q.state.ore===ore-q.roadCost(rects)&&q.sites(1)[0].rects.length===2,"road site with rects");
 check(q.start("road",0,{rects:[{x:200,y:300,w:40,h:12}]})&&q.sites(1).length===2,"several roads can be queued");fin(q,999999,{});
 check(q.roads().some(r=>r.x===90&&r.h===52)&&q.roads().some(r=>r.x===200)&&q.view().find(v=>v.key==="road").status==="ok","paved and repeatable");
 q.state.multi.water=[{x:183,y:197}]; check(q.start("farmland",0,{x:120,y:260})&&q.areaOf("farmland").length===1&&q.areaOf("farmland")[0].w===40,"one plot per farmland build");
 for(const x of [20,70,170]){q.state.ore+=20;check(q.start("farmland",0,{x,y:300}),"plot "+x)}q.state.ore+=20;check(!q.start("farmland",0,{x:10,y:200})&&q.view().find(v=>v.key==="farmland").status==="water","V0.40: no plot cap, the 5th plot needs more water");
 fin(q,999999,{});check(q.placed().every(p=>p[0])&&q.state.multi.farmland.length===4&&q.state.multi.farmland[0].x===120,"plots in build order");
 check(legacy.areaOf("farmland").length===4,"test layout keeps all four plots")}
{const h=read("index.html"),u=read("src/farm/ui.js");check(h.includes("function applyFarmland()")&&h.includes("farm?.relayout?.()")&&h.includes("function draftRects(")&&u.includes("function relayout()")&&u.includes("A.freeService?.()"),"free road + farmland wiring")}
// V0.27 guidance: robot ready but no workstation -> Sophie points to the build menu / mining.
{const q=w.createMarsBaseBuild(C,store(),"mars-farm-v014");q.finishIntro();for(const k of ["mining","water"]){q.state.ore+=30;q.start(k,0,{x:183,y:197})}fin(q,0,{});q.state.ore+=30;q.start("solar",0,{x:95,y:110});q.state.ore+=30;check(q.start("farmland",0,{x:17,y:179}),"farmland after water");fin(q,9e9,{opened:true,harvested:8});
 q.state.ore=3;const f={opened:true,harvested:8,robotReady:true};check(q.step(f)==="robotStation"&&q.message(9e9+1e6,f).includes("纳米机器人工作站")&&q.message(9e9+1e6,f).includes("采掘站"),"robot ready, no station, low ore -> build + mine hint");
 q.setFlag("robotReady",true);q.state.ore=40;check(!q.message(9e9+1e6,f).includes("还差"),"enough ore -> just build");q.start("robot",9e9+1e6,{x:182,y:268});fin(q,9e9+1e8,f);check(q.step(f)===null,"station built -> farm guide resumes");
 const q2=w.createMarsBaseBuild(C,store(),"mars-farm-v014");q2.finishIntro();check(q2.step({opened:true,robotReady:true})==="mining","story steps still come first")}
{const h=read("index.html");check(h.includes("window.MarsMiningStarter=()=>baseBuild.story()&&!baseBuild.has('robot')")&&read("src/terraforming/ui-v10.js").includes("function pickLevel()"),"one-robot starter vein before the workstation")}
{const q=w.createMarsBaseBuild(C,store(),"mars-farm-v014");q.finishIntro();q.start("mining",0);q.start("water",0,{x:183,y:197});check(q.arrive(5)&&!q.arrive(6)&&q.sites(6).filter(x=>!x.waiting).length===1,"Bob builds one site at a time");q["tick"](5+q.item("mining").buildMs,{});check(q.has("mining")&&q.sites(1e9)[0].waiting&&q.arrive(1e9),"next site starts when Bob arrives")}
// V0.28.3: farmland is free but each water station supplies 2 plots; water stations are repeatable (max 2); old single water save migrates.
{const q=w.createMarsBaseBuild(C,store(),"mars-farm-v014");q.finishIntro();q.state.ore=200;const fv=()=>q.view().find(v=>v.key==="farmland").status;
 check(!Object.keys(q.item("farmland").cost).length&&fv()==="water"&&!q.start("farmland",0,{x:17,y:179}),"farmland free but needs a water station");
 q.start("water",0,{x:183,y:197});check(fv()==="water","a water site under construction does not supply yet");fin(q,0,{});check(q.waterCap()===4&&fv()==="ok","V0.42.2: one station supplies 4 plots");
 const ore=q.state.ore;check(q.start("farmland",0,{x:17,y:179})&&q.start("farmland",0,{x:64,y:179})&&q.start("farmland",0,{x:17,y:212})&&q.start("farmland",0,{x:64,y:212})&&q.state.ore===ore&&fv()==="water","4 free plots, then water-limited");
 check(q.start("water",0,{x:150,y:230}),"second water station");fin(q,0,{});check(q.waterCap()===8&&fv()==="ok"&&q.view().find(v=>v.key==="water").status==="ok"&&q.view().find(v=>v.key==="water").cost.ore===36,"V0.40: water stations unlimited, each one 1.5× dearer (16→24→36)");
 const st=store({"mars-base-v023":JSON.stringify({version:1,mode:"story",introDone:true,built:{water:true},pos:{water:{x:120,y:200}}})}),o=w.createMarsBaseBuild(C,st,"x");check(o.state.multi.water.length===1&&o.state.multi.water[0].x===120&&o.has("water")&&o.waterCap()===4,"old single water save keeps its station")}
// Persistence.
const again=w.createMarsBaseBuild(C,st,"mars-farm-v014");check(again.story()&&again.has("trade")&&again.has("roadMain")&&again.chapter()===5,"progress persists");
// New story backs up the test saves; restore brings them back.
const t=store({"mars-farm-v014":"FARM","mars-pig-v011":"PIG","other":"keep"});const tb=w.createMarsBaseBuild(C,t,"mars-farm-v014");check(!tb.story(),"test mode");
tb.newStory();check(tb.story()&&!t.getItem("mars-farm-v014")&&!t.getItem("mars-pig-v011")&&t.getItem("other")==="keep"&&t.getItem(C.backupKey),"new story clears mars saves, keeps backup");
tb.finishIntro();tb.miningWin(true);tb.newStory();check(JSON.parse(t.getItem(C.backupKey))["mars-farm-v014"]==="FARM","restarting story keeps the original test backup");
{t.setItem("mars-farm-v014","LATE");const nb=w.createMarsBaseBuild(C,t,"mars-farm-v014");check(nb.story()&&!t.getItem("mars-farm-v014")&&!nb.state.wipe,"late module save during reload is wiped on next load");t.setItem("mars-farm-v014","PLAYED");w.createMarsBaseBuild(C,t,"mars-farm-v014");check(t.getItem("mars-farm-v014")==="PLAYED","wipe only once")}
tb.restoreTest();check(!tb.story()&&t.getItem("mars-farm-v014")==="FARM"&&t.getItem("mars-pig-v011")==="PIG","restore test saves");
// Static wiring.
const html=read("index.html");
check(html.includes("baseBuild.placed()")&&html.includes("mars:mining-win")&&html.includes('id="build-panel"')&&html.includes('id="new-story"')&&html.includes('id="restore-test"'),"index wiring");
check(read("src/terraforming/ui-v10.js").includes('new CustomEvent("mars:mining-win"'),"mining win event");
for(const sp of Object.values(C.sprites)){const png=fs.readFileSync(path.join(__dirname,"..",sp.src));check(png.readUInt32BE(16)===sp.w&&png.readUInt32BE(20)===sp.h,"sprite size "+sp.src)}
{const R=C.rocket,png=fs.readFileSync(path.join(__dirname,"..",R.src));check(png.readUInt32BE(16)===R.w&&png.readUInt32BE(20)===R.h&&html.includes("c.drawImage(rocketImg"),"rocket sprite")}
check(read("src/farm/agri-robot.js").includes('globalThis.MarsBaseHas("robot")&&globalThis.MarsBaseHas("farmland")')&&read("src/farm/ui.js").includes('window.MarsBaseHas("robot"))?agri.actor:null'),"agri robot idle until workstation and farmland exist");
{const K=C.crates,png=fs.readFileSync(path.join(__dirname,"..",K.src));check(png.readUInt32BE(16)===K.w&&png.readUInt32BE(20)===K.h&&html.includes("c.drawImage(cratesImg"),"crates sprite")}
{const h=read("index.html");check(h.includes("function placeProblem(")&&h.includes("applyCoupled();farm?.rehome?.()")&&h.includes("F.agri.home={x:rb[1],y:rb[2]}")&&h.includes('id="place-ok"')&&read("src/farm/agri-robot.js").includes("function rehome()"),"free placement wiring")}
check(read("index.html").includes("placing=key;placePos=null;")&&read("index.html").includes("点地图选择建造位置"),"no ghost until the player taps a spot");
{const h=read("index.html");check(h.includes("function roadDown(e)")&&h.includes("function autoConnect(hit)")&&h.includes("if(roadDown(e))return;")&&h.includes("if(roadUp(e))return;")&&h.includes("if(roadMove(e))return;"),"drag-to-draw roads and tap-a-building auto-connect")}
{const h=read("index.html");check(h.includes("function cardPointerDown(e)")&&h.includes("ORDER_KEY='mars-build-order'")&&h.includes("function weldSpots(r)")&&h.includes("baseBuild.arrive(Date.now())")&&h.includes("function refreshObstacles()"),"build-order drag, welding Bob, arrival-start, building obstacles")}
console.log("V0.23 construction/story assertions:",checks);
// V0.29.0 chapter-end cutscene: plays once per completed chapter, story only; seen + startAt persist.
{const st=store(),q=w.createMarsBaseBuild(C,st,"x");q.state.chapters=[1];check(q.pendingCutscene([1])===1&&q.pendingCutscene([2])===null,"chapter 1 cutscene pending");q.markSeen(1);check(q.pendingCutscene([1])===null,"seen once");
 const r=w.createMarsBaseBuild(C,st,"x");check(r.state.seen.includes(1)&&r.sol(r.state.startAt+2.5*86400000)===3,"seen and sol persist");
 const lg=w.createMarsBaseBuild(C,store({"mars-farm-v014":"{}"}),"mars-farm-v014");lg.state.chapters=[1];check(lg.pendingCutscene([1])===null,"no cutscene in test layout");
 const cw={};new Function("window",read("data/cutscenes.js"))(cw);const K=cw.MarsCutscenes;check(K.chapters[1].lines.length>=3&&K.room.win.w>100&&fs.existsSync(path.join(__dirname,"..",K.room.src)),"cutscene config + room asset");
 const h=read("index.html");check(h.includes("data/cutscenes.js")&&h.includes("checkCutscene();")&&read("src/base/cutscene.js").includes("function sky(t)"),"cutscene wired")}
console.log("V0.29 cutscene assertions ok");
// V0.31.0 Earth supply orders.
{const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();check(!q.ordersOn()&&!q.orderTick(0,1),"orders closed before chapter 3 is done");
 q.state.chapters=[1,2,3];check(q.ordersOn()&&q.orderTick(0,0b101)&&q.state.orders.offers.length===1,"first order arrives once chapter 3 is done");
 const o=q.state.orders.offers[0];check(o.items.every(x=>x.crop===0||x.crop===2)&&o.coins>0&&o.seeds.n===3,"order uses harvested crops");
 check(!q.orderTick(1000,1)&&q.state.orders.offers.length===1,"one offer at a time before trade");
 let taken=null;check(q.ship(o.id,5000,()=>false)===null&&q.state.coins===0,"cannot ship without stock");
 const r=q.ship(o.id,5000,items=>{taken=items;return true});check(r&&q.state.coins===o.coins&&taken===o.items&&q.state.orders.offers.length===0&&q.state.launchAt===5000,"shipping pays coins and launches");
 check(!q.orderTick(5000+299000,1)&&q.orderTick(5000+300000,1),"next order after the 5 min cooldown");
 q.state.built.trade=true;q.state.built.padRepair=true;q.state.orders.offers=[];q.state.orders.next=0;q.orderTick(400000,1);check(q.state.orders.offers.length===2,"trade + pad repair: two offers");
 const r2=w.createMarsBaseBuild(C,{getItem:k=>k==="mars-base-v023"?JSON.stringify(q.state):null,setItem(){},removeItem(){},get length(){return 0},key(){return null}},"x");check(r2.state.orders.offers.length===2&&r2.state.orders.shipped===1,"orders persist")}
console.log("V0.31 order assertions ok");
// V0.32.0 extra agri robots (purchase) and chapter-3 caps.
{const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();const v=()=>q.view().find(x=>x.key==="robotPlus");check(v().status==="locked"&&q.maxOf(q.item("farmland"))===64&&!q.maxOf(q.item("water")),"before chapter 3: no extra robots; V0.40 no plot/water caps (64 technical)");
 q.state.chapters=[1,2];check(v().status==="needs","chapter 3: robot needs a workstation");
 q.state.built.robot=true;q.state.ore=40;check(v().status==="ok"&&v().cost.ore===40&&q.buy("robotPlus")&&q.state.ore===0&&q.state.bought.robotPlus===1,"second robot costs 40 ore");
 check(v().cost.coins===120&&v().status==="poor"&&!q.buy("robotPlus"),"third robot costs 120 coins");q.state.coins=320;check(q.buy("robotPlus")&&q.buy("robotPlus")&&v().status==="built"&&q.state.coins===0,"max 3 extra robots");
 const s2=store({"mars-base-v023":JSON.stringify(q.state)});check(w.createMarsBaseBuild(C,s2,"x").state.bought.robotPlus===3,"purchases persist")}
// V0.32.0 farm model: 32 cells; older 16-cell saves are padded.
{const r={};for(const p of ["data/farm-v14.js","src/farm/model.js"])new Function("window",read(p))(r);const FM=r.MarsFarmModel,old=FM.fresh();old.tiles=old.tiles.slice(0,16);old.harvested=5;old.tiles[0]={phase:"growing",crop:0,wateredAt:1};
 const s=FM.restore(JSON.stringify(old));check(s.tiles.length===256&&s.harvested===5&&s.tiles[0].phase==="growing"&&s.tiles[255].phase==="raw","16-cell save migrates to 256 cells (V0.40: 64 plots)")}
console.log("V0.32 assertions ok");
// V0.33.0 diary entries.
{const st=store(),q=w.createMarsBaseBuild(C,st,"x");q.finishIntro();q.addDiary("测试","note",q.state.startAt+86400000*2);check(q.state.diary.length===1&&q.state.diary[0].sol===3,"diary entry with Mars day");
 for(const k of ["mining","solar","water","farmland"])q.state.built[k]=true;q.tick(q.state.startAt+1000,{harvested:1,opened:true});check(q.state.diary.some(e=>e.kind==="chapter"&&e.ch===1),"chapter completion is written to the diary");
 check(w.createMarsBaseBuild(C,st,"x").state.diary.length===q.state.diary.length,"diary persists");
 const t=w.createMarsBaseBuild(C,store({"mars-farm-v014":"{}"}),"mars-farm-v014");t.addDiary("x","note",0);check(!t.state.diary,"no diary in the test layout")}
console.log("V0.33 diary assertions ok");

// V0.35.0 power and chapter migration.
{const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();check(q.powerSupply()===6&&q.powerUse()===0,"habitat battery 6");q.state.built.mining=true;check(q.powerUse()===3,"mining uses 3");
 q.state.ore=200;q.start("water",0,{x:183,y:197});check(q.powerUse()===5,"a site reserves its power");q.state.multi.water=[{x:1,y:1}];q.state.sites=[];
 q.state.chapters=[1];q.state.built.warehouse=true;q.state.built.pig=true;check(q.view().find(v=>v.key==="robot").status!=="power",
 "6 supply: mining3+water2+warehouse1 = 6 → robot is gated anyway");q.setFlag("robotReady",true);check(q.view().find(v=>v.key==="robot").status==="power"&&!q.start("robot",0),"not enough power blocks construction");
 q.state.multi.solar=[{x:1,y:1}];check(q.powerSupply()===11&&q.view().find(v=>v.key==="robot").status==="ok","a solar panel adds 5");
 const old=store({"mars-base-v023":JSON.stringify({version:1,mode:"story",introDone:true,built:{mining:true},chapters:[1,2,3],seen:[1,3],diary:[{at:1,sol:1,text:"x",kind:"chapter",ch:3}]})}),m=w.createMarsBaseBuild(C,old,"x");
 check(m.state.chapters.join()==="1,2,4"&&m.state.seen.join()==="1,4"&&m.state.diary[0].ch===4&&m.chapter()===3&&w.createMarsBaseBuild(C,old,"x").state.chapters.join()==="1,2,4","old saves: trade chapter becomes chapter 4, new chapter 3 is next")}
console.log("V0.35 power/chapter assertions ok");
// V0.36.0 workstation levels and robot upgrade pricing.
{const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();q.state.built.robot=true;q.state.chapters=[1];q.state.ore=100;
 check(q.stationLevel()===1&&q.robotUpInfo(2).needStation&&!q.payRobotUp(2),"robot Lv.2 needs workstation Lv.2");
 check(q.stationNext().level===2&&q.upgradeStation()&&q.stationLevel()===2&&q.state.ore===60,"workstation Lv.2 costs 40 ore");
 const u=q.payRobotUp(2);check(u&&u.ms===60000&&q.state.ore===40,"robot Lv.2: 20 ore, 1 minute");
 check(!q.stationNext().ok&&q.robotUpInfo(3).needStation,"workstation Lv.3 waits for chapter 3");q.state.chapters=[1,2];q.state.ore=200;check(q.upgradeStation()&&q.payRobotUp(3).ms===120000,"chapter 3: Lv.3 workstation and robot");
 check(w.createMarsBaseBuild(C,store({"mars-base-v023":JSON.stringify(q.state)}),"x").stationLevel()===3,"workstation level persists")}
console.log("V0.36 station assertions ok");
