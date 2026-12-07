require("../data/terraforming-v09.js");
require("../src/terraforming/model.js");
function runTerraformingTests(cfg,make){
 const m=make(cfg),seen=new Set(),paths={won:null,lost:null};let wins=0,losses=0,edges=0;
 function check(b,msg){if(!b)throw Error(msg)}
 function visit(s,p){const key=JSON.stringify(s);if(seen.has(key))return;seen.add(key);const st=m.status(s);
  for(const k of Object.keys(cfg.colors)){const remaining=s.stacks.flat().filter(x=>x===k).length;check(remaining+s.delivered[k]===cfg.stacks.flat().filter(x=>x===k).length,"ore conservation");check(s.reserve[k]>=0,"negative reserve")}
  if(st!=="playing"){if(st==="won")wins++;else losses++;if(!paths[st])paths[st]=p;return}
  for(const a of m.actions(s)){edges++;const n=m.apply(s,a);check(n&&n!==s,"valid action");visit(n,p.concat(a))}
 }
 visit(m.initial(),[]);check(wins&&losses,"both outcomes");check(m.apply(m.initial(),{type:"collect",index:0})===null,"no robot");check(m.apply(m.initial(),{type:"dispatch",color:"invalid"})===null,"bad color");
 function replay(p){return p.reduce((s,a)=>m.apply(s,a),m.initial())}
 const win=replay(paths.won),lost=replay(paths.lost);check(m.status(win)==="won"&&m.status(lost)==="lost","replay");check(m.status(m.initial())==="playing","retry");
 const mem=new Map(),storage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)};
 check(!m.claim(storage,lost,m.read(storage)).awarded,"failed reward");
 const first=m.claim(storage,win,m.read(storage));check(first.awarded&&first.persisted&&first.save.region===cfg.id,"first reward");
 check(!m.claim(storage,win,m.read(storage)).awarded,"duplicate reward");
 check(Object.values(make(cfg).read(storage).ore).reduce((a,b)=>a+b,0)===cfg.stacks.flat().length,"reload reward");
 const broken={getItem(){throw Error()},setItem(){throw Error()}};
 const temp=m.claim(broken,win,m.read(broken));check(temp.awarded&&!temp.persisted&&!m.claim(broken,win,temp.save).awarded,"storage failure");
 return {states:seen.size,edges,wins,losses,solution:paths.won,failure:paths.lost}
}
console.log(runTerraformingTests(globalThis.MarsTerraformingConfig,globalThis.makeTerraforming));
