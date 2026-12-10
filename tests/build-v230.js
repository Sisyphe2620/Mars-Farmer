/* V0.23.0 construction & story model (pure Node simulation). Run: node tests/build-v230.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
new Function("window",read("data/base-build.js"))(w);new Function("window",read("src/base/build.js"))(w);
const C=w.MarsBaseBuildConfig;
function store(init={}){const m=new Map(Object.entries(init));return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}}
// Fresh player -> story with intro; legacy farm player -> full test layout.
let st=store(),b=w.createMarsBaseBuild(C,st,"mars-farm-v014");
check(b.story()&&!b.state.introDone,"fresh player starts story with intro");
check(b.has("pad")&&b.has("habitat")&&b.has("mining")&&!b.has("solar")&&!b.has("warehouse"),"start: pad + habitat + mining only");
check(b.placed().map(p=>p[0]).sort().join()==="B01_01,B09_00,B15_00","three start sprites placed");
check(b.message(0,{})===null,"no step message during intro");b.finishIntro();
check(b.step({})==="mine"&&b.message(0,{}).includes("采掘站"),"step 1: mine");
const legacy=w.createMarsBaseBuild(C,store({"mars-farm-v014":"{}"}),"mars-farm-v014");
check(!legacy.story()&&legacy.has("tower")&&legacy.placed().length===C.catalog.reduce((n,i)=>n+i.place.length,0)&&legacy.message(0,{})===null,"legacy save keeps full test layout");
// Chapter 1: ore only.
check(b.view().filter(v=>v.status!=="locked").every(v=>v.chapter===1)&&b.view().find(v=>v.key==="robot").lockText.includes("第2章"),"later chapters locked");
check(!b.start("solar",0),"cannot build without ore");
check(b.miningWin(true)===C.orePerWin+C.oreFirstClear&&b.state.ore===32,"mining win pays ore");
check(b.step({})==="solar","step 2: solar");
check(b.start("solar",1000)&&b.state.ore===22&&b.view().find(v=>v.key==="solar").status==="building","solar construction started");
check(b.message(5000,{}).startsWith("施工中：太阳能板"),"construction progress message");
check(b.sites(8500)[0].progress===.5,"site progress");
check(b.tick(15999,{}).length===0&&b.tick(16000,{})[0]==="solar"&&b.has("solar"),"solar completes on time");
check(b.step({})==="water","step 3: water");check(b.message(0,{}).includes("需要矿石 16")===false,"ore enough no shortage note");
b.start("water",17000);b.tick(40000,{});check(b.step({})==="warehouse"&&b.message(41000,{}).includes("需要矿石 20，当前 6"),"warehouse shortage note");
b.miningWin(false);check(!b.start("warehouse",50000),"18 ore not enough");b.miningWin(false);check(b.start("warehouse",50000),"warehouse started");b.tick(80000,{});
check(b.step({opened:false})==="seeds"&&b.step({opened:true})===null,"seeds step hands over to farm guide");
check(b.chapter()===1,"chapter 1 needs a harvest");b.tick(90000,{opened:true,harvested:1});
check(b.chapter()===2&&b.message(91000,{opened:true}).includes("第1章「活下去」完成")&&b.message(90000+C.announceMs+1,{opened:true})===null,"chapter 1 complete announcement");
check(b.view().find(v=>v.key==="robot").status!=="locked"&&b.view().find(v=>v.key==="trade").status==="locked","chapter 2 unlocked only");
// Chapters 2-3 ore only; chapter 4 needs coins.
for(const k of ["robot","pig"]){b.state.ore+=100;b.start(k,100000)}b.tick(200000,{harvested:1});check(b.chapter()===3,"chapter 2 done");
check(b.view().filter(v=>v.chapter<=3).every(v=>!v.cost.coins),"chapters 1-3 ore only (no coin deadlock)");
for(const k of ["trade","padRepair"]){b.state.ore+=100;b.start(k,200000)}b.tick(300000,{harvested:1});check(b.chapter()===4&&b.has("trade"),"chapter 3 done");
b.state.ore=999;check(b.view().find(v=>v.key==="tower").status==="poor"&&C.catalog.filter(i=>i.chapter===4).every(i=>i.cost.coins>0),"chapter 4 needs coins");
// Persistence.
const again=w.createMarsBaseBuild(C,st,"mars-farm-v014");check(again.story()&&again.has("trade")&&again.chapter()===4,"progress persists");
// New story backs up the test saves; restore brings them back.
const t=store({"mars-farm-v014":"FARM","mars-pig-v011":"PIG","other":"keep"});const tb=w.createMarsBaseBuild(C,t,"mars-farm-v014");check(!tb.story(),"test mode");
tb.newStory();check(tb.story()&&!t.getItem("mars-farm-v014")&&!t.getItem("mars-pig-v011")&&t.getItem("other")==="keep"&&t.getItem(C.backupKey),"new story clears mars saves, keeps backup");
tb.finishIntro();tb.miningWin(true);tb.newStory();check(JSON.parse(t.getItem(C.backupKey))["mars-farm-v014"]==="FARM","restarting story keeps the original test backup");
tb.restoreTest();check(!tb.story()&&t.getItem("mars-farm-v014")==="FARM"&&t.getItem("mars-pig-v011")==="PIG","restore test saves");
// Static wiring.
const html=read("index.html");
check(html.includes("baseBuild.placed()")&&html.includes("mars:mining-win")&&html.includes('id="build-panel"')&&html.includes('id="new-story"')&&html.includes('id="restore-test"'),"index wiring");
check(read("src/terraforming/ui-v10.js").includes('new CustomEvent("mars:mining-win"'),"mining win event");
for(const sp of Object.values(C.sprites)){const png=fs.readFileSync(path.join(__dirname,"..",sp.src));check(png.readUInt32BE(16)===sp.w&&png.readUInt32BE(20)===sp.h,"sprite size "+sp.src)}
{const R=C.rocket,png=fs.readFileSync(path.join(__dirname,"..",R.src));check(png.readUInt32BE(16)===R.w&&png.readUInt32BE(20)===R.h&&html.includes("c.drawImage(rocketImg"),"rocket sprite")}
console.log("V0.23 construction/story assertions:",checks);
