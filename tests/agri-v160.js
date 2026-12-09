/* Run node tests/offline-v155.js: deterministic wall clock, actual road paths, reload. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const html=read("index.html"),w={};let clock=1700000000000,checks=0;
const check=(v,m)=>{assert.ok(v,m);checks++};
class El{constructor(){this.children=[];this.style={};this.dataset={};this.attributes={};this.hidden=false;this.value="0";this.classList={toggle(){}};this.textContent="";this.disabled=false}append(...a){this.children.push(...a)}get firstChild(){return this.children[0]}setAttribute(k,v){this.attributes[k]=v}addEventListener(){}getBoundingClientRect(){return {left:0,top:0,width:364,height:556}}}
const extract=name=>JSON.parse(html.match(new RegExp("const "+name+"=(\\[[^\\n]+\\]);"))[1].replace(/([a-z]+):/g,'"$1":'));
const roads=extract("roads"),plots=extract("plots"),saved={};
const storage={getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},key="mars-farm-v014";
for(const p of ["data/farm-v14.js","src/farm/model.js","src/farm/road-nav.js","src/base/terminal.js","src/base/offline.js","src/farm/agri-robot.js"])new Function("window",read(p))(w);
const C=w.MarsFarmConfig,M=w.MarsFarmModel;
function boot(){
 const els={},doc={getElementById:id=>els[id]??(els[id]=new El()),createElement:()=>new El(),querySelector:()=>null,hidden:false};
 new Function("window","document","localStorage","Date",read("src/farm/ui.js"))(w,doc,storage,{now:()=>clock});
 const nav=w.createMarsRoadNav(roads,240,368),player={x:125,y:180,tx:125,ty:180,dir:0},$=id=>doc.getElementById(id);
 const ui=w.createMarsFarmUI({cv:new El(),c:{fillRect(){}},plots,player,draw(){},pixelRect(){},movingShadow(){},W:240,H:368,roadNav:nav},C,M);
 return {ui,player,nav,doc,$,tap:(x,y)=>ui.pointerUp({stopImmediatePropagation(){}},x,y),tick(dt=.05){clock+=dt*1000;if(!ui.hasWork())nav.step(player,dt);ui.tick(dt,false)}};
}
const state=()=>JSON.parse(saved[key]);
function select(b,ids){b.$("farm-batch").onclick();b.$("farm-quick").onclick();for(const i of ids)b.$("farm-quick-grid").children[i].onclick();b.$("farm-confirm").onclick()}

// Run the real foreground clock, including repeated warehouse trips.
let s=M.fresh();s.opened=true;s.guide=false;s.tiles.forEach((q,i)=>{if(i<8)Object.assign(q,{phase:"growing",crop:0,wateredAt:clock-60000})});
saved[key]=JSON.stringify(s);let b=boot();select(b,[0,1,2,3]);check(state().work.queue.length===4,"four mature queued");for(let i=0;i<6000&&b.ui.hasWork();i++)b.tick();
check(!b.ui.hasWork()&&state().stock[0]===8&&state().harvested===4,"four foreground warehouse round trips");
check(!state().work&&b.player.x===191&&b.player.y===335,"queue cleared only after final delivery");
s=M.fresh();s.opened=true;s.guide=false;s.training=[15,15,15,15];s.harvestMask=15;s.batchDone=true;
s.tiles[0]={phase:"dry",crop:0,wateredAt:0};s.tiles[4]={phase:"dry",crop:1,wateredAt:0};saved[key]=JSON.stringify(s);b=boot();
check(!b.ui.robotActor(),"not auto unlocked");b.$("farm-robot").onclick();check(!b.$("farm-robot-panel").hidden&&b.$("sophie-terminal").hidden,"independent robot panel");b.$("farm-robot-activate").onclick();check(state().agri.enabled&&b.ui.robotActor(),"activate");
b.$("farm-robot-plots").children[1].onclick();b.$("farm-robot-close").onclick();clock+=60000;b=boot();
check(state().tiles[0].phase==="growing"&&state().tiles[4].phase==="dry","assigned plots only offline");check(state().agri.count===1&&state().tiles[0].wateredAt<clock,"historical irrigation");b=boot();check(state().agri.count===1,"no duplicate water");
b.$("farm-robot").onclick();b.$("farm-robot-plots").children[1].onclick();b.$("farm-robot-switch").onclick();b.$("farm-robot-close").onclick();clock+=60000;b=boot();check(state().tiles[4].phase==="dry","switch off persists");
b.$("farm-robot").onclick();b.$("farm-robot-switch").onclick();b.$("farm-robot-close").onclick();b.tap(75,185);for(let i=0;i<1500&&b.ui.hasWork();i++)b.tick();check(state().tiles[4].phase==="growing"&&state().agri.count===1,"manual priority no double water");
check(state().stock.every(n=>n===0),"irrigation no stock credit");check(state().tiles[1].phase==="tilled","no unapproved planting");
console.log("Agricultural robot and foreground batch assertions:",checks);
