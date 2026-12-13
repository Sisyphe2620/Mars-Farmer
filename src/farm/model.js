/* Independent farm state machine. */
window.MarsFarmModel=(function farmModel(C){
 const size=C.cellsPerPlot||4, full=(1<<size)-1, initial=C.initialPreparedPlots??2;
 const fresh=()=>({v:3,opened:false,guide:true,batchDone:false,harvested:0,training:[0,0,0,0],harvestMask:0,seeds:C.initialSeeds.slice(),stock:C.names.map(()=>0),tiles:Array.from({length:C.cells},(_,i)=>({phase:i<initial*size?"tilled":"raw",crop:null,wateredAt:0}))});
 const plotReady=(s,k)=>s.tiles.slice(k*size,(k+1)*size).some(q=>q.phase!=="raw");
 const integer=(x)=>Number.isSafeInteger(x)&&x>=0;
 function restore(raw){try{const s=JSON.parse(raw);/* V0.47.0: saves from 4-crop versions get the new crops padded with 0 */const nC=C.names.length;for(const a of [s?.seeds,s?.stock])if(Array.isArray(a))while(a.length<nC)a.push(0);/* V0.32.0: more plots; older saves are padded with raw tiles */if(s&&Array.isArray(s.tiles)&&s.tiles.length<C.cells&&s.tiles.length%size===0)while(s.tiles.length<C.cells)s.tiles.push({phase:"raw",crop:null,wateredAt:0});if(!s||![1,2,3].includes(s.v)||typeof s.opened!=="boolean"||!Array.isArray(s.tiles)||s.tiles.length!==C.cells||![s.seeds,s.stock].every(a=>Array.isArray(a)&&a.length===nC&&a.every(integer))||!integer(s.harvested))return fresh();for(const q of s.tiles){if(!q||!["raw","tilled","dry","growing"].includes(q.phase)||((q.phase==="dry"||q.phase==="growing")&&(!integer(q.crop)||q.crop>=nC))||(q.phase==="growing"&&(!Number.isFinite(q.wateredAt)||q.wateredAt<0)))return fresh()}if(s.v<3){
  // V1 migration incorrectly treated any prepared soil as all four deliveries.
  // Stock is never spent in versions 1/2, so it is reliable delivery evidence.
  const actual=s.stock.reduce((mask,n,k)=>mask|(n>0?1<<k:0),0);
  const suspect=s.v===1||s.harvestMask!==actual;
  if(suspect){
   s.training=Array.from({length:4},(_,k)=>{let mask=0;for(let j=0;j<size;j++){const q=s.tiles[k*size+j];if(q.phase==="growing"&&q.crop===k)mask|=1<<j;}return actual&(1<<k)?full:mask;});
   s.harvestMask=actual;if(actual!==15)s.batchDone=false;
  }
  for(let k=0;k<4;k++)if(k<initial||plotReady(s,k))for(const q of s.tiles.slice(k*size,(k+1)*size))if(q.phase==="raw")q.phase="tilled";
  s.v=3;
 }
 if(!Array.isArray(s.training)||s.training.length!==4||!s.training.every(x=>integer(x)&&x<=full)||!integer(s.harvestMask)||s.harvestMask>=(1<<nC))return fresh();
 return {...s,guide:s.guide!==false,batchDone:!!s.batchDone};}catch(_){return fresh()}}
 // V0.30.0: crops grow ~10x slower; until the first harvest, a newly watered crop uses the short tutorial time.
 const growMs=q=>q.fast&&C.tutorialGrowthMs?Math.min(C.tutorialGrowthMs,C.growthMs[q.crop]):C.growthMs[q.crop];
 // V0.43.0 two waterings: w=1 → sprout grows to the middle stage in half the growth time, then waits thirsty; the 2nd watering (w=2) finishes the other half. Old saves (no w) keep the one-watering timing.
 const half=q=>growMs(q)*(C.secondWaterAt||.5);
 function readyAt(q){return q.phase!=="growing"?0:q.w===1?q.wateredAt+half(q):q.w===2?q.wateredAt+growMs(q)-half(q):q.wateredAt+growMs(q)}
 function thirsty(q,now){return q.phase==="growing"&&q.w===1&&now>=readyAt(q)}
 function stage(q,now){if(q.phase==="dry")return 0;if(q.phase!=="growing")return -1;if(q.w===1)return now-q.wateredAt<half(q)/2?1:2;if(q.w===2)return now>=readyAt(q)?3:2;const ratio=Math.max(0,(now-q.wateredAt)/growMs(q));return ratio>=1?3:Math.min(2,Math.floor(ratio*3))}
 function action(q,now){return q.phase==="raw"?"till":q.phase==="tilled"?"plant":q.phase==="dry"||thirsty(q,now)?"water":stage(q,now)===3?"harvest":null}
 function can(s,id,op,crop,now){return ["till","plant","water","harvest"].includes(op)&&s.opened&&integer(id)&&id<C.cells&&action(s.tiles[id],now)===op&&(op!=="plant"||(integer(crop)&&crop<C.names.length&&s.seeds[crop]>0))}
 function apply(s,id,op,crop,now){if(!can(s,id,op,crop,now))return false;const q=s.tiles[id];if(op==="till")Object.assign(q,{phase:"tilled",crop:null,wateredAt:0});if(op==="plant"){s.seeds[crop]--;Object.assign(q,{phase:"dry",crop,wateredAt:0})}if(op==="water"&&q.phase==="growing"){Object.assign(q,{wateredAt:now,w:2});return true}if(op==="water"){Object.assign(q,{phase:"growing",wateredAt:now,w:C.twoWaterings===false||C.oneWater?.includes(q.crop)?undefined:1,fast:s.harvested===0&&C.tutorialGrowthMs?1:0});const k=Math.floor(id/size);if(q.crop===k)s.training[k]|=1<<(id%size);}if(op==="harvest"){s.stock[q.crop]+=C.yield[q.crop];s.seeds[q.crop]++;s.harvested++;s.harvestMask|=1<<q.crop;Object.assign(q,{phase:"tilled",crop:null,wateredAt:0})}return true}
 // Keep historical training/harvest masks for save compatibility, not as gates.
 function robotReady(s){return s.opened&&(s.agri?.unlocked===true||(s.harvested>=C.agri.unlockHarvests&&s.batchDone))}
 function guide(s,now,review=false){
  if(!s.opened)return {key:"open",id:-1,msg:"基地系统启动完成。氧气供应正常，能源储备充足。\n你好，我是 Sophie，你的基地智能助手。\n我检查过物资了。打开种子箱吧。"};
  if(robotReady(s))return {key:"done",id:-1,msg:s.agri?.unlocked?"农业机器人已经接入基地。你可以随时调整它负责的农田，也可以继续亲手种植。":"机器人已解锁。点击地图上冒出气泡的机器人工作站，激活自动灌溉。"};
  const target=C.agri.unlockHarvests;
  const progress="\n机器人解锁：收获入库 "+Math.min(s.harvested,target)+"/"+target+" 格 · 批量作业 "+(s.batchDone?"已完成":"待完成")+"。";
  const say=(key,id,msg)=>({key,id,msg:msg+progress});
  const mature=s.tiles.findIndex(q=>action(q,now)==="harvest"),dry=s.tiles.findIndex(q=>q.phase==="dry"||thirsty(q,now)),empty=s.seeds.some(n=>n>0)?s.tiles.findIndex(q=>q.phase==="tilled"):-1,raw=s.tiles.findIndex(q=>q.phase==="raw"),growing=s.tiles.findIndex(q=>q.phase==="growing");
  const actionable=s.tiles.filter(q=>["till","water","harvest"].includes(action(q,now))||(q.phase==="tilled"&&empty>=0)).length;
  if(!s.batchDone&&s.harvested>=target&&actionable>=2)return say("batch",-1,"已经收获足够的农产品。试试批量操作：手指按住农田，连续划过至少两格，松手即可执行。");
  if(mature>=0)return say("harvest",mature,"作物成熟了。点击绿框农田收获，或点 Sophie 下方的成熟提示一键收获；运到仓库才计入收获进度。");
  if(dry>=0)return say("water",dry,"种子已经播下。点击高亮的农田浇水，作物就会开始生长。");
  if(empty>=0)return say("plant",empty,s.harvested===0&&growing<0?"这些种子经过基因适应性改造，可以在火星农业环境中生长。点击高亮农田，在弹出的种子里选择播种。":"点击空农田，选择任意种子播种吧。");
  if(growing>=0)return say("wait",growing,"作物正在生长，成熟后我会提醒你。");
  if(raw>=0&&s.seeds.some(n=>n>0))return say("till",raw,"还可以开垦更多土地，扩大农场。品种与位置由你决定。");
  return say("free",-1,"按自己的节奏经营农场吧。");
 }
 return {fresh,restore,growMs,readyAt,thirsty,stage,action,can,apply,guide,plotReady,robotReady};

})(window.MarsFarmConfig);
