/* node tests/base-v150.js: save migration, real delivery, universal terminal and layout contracts. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const w={};for(const p of ["data/farm-v14.js","src/farm/model.js","src/base/terminal.js"])new Function("window",read(p))(w);
const M=w.MarsFarmModel,C=w.MarsFarmConfig;let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
const fake=M.fresh();fake.opened=true;fake.v=2;fake.training=[15,15,15,15];fake.harvestMask=15;fake.batchDone=true;
fake.seeds=[2,2,6,6];for(let i=0;i<8;i++)Object.assign(fake.tiles[i],{phase:"growing",crop:Math.floor(i/4),wateredAt:100});
const s=M.restore(JSON.stringify(fake));check(s.v===3&&s.harvestMask===0&&!s.batchDone,"false completion repaired");check(s.training.join()==="15,15,0,0","actual training preserved");check(s.seeds.join()==="2,2,6,6"&&s.tiles[0].phase==="growing","no destructive reset");check(M.guide(s,100).key==="till","resume southern expansion");
const legacy={...fake,v:1};delete legacy.training;delete legacy.harvestMask;check(M.restore(JSON.stringify(legacy)).harvestMask===0,"legacy prepared soil is not delivery");
for(let k=2;k<4;k++){check(M.apply(s,k*4,"till",k,100),"till");for(let j=0;j<4;j++){check(M.apply(s,k*4+j,"plant",k,100),"plant");check(M.apply(s,k*4+j,"water",k,100),"water");}}
check(M.guide(s,100).key==="wait"&&M.guide(s,100).msg.includes("都已种下"),"planting message");check(s.stock.every(v=>v===0),"no stock before delivery");
for(let k=0;k<4;k++){check(M.guide(s,30000).key==="harvest","harvest until four actual deliveries");check(M.apply(s,k*4,"harvest",k,30000),"delivery");}
check(s.harvestMask===15&&M.guide(s,30000).key==="batch","batch only after delivery");check(M.restore(JSON.stringify(s)).harvestMask===15,"persist verified completion");
const hint={dataset:{},textContent:""},screen={scrollHeight:0,scrollTop:0,clientHeight:0},toggle={setAttribute(){}};const terminal=w.createMarsTerminal({hint,screen,toggle});
terminal.show("建造太阳能板",0);check(hint.textContent==="建","generic typing");terminal.tick(100);check(hint.textContent==="建造太","typing");terminal.complete();check(hint.textContent==="建造太阳能板","finish");terminal.collapse(true);check(screen.hidden,"collapse");terminal.collapse(false);check(!screen.hidden,"expand");
const html=read("index.html"),css=read("src/farm/crt-v141.css"),ui=read("src/farm/ui.js");check(html.indexOf('id="base-stage"')<html.indexOf('id="sophie-terminal"')&&html.indexOf('id="sophie-terminal"')<html.indexOf('id="farm-panel"'),"separate scene and dock");check(css.includes("100dvh")&&css.includes("100cqh")&&css.includes("overflow:hidden"),"viewport fit");check(ui.includes("batch=!batch;closePopup()")&&ui.includes('terminal.collapse(!s.guide||batch)'),"batch unobstructed");check(html.includes("V0.15.0"),"version");console.log("V0.15.0 assertions:",checks);
