/* Run: node tests/world-camera-v200.js. Camera logic and integration checks. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};
for(const p of ["data/base-world.js","src/base/world-camera.js"])new Function("window",read(p))(w);
const c=w.createMarsWorldCamera(w.MarsBaseWorld);let n=0;function check(v,m){assert.ok(v,m);n++}
check(c.x===0&&c.min===-240&&c.max===240,"initial base unchanged");
check(c.begin(1,120,100)&&!c.begin(2,0,0),"one pointer");
check(!c.move(2,5,5)&&c.x===0,"ignore second pointer");
check(c.end(1,122,102).tap&&c.x===0,"tap preserved");
c.begin(1,180,100);check(c.move(1,70,101)&&c.x===110,"swipe left reveals east");
check(c.worldX(20)===130&&c.end(1,70,101).panned,"world hit test, no click");
c.begin(1,220,100);c.move(1,-1000,100);check(c.x===240,"east clamp");c.end(1,-1000,100);
check(c.sectorAt(240).claim==="sector-02"&&c.sectorAt(-1).claim==="sector-01"&&!c.sectorAt(0),"sector mapping");
c.begin(1,10,100);c.move(1,1000,100);check(c.x===-240,"west clamp");c.cancel(1);check(!c.end(1,1000,100).tap,"cancel suppresses click");
c.reset();c.begin(1,22,70);c.move(1,22,20);check(c.x===0&&c.y===50&&!c.end(1,22,20).tap,"V0.44: vertical drag scrolls the map down, never clicks");
c.begin(1,40,30);c.move(1,20.24,30);check(c.x===20,"pixel alignment");c.end(1,20.24,30);c.reset();check(c.x===0,"home");
const html=read("index.html"),ui=read("src/farm/ui.js");
check(html.includes("c.translate(-camera.x,-camera.y);render();if(farm)farm.overlay()"),"same transform for all world drawing");
check(html.includes("camera.worldX(sx)")&&ui.includes("A.cameraX?.()"),"tap and batch share camera coordinate");
check(html.includes("farm?.isBatchMode()")&&ui.includes('batch?"none":"pan-y"'),"batch gesture isolated");
check(html.includes("buildBackground();paintRoads();buildSideBackgrounds();buildLowerBackgrounds();plots.forEach((p,i)=>{if(window.MarsPlotOn(i))fieldGround(p)})"),"cached terrain");
check(html.includes('canvas id="map" width="480" height="736"'),"unchanged resolution");
console.log("World camera assertions:",n);
