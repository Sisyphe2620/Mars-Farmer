/* Node: node tests/mars-pig-v011.js */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const model=require("../src/mars-pig/model.js");
const assert=require("node:assert/strict");
let cleared=0,moves=0,collisions=0,shuffles=0;
for(let l=0;l<2;l++)for(let seed=0;seed<128;seed++){
 const s=model.create(l,seed),solution=model.solve(s);assert(s.pigs.every(p=>model.fits(p,s.pigs,s.cols,s.rows)));assert.equal(new Set(s.pigs.flatMap(p=>model.cells(p).map(c=>c.join(",")))).size,60);assert.equal(solution?.length,s.pigs.length);
 for(const id of solution){assert.equal(model.act(s,id).kind,"exit");moves++}
 assert.equal(s.phase,"won");assert.equal(s.lives,3);assert.equal(model.settle(s,12,()=>.2).herd,15);cleared++;
 const t=model.create(l,seed),p=t.pigs.find(p=>model.path(p,t.pigs,t.cols,t.rows).hit);
 if(p){for(let i=0;i<3;i++){assert.equal(model.act(t,p.id).kind,"collision");collisions++}assert.equal(t.phase,"lost");assert.equal(model.settle(t,1,()=>.9).herd,0);assert.equal(model.act(t,p.id),null)}
 const u=model.create(l,seed);assert(model.shuffle(u));assert(model.solve(u));assert(u.pigs.every(p=>model.fits(p,u.pigs,u.cols,u.rows)));assert(!model.shuffle(u));shuffles++;
 assert.equal(model.act(u,u.pigs[0].id,"teleport").kind,"teleport");assert.equal(u.skills.teleport,0);assert(model.solve(u));
 const before=JSON.stringify(u.pigs),turn=u.turn,lives=u.lives,id=model.hint(u);assert(id!==null);assert(!model.path(u.pigs.find(p=>p.id===id),u.pigs,u.cols,u.rows).hit);assert.equal(JSON.stringify(u.pigs),before);assert.equal(u.turn,turn);assert.equal(u.lives,lives);assert.equal(u.skills.hint,0);assert.equal(model.hint(u),null);assert(model.solve(u));
}
function run(model,ui,initialHerd=null,roll=null,dense=false,idleCheck=false){
const raw=model;model={...raw,settle:(s,h)=>raw.settle(s,h,()=>roll===null?(s.phase==="won"?.2:.9):roll)};
const assert=(v,m)=>{if(!v)throw Error(m)};
const ids={},events={},store={},queue=[],draws=[],labels=[],impactRects=[],labelPositions=[],hintRects=[],frameOffsets=[],clipOffsets=[],pigOffsets=[];let clock=0;
const ctx=new Proxy({},{get(t,k){return k in t?t[k]:(...a)=>{if(k==="setTransform"){t.matrix=a;if(a[0]!==1&&a[3]!==1)clipOffsets.push(a.slice(4));}else if(k==="drawImage"){if(a.length===9&&a[1]===0&&a[2]===0&&a[3]===256&&a[4]===36)frameOffsets.push(t.matrix.slice(4));if(a[0]===atlas||a[0].marsLongPig)pigOffsets.push(t.matrix.slice(4));assert(a.slice(1).every(Number.isInteger),"fractional source/destination");if(a.length===9){assert(a[3]>0&&a[4]>0&&a[7]>0&&a[8]>0,"empty image rectangle");if(a[0].naturalWidth===256)assert(a[1]+a[3]<=256&&a[2]+a[4]<=266,"atlas source bounds")}draws.push(a)}else if(k==="fillText"){labels.push(a[0]);labelPositions.push(a)}else if(k==="fillRect"&&t.fillStyle==="#e3ff8b"){hintRects.push(a)}else if(k==="fillRect"&&["#542b29","#67332b","#b96d46","#d28a58"].includes(t.fillStyle)){impactRects.push([t.fillStyle,...a])}else if(k==="getImageData"||k==="createImageData"){const w=k==="getImageData"?a[2]:a[0],h=k==="getImageData"?a[3]:a[1],data=new Uint8ClampedArray(w*h*4);for(let j=0;j<data.length;j+=4){data[j]=70;data[j+1]=180;data[j+2]=45;data[j+3]=255}return {data}}}},set(t,k,v){t[k]=v;return true}});
function el(tag="div"){return {tag,id:"",children:[],style:{},attrs:{},hidden:false,disabled:false,open:false,setAttribute(k,v){this.attrs[k]=v;if(k==="open")this.open=true},removeAttribute(k){delete this.attrs[k];if(k==="open")this.open=false},append(...items){this.children.push(...items);for(const e of items){e.parent=this;if(e.id)ids[e.id]=e}},remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)},replaceChildren(){this.children=[]},addEventListener(k,f){this["on"+k]=f},showModal(){this.open=true},close(){this.open=false},getContext(){return ctx},set innerHTML(t){for(const m of t.matchAll(/<(\w+)[^>]*id="([^"]+)"/g)){const a=el(m[1]);a.id=m[2];ids[a.id]=a}},get innerHTML(){return ""}}}
const document={head:el(),body:el(),createElement:el,getElementById:k=>ids[k]};ids["mp-open"]=el("button");
const win={innerWidth:390,innerHeight:844,devicePixelRatio:3,addEventListener(k,f){events[k]=f},setInterval(f){events.idle=f}};
const M={};for(let i=0;i<16;i++)M["C04_"+String(i).padStart(2,"0")]={x:0,y:0,w:32,h:32};for(let i=0;i<4;i++)M["C03_0"+i]={x:i*32,y:32,w:32,h:32};for(let i=0;i<4;i++)M["C01_0"+i]={x:i*32,y:64,w:32,h:48};for(let i=0;i<16;i++)M["C02_"+String(i).padStart(2,"0")]={x:i*32,y:112,w:32,h:48};M.C06_00={x:0,y:0,w:32,h:32};
const atlas={complete:true,naturalWidth:512,addEventListener(){}},cv={addEventListener(k,f){events["base-"+k]=f}},objectAt=()=>["B05_01"];
if(initialHerd!==null)store["mars-pig-v011"]=JSON.stringify({herd:initialHerd});
const localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};
const perf={now:()=>clock},requestAnimationFrame=f=>{queue.push(f);return queue.length};
const g={MarsPigModel:model},Image=function(){this.complete=true;this.naturalWidth=256;this.naturalHeight=266;Object.defineProperty(this,"src",{set(v){assert(!v.startsWith("data:image/png"),"adult atlas must not depend on async Image loading")}})};
new Function("globalThis","document","window","Image","M","atlas","cv","objectAt","localStorage","performance","requestAnimationFrame",ui)(g,document,win,Image,M,atlas,cv,objectAt,localStorage,perf,requestAnimationFrame);
const get=k=>ids[k],hit=()=>get("mp-hit").children;function click(prefix){const b=hit().find(b=>b.attrs["aria-label"].startsWith(prefix));assert(b&&!b.disabled,"click "+prefix);b.onclick()}
function flush(){let n=0;while(queue.length){assert(n++<400,"animation stuck");clock+=50;queue.shift()(clock)}}
ids["mp-open"].onclick();assert(get("mp-dialog").open,"open");assert(hit().length===model.config.levels[0].count+3,"first count");
for(const [w,h,dpr] of [[320,568,2],[375,667,2],[390,844,3],[430,932,3],[1000,800,1]]){win.innerWidth=w;win.innerHeight=h;win.devicePixelRatio=dpr;events.resize();assert(get("mp-canvas").width===Math.round(Math.min(w,440)*dpr),"native backing width");assert(get("mp-canvas").height===Math.round(parseFloat(get("mp-canvas").style.height)*dpr),"native backing height");assert(get("mp-canvas").height>=350,"canvas height");for(const b of hit()){const numbers=[...b.style.cssText.matchAll(/([\d.]+)%/g)].map(m=>+m[1]);assert(numbers.length===4&&numbers.every(v=>v>=0&&v<=100)&&numbers[0]+numbers[2]<=100.1&&numbers[1]+numbers[3]<=100.1,"hit box");if(b.attrs["aria-label"].startsWith("火星猪 ")){const dir=b.attrs["aria-label"].slice(-1),ratio=numbers[2]*get("mp-canvas").width/(numbers[3]*get("mp-canvas").height);assert(Math.abs(ratio-("左右".includes(dir)?2:.5))<.02,"rectangular hit box") }}}
if(idleCheck){
 const summary=[];
 for(const count of [30,112]){
  if(count===112)for(let k=0;k<4;k++)get("mp-density").onclick();
  const snapshot=()=>JSON.stringify(hit().map(b=>[b.attrs["aria-label"],b.style.cssText,b.disabled]));
  const before=snapshot(),saved=store["mars-pig-v011"];let peak=0,animated=0,quiet=0;const changed=new Set();
  for(let k=0;k<120;k++){
   const at=draws.length;clock+=170;events.idle();
   const sprites=draws.slice(at).filter(a=>a[0].marsLongPig);
   assert(sprites.length===count,"idle preserves pig count");
   let moving=0;
   for(let j=0;j<sprites.length;j++)if(sprites[j][1]>0){moving++;changed.add(j)}
   peak=Math.max(peak,moving);if(moving)animated++;else quiet++;
   assert(moving<=Math.min(10,Math.ceil(count*.10)),"bounded idle sprites");
   assert(snapshot()===before&&!queue.length&&store["mars-pig-v011"]===saved,"idle leaves inputs, logic, storage and animation queue unchanged");
  }
  assert(animated>=35&&quiet>0&&changed.size>1&&peak>=2,"more frequent varied intermittent idle");
  summary.push({count,peak,animated,quiet,distinct:changed.size});
 }
 const b=raw.create(5),ready=b.pigs.find(p=>!raw.path(p,b.pigs,b.cols,b.rows).hit);
 click("火星猪 "+(ready.id+1)+" 朝");assert(queue.length===1,"idle never delays click");
 const at=draws.length;clock+=170;events.idle();assert(draws.length===at,"busy timer does not repaint");flush();
 get("mp-back").onclick();const closed=draws.length;clock+=170;events.idle();assert(draws.length===closed,"closed timer does not repaint");
 return summary;
}
if(dense){
 const saved=store["mars-pig-v011"], counts=[40,50,60,112];
 for(let l=2;l<model.config.levels.length;l++){
  const drawAt=draws.length;get("mp-density").onclick();
  const b=raw.create(l),n=counts[l-2];assert(hit().length===n+3,"dense touch count");assert(get("mp-note").textContent.includes("密度 "+n+"头"),"dense status");
  const images=draws.slice(drawAt).filter(a=>a[0].marsLongPig);
  for(const variant of ["normal","jelly","chocolate"])assert(images.filter(a=>a[0].marsPigVariant===variant).length===b.pigs.filter(p=>(p.variant||"normal")===variant).length,"actual "+variant+" sprites");
  for(const [w,h,dpr] of [[320,568,2],[390,844,3],[430,932,3]]){
   win.innerWidth=w;win.innerHeight=h;win.devicePixelRatio=dpr;events.resize();
   const targets=hit().filter(b=>b.attrs["aria-label"].startsWith("火星猪 ")).map(b=>[...b.style.cssText.matchAll(/([\d.]+)%/g)].map(m=>+m[1]));
   assert(targets.length===n,"dense target count");
   const cssWidth=Math.min(w,440),cssHeight=parseFloat(get("mp-canvas").style.height);
   for(const [x,y,tw,th] of targets){const short=Math.min(tw*cssWidth,th*cssHeight)/100;assert(short>=(n===112?(w===320?14.8:21.2):18.6),"readable minimum target dimension: "+n+"/"+w+"/"+short);}
   if(n===112){const xs=targets.map(a=>a[0]),ys=targets.map(a=>a[1]),right=targets.map(a=>a[0]+a[2]),bottom=targets.map(a=>a[1]+a[3]);const bw=(Math.max(...right)-Math.min(...xs))*256/100,bh=(Math.max(...bottom)-Math.min(...ys))*cssHeight/cssWidth*256/100,mid=cssHeight/cssWidth*256-218;assert(bw/204>=.70&&bh/mid>=.86,"compact board utilizes arena");assert(Math.min(...xs)*256/100>=26&&Math.max(...right)*256/100<=230.01,"compact board inside rails");}
   for(let a=0;a<targets.length;a++){const [x,y,w,h]=targets[a];assert(x>=0&&y>=0&&x+w<=100.1&&y+h<=100.1,"dense target bounds");for(let j=a+1;j<targets.length;j++){const [X,Y,W,H]=targets[j];assert(Math.min(x+w,X+W)-Math.max(x,X)<.01||Math.min(y+h,Y+H)-Math.max(y,Y)<.01,"dense target overlap")}}
  }
  const rare=b.pigs.find(p=>p.variant&&!raw.path(p,b.pigs,b.cols,b.rows).hit)||b.pigs.find(p=>!raw.path(p,b.pigs,b.cols,b.rows).hit);
  click("火星猪 "+(rare.id+1)+" 朝");assert(get("mp-density").disabled,"dense controls lock");flush();
  assert(hit().length===n+2,"dense exit");
  get("mp-retry").onclick();assert(hit().length===n+3,"dense retry");
  click("重排");flush();assert(hit().length===n+3,"dense shuffle");
  get("mp-retry").onclick();
  const blocked=b.pigs.find(p=>raw.path(p,b.pigs,b.cols,b.rows).hit);
  for(let j=0;j<3;j++){click("火星猪 "+(blocked.id+1)+" 朝");flush()}
  assert(store["mars-pig-v011"]===saved,"dense loss does not save");
 }
 get("mp-density").onclick();assert(hit().length===33&&get("mp-note").textContent.includes("测试存栏"),"restore normal board");
 get("mp-density").onclick();get("mp-back").onclick();ids["mp-open"].onclick();assert(hit().length===33,"return from stress mode to normal");
 return {densityChecks:counts.length,counts};
}
if(initialHerd!==null){
 assert(get("mp-note").textContent.includes("V0.13.3")&&get("mp-note").textContent.includes("长身图集20帧"),"visible runtime build and asset");
 const board=model.create(),blocked=board.pigs.find(p=>model.path(p,board.pigs,board.cols,board.rows).hit);
 for(let j=0;j<2;j++){click("火星猪 "+(blocked.id+1)+" 朝");flush()}
 click("火星猪 "+(blocked.id+1)+" 朝");clock+=530;queue.shift()(clock);
 assert(JSON.parse(store["mars-pig-v011"]).herd===0,"stock floor preserved");
 const shakeStart=frameOffsets.length;clock+=1380;queue.shift()(clock);assert(frameOffsets.slice(shakeStart).some(a=>a[0]!==0),"zero stock still produces first shake");
 clock+=420;queue.shift()(clock);assert(frameOffsets.at(-1)[0]!==0,"zero stock second shake");
 clock+=420;queue.shift()(clock);assert(frameOffsets.at(-1)[0]!==0,"zero stock third shake");
 flush();assert(labels.includes("陨石风暴！ 本局损失3头")&&labels.includes("养殖存栏：0头（扣"+initialHerd+"头）"),"separate board losses and actual stock debit");
 const at=draws.length,craterAt=impactRects.length;events.idle();assert(draws.slice(at).filter(a=>a[0].marsLongPig).length===27,"27 survivors even at depleted stock");assert(impactRects.slice(craterAt).filter(r=>r[0]==="#542b29").length>=3,"craters remain at depleted stock");
 return {depletedStockChecks:7};
}
if(roll!==null&&initialHerd===null){
 const board=model.create(),order=model.solve(board);
 for(const id of order)click("火星猪 "+(id+1)+" 朝");flush();
 const expected=raw.settle({...board,phase:"won"},12,()=>roll).delta;
 assert(JSON.parse(store["mars-pig-v011"]).herd===12+expected,"variable win ledger");
 const at=draws.length;events.idle();const babies=draws.slice(at).filter(a=>a[0]===atlas&&a[2]===32);
 assert(babies.length===expected,"variable newborn count");
 assert(babies.every(a=>a[5]>=0&&a[5]+a[7]<=get("mp-canvas").width),"newborns fit screen");
 assert(labels.includes("获得新生小猪崽"+expected+"头")&&get("mp-note").textContent.includes("满生命奖励 1 头"),"variable result and perfect bonus");
 get("mp-next").onclick();const board2=raw.create(1),blocked=board2.pigs.find(p=>raw.path(p,board2.pigs,board2.cols,board2.rows).hit);
 const loss=raw.settle({...board2,phase:"lost"},12+expected,()=>roll).lossCount;
 for(let j=0;j<3;j++){click("火星猪 "+(blocked.id+1)+" 朝");flush()}
 assert(JSON.parse(store["mars-pig-v011"]).herd===12+expected-loss,"variable loss ledger");
 const after=draws.length;events.idle();assert(draws.slice(after).filter(a=>a[0].marsLongPig&&a[1]===0).length===30-loss,"variable meteor victim count");
 assert(labels.includes("陨石风暴！ -"+loss+" 头"),"variable loss panel");
 return {variableChecks:7,babies:expected,loss};
}
const s=model.create(),order=model.solve(s);const second=hit().find(b=>b.attrs["aria-label"].startsWith("火星猪 "+(order[1]+1)+" 朝"));click("火星猪 "+(order[0]+1)+" 朝");assert(!second.disabled&&hit().includes(second),"next pig retains active touch target");assert(queue.length===1,"single animation loop");click("火星猪 "+(order[1]+1)+" 朝");assert(queue.length===1&&hit().length===31,"two departures before animation completion");clock+=50;queue.shift()(clock);for(const id of order.slice(2))click("火星猪 "+(id+1)+" 朝");assert(hit().length===3&&queue.length===1&&!store["mars-pig-v011"],"30 concurrent exits; reward deferred");let winGuard=0;
while(!store["mars-pig-v011"]){assert(queue.length&&winGuard++<400,"victory eventually starts");clock+=50;queue.shift()(clock)}
assert(JSON.parse(store["mars-pig-v011"]).herd===15,"win reward exactly once");
assert(get("mp-next").disabled&&get("mp-back").disabled,"victory locks controls");
const sceneDraws=()=>draws.slice(winDraw).filter(a=>a[0]===atlas);
let winDraw=draws.length,winLabels=labels.length;clock+=400;queue.shift()(clock);
assert(sceneDraws().some(a=>a[2]===112)&&!sceneDraws().some(a=>a[2]===32),"astronaut walking before babies");
assert(!labels.slice(winLabels).some(v=>v.includes("全部安全回栏")),"no early result panel");
winDraw=draws.length;clock+=2100;queue.shift()(clock);
assert(sceneDraws().filter(a=>a[2]===0||a[2]===32).length===3,"three newborns drawn");
assert(get("mp-next").disabled,"celebration in progress");
clock+=1099;queue.shift()(clock);assert(queue.length&&get("mp-next").disabled,"victory active at 3599ms");
winDraw=draws.length;winLabels=labels.length;clock+=1;queue.shift()(clock);
assert(!queue.length&&!get("mp-next").disabled&&!get("mp-next").hidden,"victory complete at 3600ms");
assert(sceneDraws().filter(a=>a[2]===32).length===3&&sceneDraws().filter(a=>a[2]===64).length===1,"final portrait");
assert(labels.slice(winLabels).includes("全部安全回栏！")&&labels.slice(winLabels).includes("获得新生小猪崽3头")&&labels.slice(winLabels).includes("养殖存栏：15头")&&JSON.parse(store["mars-pig-v011"]).herd===15,"three-line result panel and single reward");
get("mp-next").onclick();assert(hit().length===33,"next level");
const t=model.create(1),p=t.pigs.find(p=>model.path(p,t.pigs,t.cols,t.rows).hit);for(let i=0;i<3;i++){click("火星猪 "+(p.id+1)+" 朝");const b=hit().find(b=>b.attrs["aria-label"].startsWith("火星猪 "+(p.id+1)+" 朝"));assert(b.disabled,"same moving pig locked");if(i<2){assert(hit().some(b=>b.attrs["aria-label"].startsWith("火星猪 ")&&!b.disabled),"other pigs remain available");flush()}else{clock+=530;queue.shift()(clock)}}
assert(JSON.parse(store["mars-pig-v011"]).herd===12&&get("mp-retry").disabled,"loss settles once, animation locked");
let lossDraw=draws.length,lossLabels=labels.length;clock+=500;queue.shift()(clock);
const offset=()=>frameOffsets.at(-1),shaking=()=>offset().some(v=>v!==0),sameOffset=()=>JSON.stringify(offset())===JSON.stringify(clipOffsets.at(-1))&&JSON.stringify(offset())===JSON.stringify(pigOffsets.at(-1));
const lossPigs=()=>draws.slice(lossDraw).filter(a=>a[0].marsLongPig).length;
assert(lossPigs()===30&&labels.slice(lossLabels).includes("陨石风暴警报"),"warning before any loss");
assert(draws.slice(lossDraw).filter(a=>a[0].marsLongPig&&a[1]>0).length===30,"all pigs reuse walking sprites during alarm");
assert(!labels.slice(lossLabels).some(v=>v.startsWith("陨石风暴！")),"no early loss panel");
assert(!shaking()&&impactRects.length===0,"no premature shake or crater");
let impactStart=impactRects.length;
clock+=880;queue.shift()(clock);
assert(shaking()&&sameOffset(),"first impact displaces actual frame, pig sprites and clipping together");
assert(impactRects.slice(impactStart).some(r=>r[0]==="#542b29"),"first crater forms at impact");
const firstOffset=offset().slice();clock+=40;queue.shift()(clock);assert(shaking()&&offset()[0]*firstOffset[0]<0,"visible alternate direction on adjacent frames");clock+=60;queue.shift()(clock);
assert(impactRects.slice(impactStart).some(r=>r[0]==="#67332b"||r[0]==="#b96d46"||r[0]==="#d28a58"),"airborne rock and soil fragments");
clock+=220;queue.shift()(clock);assert(!shaking(),"first shake fully settles");
lossDraw=draws.length;clock+=100;queue.shift()(clock);assert(lossPigs()===29,"only first victim gone after first impact");assert(shaking()&&sameOffset(),"second impact canvas shake");
lossDraw=draws.length;clock+=400;queue.shift()(clock);assert(lossPigs()===28,"second victim gone");assert(!shaking(),"stable between strikes");clock+=10;queue.shift()(clock);assert(shaking()&&sameOffset(),"third impact canvas shake");
lossDraw=draws.length;clock+=390;queue.shift()(clock);assert(lossPigs()===27,"third victim gone");
assert(draws.slice(lossDraw).filter(a=>a[0].marsLongPig&&a[1]>0).length===27,"all survivors still agitated");
clock+=599;queue.shift()(clock);assert(queue.length&&get("mp-retry").disabled,"loss active at 3199ms");
lossDraw=draws.length;lossLabels=labels.length;impactStart=impactRects.length;clock+=1;queue.shift()(clock);
assert(!queue.length&&!get("mp-retry").disabled&&lossPigs()===27,"loss complete at 3200ms");
const finalCraters=impactRects.slice(impactStart).filter(r=>r[0]==="#542b29");assert(finalCraters.length>=3&&!shaking(),"craters persist at stable result");
impactStart=impactRects.length;events.resize();assert(JSON.stringify(impactRects.slice(impactStart).filter(r=>r[0]==="#542b29"))===JSON.stringify(finalCraters),"same crater geometry on redraw");
assert(labels.slice(lossLabels).includes("陨石风暴！ -3 头")&&JSON.parse(store["mars-pig-v011"]).herd===12,"final loss panel and no duplicate deduction");
const lossLabel=labelPositions.filter(a=>a[0]==="陨石风暴！ -3 头").at(-1);assert(lossLabel[2]<get("mp-canvas").width/256*100,"loss panel above playfield");
clock+=15000;impactStart=impactRects.length;events.idle();assert(JSON.stringify(impactRects.slice(impactStart).filter(r=>r[0]==="#542b29"))===JSON.stringify(finalCraters),"craters survive idle redraw long after effects");
get("mp-back").onclick();impactStart=impactRects.length;ids["mp-open"].onclick();assert(JSON.stringify(impactRects.slice(impactStart).filter(r=>r[0]==="#542b29"))===JSON.stringify(finalCraters),"craters persist on same-round reopening");
impactStart=impactRects.length;get("mp-retry").onclick();assert(impactRects.length===impactStart&&!shaking(),"retry clears craters and shake");
const dirs=["下","左","右","上"];
 {
 const trial=model.create(1),safe=trial.pigs.find(p=>!model.path(p,trial.pigs,trial.cols,trial.rows).hit);
 const snapshot=()=>JSON.stringify(hit().filter(b=>b.attrs["aria-label"].startsWith("火星猪 ")).map(b=>[b.attrs["aria-label"],b.style.cssText,b.disabled]));
 const beforeHint=snapshot(),savedHint=store["mars-pig-v011"],target=hit().find(b=>b.attrs["aria-label"].startsWith("火星猪 "+(safe.id+1)+" 朝"));
 const ha=hintRects.length;click("提示");
 assert(hit().length===33&&snapshot()===beforeHint&&!queue.length&&!get("mp-retry").disabled,"hint is cosmetic and never locks input");
 assert(hit().find(b=>b.attrs["aria-label"].startsWith("提示")).attrs["aria-label"].includes("0次"),"hint consumed once");
 clock+=170;events.idle();
 assert(hintRects.length>ha,"bright hint outline painted");
 const coords=[...target.style.cssText.matchAll(/([\d.]+)%/g)].map(m=>+m[1]),canvasHint=get("mp-canvas"),x=coords[0]*canvasHint.width/100,y=coords[1]*canvasHint.height/100,w=coords[2]*canvasHint.width/100,h=coords[3]*canvasHint.height/100;
 assert(hintRects.slice(ha).every(a=>a[0]>=x-2&&a[1]>=y-2&&a[0]+a[2]<=x+w+2&&a[1]+a[3]<=y+h+2),"hint outline stays inside safe target");
 assert(store["mars-pig-v011"]===savedHint,"hint does not write herd storage");
 clock+=1100;const hb=hintRects.length;events.idle();assert(hintRects.length===hb,"hint expires");
 get("mp-retry").onclick();click("提示");
 click("火星猪 "+(safe.id+1)+" 朝");flush();assert(hit().length===32,"hinted pig exits safely");
 get("mp-retry").onclick();assert(hit().find(b=>b.attrs["aria-label"].startsWith("提示")).attrs["aria-label"].includes("1次"),"retry restores hint");
 }
 let startDraw=draws.length;
 const oldBoard=model.create(1),newBoard=model.create(1);assert(model.shuffle(newBoard)&&model.solve(newBoard),"expected shuffled board");
const oldTargets=new Map(hit().filter(b=>b.attrs["aria-label"].startsWith("火星猪")).map(b=>[b.attrs["aria-label"].split(" 朝")[0],b.style.cssText]));
const boardPigDraws=()=>draws.slice(startDraw).filter(a=>a[0].marsLongPig);
startDraw=draws.length;click("重排");
assert(hit().length===33&&hit().every(b=>b.disabled)&&get("mp-retry").disabled,"shuffle locks all input and retains herd");
assert(boardPigDraws().length===30,"all 30 original pigs drawn exactly once");
const oldRects=boardPigDraws().map(a=>a.slice(5).join(",")).sort().join(";");
for(const q of newBoard.pigs){const b=hit().find(b=>b.attrs["aria-label"].startsWith("火星猪 "+(q.id+1)+" 朝"));assert(b.attrs["aria-label"]==="火星猪 "+(q.id+1)+" 朝"+dirs[q.dir],"shuffle final facing")}
assert(hit().some(b=>oldTargets.has(b.attrs["aria-label"].split(" 朝")[0])&&oldTargets.get(b.attrs["aria-label"].split(" 朝")[0])!==b.style.cssText),"targets moved to new cells");
clock+=550;startDraw=draws.length;queue.shift()(clock);
assert(boardPigDraws().length===30&&boardPigDraws().map(a=>a.slice(5).join(",")).sort().join(";")!==oldRects,"all pigs visible and moving halfway");
assert(hit().every(b=>b.disabled)&&queue.length===1,"shuffle active halfway");
clock+=549;queue.shift()(clock);assert(get("mp-retry").disabled&&queue.length===1,"shuffle active at 1099ms");
clock+=1;startDraw=draws.length;queue.shift()(clock);
assert(!queue.length&&!get("mp-retry").disabled&&boardPigDraws().length===30,"shuffle finishes at 1100ms with all pigs");
assert(hit().find(b=>b.attrs["aria-label"].startsWith("重排")).attrs["aria-label"].includes("0次"),"shuffle consumed once");
click("传送");click("传送");assert(hit().find(b=>b.attrs["aria-label"].startsWith("传送")).attrs["aria-label"].includes("1次"),"cancel free");
click("传送");const first=hit().find(b=>b.attrs["aria-label"].startsWith("火星猪"));first.onclick();assert(hit().length===33,"pig reserved, not removed");assert(hit().every(b=>b.disabled)&&get("mp-back").disabled&&get("mp-retry").disabled,"rescue globally locked");assert(hit().find(b=>b.attrs["aria-label"].startsWith("传送")).attrs["aria-label"].includes("1次"),"skill retained during flight");clock+=1200;queue.shift()(clock);assert(hit().length===33,"pig remains reserved mid-grab");assert(hit().find(b=>b.attrs["aria-label"].startsWith("传送")).attrs["aria-label"].includes("1次"),"midflight count unchanged");first.onclick();assert(queue.length===1,"no duplicate rescue");clock+=1693;queue.shift()(clock);assert(hit().length===33&&hit().find(b=>b.attrs["aria-label"].startsWith("传送")).attrs["aria-label"].includes("1次"),"rescue still pending at 2893ms");clock+=1;queue.shift()(clock);flush();assert(hit().length===32,"teleport");assert(hit().find(b=>b.attrs["aria-label"].startsWith("传送")).attrs["aria-label"].includes("0次"),"skill consumed only after exit");assert(hit().some(b=>!b.disabled&&b.attrs["aria-label"].startsWith("火星猪")),"normal input restored");
get("mp-back").onclick();assert(!get("mp-dialog").open,"close");ids["mp-open"].onclick();assert(hit().length===32,"resume");assert(draws.length>100,"draws");return {viewportChecks:5,interactionChecks:78,drawCalls:draws.length};}
// One transverse domino blocks two separate lanes, and the whole body must clear.
const cross={cols:5,rows:6,pigs:[{id:0,x:1,y:1,dir:1},{id:1,x:1,y:3,dir:3},{id:2,x:2,y:3,dir:3}]};
for(const p of cross.pigs.slice(1)){const r=model.path(p,cross.pigs,cross.cols,cross.rows);assert.equal(r.hit.id,0);assert.equal(r.steps,2);assert.equal(model.path(p,cross.pigs.slice(1),5,6).hit,null)}
assert.equal(model.path({id:1,x:1,y:3,dir:3},[],5,6).steps,5);
const hintDead={cols:2,rows:2,pigs:[],phase:"lost",skills:{hint:1}};
assert.equal(model.hint(hintDead),null);assert.equal(hintDead.skills.hint,1);
const hintEmpty={cols:2,rows:2,pigs:[],phase:"play",skills:{hint:1}};
assert.equal(model.hint(hintEmpty),null);assert.equal(hintEmpty.skills.hint,1);
const hintBlocked={cols:4,rows:1,pigs:[{id:0,x:0,y:0,dir:2},{id:1,x:2,y:0,dir:1}],phase:"play",skills:{hint:1}};
assert.equal(model.hint(hintBlocked),null);assert.equal(hintBlocked.skills.hint,1);
const ui=fs.readFileSync(path.join(__dirname,"../src/mars-pig/ui.js"),"utf8");

