(function installTerraforming(){
 const cfg=globalThis.MarsTerraformingConfig, model=globalThis.makeTerraforming(cfg);
 let storage;try{storage=window.localStorage}catch{storage=null}
 let save=model.read(storage),state=model.initial(),busy=false,note="",volatile=false;
 const style=document.createElement("style");style.textContent=`
 #tf-dialog{width:min(96vw,440px);max-height:94dvh;overflow:auto;background:#38242a;color:#f4dec1;border:2px solid #bca18f;padding:12px;box-shadow:0 4px #28131c;font:14px system-ui;overscroll-behavior:contain}
 #tf-dialog::backdrop{background:rgba(30,15,21,.78)}
 #tf-dialog h2{font-size:18px;margin:0 0 6px}#tf-dialog p{font-size:12px;line-height:1.5;margin:6px 0}
 #tf-dialog .tf-row{display:flex;gap:6px;align-items:center;margin:6px 0}
 #tf-dialog .tf-board{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;padding:8px;background:#a83e28;border:2px solid #713027}
 #tf-dialog .tf-stack{display:flex;flex-direction:column;justify-content:flex-end;gap:3px;min-width:0;min-height:145px}
 #tf-dialog .tf-ore{min-height:45px;display:flex;align-items:center;justify-content:center;gap:3px;position:relative;flex:none;background:#85503c;color:#fff0d8;box-shadow:none}
 #tf-dialog .tf-ore:disabled{opacity:.60;cursor:default}
 #tf-dialog .tf-ore[data-top="true"]{border-color:#f5db83}
 #tf-dialog .tf-slot{flex:1;min-height:62px;border:2px solid #755448;padding:5px;text-align:center;background:#4a3433}
 #tf-dialog .tf-slot img{vertical-align:middle}#tf-dialog img{image-rendering:pixelated;object-fit:contain;display:inline-block;pointer-events:none}
 #tf-dialog button{min-height:42px}#tf-dialog button:disabled{opacity:.55;cursor:default}
 #tf-dialog .tf-launch{display:flex;align-items:center;justify-content:center;gap:3px;flex-wrap:wrap}
 #tf-dialog .tf-fly{position:fixed;z-index:5;pointer-events:none}
 #tf-open{display:inline;background:none;color:#f5db83;border:0;box-shadow:none;padding:0;font:inherit;text-decoration:underline;min-height:0}
 @media(max-width:340px){#tf-dialog{padding:8px}#tf-dialog .tf-board{gap:3px;padding:5px}}
 `;
 document.head.append(style);
 const dialog=document.createElement("dialog");dialog.id="tf-dialog";dialog.setAttribute("aria-labelledby","tf-title");
 dialog.innerHTML='<h2 id="tf-title">纳米机器人 · 一号拓荒区</h2><p>先派遣机器人，再点击露在每列最上方的同色矿石。每台搬满两块后离开；工作槽占满且无匹配即失败。</p><p id="tf-land"></p><div id="tf-board" class="tf-board" aria-label="矿石堆"></div><p>工作槽</p><div id="tf-slots" class="tf-row"></div><p>待派遣机器人（点击派遣）</p><div id="tf-reserve" class="tf-row"></div><p id="tf-status" role="status" aria-live="polite"></p><div class="tf-row"><button id="tf-retry">重新开始</button><button id="tf-close">返回基地</button></div>';
 document.body.append(dialog);
 const get=id=>dialog.querySelector("#tf-"+id),cache=new Map();
 function art(id,color){
  const key=id+color;if(cache.has(key))return cache.get(key);
  const m=M[id];if(!m||!atlas.complete||!atlas.naturalWidth)return "";
  const el=document.createElement("canvas");el.width=m.w;el.height=m.h;const ctx=el.getContext("2d",{willReadFrequently:true});ctx.drawImage(atlas,m.x,m.y,m.w,m.h,0,0,m.w,m.h);
  if(color!=="b"){const im=ctx.getImageData(0,0,m.w,m.h),p=im.data;
   const hue=cfg.colors[color].hue/60;
   for(let i=0;i<p.length;i+=4){const R=p[i],G=p[i+1],B=p[i+2],max=Math.max(R,G,B),min=Math.min(R,G,B);
    if(p[i+3]<20||B<R+8||B<G+3||max-min<13)continue;
    const chroma=(max-min)*.86, x=chroma*(1-Math.abs(hue%2-1)),offset=max-chroma;
    const rgb=hue<1?[chroma,x,0]:hue<2?[x,chroma,0]:hue<3?[0,chroma,x]:[0,x,chroma];
    for(let j=0;j<3;j++)p[i+j]=Math.round(rgb[j]+offset);
   }ctx.putImageData(im,0,0)}
  const url=el.toDataURL();cache.set(key,url);return url;
 }
 function sprite(id,color,size){const img=document.createElement("img");img.alt="";img.width=size;img.height=size;const url=art(id,color);if(url)img.src=url;else img.hidden=true;return img}
 const total=cfg.stacks.flat().length;
 function render(){
  const st=model.status(state),legal=model.actions(state),remaining=state.stacks.flat().length;
  get("land").textContent=save.claimed?"领地：已解锁 · 矿石 "+Object.values(save.ore).reduce((a,b)=>a+b,0)+(volatile?"（仅本次会话，存档不可用）":""):"领地：未解锁 · 已搬运 "+(total-remaining)+"/"+total;
  get("board").replaceChildren();
  state.stacks.forEach((stack,index)=>{const col=document.createElement("div");col.className="tf-stack";
   for(let i=stack.length-1;i>=0;i--){const k=stack[i],top=i===stack.length-1,b=document.createElement("button");b.type="button";b.className="tf-ore";b.dataset.top=String(top);b.disabled=busy||!top||!legal.some(a=>a.type==="collect"&&a.index===index);b.setAttribute("aria-label",`第${index+1}列 ${cfg.colors[k].name}矿石 ${top?"露出":"被遮挡"}`);b.append(sprite("E01_00",k,30),document.createTextNode(cfg.colors[k].symbol));b.onclick=()=>collect(index,b);col.append(b)}
   if(!stack.length)col.textContent="已清空";get("board").append(col);
  });
  get("slots").replaceChildren();state.slots.forEach((r,i)=>{const slot=document.createElement("div");slot.className="tf-slot";slot.dataset.slot=i;if(r)slot.append(sprite("C06_00",r.color,34),document.createTextNode(cfg.colors[r.color].symbol+" 剩 "+r.left));else slot.textContent="空槽 "+(i+1);get("slots").append(slot)});
  get("reserve").replaceChildren();for(const k of Object.keys(cfg.colors)){const b=document.createElement("button");b.type="button";b.className="tf-launch";b.disabled=busy||!legal.some(a=>a.type==="dispatch"&&a.color===k);b.append(sprite("C06_00",k,28),document.createTextNode(cfg.colors[k].name+cfg.colors[k].symbol+" ×"+state.reserve[k]));b.onclick=()=>{if(busy)return;const next=model.apply(state,{type:"dispatch",color:k});if(next){state=next;note="机器人已派遣";render()}};get("reserve").append(b)}
  get("status").textContent=st==="won"?"拓荒成功！"+note:st==="lost"?"工作槽已满且没有可匹配矿石。可重新开始，基地不受损失。":busy?"机器人正在搬运……":note||"派遣机器人，选择同色的露出矿石。";
  get("retry").disabled=busy;get("close").disabled=busy;
 }
 async function collect(index,button){
  if(busy)return;const next=model.apply(state,{type:"collect",index});if(!next)return;
  const k=state.stacks[index].at(-1),i=state.slots.findIndex(r=>r&&r.color===k),source=button.getBoundingClientRect(),dest=get("slots").children[i].getBoundingClientRect();
  busy=true;render();
  const flyer=sprite("C06_00",k,36),cargo=sprite("E01_00",k,22),group=document.createElement("div");
  group.className="tf-fly";group.style.cssText=`left:${source.left+source.width/2-18}px;top:${source.top}px`;cargo.style.cssText="position:absolute;left:7px;top:-8px";group.append(flyer,cargo);dialog.append(group);
  try{if(group.animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches)await group.animate([{transform:"translate(0,0)"},{transform:`translate(${dest.left+dest.width/2-source.left-source.width/2}px,0)`},{transform:`translate(${dest.left+dest.width/2-source.left-source.width/2}px,${dest.top-source.top}px)`}],{duration:430,easing:"linear"}).finished}catch{}finally{group.remove();state=next;busy=false}
  note="矿石已搬运";
  if(model.status(state)==="won"){const result=model.claim(storage,state,save);save=result.save;volatile=!result.persisted;note=result.awarded?" 首次解锁领地，获得 "+total+" 块矿石。":" 已解锁领地，不重复发放奖励。";if(volatile)note+=" 浏览器存档不可用。"}
  render();
 }
 function open(){if(dialog.open)return;save=model.read(storage).claimed?model.read(storage):save;render();dialog.showModal()}
 dialog.addEventListener("cancel",e=>{e.preventDefault();if(!busy)dialog.close()});
 get("retry").onclick=()=>{if(busy)return;state=model.initial();note="";render()};
 get("close").onclick=()=>{if(!busy){dialog.close();info.textContent=save.claimed?"一号拓荒区已解锁 · 点击工作站再次挑战":"纳米机器人工作站 · 点击进入矿石拓荒"}};
 cv.addEventListener("pointerup",e=>{const r=cv.getBoundingClientRect();const x=(e.clientX-r.left-2)*W/(r.width-4),y=(e.clientY-r.top-2)*H/(r.height-4);const hit=objectAt(x,y);if(hit&&hit[0]==="B06_01")open()});
 const launch=document.getElementById("tf-open");launch.onclick=open;
 window.addEventListener("storage",()=>{const latest=model.read(storage);if(latest.claimed){save=latest;volatile=false;if(dialog.open&&!busy)render()}});
})();
