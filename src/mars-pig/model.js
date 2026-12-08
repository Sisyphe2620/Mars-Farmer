/* Mars Pig puzzle V0.11.0. Independent deterministic rules. */
(function(root){
"use strict";
const config=Object.freeze({lives:3,startHerd:12,birthWeights:Object.freeze([10,20,40,20,8,2]),perfectBonus:1,lossWeights:Object.freeze([50,35,15]),maxLoss:3,coins:40,levels:[{cols:6,rows:5,count:30,seed:731},{cols:5,rows:7,count:30,seed:2721}]});
const vectors=[[0,1],[-1,0],[1,0],[0,-1]], clockwise=[1,3,0,2];
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function path(p,pigs,cols,rows){const [dx,dy]=vectors[p.dir];let x=p.x+dx,y=p.y+dy;while(x>=0&&x<cols&&y>=0&&y<rows){const hit=pigs.find(q=>q.id!==p.id&&q.x===x&&q.y===y);if(hit)return {hit,steps:Math.abs(x-p.x)+Math.abs(y-p.y)};x+=dx;y+=dy}return {hit:null,steps:Math.abs(x-p.x)+Math.abs(y-p.y)}}
function assign(pigs,cols,rows,seed){const r=rng(seed),result=pigs.map(p=>({...p})),remaining=result.slice();while(remaining.length){const choices=[];for(const p of remaining)for(let d=0;d<4;d++){if(!path({...p,dir:d},remaining,cols,rows).hit)choices.push([p,d])}if(!choices.length)throw Error("invalid board");const [p,d]=choices[Math.floor(r()*choices.length)];p.dir=d;remaining.splice(remaining.indexOf(p),1)}return result}
function create(level=0,seedOffset=0){const def=config.levels[level];if(!def)throw Error("invalid level");const r=rng(def.seed+seedOffset),cells=Array.from({length:def.cols*def.rows},(_,i)=>({x:i%def.cols,y:Math.floor(i/def.cols)}));for(let i=cells.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}const pigs=assign(cells.slice(0,def.count).map((p,id)=>({...p,id,dir:0})),def.cols,def.rows,def.seed+seedOffset+7);return {level,cols:def.cols,rows:def.rows,pigs,lives:config.lives,phase:"play",skills:{rotate:1,teleport:1,shuffle:1},turn:0}}
function solve(s){const pigs=s.pigs.slice(),order=[];while(pigs.length){const i=pigs.findIndex(p=>!path(p,pigs,s.cols,s.rows).hit);if(i<0)return null;order.push(pigs[i].id);pigs.splice(i,1)}return order}
function finish(s){if(!s.pigs.length)s.phase="won";else if(s.lives<=0)s.phase="lost";return s}
function act(s,id,mode="move"){if(s.phase!=="play")return null;const p=s.pigs.find(p=>p.id===id);if(!p)return null;if(mode==="rotate"){if(!s.skills.rotate)return null;const dir=clockwise[p.dir],next=s.pigs.map(q=>q===p?{...p,dir}:q);if(!solve({...s,pigs:next}))return {kind:"unsafe"};p.dir=dir;s.skills.rotate--;s.turn++;return {kind:"rotate"}}if(mode==="teleport"){if(!s.skills.teleport)return null;s.skills.teleport--;s.pigs=s.pigs.filter(q=>q.id!==id);s.turn++;finish(s);return {kind:"teleport"}}if(mode!=="move")return null;const route=path(p,s.pigs,s.cols,s.rows);s.turn++;if(route.hit){s.lives=Math.max(0,s.lives-1);finish(s);return {kind:"collision",hit:route.hit.id,steps:route.steps}}s.pigs=s.pigs.filter(q=>q.id!==id);finish(s);return {kind:"exit",steps:route.steps}}
function shuffle(s){if(s.phase!=="play"||!s.skills.shuffle)return false;const r=rng(config.levels[s.level].seed+s.turn+571),cells=s.pigs.map(({x,y})=>({x,y}));for(let i=cells.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}s.pigs=assign(s.pigs.map((p,i)=>({...p,...cells[i]})),s.cols,s.rows,s.turn+91);s.skills.shuffle--;s.turn++;return true}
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
const api={config,vectors,create,path,solve,act,shuffle,settle};if(typeof module==="object"&&module.exports)module.exports=api;else root.MarsPigModel=api;
})(globalThis);
