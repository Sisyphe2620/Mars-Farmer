/* V0.40.0 unlimited repeatable buildings, escalating costs, extra warehouse/workstation bonuses, auto-mining box. Run: node tests/build-v400.js */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),w={};let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
new Function("window",read("data/base-build.js"))(w);new Function("window",read("src/base/build.js"))(w);
const C=w.MarsBaseBuildConfig;
const store=(init={})=>{const m={...init};return {getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}};
const fin=(q,T)=>{let now=T;for(let g=0;g<200&&q.state.sites.length;g++){if(!q.state.sites.some(x=>x.startAt!=null))q.arrive(now);const s=q.state.sites.find(x=>x.startAt!=null);now=Math.max(now,s.finishAt);q.tick(now,{})}return now};
{const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();q.state.ore=100000;q.state.chapters=[1,2,3];q.state.multi.water=Array.from({length:20},(_,i)=>({x:i*10,y:100}));q.state.built.water=true;
 const fc=()=>q.view().find(v=>v.key==="farmland").cost.ore||0,seq=[];for(let n=0;n<17;n++){seq.push(fc());check(q.start("farmland",0,{x:(n%8)*45,y:150+Math.floor(n/8)*32}),"plot "+(n+1))}
 check(seq.join()==="0,0,0,0,10,10,10,10,20,20,20,20,40,40,40,40,80","farmland: 4 free, then 10/20/40/80 per block of 4 ("+seq.join()+")");}
{const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();q.state.ore=1000;q.state.chapters=[1];
 check(q.cap("ore")===80,"base ore cap");const wc=()=>q.view().find(v=>v.key==="warehouse").cost.ore;check(wc()===24&&q.start("warehouse",0,{x:191,y:326}),"1st warehouse 24 ore");check(wc()===36&&q.start("warehouse",0,{x:60,y:326}),"2nd warehouse 36 ore");fin(q,0);
 check(q.state.multi.warehouse.length===2&&q.cap("ore")===450&&q.cap("produce")===300,"2 warehouses: ore 300+150, produce 200+100");check(q.state.pos.warehouse.x===191,"first warehouse keeps the home position");
 q.setFlag("robotReady",true);q.state.built.solar=true;q.state.multi.solar=[{x:0,y:0},{x:9,y:0}];check(q.start("robot",0,{x:182,y:268})&&q.start("robot",0,{x:120,y:268}),"two workstations");fin(q,0);q.state.chapters=[1,2];q.state.coins=99999;q.state.ore=99999;
 let n=0;while(q.buy("robotPlus"))n++;check(n===5,"extra robots: 3 + 2 for the second workstation ("+n+")");
 const s2=store({"mars-base-v023":JSON.stringify(q.state)});check(w.createMarsBaseBuild(C,s2,"x").state.bought.robotPlus===5,"extra robot count survives reload")}
{const st=store({"mars-base-v023":JSON.stringify({version:1,mode:"story",introDone:true,built:{warehouse:true,robot:true},pos:{robot:{x:150,y:250}}})}),o=w.createMarsBaseBuild(C,st,"x");
 check(o.state.multi.warehouse.length===1&&o.state.multi.robot[0].x===150&&o.cap("ore")===300,"old single warehouse/workstation saves migrate to one instance")}
{let T=1e9;const q=w.createMarsBaseBuild(C,store(),"x");q.finishIntro();q.state.built.mining=true;q.state.ore=0;
 q.mineBox(T);check(q.mineBox(T+299999).n===0&&q.mineBox(T+300000).n===1,"1 ore per 5 minutes");check(q.mineBox(T+10*3600e3).n===20&&q.mineBox(T+10*3600e3).cap===20,"one cart holds 20, then stops");
 check(q.collectMine(T+10*3600e3)===20&&q.state.ore===20&&q.mineBox(T+10*3600e3).n===0,"collect moves the box into storage");
 q.state.ore=1000;const v=()=>q.view().find(x=>x.key==="minecart");check(v().cost.ore===20&&q.buy("minecart")&&v().cost.ore===40&&q.buy("minecart")&&v().status==="built","2 more carts (20, 40 ore), 3 max");
 check(q.mineBox(T+40*3600e3).cap===60&&q.mineBox(T+40*3600e3).n===60,"3 carts hold 60");q.state.ore=q.cap("ore")-5;check(q.collectMine(T+40*3600e3)===5&&q.mineBox(T+40*3600e3).n===55,"collect respects the ore cap");
 const s2=store({"mars-base-v023":JSON.stringify(q.state)});check(w.createMarsBaseBuild(C,s2,"x").mineBox(T+40*3600e3).n===55,"box persists")}
console.log("build-v400 ok — "+checks+" checks");
