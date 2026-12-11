/* V0.29.0 chapter-end cutscene. Room picture (transparent window) over a code-drawn Mars view built from the player's base.
   opts: {cfg, base:()=>({buildings:[[sprite,x,y]], plots:[{x,y}], roads:[{x,y,w,h}]}), sprite:(id)=>[img,sx,sy,sw,sh]|null, sol:()=>n} */
window.createMarsCutscene=function createMarsCutscene(opts){
 const C=opts.cfg,R=C.room,L=240,win=R.win;
 const room=new Image();room.src=R.src+"?v=0.29.10";
 let el=null,cv=null,ctx=null,raf=0,t0=0,state=null,audio=null;
 const rnd=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
 function build(){el=document.createElement("div");el.id="cutscene";el.hidden=true;
  el.innerHTML='<canvas width="480" height="480" aria-label="宇航员在生活基地里望着窗外的火星和自己的基地"></canvas><section class="rig"><i class="screw s1"></i><i class="screw s2"></i><i class="screw s3"></i><i class="screw s4"></i><div class="rig-top"><div class="bezel"><div class="screen"><div class="diary-head"><span></span><span class="diary-sol"></span></div><div class="diary-text" aria-live="polite"></div><div class="diary-next">轻点继续 ▸</div></div></div><div class="side" aria-hidden="true"><div class="tape"><div class="reels"><b></b><b></b></div><div class="tape-btns"><span>◀◀</span><span>▶</span><span>■</span></div><div>个人日志 · C-60</div></div><div class="plate"><i class="vents"></i><div class="ctrl"><i class="knob"></i><i class="toggle"></i></div><div class="card c1">SOL 1<br>种子：4 袋<br>水：OK</div><div class="card c2">别忘了<br>给番茄浇水</div></div></div></div><div class="rig-bot" aria-hidden="true"><span><kbd>F1</kbd><kbd>F2</kbd><kbd>LOG</kbd></span><span class="leds"><em class="on">PWR</em><em class="tl">TAPE</em><em class="on">LINK</em></span><span class="label">M-01 LOG</span><span class="stripes"></span></div></section>';
  document.body.append(el);cv=el.querySelector("canvas");ctx=cv.getContext("2d");el.addEventListener("click",tap)}
 const wave=(x,y0,k)=>y0+Math.round(Math.sin(x*.11+k*1.7)*1.4+Math.sin(x*.043+k*.9)*1.6);
 function sky(t){const x0=win.x,x1=win.x+win.w,hz=C.horizon;
  for(let x=x0;x<x1;x++){for(let i=0;i<C.sky.length;i++){const top=i?wave(x,C.sky[i][1],i):win.y,bot=i+1<C.sky.length?wave(x,C.sky[i+1][1],i+1):hz;ctx.fillStyle=C.sky[i][0];ctx.fillRect(x,top,1,Math.max(0,bot-top))}}
  for(let i=0;i<26;i++){const x=x0+rnd(i,1)*win.w,y=win.y+2+rnd(i,2)*28;if(Math.sin(t*1.3+i*2.1)>-.3){ctx.fillStyle=rnd(i,3)>.7?"#f5e6c8":"#b9a2b4";ctx.fillRect(Math.round(x),Math.round(y),.5,.5)}}
  // Earth drifts slowly across the upper sky; two small moons.
  const ex=win.x+38+((t*.35)%40),ey=win.y+14;earth(ex,ey);ctx.fillStyle="#b8aaa6";ctx.fillRect(win.x+92,win.y+17,2,2);ctx.fillStyle="#8e817e";ctx.fillRect(win.x+86,win.y+21,1,1)}
 function earth(cx,cy){const r=5.5;for(let y=-6;y<6;y++)for(let x=-6;x<6;x++){const d=(x+.5)**2+(y+.5)**2;if(d>r*r)continue;
   const land=rnd(x+40,y+20)>.62;ctx.fillStyle=d>r*r*.72?(x+y<0?"#9fd0f2":"#2b5aa8"):land?"#4f9a52":(x+y<-2?"#5b9be0":"#3a78cc");ctx.fillRect(Math.round(cx)+x,Math.round(cy)+y,1,1)}}
 function ground(t){const hz=C.horizon,x0=win.x,x1=win.x+win.w;
  for(let x=x0;x<x1;x++){const h=3+Math.round(2.2*Math.sin(x*.07)+1.6*Math.sin(x*.19+1)+1.2*Math.sin(x*.031+2));ctx.fillStyle=C.mountain;ctx.fillRect(x,hz-h,1,h+2)}
  const g=C.ground;ctx.fillStyle=g[0];ctx.fillRect(x0,hz+2,win.w,8);ctx.fillStyle=g[1];ctx.fillRect(x0,hz+10,win.w,14);ctx.fillStyle=g[2];ctx.fillRect(x0,hz+24,win.w,win.y+win.h-hz-24)
  for(let i=0;i<22;i++){const x=x0+rnd(i,7)*win.w,y=hz+4+rnd(i,8)**.7*48;ctx.fillStyle=i%3?"#6e2c2a":"#b65a3a";ctx.fillRect(Math.round(x),Math.round(y),1+Math.round(rnd(i,9)*2),1)}}
 // World (-240..480, y 84..368) -> window. Far (small y) sits near the horizon and is drawn smaller.
 // The view is fitted to the base's real extent and kept in the band above the astronaut's head.
 let ext={x0:-40,x1:280};
 function proj(x,y){const d=Math.max(0,Math.min(1,(y-84)/284));return {x:win.x+10+(x-ext.x0)/(ext.x1-ext.x0)*(win.w-20),y:C.horizon+5+d*22,s:.36+.3*d}}
 function base(t){const b=opts.base();const xs=b.buildings.map(q=>q[1]).concat(b.plots.flatMap(p=>[p.x,p.x+40]));if(xs.length){const lo=Math.min(...xs)-50,hi=Math.max(...xs)+50,w=Math.max(220,hi-lo),c=(lo+hi)/2;ext={x0:c-w/2,x1:c+w/2}}
  for(const r of b.roads){const a=proj(r.x,r.y),z=proj(r.x+r.w,r.y+r.h);ctx.fillStyle="#b86a42";ctx.fillRect(a.x,a.y,Math.max(1,z.x-a.x),Math.max(1,z.y-a.y))}
  for(const p of b.plots){const a=proj(p.x,p.y),z=proj(p.x+40,p.y+29);const w=Math.max(3,z.x-a.x),h=Math.max(3,z.y-a.y);ctx.fillStyle="#5a3528";ctx.fillRect(a.x,a.y,w,h);ctx.fillStyle="#6fb35a";for(let i=0;i<w;i+=2)ctx.fillRect(a.x+i,a.y,1,h)}
  const list=b.buildings.map(([id,x,y])=>({id,x,y,...proj(x,y)})).sort((u,v)=>u.y-v.y);ctx.imageSmoothingEnabled=false;
  list.forEach((q,i)=>{const s=opts.sprite(q.id);if(!s)return;const [img,sx,sy,sw,sh]=s,w=sw/2*q.s,h=sh/2*q.s;ctx.drawImage(img,sx,sy,sw,sh,Math.round(q.x-w/2),Math.round(q.y-h),w,h);
   if(Math.sin(t*(1.1+rnd(i,4))+i*3)>-.2){ctx.fillStyle="#ffd36a";ctx.fillRect(Math.round(q.x+(rnd(i,5)-.5)*w*.6),Math.round(q.y-h*(.45+rnd(i,6)*.3)),1,1)}});
  // Drifting dust.
  for(let i=0;i<6;i++){const x=win.x+((rnd(i,10)*win.w+t*(4+i))%win.w),y=C.horizon+6+rnd(i,11)*40;ctx.fillStyle="rgba(232,150,96,.55)";ctx.fillRect(Math.round(x),Math.round(y),1,1)}}
 // Coffee steam: three wisps rise, sway and fade; each wisp is a short trail of pixels.
 function steam(t){const p=R.steam;for(let w=0;w<3;w++)for(let j=0;j<7;j++){const k=((t*.42+w/3)+j*.03)%1,sway=Math.sin(k*7+w*2.1+t*1.3)*(1+k*2.2);
   const a=Math.max(0,(k<.15?k/.15:1-(k-.15)/.85))*.8;if(a<.03)continue;ctx.fillStyle="rgba(240,228,214,"+a.toFixed(2)+")";ctx.fillRect(Math.round(p.x-2+w*2+sway),Math.round(p.y-k*24),k<.5?1:1.5,1)}}
 function frame(ts){const t=(ts-t0)/1000;ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;ctx.fillStyle="#130b10";ctx.fillRect(0,0,L,L);
  ctx.save();ctx.beginPath();ctx.rect(win.x,win.y,win.w,win.h);ctx.clip();sky(t);ctx.fillStyle="#130b10";ground(t);base(t);ctx.restore();
  if(room.complete&&room.naturalWidth)ctx.drawImage(room,0,0,L,L);steam(t);type(ts);raf=requestAnimationFrame(frame)}
 function blip(){try{audio||=new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type="square";o.frequency.value=520+Math.random()*90;g.gain.value=.018;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.025)}catch(_){}}
 function type(ts){if(!state||state.done)return;if(ts<state.startAt)return;const n=Math.min(state.full.length,Math.floor((ts-state.startAt)/55));
  if(n>state.shown){const ch=state.full[state.shown];state.shown=n;el.querySelector(".diary-text").textContent=state.full.slice(0,n);if(ch&&ch.trim()&&n%2===0)blip()}
  if(n>=state.full.length)finish()}
 function finish(){state.done=true;el.querySelector(".diary-text").textContent=state.full;el.classList.remove("typing");el.classList.add("typed")}
 function tap(){if(!state)return;if(!state.done){finish();return}close()}
 function play(n,onClose){const ch=C.chapters[n];if(!ch)return false;if(!el)build();
  el.querySelector(".diary-head span").textContent=ch.title;el.querySelector(".diary-sol").textContent="火星第 "+(opts.sol?.()||1)+" 日";el.querySelector(".diary-text").textContent="";el.classList.remove("typed","out");el.classList.add("typing");
  el.hidden=false;t0=performance.now();state={n,full:ch.lines.join("\n"),shown:0,done:false,startAt:t0+1400,onClose};cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);return true}
 function close(){const s=state;state=null;el.classList.add("out");setTimeout(()=>{el.hidden=true;cancelAnimationFrame(raf)},600);s?.onClose?.(s.n)}
 return {play,get open(){return !!state}};
};
