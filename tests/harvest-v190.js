/* V0.19.0: deterministic Lv.3 delivery and old save compatibility. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};
const html=read("index.html"),extract=name=>JSON.parse(html.match(new RegExp("const "+name+"=(\\[[^\\n]+\\]);"))[1].replace(/([a-z]+):/g,'"$1":'));
for(const p of ["data/farm-v14.js","src/farm/model.js","src/farm/road-nav.js","src/base/offline.js","src/farm/agri-robot.js"])new Function("window",read(p))(w);w.MarsFarmConfig.twoWaterings=false;/* V0.43: legacy one-watering flow; two waterings in tests/water-v430.js */
w.MarsFarmConfig.growthMs=[12000,16000,20000,24000];w.MarsFarmConfig.tutorialGrowthMs=0; // V0.30.0: logic tests keep the V0.14 timing fixture
const C=w.MarsFarmConfig,M=w.MarsFarmModel,nav=w.createMarsRoadNav(extract("roads"),240,368),cells=extract("plots").flatMap((p,k)=>[0,1,2,3].map(i=>({id:k*4+i,x:p.x+11+(i%2)*18,y:p.y+12+Math.floor(i/2)*10}))),service=q=>({x:q.x,y:[173,207,240].reduce((a,b)=>Math.abs(b-q.y)<Math.abs(a-q.y)?b:a)});let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
let t=1700000000000,s=M.fresh();s.opened=true;s.batchDone=true;s.harvested=8;s.tiles[0]={phase:"growing",crop:0,wateredAt:t-60000};let reserved=false;
s.agri={unlocked:true,enabled:true,level:2,count:8,sown:8,mask:1,at:t,plan:[-1,-1,-1,-1],actor:{x:182,y:268,route:[],dir:0},task:null};
const boot=()=>w.createMarsAgri(s,C,M,nav,cells,service,id=>reserved&&id===0,t);
let a=boot();check(a.r.level===2&&!a.r.harvestOn,"old save does not auto harvest");check(a.canUpgradeHarvest()&&a.upgradeHarvest(t),"upgrade explicitly");
let carried=false;for(let i=0;i<2000;i++){t+=50;a.advance(t);if(a.r.task?.phase==="deliver"){carried=true;break}}
check(carried&&s.stock[0]===0&&s.tiles[0].phase==="growing","no inventory before delivery");
s=M.restore(JSON.stringify(s));a=boot();check(a.r.task?.phase==="deliver"&&a.r.level===3,"delivery survives reload");
for(let i=0;i<2000&&!s.stock[0];i++){t+=50;a.advance(t)}
check(s.stock[0]===2&&s.seeds[0]===7&&a.r.reaped===1&&s.tiles[0].phase==="tilled","one real delivery");
check(a.actor.x===191&&a.actor.y===335,"warehouse destination");
t+=60000;a.advance(t);check(s.stock[0]===2&&a.r.inside,"no duplicate, returns home");
s.tiles[0]={phase:"growing",crop:1,wateredAt:t};t+=60000;a.advance(t);check(s.stock[1]===2,"offline wakes for maturity");
s.tiles[0]={phase:"growing",crop:2,wateredAt:t-60000};reserved=true;t+=60000;a.advance(t);check(s.stock[2]===0,"manual reservation respected");reserved=false;
a.setCapability("harvest",false,t);t+=60000;a.advance(t);check(s.stock[2]===0,"independent off");
a.setCapability("harvest",true,t);t+=60000;a.advance(t);check(s.stock[2]===3,"resume");
a.setPlan(0,0,t);t+=86400000;a.advance(t);check(s.stock[0]>2&&s.seeds.every(x=>x>=0),"bounded offline cycle");
check(html.includes("B09_00")&&html.includes("getElementById('tf-open').click()"),"mining route");
console.log("V0.19 harvest and mining assertions:",n);
