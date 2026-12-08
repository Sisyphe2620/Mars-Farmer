/* Mars Pig puzzle V0.13.0. Rectangular two-cell footprints. */
(function(root){
"use strict";
const config=Object.freeze({lives:3,startHerd:12,birthWeights:Object.freeze([10,20,40,20,8,2]),perfectBonus:1,lossWeights:Object.freeze([50,35,15]),maxLoss:3,coins:40,normalLevels:2,levels:[{cols:8,rows:10,count:30,seed:731},{cols:9,rows:10,count:30,seed:2721},{cols:10,rows:9,count:40,seed:6191,test:true},{cols:10,rows:11,count:50,seed:8411,test:true},{cols:12,rows:11,count:60,seed:11213,test:true},{cols:12,rows:20,count:112,seed:11219,test:true,compact:true}]});
const vectors=[[0,1],[-1,0],[1,0],[0,-1]], clockwise=[1,3,0,2];
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function footprint(p){return p.dir===1||p.dir===2?{w:2,h:1}:{w:1,h:2}}
function cells(p){const {w,h}=footprint(p),out=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)out.push([p.x+x,p.y+y]);return out}
function occupancy(pigs){const map=new Map();for(const p of pigs)for(const [x,y] of cells(p))map.set(y*1024+x,p);return map}
function fits(p,pigs,cols,rows){const map=occupancy(pigs.filter(q=>q.id!==p.id));return cells(p).every(([x,y])=>x>=0&&y>=0&&x<cols&&y<rows&&!map.has(y*1024+x))}
function path(p,pigs,cols,rows,map=occupancy(pigs)){
 const [dx,dy]=vectors[p.dir],{w,h}=footprint(p);
 const limit=dx>0?cols-p.x:dx<0?p.x+w:dy>0?rows-p.y:p.y+h;
 for(let step=1;step<=limit;step++){
  const x=p.x+dx*step,y=p.y+dy*step;
  // Only the moving front edge enters new cells; test both lanes when applicable.
  const edge=dx?[ [x+(dx>0?w-1:0),y] ]:[ [x,y+(dy>0?h-1:0)] ];
  if(dx&&h===2)edge.push([edge[0][0],y+1]);
  if(dy&&w===2)edge.push([x+1,edge[0][1]]);
  for(const [xx,yy] of edge){if(xx<0||yy<0||xx>=cols||yy>=rows)continue;const hit=map.get(yy*1024+xx);if(hit&&hit.id!==p.id)return {hit,steps:step}}
 }
 return {hit:null,steps:limit};
}
function shuffleArray(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Pack fixed dominoes, then peel them in a verified removal order; direction
// may reverse along the occupied axis, never change the occupied footprint.
function assign(pigs,cols,rows,r,hard=false){
 const result=pigs.map(p=>({...p})),remaining=result.slice();
 const weights=new Map();if(hard){const initial=occupancy(result);for(const p of result)for(const dir of footprint(p).w===2?[1,2]:[0,3]){const q=path({...p,dir},result,cols,rows,initial).hit;weights.set(p.id*4+dir,q?(footprint(q).w!==footprint(p).w?6:2):1)}}
 while(remaining.length){
  const map=occupancy(remaining),choices=[];
  for(const p of remaining){const dirs=footprint(p).w===2?[1,2]:[0,3];for(const dir of dirs)if(!path({...p,dir},remaining,cols,rows,map).hit)choices.push([p,dir])}
  if(!choices.length)return null;
  let pick;if(hard){const total=choices.reduce((n,[p,dir])=>n+weights.get(p.id*4+dir),0);let v=r()*total;pick=choices.find(([p,dir])=>(v-=weights.get(p.id*4+dir))<0)||choices.at(-1)}else pick=choices[Math.floor(r()*choices.length)];const [p,dir]=pick;p.dir=dir;remaining.splice(remaining.indexOf(p),1);
 }
 return result;
}
// Dense stress boards start from a full tiling and randomize neighboring
// domino pairs, so even 100% occupancy is generated without greedy dead ends.
function densePack(cols,rows,ids,seed,hard=false){
 const r=rng(seed),N=cols*rows/2;
 function make(mixed){
  const board=new Int32Array(cols*rows),tiles=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x+=2){
   const i=tiles.length;tiles.push({x,y,dir:1});board[y*cols+x]=board[y*cols+x+1]=i;
  }
  function flip(x,y){
   const a=board[y*cols+x],b=board[y*cols+x+1],c=board[(y+1)*cols+x],d=board[(y+1)*cols+x+1];
   if(a===b&&c===d&&a!==c){
    tiles[a]={x,y,dir:0};tiles[c]={x:x+1,y,dir:0};board[y*cols+x+1]=c;board[(y+1)*cols+x]=a;
   }else if(a===c&&b===d&&a!==b){
    tiles[a]={x,y,dir:1};tiles[b]={x,y:y+1,dir:1};board[(y+1)*cols+x]=b;board[y*cols+x+1]=a;
   }
  }
  if(mixed){for(let k=0;k<N*30;k++)flip(Math.floor(r()*(cols-1)),Math.floor(r()*(rows-1)))}
  else flip(0,0);
  if(hard&&mixed&&ids.length<N){
   // Remove whole dominoes at the boundary and inside the board.
   const edge=p=>cells(p).some(([x,y])=>x===0||y===0||x===cols-1||y===rows-1);
   const boundary=shuffleArray(tiles.filter(edge),r),inner=shuffleArray(tiles.filter(p=>!edge(p)),r),holes=N-ids.length;
   const removed=new Set([...boundary.slice(0,Math.ceil(holes*.65)),...inner.slice(0,Math.floor(holes*.35))]);
   return shuffleArray(tiles.filter(p=>!removed.has(p)),r).slice(0,ids.length).map((p,i)=>({...p,id:ids[i]}));
  }
  return shuffleArray(tiles,r).slice(0,ids.length).map((p,i)=>({...p,id:ids[i]}));
 }
 // Compare twelve irregular candidates with acyclic direction optimization.
 let best=null,bestStats=null;for(let i=0;i<80;i++){
  const pigs=make(true),a=assign(pigs,cols,rows,r,hard&&!!best);if(!a||!a.some(p=>footprint(p).w===2)||!a.some(p=>footprint(p).h===2))continue;
  if(!hard)return a;const optimized=orientHard(a,cols,rows,r),stats=difficulty(optimized,cols,rows);if(!best||stats.score>bestStats.score){best=optimized;bestStats=stats}if(i>=11)break;
 }if(best)return best;
 const fallback=assign(make(false),cols,rows,r);if(!fallback)throw Error("dense packing failed");return fallback;
}
// Every pig on the forward ray is a prerequisite, not just the first blocker.
function dependencyGraph(pigs,cols,rows){
 const map=occupancy(pigs),byId=new Map(pigs.map((p,i)=>[p.id,i]));
 return pigs.map(p=>(footprint(p).w===2?[1,2]:[0,3]).map(dir=>{
  const [dx,dy]=vectors[dir],{w,h}=footprint(p),deps=[];
  let x=p.x+(dx>0?w-1:0)+dx,y=p.y+(dy>0?h-1:0)+dy;
  for(;x>=0&&x<cols&&y>=0&&y<rows;x+=dx,y+=dy){const q=map.get(y*1024+x);if(q&&q.id!==p.id&&!deps.includes(byId.get(q.id)))deps.push(byId.get(q.id))}
  return deps;
 }));
}
function graphStats(pigs,graph,dirs){
 const n=pigs.length,mark=new Uint8Array(n),depth=new Uint16Array(n),cross=new Uint8Array(n);let ready=0,crossBlocked=0,totalDepth=0,maxDepth=0,multi=0,edges=0;
 function visit(i){
  if(mark[i]===1)return -1;if(mark[i]===2)return depth[i];mark[i]=1;let d=1;
  for(const j of graph[i][dirs[i]]){const v=visit(j);if(v<0)return -1;d=Math.max(d,v+1)}
  mark[i]=2;depth[i]=d;return d;
 }
 for(let i=0;i<n;i++){
  const d=visit(i);if(d<0)return null;totalDepth+=d;maxDepth=Math.max(maxDepth,d);
  const deps=graph[i][dirs[i]];edges+=deps.length;if(!deps.length)ready++;
  else if(footprint(pigs[i]).w!==footprint(pigs[deps[0]]).w){crossBlocked++;cross[deps[0]]++}
 }
 for(const c of cross)if(c>=2)multi++;
 return {ready,crossBlocked,multi,maxDepth,meanDepth:totalDepth/n,edges,score:-ready*80+crossBlocked*3+multi*5+maxDepth*3+totalDepth*.12};
}
function orientHard(pigs,cols,rows,r){
 const graph=dependencyGraph(pigs,cols,rows),dirs=pigs.map(p=>p.dir===2||p.dir===3?1:0);
 let best=graphStats(pigs,graph,dirs);if(!best)return pigs;
 // Flip orientations only when the complete prerequisite graph remains acyclic.
 for(let pass=0;pass<8;pass++){
  let changed=false;for(const i of shuffleArray(pigs.map((_,j)=>j),r)){
   dirs[i]^=1;const next=graphStats(pigs,graph,dirs);
   if(next&&next.score>best.score){best=next;changed=true}else dirs[i]^=1;
  }if(!changed)break;
 }
 return pigs.map((p,i)=>({...p,dir:(footprint(p).w===2?[1,2]:[0,3])[dirs[i]]}));
}
// Score actual first blockers, not just visual direction changes.
function difficulty(pigs,cols,rows){
 const map=occupancy(pigs),cross=new Map(),stagger=new Set();let ready=0,crossBlocked=0;
 for(const p of pigs){
  const axis=footprint(p).w;
  for(const [x,y] of cells(p))for(const [dx,dy] of vectors){
   if(x+dx<0||x+dx>=cols||y+dy<0||y+dy>=rows)continue;
   const q=map.get((y+dy)*1024+x+dx);if(q&&q.id!==p.id&&footprint(q).w!==axis){stagger.add(p.id);stagger.add(q.id)}
  }
  const q=path(p,pigs,cols,rows,map).hit;if(!q)ready++;else if(footprint(q).w!==axis){crossBlocked++;cross.set(q.id,(cross.get(q.id)||0)+1)}
 }
 const multi=[...cross.values()].filter(n=>n>=2).length;
 const full=graphStats(pigs,dependencyGraph(pigs,cols,rows),pigs.map(p=>p.dir===2||p.dir===3?1:0));return {...full,ready,crossBlocked,multi,stagger:stagger.size,score:(full?.score??-1e9)+stagger.size};
}
function pack(cols,rows,ids,seed){
 const r=rng(seed),candidates=[];
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){if(x+1<cols)candidates.push({x,y,dir:1});if(y+1<rows)candidates.push({x,y,dir:0})}
 for(let attempt=0;attempt<160;attempt++){
  const used=new Set(),pigs=[];
  for(const p of shuffleArray(candidates.slice(),r)){
   const keys=cells(p).map(([x,y])=>y*1024+x);
   if(keys.some(k=>used.has(k)))continue;
   keys.forEach(k=>used.add(k));pigs.push({...p,id:ids[pigs.length]});if(pigs.length===ids.length)break;
  }
  if(pigs.length!==ids.length)continue;
  const assigned=assign(pigs,cols,rows,r);if(!assigned)continue;
  // For dense initial boards require at least one pig blocking multiple others.
  if(ids.length>=25){const blocked=new Map(),map=occupancy(assigned);for(const p of assigned){const q=path(p,assigned,cols,rows,map).hit;if(q)blocked.set(q.id,(blocked.get(q.id)||0)+1)}if(![...blocked.values()].some(n=>n>=2))continue}
  return assigned;
 }
 // Always-solvable fallback: staggered horizontal strips with open exit edges.
 const strips=[];for(let y=0;y<rows;y++)for(let x=0;x+1<cols;x+=2)strips.push({x,y,dir:1});
 if(strips.length<ids.length)throw Error("board capacity");
 return assign(shuffleArray(strips,r).slice(0,ids.length).map((p,i)=>({...p,id:ids[i]})),cols,rows,r);
}
function create(level=0,seedOffset=0){
 const def=config.levels[level];if(!def)throw Error("invalid level");
 const ids=Array.from({length:def.count},(_,i)=>i);
 const pigs=(def.test?densePack:pack)(def.cols,def.rows,ids,def.seed+seedOffset,!!def.test);
 if(def.test){
  const shuffled=shuffleArray(pigs.slice(),rng(def.seed+seedOffset+199)),n=Math.round(def.count*.1);
  for(let i=0;i<n*2;i++)shuffled[i].variant=i<n?"jelly":"chocolate";
 }
 return {level,cols:def.cols,rows:def.rows,pigs,lives:config.lives,phase:"play",skills:{rotate:1,teleport:1,shuffle:1},turn:0};
}
function solve(s){const pigs=s.pigs.slice(),order=[];while(pigs.length){const map=occupancy(pigs),i=pigs.findIndex(p=>!path(p,pigs,s.cols,s.rows,map).hit);if(i<0)return null;order.push(pigs[i].id);pigs.splice(i,1)}return order}
function finish(s){if(!s.pigs.length)s.phase="won";else if(s.lives<=0)s.phase="lost";return s}
function rotation(s,p){
 const dir=clockwise[p.dir],{w,h}=footprint({...p,dir}),old=cells(p),options=[];
 // Pivot around either of the two old cells, preferring the head cell.
 if(p.dir===0||p.dir===2)old.reverse();
 for(const [x,y] of old){
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
   const q={...p,x:x-xx,y:y-yy,dir};
   if(options.some(a=>a.x===q.x&&a.y===q.y))continue;options.push(q);
  }
 }
 for(const q of options)if(fits(q,s.pigs,s.cols,s.rows)&&solve({...s,pigs:s.pigs.map(a=>a.id===p.id?q:a)}))return q;
 return null;
}
function act(s,id,mode="move"){
 if(s.phase!=="play")return null;const p=s.pigs.find(p=>p.id===id);if(!p)return null;
 if(mode==="rotate"){if(!s.skills.rotate)return null;const q=rotation(s,p);if(!q)return {kind:"unsafe"};Object.assign(p,q);s.skills.rotate--;s.turn++;return {kind:"rotate"}}
 if(mode==="teleport"){if(!s.skills.teleport)return null;s.skills.teleport--;s.pigs=s.pigs.filter(q=>q.id!==id);s.turn++;finish(s);return {kind:"teleport"}}
 if(mode!=="move")return null;const route=path(p,s.pigs,s.cols,s.rows);s.turn++;
 if(route.hit){s.lives=Math.max(0,s.lives-1);finish(s);return {kind:"collision",hit:route.hit.id,steps:route.steps}}
 s.pigs=s.pigs.filter(q=>q.id!==id);finish(s);return {kind:"exit",steps:route.steps};
}
function shuffle(s){if(s.phase!=="play"||!s.skills.shuffle)return false;const variants=new Map(s.pigs.map(p=>[p.id,p.variant]));s.pigs=(config.levels[s.level].test?densePack:pack)(s.cols,s.rows,s.pigs.map(p=>p.id),config.levels[s.level].seed+s.turn+571).map(p=>variants.get(p.id)?{...p,variant:variants.get(p.id)}:p);s.skills.shuffle--;s.turn++;return true}
// A single independent draw at settlement; no streak or spending modifiers.
function weightedCount(weights,random){
 let roll=Math.max(0,Math.min(1-Number.EPSILON,random()))*100;
 for(let i=0;i<weights.length;i++){if(roll<weights[i])return i+1;roll-=weights[i]}
 return weights.length;
}
function settle(s,herd,random=Math.random){
 herd=Number.isSafeInteger(herd)&&herd>=0?herd:config.startHerd;
 if(s.phase==="won"){
  const base=weightedCount(config.birthWeights,random),bonus=s.lives===config.lives?config.perfectBonus:0,n=base+bonus;
  return {herd:herd+n,delta:n,base,bonus,lossCount:0};
 }
 if(s.phase==="lost"){
  const lossCount=Math.min(weightedCount(config.lossWeights,random),s.pigs.length),n=Math.min(lossCount,herd);
  return {herd:herd-n,delta:-n,lossCount,base:0,bonus:0};
 }
 return {herd,delta:0,lossCount:0,base:0,bonus:0};
}
const api={difficulty,config,vectors,footprint,cells,fits,create,path,solve,act,shuffle,settle};if(typeof module==="object"&&module.exports)module.exports=api;else root.MarsPigModel=api;
})(globalThis);
