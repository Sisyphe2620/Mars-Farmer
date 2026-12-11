/* V0.24.0 free walking: half speed off-road, road detours, timeLeft consistent with step. Run: node tests/free-nav-v240.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
new Function("window",read("src/farm/road-nav.js"))(w);new Function("window",read("src/base/free-nav.js"))(w);
const roads=[{x:0,y:100,w:200,h:12}],rn=w.createMarsRoadNav(roads,240,368);let obstacles=[];const nav=w.createMarsFreeNav(()=>roads,()=>obstacles,{x0:-236,x1:476,y0:72,y1:365});
const run=(a,cap=60)=>{let t=0;while(a.route.length&&t<cap){nav.step(a,.05);t+=.05}return t};
let a={x:10,y:106};nav.go(a,190,106);const est=nav.timeLeft(a);const on=run(a);check(Math.abs(on-180/36)<.1&&Math.abs(est-on)<.1,"road speed 36 and timeLeft matches");
a={x:10,y:200};nav.go(a,190,200);const off=run(a);check(Math.abs(off-180/18)<.15,"off-road half speed");
a={x:10,y:130};nav.go(a,190,130);const det=nav.timeLeft(a);check(det<180/18,"road detour chosen when faster");run(a);check(Math.abs(a.x-190)<.01&&Math.abs(a.y-130)<.01,"arrives at exact target");
a={x:10,y:200};nav.go(a,-500,20);check(a.tx===-236&&a.ty===72,"target clamped to world");
// Obstacle: a rock between start and goal is walked around, never crossed.
obstacles=[{x:100,y:250,rx:20,ry:10}];a={x:40,y:250};nav.go(a,160,250);check(a.route.every(p=>((p.x-100)/20)**2+((p.y-250)/10)**2>=1)&&run(a)>120/18,"detour around obstacle");check(Math.abs(a.x-160)<.01,"arrives after detour");
a={x:10,y:300};nav.go(a,100,250);check(Math.hypot(a.tx-100,a.ty-250)>9,"goal inside obstacle snaps outside");obstacles=[];
check(nav.inWorld(-200,300)&&!nav.inWorld(-300,300)&&nav.onRoad(5,105)&&!nav.onRoad(5,130),"helpers");
const html=read("index.html");check(html.includes("window.createMarsFreeNav(()=>activeRoads,()=>obstacleList")&&html.includes("function bobStep")&&html.includes("robotNav,freeService:()=>baseBuild.story(),")&&html.includes("depot:()=>storyDepot()")&&read("src/farm/ui.js").includes("A.robotNav||roadNav"),"astronaut free, agri robot road-only");
{const h=read("index.html"),re=new RegExp(h.match(/const SOLID_TERRAIN=\/(.*?)\/;/)[1]);check(["A03_04","A04_00","A04_02","A04_08"].every(k=>re.test(k))&&!["A04_04","A04_05","A04_06","A04_07","A04_10","A04_11"].some(k=>re.test(k)),"cracks and dust are walkable, rocks and craters block")}
{let ob=[{rect:{x:80,y:200,w:40,h:30}}];const nv=w.createMarsFreeNav(()=>[],()=>ob,{x0:-236,x1:476,y0:72,y1:365});const a={x:60,y:215,route:[]};nv.go(a,140,215);check(a.route.every(p=>!(p.x>80&&p.x<120&&p.y>200&&p.y<230)),"walks around a building footprint")}
console.log("V0.24 free nav assertions:",checks);
// V0.26.3: diagonal walking keeps one facing instead of flickering.
{const r2=[],nv=w.createMarsFreeNav(()=>r2,()=>[],{x0:-236,x1:476,y0:72,y1:365});const a={x:20,y:100,dir:0,route:[]};nv.go(a,120,190);const seen=[];let flips=0,last=null;for(let i=0;i<200&&a.route.length;i++){nv.step(a,.05);if(last!==null&&a.dir!==last)flips++;last=a.dir}
 if(flips>1)throw new Error("diagonal facing flickered "+flips+" times");console.log("diagonal facing flips:",flips)}
