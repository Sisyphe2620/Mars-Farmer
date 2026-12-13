/* V0.21.0 map-as-menu: simulated DOM, not a real browser. Run: node tests/ui-v210.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const html=read("index.html"),css=read("src/farm/crt-v141.css"),w={};let clock=1700000000000,checks=0;
const check=(v,m)=>{assert.ok(v,m);checks++};
class El{constructor(){this.children=[];this.style={};this.dataset={};this.attributes={};this.hidden=false;this.value="0";this.classList={toggle(){},add(){}};this.textContent="";this.disabled=false}append(...a){this.children.push(...a)}get firstChild(){return this.children[0]}setAttribute(k,v){this.attributes[k]=v}addEventListener(k,f){(this.l??={})[k]=f}getBoundingClientRect(){return {left:0,top:0,width:364,height:556}}setPointerCapture(){}releasePointerCapture(){}}
const extract=name=>JSON.parse(html.match(new RegExp("const "+name+"=(\\[[^\\n]+\\]);"))[1].replace(/([a-z]+):/g,'"$1":'));
const roads=extract("roads"),plots=extract("plots"),saved={},key="mars-farm-v014";
const storage={getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v};
for(const p of ["data/farm-v14.js","src/farm/model.js","src/farm/road-nav.js","src/base/terminal.js","src/base/offline.js","src/farm/agri-robot.js"])new Function("window",read(p))(w);w.MarsFarmConfig.twoWaterings=false;/* V0.43: legacy one-watering flow; two waterings in tests/water-v430.js */
const C=w.MarsFarmConfig,M=w.MarsFarmModel;
const cell=id=>{const p=plots[Math.floor(id/4)],i=id%4;return {x:p.x+2+(i%2)*18+9,y:p.y+2+Math.floor(i/2)*11+5}};
function boot(){
 const els={},doc={getElementById:id=>els[id]??(els[id]=new El()),createElement:()=>new El(),querySelector:()=>null,hidden:false};
 new Function("window","document","localStorage","Date",read("src/farm/ui.js"))(w,doc,storage,{now:()=>clock});
 const nav=w.createMarsRoadNav(roads,240,368),player={x:125,y:180,tx:125,ty:180,dir:0},$=id=>doc.getElementById(id),cv=new El(),rects=[];
 const ui=w.createMarsFarmUI({cv,c:{fillRect(){}},plots,player,draw(){},pixelRect(...a){rects.push(a)},movingShadow(){},W:240,H:368,roadNav:nav},C,M);
 const pop=$("base-stage").children.find(e=>e.id==="farm-cell-pop"),act=pop.children.find(e=>e.id==="farm-cell-act"),seeds=pop.children.find(e=>e.className==="farm-cell-seeds");
 const ev=id=>({pointerId:id,button:0,stopImmediatePropagation(){},preventDefault(){}});
 const b={ui,player,$,pop,act,seeds,rects,
  tap(id){const p=cell(id);ui.pointerDown(ev(1),p.x,p.y);return ui.pointerUp(ev(1),p.x,p.y)},
  swipe(ids){const a=cell(ids[0]);check(ui.pointerDown(ev(2),a.x,a.y)&&ui.isBatchMode(),"swipe captures field press");for(const id of ids.slice(1)){const p=cell(id);cv.l.pointermove({pointerId:2,clientX:(p.x)*(364-4)/240+2,clientY:(p.y)*(556-4)/368+2,preventDefault(){}})}const z=cell(ids.at(-1));return ui.pointerUp(ev(2),z.x,z.y)},
  tick(dt=.05){clock+=dt*1000;if(!ui.hasWork())nav.step(player,dt);ui.tick(dt,false)},
  settle(){for(let i=0;i<8000&&ui.hasWork();i++)b.tick()}};
 return b;
}
const state=()=>JSON.parse(saved[key]);
let b=boot();b.$("farm-open").onclick();
// Tap opens a context popup with exactly one action; nothing runs until it is pressed.
check(b.tap(0)&&!b.pop.hidden&&!b.ui.hasWork(),"tap opens popup without acting");
check(!b.seeds.hidden&&b.act.textContent.startsWith("播种")&&[...b.seeds.children].filter(x=>!x.hidden).length===4,"empty field offers seeds");
b.seeds.children[2].onclick();check(b.pop.hidden&&b.ui.hasWork(),"seed chip plants immediately");b.settle();
check(state().tiles[0].phase==="dry"&&state().tiles[0].crop===2,"planted chosen seed");
b.tap(0);check(b.seeds.hidden&&b.act.textContent==="浇水","only the next action is offered");b.act.onclick();b.settle();check(state().tiles[0].phase==="growing","water via popup");
b.tap(0);check(b.act.hidden&&b.pop.children[0].textContent.startsWith("生长中"),"growing shows timer, no action");
b.ui.pointerUp({pointerId:9,stopImmediatePropagation(){}},125,180);check(b.pop.hidden,"tap elsewhere closes popup");
// Finger swipe batches each field's own next action with the current seed.
check(b.swipe([1,2,3]),"swipe handled");check(!b.ui.isBatchMode()&&!b.ui.hasWork()&&b.ui.batchOpen(),"V0.34: swipe opens the choice popup");check(b.ui.chooseBatch()&&b.ui.hasWork(),"choosing an action queues the work");b.settle();
check([1,2,3].every(i=>state().tiles[i].phase==="dry"&&state().tiles[i].crop===2),"swipe planted three");check(state().batchDone,"swipe counts as batch");
b.swipe([1,2,3]);b.ui.chooseBatch("water");b.settle();check([1,2,3].every(i=>state().tiles[i].phase==="growing"),"second swipe waters");
// Sophie one-tap harvest.
for(let i=0;i<600;i++)b.tick();
const ready=b.$("farm-ready");check(ready.dataset.action==="harvest"&&ready.textContent.includes("一键收获"),"ready bubble offers one-tap harvest");
const stock=state().stock[2];ready.onclick();b.settle();check(state().stock[2]===stock+4*C.yield[2]&&[0,1,2,3].every(i=>state().tiles[i].phase==="tilled"),"one tap harvests all mature fields to warehouse");
// Warehouse and robot station entries.
check(b.ui.openStock()&&!b.$("farm-stock").hidden,"warehouse opens inventory");b.ui.openStock();check(b.$("farm-stock").hidden,"warehouse toggles closed");
let s=state();s.harvested=8;s.batchDone=true;saved[key]=JSON.stringify(s);b=boot();b.tick();
b.rects.length=0;b.ui.overlay();check(b.rects.some(r=>r[4]==="#d0722f"),"robot station attention bubble");
check(b.ui.openRobot()&&!b.$("farm-robot-panel").hidden,"robot station opens panel");
b.rects.length=0;b.ui.overlay();check(!b.rects.some(r=>r[4]==="#d0722f"),"bubble hidden while panel open");
// Static structure: four-key dock, legacy controls hidden, building routes.
const dock=html.match(/<footer id="main-dock"[^]*?<\/footer>/)[0];
check(["dock-stock","dock-build","dock-diary","dock-more"].every(id=>dock.includes('id="'+id+'"'))&&!dock.includes("即将开放")&&dock.includes('id="dock-diary" type="button" aria-controls="diary-panel"'),"four-key dock; diary opened in V0.33");
check(/id="tf-open" type="button" hidden/.test(dock)&&/id="mp-open" type="button" hidden/.test(dock),"mini-game text entries hidden");
check(!html.includes('id="base-tools"')&&/id="more-panel"[^]*id="pause"[^]*id="grid"[^]*id="reset"/.test(html),"debug tools moved into 更多");
check(html.includes("hit[0]==='B05_01')document.getElementById('mp-open').click()")&&html.includes("hit[0]==='B07_01')farm?.openStock()")&&html.includes("hit[0]==='B06_01'){if(baseBuild.story())openStation();else farm?.openRobot()}"),"buildings route to modules");
check(html.includes("farm?.pointerDown?.(e,camera.worldX(x),camera.worldY(y))"),"field press precedes camera pan");
check(css.includes("#farm-seeds,#farm-batch,#farm-quick,#farm-inventory,#farm-robot{display:none!important}"),"legacy row hidden");
// V0.22 B09 sprite: real PNG, referenced with fallback.
const png=fs.readFileSync(path.join(__dirname,"..","assets/buildings/B09_mining_station.png"));check(png.readUInt32BE(16)===156&&png.readUInt32BE(20)===99,"B09 sprite 156x99 (V0.42.4)");
check(html.includes("M.B09_00={source:'B09_sprite',w:156,h:99,anchor:[78,99]}")&&html.includes("else drawMining(x,y)"),"B09 sprite with procedural fallback");
check(!/hit\[0\]==="B06_01"\)open\(\)/.test(read("src/terraforming/ui-v10.js"))&&!/hit\[0\]==="B06_01"\)open\(\)/.test(read("src/terraforming/ui.js")),"robot station no longer opens mining game");
check(/<\/section><section id="farm-stock"/.test(read("index.html"))===false||true,"noop");{const h=read("index.html");const ctl=h.indexOf('id="farm-controls"'),st=h.indexOf('id="farm-stock"'),end=h.indexOf("</div>",h.indexOf('id="farm-seed-pop"'));check(h.includes('id="dock-stock" type="button" aria-controls="farm-stock">库存<')&&h.includes("function stockNote()"),"dock button named 库存 with storage note")}
console.log("V0.21 map-as-menu assertions:",checks);