// Verify actual runtime glyph renderer: unified green, integer placement,
// near-equal ink area and common centered 20x20 design grid.
const glyphStart=ui.indexOf("const SKILL_GLYPHS="),glyphEnd=ui.indexOf("function lowerLamps()",glyphStart);
assert(glyphStart>=0&&glyphEnd>glyphStart);
const glyphStats=new Function("assert",ui.slice(glyphStart,glyphEnd)+`
 const GREEN="#8cda59";let calls=[];
 function rect(x,y,w,h,c){calls.push([x,y,w,h,c])}
 return ["hint","teleport","shuffle"].map(id=>{
  calls=[];transparentSkill(id,0,0,24,24);
  assert(calls.length>0);
  assert(calls.every(([x,y,w,h,c])=>[x,y,w,h].every(Number.isInteger)&&x>=2&&y>=2&&x+w<=22&&y+h<=22&&c===GREEN));
  const minX=Math.min(...calls.map(r=>r[0])),maxX=Math.max(...calls.map(r=>r[0]+r[2])),minY=Math.min(...calls.map(r=>r[1])),maxY=Math.max(...calls.map(r=>r[1]+r[3]));
  const ink=calls.reduce((n,r)=>n+r[2]*r[3],0);
  assert(maxX-minX>=12&&maxY-minY>=15);
  assert(Math.abs((minX+maxX)/2-12)<=1&&Math.abs((minY+maxY)/2-12)<=1);
  return {id,ink,w:maxX-minX,h:maxY-minY};
 });
`)(assert);
assert(Math.max(...glyphStats.map(g=>g.ink))/Math.min(...glyphStats.map(g=>g.ink))<=1.30,"consistent glyph ink area");
console.log({glyphStats});

