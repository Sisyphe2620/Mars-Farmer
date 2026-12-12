// V0.38.0 story save slots.
const fs=require("fs"),path=require("path"),assert=require("assert");const check=(v,m)=>{assert.ok(v,m)};
const w={};new Function("window",fs.readFileSync(path.join(__dirname,"../src/base/slots.js"),"utf8"))(w);
const m=new Map(),st={get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
const S=w.createMarsSlots(st,{count:3,baseKey:"mars-base-v023",backupKey:"mars-backup-test-v023"}),base=o=>JSON.stringify({version:1,mode:"story",chapters:[],ore:10,startAt:Date.now(),...o});
m.set("mars-base-v023",base({chapters:[1,2],ore:55}));m.set("mars-farm-v014","{\"farm\":1}");
check(S.current()===1&&S.list()[0].current&&S.list()[0].info.chapter===3&&S.list()[1].empty,"existing story becomes slot 1");
check(S.firstEmpty()===2&&S.startNew(2,()=>m.set("mars-base-v023",base({ore:60}))),"new game in slot 2");
check(S.current()===2&&JSON.parse(m.get("mars-base-v023")).ore===60&&!m.has("mars-farm-v014")&&S.list()[0].info.ore===55,"slot 1 parked, slot 2 live");
check(S.switchTo(1)&&S.current()===1&&JSON.parse(m.get("mars-base-v023")).ore===55&&m.get("mars-farm-v014")==="{\"farm\":1}"&&S.list()[1].info.ore===60,"load slot 1 back, slot 2 parked");
check(!S.remove(1)&&S.remove(2)&&S.list()[1].empty,"delete a parked slot, not the live one");
m.set("mars-base-v023",base({ore:5}));S.leaveToTest();m.set("mars-base-v023",JSON.stringify({version:1,mode:"test"}));check(S.current()===0,"leave to test layout");check(S.list()[0].info&&S.list()[0].info.ore===5,"story parked when going back to the test layout");
console.log("V0.38 slot assertions ok");
check(S.switchTo(1)&&S.current()===1&&JSON.parse(m.get("mars-base-v023")).ore===5&&JSON.parse(m.get("mars-backup-test-v023")||"null"),"from the test layout into slot 1 (test layout backed up)");
