/* V0.11.1 Mars Pig; isolated from base and terraforming. */
(()=>{
"use strict";
const model=globalThis.MarsPigModel;if(!model)return;
const C=model.config, DIR=["下","左","右","上"], W=256, LS="mars-pig-v011";
const skin=new Image();skin.src="assets/mars-pig/ui-v0111.png?v=0.11.1";
const atlasScale=2; // source art, not upscaled from the old 128px atlas
const slices={horizon:[0,0,128,18],hud:[0,18,128,22],top:[0,40,128,10],bottom:[0,50,128,13],console:[0,63,128,46],left:[0,109,13,12],right:[13,109,13,12],life:[26,109,8,8],lost:[34,109,8,8],crt:[42,109,27,24],rotate:[69,109,14,14],teleport:[83,109,16,14],shuffle:[99,109,13,14],coin:[112,109,8,6]};
let s=model.create(),mode="move",busy=false,fx=null,result=null,layout=null,herd=C.startHerd,storageError=false,notice="点击火星猪，沿头部朝向安全回栏。",raf=0,pendingResize=false;
try{const saved=JSON.parse(localStorage.getItem(LS)||"null");if(saved&&Number.isSafeInteger(saved.herd)&&saved.herd>=0)herd=saved.herd}catch(e){storageError=true}
const style=document.createElement("style");style.textContent=`
#mp-dialog{box-sizing:border-box;width:min(100%,440px);max-width:100%;max-height:98dvh;overflow:auto;overscroll-behavior:contain;padding:0;border:0;background:#30232e;color:#f4dec1;font:12px system-ui}
#mp-dialog::backdrop{background:#28131ce8}#mp-dialog *{box-sizing:border-box}#mp-stage{position:relative;width:100%;isolation:isolate;line-height:0}
#mp-dialog #mp-canvas{display:block;width:100%;height:auto;max-width:none;max-height:none;margin:0;border:0;background:#a83e28;aspect-ratio:auto;image-rendering:pixelated;pointer-events:none}
#mp-hit{position:absolute;inset:0;pointer-events:none}#mp-hit button{position:absolute;pointer-events:auto;padding:0;margin:0;border:0;background:transparent;box-shadow:none;min-width:0;min-height:0;border-radius:0;touch-action:manipulation;font-size:0;color:transparent}
#mp-hit button:focus-visible{outline:2px solid #f5db83;outline-offset:0}#mp-hit button[aria-pressed=true]{outline:2px solid #a6d76b;outline-offset:-2px}
#mp-hit button:disabled{pointer-events:none;opacity:1}
#mp-actions{display:flex;gap:5px;padding:5px 8px 8px}#mp-actions button{flex:1;min-width:0;min-height:32px;background:#bca18f;color:#382822;font:600 12px system-ui;border:2px solid #755448}
#mp-actions button[hidden]{display:none}#mp-note{min-height:19px;margin:0;padding:4px 8px 0;line-height:1.4;color:#e4c6ad}#mp-open{background:none;color:#f5db83;border:0;box-shadow:none;padding:0;font:inherit;text-decoration:underline;min-height:0}
`;document.head.append(style);
const dialog=document.createElement("dialog");dialog.id="mp-dialog";dialog.setAttribute("aria-label","火星猪回栏");
dialog.innerHTML='<div id="mp-stage"><canvas id="mp-canvas" width="256" height="432" aria-hidden="true"></canvas><div id="mp-hit"></div></div><p id="mp-note" role="status"></p><div id="mp-actions"><button id="mp-back" type="button">返回基地</button><button id="mp-retry" type="button">重试</button><button id="mp-next" type="button" hidden>下一关</button></div>';
document.body.append(dialog);
const $=id=>document.getElementById(id), canvas=$("mp-canvas"), ctx=canvas.getContext("2d"), hit=$("mp-hit");
function save(){try{localStorage.setItem(LS,JSON.stringify({herd}));storageError=false}catch(e){storageError=true}}
function geom(){const w=Math.min(window.innerWidth||390,440),h=Math.max(310,(window.innerHeight||800)-65);const mid=Math.max(s.rows*25+12,Math.min(440,Math.floor(h*W/w)-218));const H=218+mid,cell=Math.max(18,Math.min(43,Math.floor(194/s.cols),Math.floor((mid-8)/s.rows)));return {mid,H,cell,x0:Math.floor((W-s.cols*cell)/2),y0:100+Math.floor((mid-s.rows*cell)/2),bottomY:100+mid,consoleY:126+mid}}
// Render directly into the physical-pixel backing store. Keep the established logical layout.
function resize(){if(!dialog.open)return;if(busy){pendingResize=true;return}pendingResize=false;layout=geom();
 const cssW=canvas.clientWidth||Math.min(window.innerWidth||390,440),cssH=cssW*layout.H/W;
 const dpr=Math.max(1,Math.min(4,window.devicePixelRatio||1));
 canvas.style.height=cssH+"px";
 canvas.width=Math.max(1,Math.round(cssW*dpr));canvas.height=Math.max(1,Math.round(cssH*dpr));
 paint();controls()}
function dx(v){return Math.round(v*canvas.width/W)}
function dy(v){return Math.round(v*canvas.height/layout.H)}
// Destination endpoints are rounded together so adjacent source slices meet exactly.
function pixelImage(img,a,b,c,d,x,y,w,h){
 const X=dx(x),Y=dy(y),R=dx(x+w),B=dy(y+h);if(R<=X||B<=Y)return;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(img,a,b,c,d,X,Y,R-X,B-Y);ctx.restore();
}
function pos(p){return {x:layout.x0+(p.x+.5)*layout.cell,y:layout.y0+(p.y+.5)*layout.cell}}
function rect(x,y,w,h,color){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=color;ctx.fillRect(dx(x),dy(y),Math.max(0,dx(x+w)-dx(x)),Math.max(0,dy(y+h)-dy(y)));ctx.restore()}
function label(t,x,y,size=9,color="#b2e87c",align="center"){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.font="600 "+Math.max(1,Math.round(size*canvas.width/W))+"px system-ui,sans-serif";ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(t,dx(x),dy(y));ctx.restore()}
function piece(id,x,y,w,h,sourceH){const [a,b,c,d]=slices[id];if(!skin.complete||!skin.naturalWidth)return;pixelImage(skin,a*atlasScale,b*atlasScale,c*atlasScale,(sourceH||d)*atlasScale,x,y,w,h)}
function sprite(id,x,y,size,sx=1,sy=1){const m=M[id];if(!m||!atlas.complete||!atlas.naturalWidth)return;
 let w=Math.max(1,size*sx),h=Math.max(1,size*m.h/m.w*sy);
 // Idle and uncompressed sprites prefer integer source-pixel magnification,
 // when close to the original size; collision deformation remains free.
 if(sx===1&&sy===1){const scale=canvas.width/W,desired=w*scale,step=Math.max(1,Math.round(desired/m.w)),snapped=m.w*step;if(Math.abs(snapped-desired)<=desired*.15){w=snapped/scale;h=m.h*step/(canvas.height/layout.H)}}
 pixelImage(atlas,m.x,m.y,m.w,m.h,x-w/2,y-h/2,w,h)}
function spriteId(p,frame=-1){return frame<0?"C03_"+String(p.dir).padStart(2,"0"):"C04_"+String(p.dir*4+frame%4).padStart(2,"0")}
function pig(p,x,y,scale=1,frame=-1,sx=1,sy=1,alpha=1){const size=Math.max(16,Math.min(34,Math.floor(layout.cell*.91)))*scale;ctx.save();ctx.globalAlpha=alpha;rect(x-size*.29,y+size*.29,size*.58,Math.max(2,size*.09),"#713027");sprite(spriteId(p,frame),x,y,size,sx,sy);ctx.restore()}
function rail(id,x){let rest=layout.mid,y=100;while(rest>0){const h=Math.min(rest,24);piece(id,x,y,26,h,h/2);y+=h;rest-=h}}
function backdrop(){rect(0,0,W,layout.H,"#a83e28");if(skin.complete&&skin.naturalWidth){piece("horizon",0,0,256,36);piece("hud",0,36,256,44);piece("top",0,80,256,20);rail("left",0);rail("right",230);piece("bottom",0,layout.bottomY,256,26);piece("console",0,layout.consoleY,256,92)}else{rect(0,0,W,36,"#28131c");rect(0,36,W,44,"#302c35");rect(0,80,24,layout.mid+46,"#bca18f");rect(232,80,24,layout.mid+46,"#bca18f");rect(0,layout.consoleY,W,92,"#43323f")}
 for(let i=0;i<45;i++){const x=26+(i*79%201),y=100+(i*37%Math.max(1,layout.mid));if((x<layout.x0-2||x>layout.x0+s.cols*layout.cell+2)||i%4===0)rect(x,y,2+(i%3),1,i%2?"#b84d30":"#96412b")}
 label("火星猪回栏",57,52,11);label("第"+String(s.level+1).padStart(2,"0")+"关",57,63,8);
 piece("coin",120,51,13,10);label(String(C.coins),151,57,10,"#f5db83");
 for(let i=0;i<3;i++)piece(i<s.lives?"life":"lost",179+i*23,49,17,17);
 const y=layout.consoleY;piece("crt",22,y+12,58,52);const ks=["rotate","teleport","shuffle"],names=["转向","传送","重排"];ks.forEach((k,i)=>{const x=109+i*45;rect(x+5,y+32,30,32,"#193224");ctx.save();ctx.globalAlpha=s.skills[k]?1:.35;piece(k,x+7,y+32,26,26);ctx.restore();label(names[i]+" ×"+s.skills[k],x+20,y+65,7,"#a7df82");if(mode===k){rect(x+1,y+29,38,1,"#f5db83");rect(x+1,y+71,38,1,"#f5db83")}});
 label("已回栏 "+(C.levels[s.level].count-s.pigs.length)+"/"+C.levels[s.level].count,128,layout.bottomY+19,7,"#f4dec1")}
function eased(t){return 1-Math.pow(1-t,3)}
function paint(now=performance.now()){if(!layout)return;ctx.setTransform(canvas.width/W,0,0,canvas.height/layout.H,0,0);ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,W,layout.H);backdrop();ctx.save();ctx.beginPath();ctx.rect(26,100,204,layout.mid);ctx.clip();
 const t=fx?Math.min(1,Math.max(0,(now-fx.start)/fx.duration)):0;
 const moving=fx&&["exit","collision","teleport"].includes(fx.kind);
 for(const p of s.pigs){if(moving&&p.id===fx.p.id)continue;const a=pos(p);let sx=1,sy=1,jitter=0;if(fx?.kind==="collision"&&p.id===fx.hit&&t>=.4&&t<=.78){const v=Math.sin((t-.4)/.38*Math.PI*2)*(1-(t-.4)/.38);sx=1+.09*v;sy=1-.06*v;jitter=v*2}
 if((fx?.kind==="lost"&&fx.victims.includes(p.id)&&t>.55)||(!fx&&result?.kind==="lost"&&result.victims.includes(p.id)))continue;
 pig(p,a.x+jitter,a.y,1,-1,sx,sy)}
 if(moving){const p=fx.p,a=pos(p),[dx,dy]=model.vectors[p.dir];let d=0,sx=1,sy=1,alpha=1,frame=Math.floor(t*12)%4;
 if(fx.kind==="exit"){d=fx.steps*layout.cell*t;alpha=Math.min(1,Math.max(0,(1-t)*6))}
 else if(fx.kind==="teleport"){alpha=1-t;sy=1+.4*t;rect(a.x-11,a.y-13,22,1,"#9ce773");rect(a.x-8,a.y+14,16,1,"#9ce773")}
 else{const dist=Math.max(3,(fx.steps-.78)*layout.cell);d=t<.42?dist*eased(t/.42):t<.57?dist-(t-.42)/.15*5:Math.max(0,(dist-5)*(1-eased((t-.57)/.43)));const v=t<.42?0:t<.57?Math.sin((t-.42)/.15*Math.PI):Math.sin((t-.57)/.43*Math.PI*4)*(1-(t-.57)/.43)*.45;const comp=1-.27*v,expand=1+.22*v;sx=dx?comp:expand;sy=dy?comp:expand;if(t>=.4&&t<.65){const bx=a.x+dx*(dist+9),by=a.y+dy*(dist+9);rect(bx-2,by-1,5,2,"#f5db83");rect(bx,by-4,2,7,"#f5db83")}}
 pig(p,a.x+dx*d,a.y+dy*d,1,frame,sx,sy,alpha)}
 if(fx?.kind==="lost"){for(let i=0;i<10;i++){const v=(t*2+i*.17)%1,x=30+i*19%199,y=100+v*layout.mid;rect(x,y,4,4,"#e3a05b");rect(x+3,y-6,3,6,"#f5db83");if(t>.5){rect(x-4,y+3,9,4,"#955240");rect(x-8,y+7,16,3,"#b87551")}}}
 if(fx?.kind==="won"||result?.kind==="won"){const p={dir:0},y=100+layout.mid*.53;const wave=fx?Math.round(Math.sin(t*20)*2):0;sprite("C01_00",128,y-24+wave,29);for(let i=0;i<result.delta;i++)pig(p,100+i*27,y+18+wave*(i%2?1:-1),.58);label("耶！发现新生小猪！",128,y-55,10,"#f5db83")}
 ctx.restore();if(result&&!fx){const y=100+layout.mid*.18;rect(40,y-12,176,25,"#372a35");label(result.kind==="won"?"全部安全回栏！ +"+result.delta+" 头":"陨石风暴！ 损失 "+Math.abs(result.delta)+" 头",128,y,10,"#f5db83");label("养殖存栏："+herd,128,y+19,9,"#f4dec1")}}
function info(){ $("mp-note").textContent=notice+" · 测试存栏 "+herd+" 头"+(storageError?"（存档不可用）":"")}
function button(label,x,y,w,h,onClick,disabled=false,pressed=false){const b=document.createElement("button");b.type="button";b.setAttribute("aria-label",label);b.style.cssText="left:"+(x/W*100)+"%;top:"+(y/layout.H*100)+"%;width:"+(w/W*100)+"%;height:"+(h/layout.H*100)+"%";b.disabled=disabled;b.setAttribute("aria-pressed",String(pressed));b.onclick=onClick;hit.append(b)}
function controls(){if(!layout)return;hit.replaceChildren();for(const p of s.pigs){const a=pos(p),c=layout.cell;button("火星猪 "+(p.id+1)+" 朝"+DIR[p.dir],a.x-c/2,a.y-c/2,c,c,()=>choose(p.id),busy||s.phase!=="play")}
 ["rotate","teleport","shuffle"].forEach((k,i)=>button(["转向","传送","重排"][i]+" 剩余"+s.skills[k]+"次",109+i*45,layout.consoleY+28,41,44,()=>skill(k),busy||s.phase!=="play"||!s.skills[k],mode===k));
 $("mp-back").disabled=busy;$("mp-retry").disabled=busy;$("mp-next").disabled=busy;$("mp-next").hidden=s.phase!=="won"||s.level>=C.levels.length-1;info()}
function animation(kind,props,duration,after){busy=true;fx={kind,...props,start:performance.now(),duration};controls();const loop=now=>{paint(now);if(now-fx.start>=fx.duration){fx=null;raf=0;busy=false;after();if(!busy){if(pendingResize)resize();else{paint();controls()}}}else raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)}
function outcome(){if(s.phase==="play")return;const change=model.settle(s,herd);herd=change.herd;save();result={kind:s.phase,delta:change.delta,victims:s.pigs.slice(0,Math.abs(change.delta)).map(p=>p.id)};notice=s.phase==="won"?"发现 "+change.delta+" 头新生火星猪！":"陨石风暴，损失 "+Math.abs(change.delta)+" 头火星猪。";animation(s.phase,{victims:s.pigs.slice(0,Math.abs(change.delta)).map(p=>p.id)},1300,()=>{})}
function choose(id){if(busy||s.phase!=="play")return;const p={...s.pigs.find(p=>p.id===id)};if(p.id===undefined)return;const r=model.act(s,id,mode);if(!r)return;if(r.kind==="unsafe"){notice="此转向会形成死局，请选择另一头猪。";info();return}
 mode="move";if(r.kind==="rotate"){notice="已转向。";paint();controls();return}
 notice=r.kind==="collision"?"碰撞！扣除一枚生命。":r.kind==="teleport"?"已传送回栏。":"安全回栏！";animation(r.kind,{p,steps:r.steps||0,hit:r.hit},r.kind==="collision"?530:r.kind==="teleport"?400:Math.min(750,180+(r.steps||1)*65),outcome)}
function skill(k){if(busy||!s.skills[k]||s.phase!=="play")return;if(k==="shuffle"){if(model.shuffle(s)){mode="move";notice="已重排，剩余猪群可解。";paint();controls()}return}mode=mode===k?"move":k;notice=mode==="move"?"已取消技能。":"请选择一头猪使用"+(k==="rotate"?"转向":"传送")+"。";paint();controls()}
function start(level){if(busy)return;s=model.create(level);mode="move";result=null;notice="点击火星猪，沿头部朝向安全回栏。";resize()}
function open(){if(dialog.open)return;if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");resize()}
function close(){if(busy)return;if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open")}
$("mp-back").onclick=close;$("mp-retry").onclick=()=>start(s.level);$("mp-next").onclick=()=>{if(s.phase==="won"&&s.level+1<C.levels.length)start(s.level+1)};
dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault()});window.addEventListener("resize",resize);
skin.onload=()=>{if(dialog.open)paint()};skin.onerror=()=>{notice="控制台素材未加载，请刷新。";info()};
if(atlas.addEventListener)atlas.addEventListener("load",()=>{if(dialog.open)paint()});
$("mp-open").onclick=open;
cv.addEventListener("pointerup",e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left-2)*windowBaseW()/(r.width-4),y=(e.clientY-r.top-2)*windowBaseH()/(r.height-4),h=objectAt(x,y);if(h&&h[0]==="B05_01")open()});
function windowBaseW(){return 240}function windowBaseH(){return 368}
})();
