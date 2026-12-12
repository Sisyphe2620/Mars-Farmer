/* V0.38.0 story save slots. All live game data lives in localStorage keys starting with "mars";
   a slot is a JSON snapshot of those keys stored under mars-slot-N. The test-layout backup key is kept apart. */
window.createMarsSlots=function createMarsSlots(storage,opts){
 const N=opts.count||3,KEY=n=>"mars-slot-"+n,CUR="mars-slot-current",skip=k=>k===opts.backupKey||k===CUR||k.startsWith("mars-slot-");
 const keys=()=>{const out=[];try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&k.startsWith("mars")&&!skip(k))out.push(k)}}catch(_){}return out};
 const read=k=>{try{return JSON.parse(storage.getItem(k)||"null")}catch(_){return null}};
 function snapshot(){const data={};for(const k of keys())data[k]=storage.getItem(k);return {at:Date.now(),data}}
 function clearLive(){for(const k of keys())try{storage.removeItem(k)}catch(_){}}
 function apply(snap){clearLive();for(const [k,v] of Object.entries(snap?.data||{}))try{storage.setItem(k,v)}catch(_){}}
 const liveIsStory=()=>read(opts.baseKey)?.mode==="story";
 function current(){const v=Number(storage.getItem(CUR));if(Number.isInteger(v)&&v>=1&&v<=N)return v;if(liveIsStory()){try{storage.setItem(CUR,"1")}catch(_){}return 1}return 0}
 function summary(base,at){if(!base||base.mode!=="story")return null;const done=Array.isArray(base.chapters)?base.chapters.length:0,sol=Number.isFinite(base.startAt)?Math.max(1,Math.floor(((at||Date.now())-base.startAt)/86400000)+1):1;
  return {chapter:Math.min(5,done+1),sol,ore:base.ore|0,coins:base.coins|0,at}}
 function list(){const cur=current();return Array.from({length:N},(_,i)=>{const n=i+1;if(n===cur){return {n,current:true,info:summary(read(opts.baseKey),Date.now())}}const snap=read(KEY(n));if(!snap)return {n,empty:true};let base=null;try{base=JSON.parse(snap.data?.[opts.baseKey]||"null")}catch(_){}return {n,info:summary(base,snap.at),savedAt:snap.at}})}
 // Park the live game: a story goes into its slot; a test layout goes into the test backup (only if none exists yet).
 function park(){const cur=current();if(cur&&liveIsStory()){try{storage.setItem(KEY(cur),JSON.stringify(snapshot()))}catch(_){}}else if(!storage.getItem(opts.backupKey)){const s=snapshot();try{storage.setItem(opts.backupKey,JSON.stringify(s.data))}catch(_){}}}
 function switchTo(n){if(n===current()&&liveIsStory())return false;const snap=read(KEY(n));if(!snap)return false;park();apply(snap);try{storage.removeItem(KEY(n));storage.setItem(CUR,String(n))}catch(_){}return true}
 function startNew(n,init){if(read(KEY(n))||(n===current()&&liveIsStory()))return false;park();clearLive();try{storage.setItem(CUR,String(n))}catch(_){}init();return true}
 function remove(n){if(n===current()&&liveIsStory())return false;try{storage.removeItem(KEY(n))}catch(_){}return true}
 function leaveToTest(){park();try{storage.removeItem(CUR)}catch(_){}}
 const firstEmpty=()=>list().find(s=>s.empty)?.n||0;
 return {list,current,switchTo,startNew,remove,leaveToTest,firstEmpty,count:N};
};
