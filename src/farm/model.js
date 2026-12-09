/* Independent farm state machine. */
window.MarsFarmModel=(function farmModel(C){
 const size=C.cellsPerPlot||4, full=(1<<size)-1, initial=C.initialPreparedPlots??2;
 const fresh=()=>({v:3,opened:false,guide:true,batchDone:false,harvested:0,training:[0,0,0,0],harvestMask:0,seeds:C.initialSeeds.slice(),stock:[0,0,0,0],tiles:Array.from({length:C.cells},(_,i)=>({phase:i<initial*size?"tilled":"raw",crop:null,wateredAt:0}))});
 const plotReady=(s,k)=>s.tiles.slice(k*size,(k+1)*size).some(q=>q.phase!=="raw");
 const integer=(x)=>Number.isSafeInteger(x)&&x>=0;
 function restore(raw){try{const s=JSON.parse(raw);if(!s||![1,2,3].includes(s.v)||typeof s.opened!=="boolean"||!Array.isArray(s.tiles)||s.tiles.length!==C.cells||![s.seeds,s.stock].every(a=>Array.isArray(a)&&a.length===4&&a.every(integer))||!integer(s.harvested))return fresh();for(const q of s.tiles){if(!q||!["raw","tilled","dry","growing"].includes(q.phase)||((q.phase==="dry"||q.phase==="growing")&&(!integer(q.crop)||q.crop>3))||(q.phase==="growing"&&(!Number.isFinite(q.wateredAt)||q.wateredAt<0)))return fresh()}if(s.v<3){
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
 if(!Array.isArray(s.training)||s.training.length!==4||!s.training.every(x=>integer(x)&&x<=full)||!integer(s.harvestMask)||s.harvestMask>15)return fresh();
 return {...s,guide:s.guide!==false,batchDone:!!s.batchDone};}catch(_){return fresh()}}
 function stage(q,now){if(q.phase==="dry")return 0;if(q.phase!=="growing")return -1;const ratio=Math.max(0,(now-q.wateredAt)/C.growthMs[q.crop]);return ratio>=1?3:Math.min(2,Math.floor(ratio*3))}
 function action(q,now){return q.phase==="raw"?"till":q.phase==="tilled"?"plant":q.phase==="dry"?"water":stage(q,now)===3?"harvest":null}
 function can(s,id,op,crop,now){return ["till","plant","water","harvest"].includes(op)&&s.opened&&integer(id)&&id<C.cells&&action(s.tiles[id],now)===op&&(op!=="plant"||(integer(crop)&&crop<4&&s.seeds[crop]>0))}
 function apply(s,id,op,crop,now){if(!can(s,id,op,crop,now))return false;const q=s.tiles[id];if(op==="till")Object.assign(q,{phase:"tilled",crop:null,wateredAt:0});if(op==="plant"){s.seeds[crop]--;Object.assign(q,{phase:"dry",crop,wateredAt:0})}if(op==="water"){Object.assign(q,{phase:"growing",wateredAt:now});const k=Math.floor(id/size);if(q.crop===k)s.training[k]|=1<<(id%size);}if(op==="harvest"){s.stock[q.crop]+=C.yield[q.crop];s.seeds[q.crop]++;s.harvested++;s.harvestMask|=1<<q.crop;Object.assign(q,{phase:"tilled",crop:null,wateredAt:0})}return true}
 function guide(s,now,review=false){if(!s.opened)return {key:"open",id:-1,msg:"基地系统启动完成。氧气供应正常，能源储备充足。\n你好，我是 Sophie，你的基地智能助手。\n我检查过物资了。我们有一些种子，足够开始第一轮种植。打开种子箱吧，要不要先试试土豆？"};const names=C.names;
 const msg={
  harvest:"检测到成熟作物。点击绿色标记的地块收获吧，我会记录这批农产品的入库情况。",
  water:"种子已经播下。点击高亮地块进行灌溉，我会继续监测生长状态。",
  wait:"水分供应正常。我会监测作物的生长情况，成熟后通知你。你可以先去做些别的事。"
 };
 for(let k=0;k<4;k++){
  if(s.training[k]===full)continue;
  const ids=Array.from({length:size},(_,j)=>k*size+j), pending=ids.filter(id=>!(s.training[k]&(1<<(id%size))));
  const raw=ids.find(id=>s.tiles[id].phase==="raw");
  if(raw!==undefined)return {key:"till",id:raw,group:k,msg:ids.some(id=>s.tiles[id].phase!=="raw")?"这一小格已经开垦好了。继续点击高亮的土地，准备剩下的小格。":k===2?"我们还有番茄和紫蘑菇的种子，不过现有的农田已经不够用了。\n我检查过基地南侧的土壤，适合开垦。点击高亮的小格，我们把农场扩大一点吧。":"这片土地也适合开垦。逐格点击高亮区域，为"+names[k]+"准备一块农田吧。"};
  const plant=pending.find(id=>s.tiles[id].phase==="tilled");
  if(plant!==undefined&&s.seeds[k]>0)return {key:"plant",id:plant,crop:k,msg:(k===0?"种子库已激活。这些作物经过基因适应性改造，可以在调节过的火星农业环境中生长。\n第一块农田已经准备好了。":k===1?"第一块农田已经开始生长。我们来种些小麦吧。":"新的农田已经准备好了。")+"\n选择"+names[k]+"种子，在高亮农田内播种。"};
  const water=pending.find(id=>s.tiles[id].phase==="dry");
  if(water!==undefined)return {key:"water",id:water,msg:msg.water};
  const harvest=ids.find(id=>action(s.tiles[id],now)==="harvest");
  if(harvest!==undefined)return {key:"harvest",id:harvest,msg:msg.harvest};
  const growing=ids.find(id=>s.tiles[id].phase==="growing");
  if(growing!==undefined)return {key:"wait",id:growing,msg:msg.wait};
  // No correct seed available: keep other useful farm actions accessible.
  return {key:"free",id:-1,msg:"暂时没有足够的"+names[k]+"种子。先照料或收获其他作物吧。"};
 }
 if(s.harvestMask!==15){const id=s.tiles.findIndex(q=>action(q,now)==="harvest");if(id>=0)return {key:"harvest",id,msg:"四种作物已经种下。"+msg.harvest};const water=s.tiles.findIndex(q=>q.phase==="dry");if(water>=0)return {key:"water",id:water,msg:msg.water};const growing=s.tiles.findIndex(q=>q.phase==="growing");if(growing>=0)return {key:"wait",id:growing,msg:"四种作物都已种下。接下来，我们需要给它们一点时间。"+msg.wait};const missing=names.findIndex((_,k)=>!(s.harvestMask&(1<<k)));const empty=s.tiles.findIndex(q=>q.phase==="tilled");if(empty>=0&&s.seeds[missing]>0)return {key:"plant",id:empty,crop:missing,msg:"我们还没有收获"+names[missing]+"。选择这种种子，再播种一次吧。"};return {key:"free",id:-1,msg:"可以按自己的节奏继续照料农场。"};}
 if(!s.batchDone)return {key:"batch",id:-1,msg:"四种农产品都已实际入库。这是个不错的开始。\n接下来试试批量操作吧，一次可以选择多块土地。"};
 return {key:"done",id:-1,msg:s.agri?.unlocked?"农业机器人已经接入基地。你可以随时调整它负责的农田，也可以继续亲手种植。":"你已经掌握了开垦和种植。基地有一台待激活的农业机器人。打开机器人面板，让它帮你照料农田吧。"};
 }
 return {fresh,restore,stage,action,can,apply,guide,plotReady};
})(window.MarsFarmConfig);
