/* V0.48.0 demolish + refund rules. Run: node tests/demolish-v480.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
for(const p of ["data/base-build.js","src/base/build.js"])new Function("window",read(p))(w);
const C=w.MarsBaseBuildConfig,store=()=>{const m={};return {getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}};
const mk=()=>{const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();q.state.chapters=[1,2,3,4];q.state.ore=60;q.state.coins=0;return q};
{const q=mk();q.state.built.trade=true;q.state.pos.trade={x:0,y:0};const i=q.demolishInfo("trade");check(i.ok&&i.refund.ore===Math.floor(C.catalog.find(x=>x.key==="trade").cost.ore/2),"single building: half cost back");
 const ore=q.state.ore;check(q.demolish("trade").ok&&!q.has("trade")&&!q.state.pos.trade&&q.state.ore===ore+i.refund.ore,"trade demolished, ore refunded");}
{const q=mk();q.state.built.water=true;q.state.multi.water=[{x:1,y:1}];check(!q.demolishInfo("water").ok,"last water station stays");
 q.state.multi.water.push({x:2,y:2});q.state.built.farmland=true;q.state.multi.farmland=Array.from({length:5},(_,i)=>({x:i,y:0}));check(!q.demolishInfo("water").ok,"water needed by 5 fields stays");
 q.state.multi.farmland.pop();check(q.demolishInfo("water").ok&&q.demolish("water").ok&&q.state.multi.water.length===1,"spare water station removed");
 check(!q.demolishInfo("farmland",{plotEmpty:()=>false}).ok&&q.demolishInfo("farmland",{plotEmpty:()=>true}).ok,"farmland only when the last plot is empty");}
{const q=mk();q.state.chapters=[1,2,3];q.state.built.trade=true;check(!q.demolishInfo("trade").ok,"current chapter needs it");q.state.built.pig=true;q.state.built.methane=true;q.state.chapters=[1,2,3,4];check(!q.demolishInfo("pig").ok,"pig house needed by methane");}
{const q=mk();q.state.built.warehouse=true;q.state.multi.warehouse=[{x:1,y:1},{x:2,y:2}];q.state.ore=C.store.warehouse.ore+10;check(!q.demolishInfo("warehouse",{produce:0}).ok,"warehouse kept when ore would overflow");q.state.ore=10;check(q.demolishInfo("warehouse",{produce:0}).ok,"spare warehouse can go");}
check(!mk().demolishInfo("road").ok&&!mk().demolishInfo("padRepair").ok,"roads / repairs not demolishable");
console.log("demolish-v480: "+n+" checks passed");
