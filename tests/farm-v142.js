/* node tests/farm-v142.js — dialogue and greeting simulation */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const w={};for(const p of ["data/farm-v14.js","src/farm/model.js","src/farm/bob-encounter.js"])new Function("window",read(p))(w);
w.MarsFarmConfig.growthMs=[12000,16000,20000,24000];w.MarsFarmConfig.tutorialGrowthMs=0; // V0.30.0: logic tests keep the V0.14 timing fixture
let n=0;function check(v,m){assert.ok(v,m);n++}
const C=w.MarsFarmConfig,M=w.MarsFarmModel,g=w.createMarsBobEncounter(C.bobEncounter),p={x:125,y:280},r={x:137,y:280};
const s=M.fresh();check(M.guide(s,0).msg.includes("我是 Sophie"),"intro name");check(M.guide(s,0).msg.includes("打开种子箱"),"intro instruction");s.opened=true;check(M.guide(s,0).msg.includes("基因适应性改造"),"adapted seeds");check(M.guide(s,0).key==="plant","direct sow");
check(!M.apply(s,0,"till",0,0),"already prepared");
for(let k=0;k<4;k++){if(k>=2){check(!M.robotReady(s),"not yet unlocked");check(M.apply(s,k*4,"till",k,0),"till one");check(s.tiles.slice(k*4,k*4+4).map(q=>q.phase).join()==="tilled,raw,raw,raw","only one prepared");check(s.tiles[k*4+1].phase==="raw","next raw cell remains independent");for(let j=1;j<4;j++)check(M.apply(s,k*4+j,"till",k,0),"till remaining cell");check(s.tiles.slice(k*4,k*4+4).every(q=>q.phase==="tilled"),"all four individually prepared")}for(let j=0;j<4;j++)check(M.apply(s,k*4+j,"plant",k,0),"plant");for(let j=0;j<4;j++)check(M.apply(s,k*4+j,"water",k,0),"water");}
check(M.guide(s,1000).key==="wait","wait");check(M.guide(s,24000).key==="harvest","harvest");
for(let k=0;k<4;k++)check(M.apply(s,k*4,"harvest",k,24000),"harvest");
check(!M.robotReady(s),"four deliveries insufficient");for(let k=0;k<4;k++)check(M.apply(s,k*4+1,"harvest",k,24000),"additional harvest");check(M.guide(s,24000).key==="batch","batch reminder");s.batchDone=true;check(M.guide(s,24000).key==="done","free mode");
g.update(0,p,r);check(g.visible(0).join()==="astronaut","first speaker");check(g.visible(.64).join()==="astronaut","reply delay");check(g.visible(.66).join()==="astronaut,robot","both speak");check(g.visible(2.2).join()==="robot","reply remains");check(g.visible(2.9).length===0,"expired");for(let t=3;t<10;t+=.1){g.update(t,p,r);check(g.visible(t).length===0,"no repeat when nearby")}
r.x=180;g.update(10,p,r);r.x=137;g.update(11,p,r);check(!g.visible(11).length,"robot moving alone doesn't rearm");p.y=300;g.update(12,p,r);p.y=280;g.update(13,p,r);check(!g.visible(13).length,"small movement doesn't rearm");p.y=320;g.update(14,p,r);p.y=280;g.update(15,p,r);check(g.visible(15).join()==="astronaut","leave and return rearm");check(g.visible(15.7).length===2,"second reply");
let words=[];const ctx={save(){},restore(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},fillText(v,x,y){words.push({v,x,y})}};
g.draw(ctx,15.7,p,r,240);check(words.length===2&&words.every(v=>v.v==="Hi, Bob"),"exact two greetings");check(Math.abs(words[0].x-words[1].x)>=43||Math.abs(words[0].y-words[1].y)>=13,"bubbles don't overlap");g.reset();check(!g.visible(16).length,"reset clears bubbles");
const html=read("index.html");check(html.includes("SOPHIE / CRT-01"),"terminal identity");check(html.includes("bobEncounter.update(t,player,initialRobot())")&&html.includes("bobEncounter.draw(c,t,player,initialRobot(),W)"),"same position used");check(html.includes("V0.40.10"),"version");console.log("Sophie/Bob assertions:",n);
