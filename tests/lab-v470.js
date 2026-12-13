/* V0.47.0 seed lab incubator, lab-crop orders, 6-crop farm saves, packing with lab crops. Run: node tests/lab-v470.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
for(const p of ["data/base-build.js","src/base/build.js","data/farm-v14.js","src/farm/model.js","src/trade/pack-model.js"])new Function("window",read(p))(w);
const C=w.MarsBaseBuildConfig,F=w.MarsFarmConfig,M=w.MarsFarmModel;
const store=(init={})=>{const m={...init};return {m,getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}};
check(F.names.length===6&&F.names[4]==="火星甜菜"&&F.names[5]==="太阳辣椒"&&F.initialSeeds[4]===0&&C.orders.price.length===6,"two lab crops configured, no starting seeds");
// old 4-crop farm save is padded, not reset
const old=M.fresh();old.seeds=[2,3,4,5];old.stock=[7,0,1,2];old.opened=true;old.harvested=3;old.harvestMask=15;const s=M.restore(JSON.stringify(old));
check(s.seeds.join()==="2,3,4,5,0,0"&&s.stock.join()==="7,0,1,2,0,0"&&s.opened&&s.harvested===3,"4-crop farm save migrates to 6 crops");
// beet: one watering
s.tiles[0]={phase:"tilled",crop:null,wateredAt:0};s.seeds[4]=1;check(M.apply(s,0,"plant",4,0)&&M.apply(s,0,"water",null,0)&&s.tiles[0].w===undefined,"beet needs a single watering");
check(M.action(s.tiles[0],F.growthMs[4])==="harvest","beet ripens without a second watering");
// lab
const st=store(),q=w.createMarsBaseBuild(C,st,"x");q.finishIntro();q.state.coins=100;
check(!q.labStart(4,[2,2,4],0).ok,"no lab building → no trial");q.state.built.lab=true;
check(q.labStart(4,[3,3,3],0).ok&&q.state.coins===80&&!q.labStart(5,[1,1,1],0).ok,"one trial at a time, costs 20 coins");
check(q.labCheck(1000)===null,"waits for the incubator");const r1=q.labCheck(C.lab.trialMs);check(r1&&!r1.ok&&r1.res.join()==="1,1,-1"&&!q.labKnown(4),"wrong settings report high / low");
check(q.labStart(4,[2,2,4],C.lab.trialMs).ok,"retry");const r2=q.labCheck(C.lab.trialMs*2);check(r2.ok&&r2.seeds===C.lab.firstSeeds&&q.labKnown(4)&&!q.labStart(4,[2,2,4],0).ok,"right settings unlock the crop once");
check(q.labBuy(4)===C.lab.seedPack.n&&q.state.coins===100-40-C.lab.seedPack.coins&&q.labBuy(5)===false,"known crop seeds can be bought");
q.save();const q2=w.createMarsBaseBuild(C,st,"x");check(q2.labKnown(4)&&q2.state.lab.tries[4]===2,"lab progress survives reload");
// chapter 5 + lab → orders may ask for lab crops
{const b=w.createMarsBaseBuild(C,store(),"x");b.finishIntro();b.state.chapters=[1,2,3,4];b.state.built.lab=true;b.state.built.trade=true;b.state.built.padRepair=true;let saw=false;
 for(let t=0;t<60&&!saw;t++){b.state.orders={offers:[],next:0,seq:t*3,shipped:0};b.orderTick(1e9,15);saw=b.state.orders.offers.some(o=>o.items.some(x=>x.crop>=4))}
 check(saw,"lab-chapter orders can request a new crop");}
// packing: 5 crops on board, 6 varieties → 7×7
const P=w.createMarsPack(w.MarsPackConfig,{items:[{crop:4,qty:12}]},[9,9,9,9,30,0],Math.random,{allowed:[0,1,2,3,4],varieties:6});
check(P.N===7&&P.grid.every(v=>v>=0&&v<=4)&&P.need()[4]===2,"lab crop packs on a 7×7 board with 5 kinds");
console.log("lab-v470: "+n+" checks passed");
