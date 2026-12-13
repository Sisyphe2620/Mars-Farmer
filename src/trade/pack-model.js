/* V0.45.1 trade-station packing match-3 (pure logic, no DOM). 8×8 board; swap two neighbours; runs of 3+ clear.
   Every crop kind has an open box on the conveyor (6 each); a full box closes and a new empty one arrives — no box limit.
   Real stock: a crop only goes into a box while the warehouse still has it. The game ends when the order's boxes are packed (won) or the moves run out. */
/* V0.47.0 opts.allowed = crop ids on the board (≤ maxBoard); opts.varieties = crop varieties the player knows (picks the board size). */
window.createMarsPack=function(cfg,order,stock,rand=Math.random,opts={}){
 const K=Math.max(cfg.kinds||4,stock.length),V=opts.varieties||cfg.kinds||4,AL=opts.allowed||Array.from({length:cfg.kinds||4},(_,k)=>k),T=(cfg.tiers||[]).find(t=>V<=t.maxKinds)||cfg,N=T.size||cfg.size,B=cfg.boxSize,need=new Array(K).fill(0),full=new Array(K).fill(0),open=new Array(K).fill(0);
 for(const it of order.items)need[it.crop]+=Math.max(1,Math.round(it.qty/B));
 const needBoxes=need.reduce((a,b)=>a+b,0);let moves=Math.round((T.baseMoves??cfg.baseMoves)+needBoxes*(T.movesPerBox??cfg.movesPerBox)),grid=new Array(N*N).fill(-1),bonus=0;
 const room=c=>Math.max(0,(stock[c]|0)-full[c]*B-open[c]);
 const pick=()=>{let tot=0;const w=AL.map(k=>need[k]?cfg.wantWeight:1);for(const x of w)tot+=x;let r=rand()*tot;for(let i=0;i<AL.length;i++){r-=w[i];if(r<0)return AL[i]}return AL[AL.length-1]};
 const at=(x,y)=>grid[y*N+x];
 function makesRun(i,c){const x=i%N,y=Math.floor(i/N);return (x>=2&&at(x-1,y)===c&&at(x-2,y)===c)||(y>=2&&at(x,y-1)===c&&at(x,y-2)===c)}
 function fresh(){for(let i=0;i<N*N;i++){let c,g=0;do{c=pick()}while(makesRun(i,c)&&++g<30);grid[i]=c}}
 function runs(){const out=[];for(let y=0;y<N;y++){let s=0;for(let x=1;x<=N;x++){if(x<N&&at(x,y)===at(s,y)&&at(s,y)>=0)continue;if(x-s>=3)out.push({c:at(s,y),cells:Array.from({length:x-s},(_,k)=>y*N+s+k)});s=x}}
  for(let x=0;x<N;x++){let s=0;for(let y=1;y<=N;y++){if(y<N&&at(x,y)===at(x,s)&&at(x,s)>=0)continue;if(y-s>=3)out.push({c:at(x,s),cells:Array.from({length:y-s},(_,k)=>(s+k)*N+x)});s=y}}return out}
 function hasMove(){for(let i=0;i<N*N;i++)for(const j of [i+1,i+N]){if((j===i+1&&i%N===N-1)||j>=N*N)continue;[grid[i],grid[j]]=[grid[j],grid[i]];const ok=runs().length>0;[grid[i],grid[j]]=[grid[j],grid[i]];if(ok)return true}return false}
 function shuffle(){let g=0;do{fresh()}while((!hasMove()||runs().length)&&++g<50)}
 function addToBox(c,k){const closed=[];let left=Math.min(k,room(c));while(left>0){const add=Math.min(left,B-open[c]);open[c]+=add;left-=add;if(open[c]>=B){open[c]=0;full[c]++;closed.push(c)}}return closed}
 const won=()=>need.every((n,c)=>full[c]>=n);
 function status(){return won()?"won":moves<=0?"over":"play"}/* V0.45.2: the game ends as soon as the order is packed */
 function swap(a,b){if(status()!=="play")return {ok:false};const ax=a%N,ay=Math.floor(a/N),bx=b%N,by=Math.floor(b/N);if(Math.abs(ax-bx)+Math.abs(ay-by)!==1)return {ok:false};
  [grid[a],grid[b]]=[grid[b],grid[a]];if(!runs().length){[grid[a],grid[b]]=[grid[b],grid[a]];return {ok:false,bad:true}}moves--;const steps=[];
  for(let g=0;g<30;g++){const rs=runs();if(!rs.length)break;const clear=new Set();let extra=0;
   for(const r of rs){r.cells.forEach(i=>clear.add(i));if(r.cells.length>=4)extra++}
   const per={};for(const i of clear)per[grid[i]]=(per[grid[i]]||0)+1;const closed=[];for(const [c,k] of Object.entries(per))closed.push(...addToBox(+c,k));
   moves+=extra;bonus+=extra;for(const i of clear)grid[i]=-1;
   for(let x=0;x<N;x++){let w=N-1;for(let y=N-1;y>=0;y--){const v=at(x,y);if(v>=0){grid[w*N+x]=v;if(w!==y)grid[y*N+x]=-1;w--}}for(let y=w;y>=0;y--)grid[y*N+x]=pick()}
   steps.push({cleared:[...clear],grid:grid.slice(),closed,extra})}
  let shuffled=false;if(status()==="play"&&!hasMove()){shuffle();shuffled=true}
  return {ok:true,steps,shuffled,status:status()}}
 function packed(){const out={};for(let c=0;c<K;c++)if(full[c])out[c]=full[c]*B;return out}
 shuffle();
 return {N,B,K,allowed:AL.slice(),swap,status,packed,won,hasMove,room,get grid(){return grid},get moves(){return moves},get bonus(){return bonus},open:()=>open.slice(),full:()=>full.slice(),need:()=>need.slice(),done:()=>need.reduce((a,n,c)=>a+Math.min(n,full[c]),0),total:()=>needBoxes,boxes:()=>full.reduce((a,b)=>a+b,0)};
};
