/* V0.45.1 packing table UI (V0.47.0: one box per crop on the board, canvas widens for 5 boxes): 8×8 board + conveyor with one open cardboard box per crop (endless boxes). Needs createMarsPack (pack-model.js). */
window.createMarsPackUI=function(A){
 let CELL=36,OX=6,AL=[0,1,2,3];const PAD=6,BELT=96,names=A.names;let N=8,BW=0,BH=0;
 const root=document.createElement("section");root.id="pack";root.hidden=true;root.setAttribute("aria-label","装箱台");
 root.innerHTML='<div class="pack-head"><strong>装箱台</strong><span id="pack-goal"></span><b id="pack-moves"></b><button type="button" id="pack-end">结束装箱</button></div><div class="pack-box"><canvas id="pack-cv"></canvas></div><p id="pack-note"></p>';
 A.stage.append(root);const cv=root.querySelector("#pack-cv"),c=cv.getContext("2d"),$=id=>root.querySelector("#"+id),wrap=root.querySelector(".pack-box");
 let game=null,order=null,shown=null,anim=null,sel=-1,down=null,shake=null,leaving=[],raf=0,ended=false,note="",party=null;
 const play=n=>globalThis.MarsAudio?.play(n),BX=window.MarsPackConfig.box,boxImg=new Image();boxImg.src=BX.src+"?v=0.48.1";
 // V0.45.5 cardboard box sprite (E09): frame 0 open … frame 3 taped shut; drawn 64×48, falls back to the procedural box.
 function fit(){const so=document.getElementById("sophie-terminal"),sr=A.stage.getBoundingClientRect();if(so&&!so.hidden){const t=so.getBoundingClientRect().top;root.style.bottom=Math.max(0,Math.round(sr.bottom-t))+"px"}const r=wrap.getBoundingClientRect();if(!r.width||!r.height)return;const k=Math.min(r.width/BW,r.height/BH);cv.style.width=Math.floor(BW*k)+"px";cv.style.height=Math.floor(BH*k)+"px"}
 addEventListener("resize",()=>{if(!root.hidden)fit()});
 function cellAt(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*BW/r.width-OX,y=(e.clientY-r.top)*BH/r.height-PAD;if(x<0||y<0||x>=N*CELL||y>=N*CELL)return -1;return Math.floor(y/CELL)*N+Math.floor(x/CELL)}
 function open(o,stock,onEnd,opts){order=o;game=window.createMarsPack(window.MarsPackConfig,o,stock,Math.random,opts);AL=game.allowed;N=game.N;CELL=Math.floor(288/N);BW=Math.max(N*CELL+PAD*2,AL.length*BX.w+(AL.length+1)*6);OX=Math.floor((BW-N*CELL)/2);BH=N*CELL+PAD*2+BELT;cv.width=BW;cv.height=BH;c.imageSmoothingEnabled=false;
  shown=game.grid.slice();anim=null;sel=-1;leaving=[];ended=false;party=null;note="交换相邻两格，连成 3 个就消除。作物装进传送带上同种的纸箱，满 6 个合盖送走，空箱不限量。";root._onEnd=onEnd;root.hidden=false;globalThis.MarsAudio?.setScene?.("work");$("pack-end").textContent="结束装箱";hud();requestAnimationFrame(fit);if(!raf)raf=requestAnimationFrame(frame)}
 function hud(){const need=game.need(),full=game.full();$("pack-goal").textContent="订单 "+order.items.map(x=>names[x.crop]+" "+Math.min(full[x.crop],need[x.crop])+"/"+need[x.crop]+" 箱").join(" + ");$("pack-moves").textContent="剩余 "+game.moves+" 步";$("pack-note").textContent=note}
 function trySwap(a,b){if(anim||ended||a<0||b<0)return;const before=game.grid.slice(),wasWon=game.won(),res=game.swap(a,b);sel=-1;
  if(!res.ok){if(res.bad){shake={a,b,t:performance.now()};play("error")}return}
  play("tap");[before[a],before[b]]=[before[b],before[a]];shown=before;anim={steps:res.steps.slice(),i:0,phase:"flash",t:performance.now(),res,wasWon};hud()}
 function stepAnim(now){if(!anim)return;const s=anim.steps[anim.i];if(!s){finishAnim();return}
  if(anim.phase==="flash"&&now-anim.t>160){anim.phase="fall";anim.t=now;shown=s.grid.slice();anim.drop=dropMap(s.cleared);play(s.extra?"collect":"harvest");for(const cr of s.closed){leaving.push({crop:cr,t:now});play("ding")}hud()}
  else if(anim.phase==="fall"&&now-anim.t>190){anim.i++;anim.phase="flash";anim.t=now;anim.drop=null}}
 function dropMap(cleared){const d=new Array(N*N).fill(0);for(let x=0;x<N;x++){const rows=cleared.filter(i=>i%N===x).map(i=>Math.floor(i/N));if(!rows.length)continue;const k=rows.length,low=Math.max(...rows);for(let y=0;y<=low;y++)d[y*N+x]=k}return d}
 function finishAnim(){const res=anim.res,wasWon=anim.wasWon;anim=null;shown=game.grid.slice();
  note=res.shuffled?"没有能消的了，重新摆一摆。":res.steps.some(s=>s.extra)?"一次连成 4 个以上：多给 1 步！":note;
  if(game.status()!=="play")end();hud()}
 // V0.45.2: celebration + settlement, then back to the base by itself (tap to skip after a moment).
 function end(){if(ended)return;ended=true;const items=Object.entries(game.packed()).map(([crop,qty])=>({crop:+crop,qty})),won=game.won();const r=root._onEnd?.({won,items,done:game.done(),total:game.total(),boxes:game.boxes()});
  play(won?"buildDone":items.length?"collect":"error");party={t:performance.now(),won,coins:r?.coins||0,seeds:r?.seedsText||"",boxes:game.boxes(),extra:Math.max(0,game.boxes()-game.done()),done:game.done(),total:game.total(),bits:Array.from({length:won?70:0},()=>({x:Math.random()*BW,y:-Math.random()*BH*.6,vx:(Math.random()-.5)*40,vy:60+Math.random()*90,c:["#cf7943","#b6e99c","#efe1c4","#84c6de","#e3a06a"][Math.floor(Math.random()*5)]}))};
  note=won?"订单完成！":"步数用完了，按装好的箱子结算。";$("pack-end").textContent="回到基地";hud()}
 function closePack(){globalThis.MarsAudio?.setScene?.("base");A.onClose?.();root.hidden=true;cancelAnimationFrame(raf);raf=0;party=null}
 function drawParty(now){const p=party,el=(now-p.t)/1000;c.fillStyle="rgba(20,16,20,"+Math.min(.78,el*1.5)+")";c.fillRect(0,0,BW,BH);
  for(const b of p.bits){const x=Math.round(b.x+b.vx*el),y=Math.round(b.y+b.vy*el);if(y<BH){c.fillStyle=b.c;c.fillRect(x,y,3,3)}}
  const cx=BW/2,k=Math.min(1,el/.35),sc=k<1?.6+.4*k:1+Math.sin(el*5)*.03;c.save();c.translate(cx,BH*.3);c.scale(sc,sc);c.textAlign="center";c.textBaseline="middle";c.font="bold 26px monospace";c.fillStyle="#2a2427";c.fillText(p.won?"订单完成！":"装箱结束",2,2);c.fillStyle=p.won?"#e3a06a":"#e3d4bb";c.fillText(p.won?"订单完成！":"装箱结束",0,0);c.restore();
  c.textAlign="center";c.textBaseline="top";c.font="bold 13px monospace";const lines=["订单 "+p.done+"/"+p.total+" 箱"+(p.extra?" · 多装 "+p.extra+" 箱":""),"银河币 +"+Math.round(p.coins*Math.min(1,Math.max(0,(el-.5)/1.2))),p.seeds];
  lines.forEach((t,i)=>{if(!t||el<.4+i*.35)return;c.fillStyle=i===1?"#b4ed91":"#efe1c4";c.fillText(t,cx,BH*.45+i*24)});
  if(el>1.6){c.font="11px monospace";c.fillStyle="#8a8580";c.fillText("点一下回到基地",cx,BH*.45+86)}c.textAlign="left";
  if(el>4.2)closePack()}
 $("pack-end").onclick=()=>{if(!ended){if(anim)return;end();return}closePack()};
 cv.addEventListener("pointerdown",e=>{if(party){if(performance.now()-party.t>900)closePack();return}if(ended||anim)return;const i=cellAt(e);if(i<0)return;down={i,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
 cv.addEventListener("pointermove",e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y,r=cv.getBoundingClientRect(),th=r.width/N*.35;if(Math.max(Math.abs(dx),Math.abs(dy))<th)return;const i=down.i,x=i%N;let j=-1;if(Math.abs(dx)>Math.abs(dy))j=dx>0?(x<N-1?i+1:-1):(x>0?i-1:-1);else j=dy>0?(i+N<N*N?i+N:-1):(i-N>=0?i-N:-1);down=null;trySwap(i,j)});
 cv.addEventListener("pointerup",()=>{if(!down)return;const i=down.i;down=null;if(sel<0){sel=i;play("tap");return}if(sel===i){sel=-1;return}const a=sel,ax=a%N,ay=Math.floor(a/N),bx=i%N,by=Math.floor(i/N);if(Math.abs(ax-bx)+Math.abs(ay-by)===1)trySwap(a,i);else sel=i});
 function box(x,y,crop,n,fr,dim){c.globalAlpha=typeof dim==="number"?dim:dim?.45:1;if(boxImg.complete&&boxImg.naturalWidth){c.drawImage(boxImg,fr*BX.w,0,BX.w,BX.h,x,y,BX.w,BX.h);
   if(fr===0){A.icon(c,crop,x+22,y+12,20);c.fillStyle="#2a2427";c.font="bold 11px monospace";c.textBaseline="top";c.textAlign="center";c.fillText(n+"/"+game.B,x+29,y+32);c.textAlign="left"}
   else if(fr===3)A.icon(c,crop,x+22,y+29,12)}
  else{c.fillStyle="#2a2427";c.fillRect(x+3,y+11,58,38);c.fillStyle="#c8a070";c.fillRect(x+4,y+12,56,36);if(fr<3){A.icon(c,crop,x+22,y+14,20);c.fillStyle="#2a2427";c.font="bold 11px monospace";c.textBaseline="top";c.fillText(n+"/"+game.B,x+20,y+34)}else A.icon(c,crop,x+24,y+22,16)}c.globalAlpha=1}
 // V0.45.6 belt in the box sprite's oblique view: top surface 15px deep, slats slanted like the box's side edge, front lip, legs.
 function belt(F,now){const T=F-15;c.fillStyle="#2a2427";c.fillRect(0,T-2,BW,F-T+12);c.fillStyle="#4c4540";c.fillRect(0,T,BW,F-T);
  c.save();c.beginPath();c.rect(0,T,BW,F-T);c.clip();c.fillStyle="#3a3433";const sh=Math.floor(now/40)%12;for(let x=-24+sh;x<BW+12;x+=12)for(let k=0;k<15;k++)c.fillRect(x+k,F-1-k,5,1);c.restore();
  c.fillStyle="#82706d";c.fillRect(0,T,BW,1);c.fillStyle="#5d5350";c.fillRect(0,F,BW,1);c.fillStyle="#6b605c";c.fillRect(0,F+1,BW,6);c.fillStyle="#82706d";c.fillRect(0,F+1,BW,1);c.fillStyle="#2a2427";c.fillRect(0,F+7,BW,1);
  c.fillStyle="#3a3433";for(let x=14;x<BW;x+=68){c.fillRect(x,F+8,4,7)}}
 function frame(now){raf=requestAnimationFrame(frame);if(root.hidden||!game)return;stepAnim(now);
  c.fillStyle="#1b2425";c.fillRect(0,0,BW,BH);c.fillStyle="#302c30";c.fillRect(OX-2,PAD-2,N*CELL+4,N*CELL+4);
  const flash=anim&&anim.phase==="flash"?new Set(anim.steps[anim.i]?.cleared||[]):null,fall=anim&&anim.phase==="fall"?Math.max(0,1-(now-anim.t)/190):0;
  for(let i=0;i<N*N;i++){const x=OX+(i%N)*CELL,y=PAD+Math.floor(i/N)*CELL;c.fillStyle=((i%N)+Math.floor(i/N))%2?"#3a3236":"#433a3e";c.fillRect(x,y,CELL,CELL);
   if(i===sel){c.fillStyle="#cf7943";c.fillRect(x,y,CELL,CELL);c.fillStyle="#433a3e";c.fillRect(x+3,y+3,CELL-6,CELL-6)}
   const v=shown[i];if(v<0)continue;let ox=0,oy=0;if(shake&&(i===shake.a||i===shake.b)){const k=(now-shake.t)/260;if(k<1)ox=Math.round(Math.sin(k*25)*3*(1-k));else shake=null}
   if(anim?.drop&&fall)oy=-Math.round(anim.drop[i]*CELL*fall*fall);if(flash?.has(i)&&Math.floor(now/60)%2){c.fillStyle="#efe1c4";c.fillRect(x+4,y+4,CELL-8,CELL-8)}A.icon(c,v,x+2+ox,y+2+oy,CELL-4)}
  const by=PAD*2+N*CELL+6;belt(by+47,now);
  const op=game.open(),need=game.need(),nb=AL.length,gap=(BW-nb*BX.w)/(nb+1),slot=k=>Math.round(gap+AL.indexOf(k)*(BX.w+gap)),busy=new Set(),IN=260,clr=x0=>380+820*Math.sqrt(Math.min(1,(BX.w+gap)/(BW-x0+10)));leaving=leaving.filter(L=>now-L.t<Math.max(1200,clr(slot(L.crop))+IN));
  // V0.45.7 the next empty box only slides in once the sealed one has cleared its slot.
  for(const L of leaving)busy.add(L.crop);for(const k of AL)if(!busy.has(k))box(slot(k),by,k,op[k],0,!need[k]&&game.room(k)<=0);
  for(const L of leaving){const e=now-L.t,x0=slot(L.crop),tc=clr(x0);if(e>=tc&&!leaving.some(M=>M!==L&&M.crop===L.crop&&M.t>L.t)){const u=Math.min(1,(e-tc)/IN);box(Math.round(x0-28*(1-u)*(1-u)),by,L.crop,op[L.crop],0,u)}
   if(e<380)box(x0,by,L.crop,game.B,Math.min(3,Math.floor(e/95)),false);else if(e<1200){const k=(e-380)/820;box(Math.round(x0+k*k*(BW-x0+10)),by,L.crop,game.B,3,false)}}
  c.fillStyle="#b6e99c";c.font="bold 11px monospace";c.textBaseline="top";c.fillText("已装 "+game.boxes()+" 箱",PAD,by+70);if(party)drawParty(now)}
 return {open,close:()=>{root.hidden=true},isOpen:()=>!root.hidden};
};
