/* V0.45.0 trade-station packing match-3 (pure logic, no DOM). Swap two neighbours; runs of 3+ clear. Matched crops of an ordered kind fill that kind's open box (6 each).
   Real stock: a box only counts what is boxed; the caller takes boxed units from the warehouse at the end. Moves run out → trade only the boxes already packed. */
window.createMarsPack=function(cfg,order,rand=Math.random){
 const N=cfg.size,B=cfg.boxSize,K=cfg.kinds||4,boxes=[];
 for(const it of order.items)for(let i=0;i<Math.max(1,Math.round(it.qty/B));i++)boxes.push({crop:it.crop,n:0});
 const want=new Set(boxes.map(b=>b.crop));let moves=Math.round(cfg.baseMoves+boxes.length*cfg.movesPerBox),grid=new Array(N*N).fill(-1),bonus=0;
 const pick=()=>{let tot=0;const w=[];for(let k=0;k<K;k++){w[k]=want.has(k)?cfg.wantWeight:1;tot+=w[k]}let r=rand()*tot;for(let k=0;k<K;k++){r-=w[k];if(r<0)return k}return K-1};
 const at=(x,y)=>grid[y*N+x];
 function makesRun(i,c){const x=i%N,y=Math.floor(i/N);return (x>=2&&at(x-1,y)===c&&at(x-2,y)===c)||(y>=2&&at(x,y-1)===c&&at(x,y-2)===c)}
 function fresh(){for(let i=0;i<N*N;i++){let c,g=0;do{c=pick()}while(makesRun(i,c)&&++g<30);grid[i]=c}}
 function runs(){const out=[];for(let y=0;y<N;y++){let s=0;for(let x=1;x<=N;x++){if(x<N&&at(x,y)===at(s,y)&&at(s,y)>=0)continue;if(x-s>=3)out.push({c:at(s,y),cells:Array.from({length:x-s},(_,k)=>y*N+s+k)});s=x}}
  for(let x=0;x<N;x++){let s=0;for(let y=1;y<=N;y++){if(y<N&&at(x,y)===at(x,s)&&at(x,s)>=0)continue;if(y-s>=3)out.push({c:at(x,s),cells:Array.from({length:y-s},(_,k)=>(s+k)*N+x)});s=y}}return out}
 function hasMove(){for(let i=0;i<N*N;i++)for(const j of [i+1,i+N]){if((j===i+1&&i%N===N-1)||j>=N*N)continue;[grid[i],grid[j]]=[grid[j],grid[i]];const ok=runs().length>0;[grid[i],grid[j]]=[grid[j],grid[i]];if(ok)return true}return false}
 function shuffle(){let g=0;do{fresh()}while((!hasMove()||runs().length)&&++g<50)}
 function addToBox(c,k){let used=0;for(const b of boxes){if(b.crop!==c||b.n>=B)continue;const add=Math.min(k-used,B-b.n);b.n+=add;used+=add;if(used>=k)break}return used}
 function status(){return boxes.every(b=>b.n>=B)?"won":moves<=0?"lost":"play"}
 // returns {ok, steps:[{cleared:[idx], grid:[after], boxed:{crop:n}, bonus}]} ; the board is already updated
 function swap(a,b){if(status()!=="play")return {ok:false};const ax=a%N,ay=Math.floor(a/N),bx=b%N,by=Math.floor(b/N);if(Math.abs(ax-bx)+Math.abs(ay-by)!==1)return {ok:false};
  [grid[a],grid[b]]=[grid[b],grid[a]];if(!runs().length){[grid[a],grid[b]]=[grid[b],grid[a]];return {ok:false,bad:true}}moves--;const steps=[];
  for(let g=0;g<30;g++){const rs=runs();if(!rs.length)break;const clear=new Set(),boxed={};let extra=0;
   for(const r of rs){r.cells.forEach(i=>clear.add(i));if(r.cells.length>=4)extra++}
   const per={};for(const i of clear)per[grid[i]]=(per[grid[i]]||0)+1;for(const [c,k] of Object.entries(per)){const u=addToBox(+c,k);if(u)boxed[c]=u}
   moves+=extra;bonus+=extra;for(const i of clear)grid[i]=-1;
   for(let x=0;x<N;x++){let w=N-1;for(let y=N-1;y>=0;y--){const v=at(x,y);if(v>=0){grid[w*N+x]=v;if(w!==y)grid[y*N+x]=-1;w--}}for(let y=w;y>=0;y--)grid[y*N+x]=pick()}
   steps.push({cleared:[...clear],grid:grid.slice(),boxed,extra})}
  let shuffled=false;if(status()==="play"&&!hasMove()){shuffle();shuffled=true}
  return {ok:true,steps,shuffled,status:status()}}
 function packed(){const out={};for(const b of boxes)if(b.n>=B)out[b.crop]=(out[b.crop]||0)+B;return out}
 shuffle();
 return {N,B,swap,status,packed,get grid(){return grid},get boxes(){return boxes},get moves(){return moves},get bonus(){return bonus},done:()=>boxes.filter(b=>b.n>=B).length,total:()=>boxes.length,hasMove};
};
