/* V0.45.0 packing match-3 + shipPacked. Run: node tests/pack-v450.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
const w={};for(const p of ["data/base-build.js","src/base/build.js","src/trade/pack-model.js"])new Function("window",read(p))(w);
let seed=3;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const P6=w.createMarsPack(w.MarsPackConfig,{items:[{crop:0,qty:18}]},[99,99,99,99],r);check(P6.N===6&&P6.moves===3+Math.round(1.5*3),"V0.46.0: 4 crop kinds → 6×6 board, 3 + 1.5 moves per box");
check(w.createMarsPack({...w.MarsPackConfig,kinds:6},{items:[{crop:0,qty:6}]},[9,9,9,9,9,9],r).N===7&&w.createMarsPack({...w.MarsPackConfig,kinds:7},{items:[{crop:0,qty:6}]},[9,9,9,9,9,9,9],r).N===8,"5–6 kinds → 7×7, 7+ → 8×8");
const P=w.createMarsPack({...w.MarsPackConfig,tiers:null},{items:[{crop:0,qty:12},{crop:2,qty:6}]},[40,40,40,3],r);
check(P.total()===3&&P.N===8&&P.boxes()===0&&P.moves===3+3,"8x8, order of 3 boxes, moves = 3 + 1 per order box");
const runs=()=>{const g=P.grid,N=8;for(let y=0;y<N;y++)for(let x=0;x<N-2;x++)if(g[y*N+x]===g[y*N+x+1]&&g[y*N+x]===g[y*N+x+2])return true;for(let x=0;x<N;x++)for(let y=0;y<N-2;y++)if(g[y*N+x]===g[(y+1)*N+x]&&g[y*N+x]===g[(y+2)*N+x])return true;return false};
check(!runs()&&P.hasMove(),"board starts without runs and with a move");
check(!P.swap(0,7).ok&&!P.swap(0,2).ok,"only neighbours swap");
let bad=null;for(let i=0;i<64&&!bad;i++)for(const j of [i+1,i+8]){if((j===i+1&&i%8===7)||j>=64)continue;const g=P.grid.slice();const m0=P.moves;const res=P.swap(i,j);if(!res.ok&&res.bad){bad=true;check(P.moves===m0&&P.grid.join()===g.join(),"a swap without a match is undone and costs nothing");break}if(res.ok){check(P.moves<=m0&&res.steps.length>0&&!runs(),"a good swap costs a move and the board settles");break}}
let guard=0;while(P.status()==="play"&&guard++<99){let moved=false;for(let i=0;i<64&&!moved;i++)for(const j of [i+1,i+8]){if((j===i+1&&i%8===7)||j>=64)continue;if(P.swap(i,j).ok){moved=true;break}}if(!moved)break}
check(P.status()!=="play"&&(P.status()==="won")===P.won(),"game ends as soon as the order is packed, or when moves run out");const pk=P.packed();check(Object.values(pk).every(v=>v%6===0)&&P.open().every(n=>n<6)&&!(pk[3]>0),"only whole boxes count; a crop without stock never fills a box");
const store=()=>{const m={};return {getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v)}};
const q=w.createMarsBaseBuild(w.MarsBaseBuildConfig,store(),"x");q.finishIntro();q.state.chapters=[1,2,3];q.state.coins=0;q.state.orders={offers:[{id:1,items:[{crop:0,qty:12},{crop:2,qty:6}],coins:90,seeds:{crop:1,n:3}},{id:2,items:[{crop:1,qty:13}],coins:39,seeds:{crop:1,n:3}}],next:0,seq:2,shipped:0};
q.orderTick(Date.now(),15);check(q.state.orders.offers[1].items[0].qty===12&&q.state.orders.offers[1].coins===36,"old offers rounded to whole boxes, coins pro rata");
let took=null;const lost=q.shipPacked(1,Date.now(),[{crop:0,qty:6},{crop:1,qty:6}],it=>{took=it;return true});check(lost&&!lost.won&&lost.coins===30+18&&!lost.seeds&&took.length===2&&q.state.coins===48,"short: 1/3 order boxes pro rata + extra wheat box at Earth price, no seeds");
const won=q.shipPacked(2,Date.now(),[{crop:1,qty:12}],()=>true);check(won.won&&won.coins===36&&won.seeds&&q.state.coins===84,"won: full coins + seeds");
check(read("index.html").includes("银河币")&&!read("index.html").includes("金币")&&!read("src/terraforming/ui-v10.js").includes("火星币"),"one currency name: 银河币");
console.log("pack-v450 ok — "+n+" checks");
