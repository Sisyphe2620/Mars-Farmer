/* Warehouse door visual timeline and atlas clipping checks. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const w={};for(const p of ["data/farm-v14.js","src/base/warehouse-door.js"])new Function("window",read(p))(w);
const C=w.MarsFarmConfig.warehouseDoor,d=w.createMarsWarehouseDoor(C);
let n=0;function check(v,m){assert.ok(v,m);n++}
const near={x:191,y:335,delivering:true},far={x:125,y:200,delivering:false};
check(d.state()==="closed","closed initially");
d.update(.1,[{...near,delivering:false}]);check(d.state()==="closed","idle passer does not request open");
d.update(.1,[{x:175,y:335,delivering:true}]);check(d.state()==="opening"&&d.openness()>0&&d.openness()<1,"delivery approach opens");
d.update(.25,[near]);check(d.openness()===1&&d.state()==="open","fully open");
d.update(10,[{...near,delivering:false}]);check(d.openness()===1,"completed delivery stays open while actor nearby");
d.update(.2,[far]);check(d.openness()===1,"close delay");
d.update(.25,[far]);check(d.state()==="closing"&&d.openness()<1,"departure closes");
const before=d.openness();d.update(.1,[near]);check(d.openness()>before,"next delivery reverses closing smoothly");
d.update(.3,[near]);d.update(.5,[far,{x:190,y:335,delivering:false}]);check(d.openness()===1,"second visitor keeps open");
d.update(1,[far]);check(d.state()==="closed"&&d.openness()===0,"all gone closes");
const calls=[],ctx={fillRect(...a){calls.push(["rect",...a])},drawImage(...a){calls.push(["image",...a])}},atlas={},sprite={x:78,y:402,w:111,h:58,anchor:[55,58]};
d.draw(ctx,atlas,sprite,191,326,2);check(calls.length===0,"closed sprite unchanged");
d.update(.15,[near]);d.draw(ctx,atlas,sprite,191,326,2);
const q=C.spriteRect,img=calls.find(a=>a[0]==="image");check(q.x>=0&&q.y>=0&&q.x+q.w<=sprite.w&&q.y+q.h<=sprite.h,"crop inside sprite");
check(img&&img[3]===sprite.y+q.y+Math.round(q.h*d.openness())&&img[5]<q.h,"original slats lift using clipped atlas source");
calls.length=0;d.update(.3,[near]);d.draw(ctx,atlas,sprite,191,326,2);check(!calls.some(a=>a[0]==="image")&&calls.length===2,"full open dark cavity no slats");
const html=read("index.html"),ui=read("src/farm/ui.js");
check(html.includes("warehouseDoor.update(dt,farm?.warehouseVisitors()||[])")&&ui.includes('delivering:active?.phase==="deliver"'),"live delivery drives animation");
check(html.includes("if(o.id==='B07_01'&&Math.abs(o.x-window.MarsFarmConfig.warehouseDoor.x)<.5")&&html.indexOf("objects.sort")<html.indexOf("warehouseDoor.draw"),"door in building depth order");
check(ui.includes('delivering:agri.r.task?.phase==="deliver"'),"future robot delivery uses same input");
console.log("Warehouse shutter assertions:",n);
