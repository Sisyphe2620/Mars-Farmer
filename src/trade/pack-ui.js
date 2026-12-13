/* V0.45.0 packing table UI: canvas board + conveyor with cardboard boxes. Needs createMarsPack (pack-model.js). */
window.createMarsPackUI=function(A){
 const CELL=36,PAD=6,N=6,BW=N*CELL+PAD*2,BELT=78,BH=N*CELL+PAD*2+BELT,names=A.names;
 const root=document.createElement("section");root.id="pack";root.hidden=true;root.setAttribute("aria-label","装箱台");
 root.innerHTML='<div class="pack-head"><strong>装箱台</strong><span id="pack-goal"></span><b id="pack-moves"></b></div><canvas id="pack-cv" width="'+BW+'" height="'+BH+'"></canvas><p id="pack-note"></p><div class="pack-foot"><button type="button" id="pack-end">结束装箱</button></div>';
 A.stage.append(root);const cv=root.querySelector("#pack-cv"),c=cv.getContext("2d"),$=id=>root.querySelector("#"+id);c.imageSmoothingEnabled=false;
 let game=null,order=null,shown=null,anim=null,sel=-1,down=null,shake=null,leaving=[],t0=0,raf=0,ended=false,note="";
 const play=n=>globalThis.MarsAudio?.play(n);
 function cellAt(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*BW/r.width-PAD,y=(e.clientY-r.top)*BH/r.height-PAD;if(x<0||y<0||x>=N*CELL||y>=N*CELL)return -1;return Math.floor(y/CELL)*N+Math.floor(x/CELL)}
 function open(o,onEnd){order=o;game=window.createMarsPack(window.MarsPackConfig,o);shown=game.grid.slice();anim=null;sel=-1;leaving=[];ended=false;note="交换相邻两格，横竖连成 3 个就消除；同种作物装进对应的纸箱。";root.dataset.end="";root._onEnd=onEnd;root.hidden=false;$("pack-end").textContent="结束装箱";hud();if(!raf)raf=requestAnimationFrame(frame)}
 function hud(){const left={};for(const b of game.boxes)if(b.n<game.B)left[b.crop]=(left[b.crop]||0)+1;$("pack-goal").textContent="订单 "+order.items.map(x=>names[x.crop]+" "+(x.qty/game.B)+" 箱").join(" + ");$("pack-moves").textContent="剩余 "+game.moves+" 步";$("pack-note").textContent=note}
 function trySwap(a,b){if(anim||ended||a<0||b<0)return;const before=game.grid.slice(),res=game.swap(a,b);sel=-1;
  if(!res.ok){if(res.bad){shake={a,b,t:performance.now()};play("error")}return}
  play("tap");const steps=res.steps.slice(),start=before;[start[a],start[b]]=[start[b],start[a]];shown=start;
  const boxesBefore=game.boxes.map(x=>x.n);anim={steps,i:0,phase:"flash",t:performance.now(),res};hud()}
 function stepAnim(now){if(!anim)return;const s=anim.steps[anim.i];if(!s){finishAnim();return}
  if(anim.phase==="flash"&&now-anim.t>170){anim.phase="fall";anim.t=now;anim.prev=shown;shown=s.grid.slice();anim.drop=dropMap(s.cleared);play(s.extra?"collect":"harvest")}
  else if(anim.phase==="fall"&&now-anim.t>200){anim.i++;anim.phase="flash";anim.t=now;anim.drop=null}}
 function dropMap(cleared){const d=new Array(N*N).fill(0);for(let x=0;x<N;x++){const rows=cleared.filter(i=>i%N===x).map(i=>Math.floor(i/N));if(!rows.length)continue;const k=rows.length,low=Math.max(...rows);for(let y=0;y<=low;y++)d[y*N+x]=k}return d}
 function finishAnim(){const res=anim.res;anim=null;shown=game.grid.slice();
  game.boxes.forEach((b,i)=>{if(b.n>=game.B&&!b.gone){b.gone=true;leaving.push({i,crop:b.crop,t:performance.now()});play("collect")}});
  if(res.shuffled)note="没有能消的了，重新摆一摆。";else if(res.steps.some(s=>s.extra))note="一次连成 4 个以上：多给 1 步！";else note="";
  const st=game.status();if(st!=="play")end(st==="won");hud()}
 function end(won){if(ended)return;ended=true;const items=Object.entries(game.packed()).map(([crop,qty])=>({crop:+crop,qty}));const r=root._onEnd?.({won,items,done:game.done(),total:game.total()});
  play(won?"buildDone":items.length?"collect":"error");note=(won?"订单全部装箱！":"步数用完了，按已装好的 "+game.done()+"/"+game.total()+" 箱交易。")+(r?.msg?" "+r.msg:"");$("pack-end").textContent="关闭";hud()}
 $("pack-end").onclick=()=>{if(!ended){if(anim)return;end(game.status()==="won");return}root.hidden=true;cancelAnimationFrame(raf);raf=0};
 cv.addEventListener("pointerdown",e=>{if(ended||anim)return;const i=cellAt(e);if(i<0)return;down={i,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
 cv.addEventListener("pointermove",e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y,r=cv.getBoundingClientRect(),th=r.width/N*.35;if(Math.max(Math.abs(dx),Math.abs(dy))<th)return;const i=down.i,x=i%N;let j=-1;if(Math.abs(dx)>Math.abs(dy))j=dx>0?(x<N-1?i+1:-1):(x>0?i-1:-1);else j=dy>0?(i+N<N*N?i+N:-1):(i-N>=0?i-N:-1);down=null;trySwap(i,j)});
 cv.addEventListener("pointerup",e=>{if(!down)return;const i=down.i;down=null;if(sel<0){sel=i;play("tap");return}if(sel===i){sel=-1;return}const a=sel,ax=a%N,ay=Math.floor(a/N),bx=i%N,by=Math.floor(i/N);if(Math.abs(ax-bx)+Math.abs(ay-by)===1)trySwap(a,i);else sel=i});
 // ---- drawing ----
 function box(x,y,crop,n,closed){c.fillStyle="#2a2427";c.fillRect(x-1,y-1,40,30);c.fillStyle="#c8a070";c.fillRect(x,y,38,28);c.fillStyle="#a8824f";c.fillRect(x,y+20,38,8);
  if(closed){c.fillStyle="#d8b482";c.fillRect(x,y,38,6);c.fillStyle="#8a6a3e";c.fillRect(x+18,y,2,28);c.fillStyle="#efe1c4";c.fillRect(x+8,y+10,22,8);A.icon(c,crop,x+11,y+6,16)}
  else{c.fillStyle="#7a5a34";c.fillRect(x+3,y+3,32,10);c.fillStyle="#d8b482";c.fillRect(x-6,y-4,8,6);c.fillRect(x+36,y-4,8,6);A.icon(c,crop,x+2,y-2,16);c.fillStyle="#2a2427";c.font="bold 9px monospace";c.textBaseline="top";c.fillText(n+"/"+game.B,x+19,y+18)}}
 function frame(now){raf=requestAnimationFrame(frame);if(root.hidden||!game)return;stepAnim(now);
  c.fillStyle="#1b2425";c.fillRect(0,0,BW,BH);c.fillStyle="#302c30";c.fillRect(PAD-2,PAD-2,N*CELL+4,N*CELL+4);
  const flash=anim&&anim.phase==="flash"?new Set(anim.steps[anim.i]?.cleared||[]):null,fall=anim&&anim.phase==="fall"?Math.max(0,1-(now-anim.t)/200):0;
  for(let i=0;i<N*N;i++){const x=PAD+(i%N)*CELL,y=PAD+Math.floor(i/N)*CELL;c.fillStyle=((i%N)+Math.floor(i/N))%2?"#3a3236":"#433a3e";c.fillRect(x,y,CELL,CELL);
   if(i===sel){c.fillStyle="#cf7943";c.fillRect(x,y,CELL,CELL);c.fillStyle="#433a3e";c.fillRect(x+3,y+3,CELL-6,CELL-6)}
   const v=shown[i];if(v<0)continue;let ox=0,oy=0;if(shake&&(i===shake.a||i===shake.b)){const k=(now-shake.t)/260;if(k<1)ox=Math.round(Math.sin(k*25)*3*(1-k));else shake=null}
   if(anim?.drop&&fall)oy=-Math.round(anim.drop[i]*CELL*fall*fall);if(flash?.has(i)&&Math.floor(now/60)%2){c.fillStyle="#efe1c4";c.fillRect(x+4,y+4,CELL-8,CELL-8)}A.icon(c,v,x+2+ox,y+2+oy,32)}
  // conveyor
  const by=PAD*2+N*CELL+8;c.fillStyle="#2a2427";c.fillRect(0,by+30,BW,18);const sh=Math.floor(now/40)%12;c.fillStyle="#4c4540";for(let x=-12+sh;x<BW;x+=12)c.fillRect(x,by+33,6,12);c.fillStyle="#82706d";c.fillRect(0,by+30,BW,2);c.fillRect(0,by+46,BW,2);
  let bx=8;for(let i=0;i<game.boxes.length&&bx<BW;i++){const b=game.boxes[i];if(b.gone)continue;box(bx,by+2,b.crop,b.n,false);bx+=46}
  leaving=leaving.filter(L=>now-L.t<900);for(const L of leaving){const k=(now-L.t)/900;box(Math.round(8+k*(BW+20)),by+2,L.crop,game.B,true)}
  c.fillStyle="#b6e99c";c.font="bold 10px monospace";c.textBaseline="top";c.fillText("已装 "+game.done()+"/"+game.total()+" 箱",BW-74,by+52)}
 return {open,close:()=>{root.hidden=true},isOpen:()=>!root.hidden};
};
