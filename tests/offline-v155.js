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
let b=boot();b.$("farm-open").onclick();select(b,[0,1,2,3]);check(state().work.queue.length===4,"queued jobs immediately durable");
clock+=1000;b=boot();check(state().work&&state().work.active.phase==="walk","short absence resumes partial route");
check(state().tiles.slice(0,2).every(q=>q.phase==="tilled"),"short absence no instant plant");
clock+=120000;b=boot();check([0,1,4,5].every(i=>state().tiles[i].phase==="dry"),"offline batch plant completed");
check(state().seeds[0]===2&&!state().work,"four seeds exactly once");b=boot();check(state().seeds[0]===2,"reload no duplicate plant");
select(b,[0,1,2,3]);const waterStart=clock;clock+=120000;b=boot();let s=state();
check([0,1,4,5].every(i=>s.tiles[i].phase==="growing"&&M.stage(s.tiles[i],clock)===3),"offline watering and growth");
check(s.tiles[0].wateredAt>waterStart&&s.tiles[0].wateredAt<clock,"historical watering timestamp");
check(s.tiles[0].wateredAt<s.tiles[1].wateredAt,"sequential water completion");
select(b,[0,1,2,3]);clock+=1000;b=boot();check(state().stock[0]===0,"no credit before delivery");
clock+=120000;b=boot();check(state().stock[0]===8&&state().seeds[0]===6&&state().harvested===4,"all deliveries exactly once");
check(b.player.x===191&&b.player.y===335,"actor at warehouse");b=boot();check(state().stock[0]===8,"no repeat on refresh");
select(b,[8,9]);b.tick();b.ui.checkpoint();const start=clock;b.doc.hidden=true;clock+=120000;b.ui.tick(.05,false);check(state().tiles[8].phase==="raw","hidden tick no premature credit");b.doc.hidden=false;b.ui.resume(clock,true);check(state().tiles[8].phase==="tilled"&&state().tiles[9].phase==="tilled"&&state().tiles[10].phase==="raw","same tab catchup exact selected cells");
select(b,[12]);b.ui.cancelJobs();clock+=120000;b=boot();check(state().tiles[10].phase==="raw"&&!state().work,"cancel persists");
select(b,[12]);b.ui.setPaused(true);clock+=120000;b=boot();check(state().tiles[10].phase==="raw"&&state().work,"manual pause not credited on reload");clock+=120000;b.ui.resume(clock,true);check(state().tiles[10].phase==="tilled","resumed task completes");
const old=M.fresh();old.opened=true;old.seeds[0]=1;saved[key]=JSON.stringify(old);b=boot();select(b,[0,1,2]);clock+=120000;b=boot();check(state().seeds[0]===0&&state().tiles.filter(q=>q.phase==="dry").length===1&&!state().work,"skip seed shortages");
const invalid=M.fresh();invalid.opened=true;invalid.stock[0]=7;invalid.work={at:clock-10000,queue:[{id:999,op:"harvest",crop:0}],actor:{x:125,y:180,route:[]}};saved[key]=JSON.stringify(invalid);b=boot();check(b.$("farm-stock-rows").children[0].children[1].textContent==="7","invalid job does not erase farm");
check(html.includes("visibilitychange")&&html.includes("pagehide")&&html.includes("farm?.resume()"),"lifecycle integration");
console.log("Offline regression assertions:",checks);
