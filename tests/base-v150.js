/* node tests/base-v150.js: save migration, real delivery, universal terminal and layout contracts. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const w={};for(const p of ["data/farm-v14.js","src/farm/model.js","src/base/terminal.js"])new Function("window",read(p))(w);w.MarsFarmConfig.twoWaterings=false;/* V0.43: legacy one-watering flow; two waterings in tests/water-v430.js */
w.MarsFarmConfig.growthMs=[12000,16000,20000,24000];w.MarsFarmConfig.tutorialGrowthMs=0; // V0.30.0: logic tests keep the V0.14 timing fixture
const M=w.MarsFarmModel,C=w.MarsFarmConfig;let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
const fake=M.fresh();fake.opened=true;fake.v=2;fake.training=[15,15,15,15];fake.harvestMask=15;fake.batchDone=true;
fake.seeds=[2,2,6,6];for(let i=0;i<8;i++)Object.assign(fake.tiles[i],{phase:"growing",crop:Math.floor(i/4),wateredAt:100});
const s=M.restore(JSON.stringify(fake));check(s.v===3&&s.harvestMask===0&&!s.batchDone,"false completion repaired");check(s.training.join()==="15,15,0,0","actual training preserved");check(s.seeds.slice(0,4).join()==="2,2,6,6"&&s.tiles[0].phase==="growing","no destructive reset");check(M.guide(s,100).key==="wait","no compulsory southern expansion");
const legacy={...fake,v:1};delete legacy.training;delete legacy.harvestMask;check(M.restore(JSON.stringify(legacy)).harvestMask===0,"legacy prepared soil is not delivery");
for(let k=2;k<4;k++){for(let j=0;j<4;j++)check(M.apply(s,k*4+j,"till",k,100),"till selected cell");for(let j=0;j<4;j++){check(M.apply(s,k*4+j,"plant",k,100),"plant");check(M.apply(s,k*4+j,"water",k,100),"water");}}
check(M.guide(s,100).key==="wait"&&M.guide(s,100).msg.includes("正在生长"),"planting message");check(s.stock.every(v=>v===0),"no stock before delivery");
for(let k=0;k<4;k++){check(M.guide(s,30000).key==="harvest","harvest until four actual deliveries");check(M.apply(s,k*4,"harvest",k,30000),"delivery");}
check(s.harvestMask===15&&!M.robotReady(s)&&M.guide(s,30000).key==="harvest","four types alone insufficient");for(let k=0;k<4;k++)check(M.apply(s,k*4+1,"harvest",k,30000),"additional actual delivery");check(s.harvested===8&&!M.robotReady(s)&&M.guide(s,30000).key==="batch","eight deliveries need batch");s.batchDone=true;check(M.robotReady(s)&&M.guide(s,30000).key==="done","unlock without position gate");check(M.restore(JSON.stringify(s)).harvestMask===15,"persist verified completion");
const hint={dataset:{},textContent:""},screen={scrollHeight:0,scrollTop:0,clientHeight:0},toggle={setAttribute(){}};const terminal=w.createMarsTerminal({hint,screen,toggle});
terminal.show("建造太阳能板",0);check(hint.textContent==="建","generic typing");terminal.tick(100);check(hint.textContent==="建造太","typing");terminal.complete();check(hint.textContent==="建造太阳能板","finish");terminal.collapse(true);check(screen.hidden,"collapse");terminal.collapse(false);check(!screen.hidden,"expand");
const html=read("index.html"),css=read("src/farm/crt-v141.css"),ui=read("src/farm/ui.js");check(html.indexOf('id="base-stage"')<html.indexOf('id="sophie-terminal"')&&html.indexOf('id="sophie-terminal"')<html.indexOf('id="farm-panel"'),"separate scene and dock");check(css.includes("100dvh")&&css.includes("100cqh")&&css.includes("overflow:hidden"),"viewport fit");check(ui.includes("batch=!batch;closePopup()")&&ui.includes('terminal.collapse(batch||(storyMsg?!s.guide:robotLesson?!robotExpanded:!s.guide))'),"batch unobstructed");check(html.includes('</div><div id="farm-ready" aria-live="polite"></div>'),"ready status outside collapsed dialogue");check(ui.includes("readyEl.hidden=terminal.isCollapsed()&&!ready")&&ui.includes("toggle.disabled=batch"),"ready visible while collapsed and batch retained");check(html.includes("V0.48.2"),"version");const stage={getBoundingClientRect:()=>({top:20,height:300})},canvas={getBoundingClientRect:()=>({top:20,height:300})},root={offsetHeight:86,dataset:{},style:{setProperty(k,v){this[k]=v}}};
const dock=w.createMarsTerminal({hint,screen,toggle,root,stage});
dock.place({canvas,protectedTop:32/368});check(root.dataset.dock==="bottom","default bottom preserves sky");
dock.place({canvas,target:{top:.76,bottom:.85},protectedTop:32/368});check(root.dataset.dock==="upper","bottom target avoidance");
check(parseFloat(root.style["--sophie-upper"])>=300*32/368,"upper stays below sky");
dock.place({canvas,target:{top:.76,bottom:.85},protectedTop:32/368});check(root.dataset.dock==="upper","stable docking");
dock.place({canvas,target:{top:.18,bottom:.24},protectedTop:32/368});check(root.dataset.dock==="bottom","return to bottom for upper target");
dock.place({canvas,avoidBottom:true,protectedTop:32/368});check(root.dataset.dock==="upper","popover clearance");
dock.place({canvas,protectedTop:32/368});check(root.dataset.dock==="bottom","return after popover");
check(css.includes("bottom:3px;top:auto")&&css.includes('data-dock="upper"')&&css.includes("max-height:min(65px,24cqh)"),"compact nonmodal lower dock");
check(!ui.includes("positionTerminal(")&&html.includes('id="base-dock"><section id="sophie-terminal"'),"fixed connected dock replaces floating placement");
console.log("V0.15.1 assertions:",checks);
// V0.30.0 real tuning: crops take minutes; the first watered crops (before any harvest) use the 30 s tutorial time.
{const r={};for(const p of ["data/farm-v14.js","src/farm/model.js"])new Function("window",read(p))(r);r.MarsFarmConfig.twoWaterings=false;/* V0.43: legacy one-watering flow; two waterings in tests/water-v430.js */const RC=r.MarsFarmConfig,RM=r.MarsFarmModel,st=RM.fresh();
 check(RC.growthMs.slice(0,4).join()==="120000,150000,180000,240000"&&RC.tutorialGrowthMs===30000,"V0.30 growth table");
 const id=0;st.opened=true;check(RM.apply(st,id,"plant",0,0)&&RM.apply(st,id,"water",0,0)&&st.tiles[id].fast===1&&RM.growMs(st.tiles[id])===30000,"first crop uses tutorial time");
 check(RM.stage(st.tiles[id],30000)===3&&RM.apply(st,id,"harvest",0,30000),"tutorial crop ripe at 30 s");
 check(RM.apply(st,id,"plant",0,30001)&&RM.apply(st,id,"water",0,30001)&&!st.tiles[id].fast&&RM.stage(st.tiles[id],90000)<3&&RM.stage(st.tiles[id],150001)===3,"after first harvest potatoes take 2 min")}
console.log("V0.30 growth assertions ok");
