/* node tests/scene-v161.js: two-step persisted hint and shared measured widths. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const w={};new Function("window",read("src/base/scene-ui.js"))(w);
let checks=0,now=1000,box={left:20,top:50,width:320,height:490},stageBox={left:5,top:20,width:350,height:520};
const check=(v,m)=>{assert.ok(v,m);checks++};
const style=()=>({v:{},getPropertyValue(k){return this.v[k]},setProperty(k,v){this.v[k]=v}});
const stage={getBoundingClientRect:()=>stageBox,style:style()},map={getBoundingClientRect:()=>box},dock={style:style()},hint={},status={},saved={};
const storage=()=>({getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v});
const boot=(key="normal")=>w.createMarsSceneUI({stage,map,dock,hint,status,storage,key,clock:()=>now});
let a=boot();check(hint.textContent==="点击地面移动宇航员，路上走得更快"&&!hint.hidden,"first hint only");
a.building("温室");check(a.step()===0&&status.textContent==="温室","early building cannot skip step one");
now+=2600;a.tick();check(status.hidden,"temporary name clears");
a.road();check(a.step()===1&&hint.textContent==="点击建筑查看名称","road advances second");a.road();check(a.step()===1,"repeat road no skip");
a=boot();check(a.step()===1,"reload retains step one completion");
a.building("仓库");check(hint.hidden&&a.step()===2&&status.textContent==="仓库","building completes hint and shows name");now+=2600;a.tick();check(status.hidden&&hint.hidden,"all guidance disappears");
a=boot();check(hint.hidden,"complete stays hidden on reload");check(boot("tutorial").step()===0,"independent tutorial storage");
check(dock.style.v["--map-width"]==="320px","exact canvas width");check(stage.style.v["--sky-left"]==="123.80000000000001px"||Math.abs(parseFloat(stage.style.v["--sky-left"])-123.8)<.01,"sky starts right of earth");
for(const width of [180,240,375,500]){box={...box,width,height:width*368/240};a.layout();check(dock.style.v["--map-width"]===width+"px","resize matches canvas");check(parseFloat(stage.style.v["--sky-width"])<width,"sky stays within canvas")}
const html=read("index.html"),css=read("src/farm/crt-v141.css");
check(html.includes('id="sky-hints"')&&html.includes('id="base-dock"><section id="sophie-terminal"'),"separate sky and fixed dock");check(html.includes('if(freeNav.go(player,x,y)){baseChrome.road()')&&html.includes('baseChrome.building(hit[3])'),"real interactions drive hints");check(css.includes("width:var(--map-width,100%)")&&css.includes("gap:0")&&css.includes("inset:auto;transform:none;width:100%"),"same width no overlay");
// Hidden Sophie is visually absent but must remain in flex layout; stock stays out of flow.
check(css.includes("#base-dock #sophie-terminal[hidden]{display:block!important;visibility:hidden;pointer-events:none}"),"reserve hidden terminal space");
check(css.includes("#base-dock #sophie-terminal[hidden] *{pointer-events:none!important}"),"hidden controls cannot intercept taps");
check(css.includes("#base-dock:has(#sophie-terminal:not([hidden])):has(#farm-robot-panel:not([hidden])) #farm-panel{position:static}"),"robot panel anchors above entire dock only when Sophie visible");
check(css.includes("#farm-panel .base-popover{position:absolute"),"stock overlay never consumes layout space");
console.log("Base sky hint and console assertions:",checks);
