/* Shared finite offline timeline; handlers advance one event or partial interval.
   No background timers, no unbounded per-frame replay. */
window.MarsOffline={
 run(from,to,advance,limit=256){
  let cursor=Math.min(from,to);
  for(let i=0;i<limit;i++){
   const used=advance(cursor,Math.max(0,to-cursor));
   if(used===null)return cursor;
   if(!Number.isFinite(used)||used<0||used>to-cursor+1e-6)throw Error("Invalid offline duration");
   cursor=Math.min(to,cursor+used);
  }
  throw Error("Offline event limit exceeded");
 }
};