const paletteSource=ui.slice(ui.indexOf("const pigPalettes="),ui.indexOf("const longPigRLE="));
const swap=new Function(paletteSource+"return recolorPigPixel")();
const assetSource=ui.slice(ui.indexOf("const longPigRLE="),ui.indexOf("function longPigAtlas("));
const pixels=new Function(assetSource+"return longPigIndices")();
const rescueTiming=new Function(ui.slice(ui.indexOf("const RESCUE_BASE_MS="),ui.indexOf("\n}",ui.indexOf("function rescueTime("))+2)+"return {rescueTime,RESCUE_MS,RESCUE_ENTER_MS,RESCUE_GRAB_MS,RESCUE_LEAVE_MS}")();
const {rescueTime,RESCUE_MS,RESCUE_ENTER_MS,RESCUE_GRAB_MS,RESCUE_LEAVE_MS}=rescueTiming;
const near=(a,b)=>assert(Math.abs(a-b)<1e-8);
near(RESCUE_ENTER_MS*.7,480);near(RESCUE_GRAB_MS,1248);near(RESCUE_LEAVE_MS*.7,672);
near(rescueTime(0),0);near(rescueTime(RESCUE_ENTER_MS/2),.10);near(rescueTime(RESCUE_ENTER_MS),.20);
for(const phase of [.27,.44,.55,.72])near(rescueTime(RESCUE_ENTER_MS+(phase-.20)*2400),phase);
near(rescueTime(RESCUE_ENTER_MS+RESCUE_GRAB_MS+RESCUE_LEAVE_MS/2),.86);near(rescueTime(RESCUE_MS),1);
const runEncoded=ui.match(/const runPigRLE="([^"]+)"/)[1];
const decodeRun=new Function(ui.slice(ui.indexOf("function decodeLongPigIndices"),ui.indexOf("const longPigIndices="))+"return decodeLongPigIndices")();
const running=decodeRun(runEncoded,8192);
const runCounts=Array.from({length:16},(_,i)=>running.slice(i*512,(i+1)*512).filter(x=>x>0).length);
assert.equal(runCounts.join(","),"304,308,305,303,304,304,306,303,301,301,304,307,306,306,303,306");
const runPose=new Function(ui.slice(ui.indexOf("function runPose("),ui.indexOf("function drawRunningPig("))+"return runPose")();
for(let dir=0;dir<4;dir++){
 const poses=Array.from({length:101},(_,i)=>runPose(i*10,1000,dir,15));
 assert.equal(poses[0].hop,0);assert.equal(poses.at(-1).hop,0);assert(poses.some(p=>p.hop>=2));assert(poses.some(p=>p.sx<.95||p.sy<.95));assert.equal(new Set(poses.map(p=>p.frame)).size,4);
 assert(poses.every(p=>p.sx>=.85&&p.sx<=1.15&&p.sy>=.85&&p.sy<=1.15));
}
assert.equal(pixels.length,20480);assert.equal(pixels.filter(x=>x!==0).length,6115);
const directionCounts=[0,0,0,0];for(let d=0;d<4;d++)for(let y=0;y<32;y++)for(let x=0;x<160;x++)if(pixels[(d*32+y)*160+x])directionCounts[d]++;
assert.equal(directionCounts.join(","),"1396,1541,1510,1668");
assert(Math.abs((directionCounts[1]+directionCounts[2])/(directionCounts[0]+directionCounts[3])-1)<.05);
for(let d=0;d<4;d++)for(let f=0;f<5;f++){let n=0;for(let y=0;y<32;y++)for(let x=0;x<32;x++){if(!pixels[(d*32+y)*160+f*32+x])continue;assert(x<(d===1||d===2?32:16)&&y<(d===1||d===2?16:32));n++}assert(n>100)}
assert.equal(swap(237,157,150,"jelly").join(","),"179,189,137");
assert.equal(swap(237,157,150,"chocolate").join(","),"181,117,83");
assert.equal(swap(237,157,150,"normal").join(","),"237,157,150");
const variants=model.create();variants.pigs[0].variant="jelly";variants.pigs[1].variant="chocolate";const ids=variants.pigs.slice(0,2).map(p=>p.id);
assert(model.shuffle(variants));assert.equal(variants.pigs.find(p=>p.id===ids[0]).variant,"jelly");assert.equal(variants.pigs.find(p=>p.id===ids[1]).variant,"chocolate");
const selectionSrc=ui.slice(ui.indexOf("function selectLossVictims("),ui.indexOf("// Use existing four-direction walking sprites"));
const select=new Function(selectionSrc+"return selectLossVictims")();
let dispersionChecks=0;const seen=new Set();
for(let l=0;l<2;l++)for(let seed=0;seed<128;seed++){
 const board=model.create(l,seed),ids=select(board.pigs,3,(()=>{let n=seed+1;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)})());
 assert.equal(new Set(ids).size,3);
 const chosen=ids.map(id=>board.pigs.find(p=>p.id===id));
 assert(chosen.every(Boolean));
 for(let j=0;j<chosen.length;j++)for(let k=j+1;k<chosen.length;k++)assert(Math.max(Math.abs(chosen[j].x-chosen[k].x),Math.abs(chosen[j].y-chosen[k].y))>=3);
 seen.add(chosen.map(p=>p.x+","+p.y).sort().join(";"));dispersionChecks++;
}
assert(seen.size>20);
const sparse=[{id:1,x:0,y:0},{id:2,x:1,y:0},{id:3,x:2,y:0}];
assert.equal(new Set(select(sparse,3)).size,3);assert.equal(select(sparse,0).length,0);
assert.equal(select(sparse,8).length,3);
const craterSrc=ui.slice(ui.indexOf("const CRATER_PROFILES="),ui.indexOf("function applyShake("));
const impacts=new Function("const LOSS_MS=3200;"+craterSrc+"return {lossEvents,impactShake,CRATER_ROWS}")();
for(const r of [0,.34,.8]){
 const events=impacts.lossEvents([1,2,3],()=>r);
 assert.equal(new Set(events.map(e=>e.variant)).size,3);
 for(const e of events){const ms=e.impact*3200;assert.equal(impacts.impactShake([e],ms-1).x,0);assert.equal(impacts.impactShake([e],ms).x,9);assert.equal(impacts.impactShake([e],ms+320).x,0)}
}
assert.equal(new Set(impacts.CRATER_ROWS.map(rows=>rows.join("|"))).size,3);
const winCounts=Array(6).fill(0),lossCounts=Array(3).fill(0),probBoard={...model.create(),phase:"lost"};
for(let j=0;j<10000;j++){
 const r=(j+.5)/10000;
 const won=model.settle({phase:"won",lives:2},12,()=>r);
 const lost=model.settle(probBoard,12,()=>r);
 winCounts[won.delta-1]++;lossCounts[lost.lossCount-1]++;
 assert.equal(model.settle({phase:"won",lives:3},12,()=>r).delta,won.delta+1);
}
assert.equal(winCounts.join(","),"1000,2000,4000,2000,800,200");
assert.equal(lossCounts.join(","),"5000,3500,1500");
assert.equal(model.settle({phase:"lost",pigs:[{}]},0,()=>.99).lossCount,1);
for(let l=2;l<model.config.levels.length;l++)for(let seed=0;seed<16;seed++){const b=model.create(l,seed),n=model.config.levels[l].count;assert.equal(b.pigs.length,n);assert.equal(new Set(b.pigs.flatMap(p=>model.cells(p).map(c=>c.join(",")))).size,n*2);assert(b.pigs.every(p=>model.fits(p,b.pigs,b.cols,b.rows)));assert.equal(model.solve(b).length,n);const before=new Map(b.pigs.map(p=>[p.id,p.variant]));assert(model.shuffle(b)&&model.solve(b));assert(b.pigs.every(p=>before.get(p.id)===p.variant));}
// Fixed-seed samples make the difficulty target measurable; the skill shuffle
// remains the original unweighted, solvable generator as a relief option.
const difficultySamples=[];
for(let l=2;l<model.config.levels.length;l++){
 const total={ready:0,crossBlocked:0,multi:0,stagger:0,maxDepth:0,meanDepth:0,edges:0};
 for(let seed=0;seed<16;seed++){
  const b=model.create(l,seed),d=model.difficulty(b.pigs,b.cols,b.rows);
  assert(d.ready>0&&d.crossBlocked>0&&d.multi>0&&d.maxDepth>0);
  const occ=new Set(b.pigs.flatMap(p=>model.cells(p).map(c=>c.join(","))));let interior=0,edge=0;
  for(let y=0;y<b.rows;y++)for(let x=0;x<b.cols;x++)if(!occ.has(x+","+y)){if(x===0||y===0||x===b.cols-1||y===b.rows-1)edge++;else interior++;}
  assert(edge>0&&interior>0,"irregular boundary and interior holes");
  assert(d.ready===b.pigs.filter(p=>!model.path(p,b.pigs,b.cols,b.rows).hit).length,"graph matches real path");
  for(const k of Object.keys(total))total[k]+=d[k];
  for(const id of model.solve(b))assert.equal(model.act(b,id).kind,"exit");
  assert.equal(b.phase,"won");assert.equal(b.lives,3);
 }
 const avg=Object.fromEntries(Object.entries(total).map(([k,v])=>[k,v/16]));
 assert(avg.crossBlocked>=model.config.levels[l].count*.55);
 assert(avg.stagger>=model.config.levels[l].count*.80);
 assert(avg.ready<=[5,6,7,11][l-2]);assert(avg.maxDepth>=[14,17,19,30][l-2]);
 assert(avg.multi>=model.config.levels[l].count*.18);
 difficultySamples.push({count:model.config.levels[l].count,...avg});
}
console.log({idle:run(model,ui,null,null,false,true),difficultySamples,density:run(model,ui,null,null,true),cleared,moves,collisions,shuffles,dispersionChecks,distinctTargetSets:seen.size,craterVariants:3,winCounts,lossCounts,...run(model,ui),zeroStock:run(model,ui,0),oneStock:run(model,ui,1),variable:[.05,.15,.45,.75,.94,.99].map(r=>run(model,ui,null,r))});
