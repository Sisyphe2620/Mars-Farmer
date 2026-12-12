/* V0.43.0 two waterings: sprout → middle stage after the 1st watering, thirsty there until the 2nd, then ripe. Run: node tests/water-v430.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
const w={};for(const p of ["data/farm-v14.js","src/farm/model.js"])new Function("window",read(p))(w);const C=w.MarsFarmConfig,M=w.MarsFarmModel;C.tutorialGrowthMs=0;
const s=M.fresh();s.opened=true;s.harvested=1;s.seeds[0]=5;const id=0,G=C.growthMs[0],T=1e9;s.tiles[id]={phase:"tilled",crop:null,wateredAt:0};
check(M.apply(s,id,"plant",0,T)&&M.action(s.tiles[id],T)==="water","planted seed needs water");
check(M.apply(s,id,"water",null,T)&&s.tiles[id].w===1&&M.stage(s.tiles[id],T)===1,"1st watering: sprout");
check(M.stage(s.tiles[id],T+G*.3)===2&&M.action(s.tiles[id],T+G*.3)===null,"middle stage, still growing");
check(M.action(s.tiles[id],T+G*.5)==="water"&&M.thirsty(s.tiles[id],T+G*.5),"middle stage waits for the 2nd watering");
check(M.action(s.tiles[id],T+G*5)==="water"&&M.stage(s.tiles[id],T+G*5)===2,"never ripens without the 2nd watering");
const T2=T+G*5;check(M.apply(s,id,"water",null,T2)&&s.tiles[id].w===2&&M.action(s.tiles[id],T2+G*.49)===null,"2nd watering: growing again");
check(M.readyAt(s.tiles[id])===T2+G*.5&&M.action(s.tiles[id],T2+G*.5)==="harvest","ripe after the second half");
check(M.apply(s,id,"harvest",null,T2+G)&&s.stock[0]>0,"harvest");
s.tiles[1]={phase:"growing",crop:0,wateredAt:T};check(M.action(s.tiles[1],T+G)==="harvest","old saves: crops planted before V0.43 ripen on the old timing");
console.log("water-v430 ok — "+n+" checks");
{const src=fs.readFileSync(path.join(__dirname,"..","src/farm/agri-robot.js"),"utf8");check(src.includes('r.waterOn&&M.action(tile,at)==="water"'),"robots also do the 2nd watering");console.log("water-v430 robot check ok")}
