/* Run: node tests/farm-v141.js. DOM/clock simulation, not browser visual verification. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const html=read("index.html"),w={};let clock=1700000000000;
class El{
 constructor(){this.children=[];this.style={};this.dataset={};this.attributes={};this.hidden=false;this.value="0";this.classList={toggle(){}};this.events={};this.textContent="";this.disabled=false;}
 append(...x){this.children.push(...x)}get firstChild(){return this.children[0]}setAttribute(k,v){this.attributes[k]=v}addEventListener(k,v){this.events[k]=v}getBoundingClientRect(){return {left:0,top:0,width:364,height:556}}setPointerCapture(){}releasePointerCapture(){}
}
const els={},doc={getElementById:id=>els[id]??(els[id]=new El()),createElement:()=>new El(),querySelector:()=>null};
doc.getElementById("farm-quick-grid").hidden=true;
const saved={},localStorage={getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v};
for(const p of ["data/farm-v14.js","src/farm/model.js","src/farm/road-nav.js","src/base/terminal.js","src/farm/ui.js"])new Function("window","document","localStorage","Date",read(p))(w,doc,localStorage,{now:()=>clock});
const extract=name=>JSON.parse(html.match(new RegExp("const "+name+"=(\\[[^\\n]+\\]);"))[1].replace(/([a-z]+):/g,'"$1":'));
const roads=extract("roads"),plots=extract("plots"),nav=w.createMarsRoadNav(roads,240,368),player={x:125,y:180,tx:125,ty:180};
let checks=0;const check=(v,msg)=>{assert.ok(v,msg);checks++};
const marks=[],pixels=[],cv=new El(),ui=w.createMarsFarmUI({cv,c:{fillStyle:"",fillRect(...args){marks.push([this.fillStyle,...args])}},plots,player,draw(){},pixelRect(...args){pixels.push(args)},movingShadow(){},W:240,H:368,roadNav:nav,seedIcon:()=>null},w.MarsFarmConfig,w.MarsFarmModel);
const state=()=>JSON.parse(saved["mars-farm-v014"]),tap=(x,y)=>ui.pointerUp({stopImmediatePropagation(){}},x,y);
function tick(dt=.05){clock+=dt*1000;nav.step(player,dt);ui.tick(dt,false);check(nav.onRoad(player.x,player.y),"off road")}
function settle(){for(let i=0;i<400;i++)tick()}
const $=id=>doc.getElementById(id),hint=$("farm-hint"),cards=$("farm-seed-cards"),grid=$("farm-quick-grid");
check(hint.textContent.length===1,"initial typing");tick(.15);check(hint.textContent.length>1,"typing advances");hint.onclick();check(hint.dataset.typing==="false","skip typing");
$("farm-open").onclick();check(state().opened,"opened");check(cards.children.length===4,"four seed cards");cards.children[2].onclick();check($("farm-seed").value==="2","seed choice");
check(tap(15,185),"expanded hit");settle();check(state().tiles[0].phase==="dry"&&state().tiles[0].crop===2,"direct plant");tap(28,185);let sawPose=false,sawWater=false;for(let i=0;i<400;i++){tick();if(ui.waterPose()){sawPose=true;check(state().tiles[0].phase==="dry","water not credited before animation");check(player.dir===(ui.waterPose().sign>0?0:3)&&!player.walk,"faces target on road");marks.length=0;pixels.length=0;ui.groundOverlay();check(marks.some(m=>m[0]==="#f5db83"),"active frame on ground");check(!pixels.some(a=>a[4]==="#b6d6d7"||a[4]==="#85b6c2"),"no water particles in ground layer");marks.length=0;pixels.length=0;ui.overlay();check(marks.length===0,"no active frame over actor");if(pixels.some(a=>a[4]==="#b6d6d7"||a[4]==="#85b6c2"))sawWater=true}}check(sawPose&&sawWater&&!ui.waterPose()&&state().tiles[0].phase==="growing","water pose particles and completion");clock+=21000;ui.tick(.05,false);
check($("farm-ready").textContent.includes("1 格作物已成熟"),"ready count");$("farm-guide").onclick();marks.length=0;ui.groundOverlay();check(marks.some(m=>["#c6f68e","#76b85c"].includes(m[0])),"ready mark with guide hidden");check($("farm-ready").textContent.includes("1 格"),"ready with guide hidden");marks.length=0;ui.overlay();check(marks.length===0,"no mature frame over actor");
tap(28,185);settle();check(state().stock[2]===3&&state().tiles[0].phase==="tilled","harvest delivery");check(player.y===335,"warehouse road");
$("farm-quick").onclick();check(!grid.hidden&&grid.children.length===16,"large field grid");grid.children[1].onclick();settle();check(state().tiles[1].phase==="dry","quick plant");
$("farm-batch").onclick();$("farm-quick").onclick();grid.children[2].onclick();grid.children[3].onclick();check($("farm-confirm").textContent.includes("2 格"),"batch quick select");$("farm-confirm").onclick();settle();check(state().tiles[4].phase==="dry"&&state().tiles[5].phase==="dry","batch plant");
check(ui.soilRegions(plots[2]).length===0,"raw plot no soil");
function batchPick(indices){$("farm-batch").onclick();$("farm-quick").onclick();for(const i of indices)grid.children[i].onclick();check($("farm-confirm").textContent.includes(indices.length+" 格"),"batch exact count");$("farm-confirm").onclick();settle()}
batchPick([8]);check(state().tiles.slice(8,12).map(q=>q.phase).join()==="tilled,raw,raw,raw","one selected raw cell only");check(ui.soilRegions(plots[2]).length===1&&ui.soilRegions(plots[2])[0].w===22,"soil renders one quadrant");
batchPick([9,12]);check(state().tiles.slice(8,12).map(q=>q.phase).join()==="tilled,tilled,tilled,raw","two same plot selected only");check(ui.soilRegions(plots[2]).length===3,"three distinct soil regions");
batchPick([13]);check(state().tiles.slice(8,12).every(q=>q.phase==="tilled")&&ui.soilRegions(plots[2])[0].w===44,"full patch seamless");
check(state().tiles.slice(12,16).every(q=>q.phase==="raw"),"other plot unchanged");
check(w.MarsFarmModel.restore(JSON.stringify(state())).tiles.slice(12,16).every(q=>q.phase==="raw"),"save preserves raw cells");
const frameCode=html.slice(html.indexOf("function render(){"),html.indexOf("function loop(ts)"));check(frameCode.indexOf("farm.groundOverlay()")>frameCode.indexOf("plots.forEach(fieldCrops)")&&frameCode.indexOf("farm.groundOverlay()")<frameCode.indexOf("objects.sort"),"field frames drawn after crops before actor sprites");check(html.includes("render();if(farm)farm.overlay();bobEncounter.draw"),"held effects and speech above scene");
check(html.includes("farm.soilRegions(p)")&&html.includes("farm?.waterPose()"),"render uses soil regions and pose");
check(html.includes("y:280"),"robot road");for(let t=0;t<15;t+=.05)check(nav.onRoad(137+Math.abs((t*15)%70-35),280),"robot road points");
check(read("src/farm/crt-v141.css").includes("min-height:48px"),"seed size");check(html.includes("V0.15.3"),"version");
for(const x of [28,46,75,93])for(const y of [173,207,240]){const actor={x:125,y:180};for(const [a,b] of [[x,y],[191,335],[125,180]]){check(nav.go(actor,a,b),"path exists");for(let i=0;actor.route.length&&i<2000;i++){nav.step(actor,.025);check(nav.onRoad(actor.x,actor.y),"off road")}check(!actor.route.length&&Math.hypot(actor.x-a,actor.y-b)<1.01,"arrival")}}
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new Function(m[1]);
console.log("Farm road/CRT regression assertions:",checks);
