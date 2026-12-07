/* V0.10.7: one continuous transparent chassis overlay, original PNG source coordinates. */
(function(){
'use strict';
const dialog=document.getElementById('tf-dialog');if(!dialog||!globalThis.ResizeObserver||!globalThis.MutationObserver)return;
const image=new Image();image.src=new URL('assets/terraforming/console-v106.png?v=0.10.7',document.baseURI).href;
const rules=`
#tf-dialog[data-raster]{container-type:inline-size;box-sizing:border-box;width:min(100vw,440px);height:min(100dvh,1000px);max-height:100dvh;border:0;padding:0;gap:0;background:#302435;box-shadow:none;overflow-x:hidden;scrollbar-width:none}
#tf-dialog[data-raster]::-webkit-scrollbar{display:none}
#tf-dialog[data-raster] .tf-metal,#tf-dialog[data-raster] .tf-stage,#tf-dialog[data-raster] .tf-machine-strip{position:relative;flex:0 0 auto;width:100%;min-width:0;box-sizing:border-box;border:0!important;border-image:none!important;outline:0;box-shadow:none;background:transparent;clip-path:none;overflow:visible;margin:0;padding:0;gap:0;min-height:0}
#tf-dialog[data-raster] .tf-metal::after,#tf-dialog[data-raster] .tf-stage::after,#tf-dialog[data-raster] .tf-metal::before{content:none!important}
#tf-dialog[data-raster]>canvas.tf-raster-frame{position:absolute;left:0;top:0;right:auto;bottom:auto;width:100%;height:auto;max-width:none;max-height:none;aspect-ratio:auto;z-index:4;pointer-events:none;image-rendering:pixelated;display:block;background:transparent!important;border:0!important;box-shadow:none!important;margin:0!important;padding:0!important;outline:0!important;flex:none}
#tf-dialog[data-raster] .tf-header,#tf-dialog[data-raster] .tf-slots-panel,#tf-dialog[data-raster] .tf-queue-panel,#tf-dialog[data-raster] .tf-actions,#tf-dialog[data-raster] .tf-machine-strip{background:#302637}
#tf-dialog[data-raster] .tf-stage{background:#b54e34}
#tf-dialog[data-raster] .tf-header,#tf-dialog[data-raster] .tf-stage,#tf-dialog[data-raster] .tf-slots-panel,#tf-dialog[data-raster] .tf-queue-panel,#tf-dialog[data-raster] .tf-actions,#tf-dialog[data-raster] .tf-machine-strip{flex-shrink:0;outline:0!important}
#tf-dialog[data-raster] .tf-cell[data-ore]:has(img[hidden]){background:var(--ore);border:1px solid #432c2b}
#tf-dialog[data-raster] .tf-cell[data-picked=true]{background:transparent}
#tf-dialog[data-raster] #tf-reserve>.tf-col .tf-team .tf-team-content{background:var(--team,#473346);background-clip:border-box;min-height:0}
#tf-dialog[data-raster] .tf-actions .tf-crt canvas{background:#11261d;border:0;aspect-ratio:96/64;max-height:100%;margin:0}
#tf-dialog[data-raster] .tf-stage-decor img{image-rendering:pixelated}
#tf-dialog[data-raster] #tf-slots>.tf-slot:is(button){z-index:5}
#tf-dialog[data-raster] .tf-footer,#tf-dialog[data-raster] #tf-status{position:relative;z-index:5}

#tf-dialog[data-raster] .tf-header{display:block;height:16.55cqw}
#tf-dialog[data-raster] .tf-titleplate,#tf-dialog[data-raster] #tf-coins,#tf-dialog[data-raster] #tf-title{position:absolute;display:flex;align-items:center;justify-content:center;border:0!important;border-image:none!important;box-shadow:none;clip-path:none;margin:0;padding:0;white-space:nowrap;overflow:hidden;z-index:2;font-size:clamp(9px,2.6cqw,12px);font-weight:700;height:37.6%;top:28.4%;color:#f4dec1;line-height:1.1}
#tf-dialog[data-raster] .tf-titleplate{left:5.9%;width:24.3%;background:#2e2532}
#tf-dialog[data-raster] #tf-coins{left:71.25%;width:23.36%;background:#2e2532}
#tf-dialog[data-raster] #tf-title{left:34.5%;width:31.3%;z-index:5;background:transparent;text-align:center;white-space:normal;font-size:clamp(8px,2.55cqw,11px)}
#tf-dialog[data-raster] .tf-titleplate::before{width:15px;height:15px}#tf-dialog[data-raster] #tf-coins::before{width:13px;height:13px}
#tf-dialog[data-raster] .tf-scan{bottom:16%;height:4px;z-index:5;width:16%;background:#392c3b;border:0}
#tf-dialog[data-raster] .tf-stage{height:clamp(220px,calc(100dvh - 115.38cqw - 64px),80.28cqw);display:flex;align-items:center;justify-content:center;padding:26px 6% 28px}
#tf-dialog[data-raster] .tf-stage::before{inset:0 3.8% 2%;background-color:#b54e34;z-index:0}
#tf-dialog[data-raster] .tf-stage-decor{inset:0 4% 3%;z-index:1;overflow:hidden}
#tf-dialog[data-raster] .tf-board{position:relative;z-index:2;max-width:100%;width:var(--tf-board-w,90%);margin:0;flex:none}
#tf-dialog[data-raster] .tf-stage #tf-speed{top:7px;right:6%;z-index:5;min-height:27px;height:27px}
#tf-dialog[data-raster] #tf-land{left:6%;bottom:8px;z-index:5;font-size:10px}
#tf-dialog[data-raster] .tf-slots-panel{display:block;height:18.19cqw}
#tf-dialog[data-raster] .tf-slots-panel>.tf-panel-label{position:absolute;left:6.34%;width:12.21%;top:18.7%;height:63.9%;margin:0;padding:0;border:0!important;border-image:none!important;background:#303b32;box-shadow:none;z-index:2;font-size:clamp(8px,2.4cqw,11px);line-height:1.12;justify-content:center;gap:2px}
#tf-dialog[data-raster] #tf-slots{position:absolute;inset:0;display:block;gap:0;padding:0;background:transparent;z-index:2}
#tf-dialog[data-raster] #tf-slots>.tf-slot{position:absolute;top:23.9%;height:54.8%;min-height:0;width:11.03%;border:0!important;border-image:none!important;box-shadow:none;border-radius:0;background:#392f3c;overflow:hidden;margin:0;padding:0;display:flex;align-items:center;justify-content:center;font-size:clamp(8px,2.3cqw,10px);color:#ead9c8;line-height:1}
#tf-dialog[data-raster] #tf-slots>.tf-slot:nth-child(1){left:21.36%}#tf-dialog[data-raster] #tf-slots>.tf-slot:nth-child(2){left:33.57%}#tf-dialog[data-raster] #tf-slots>.tf-slot:nth-child(3){left:46.01%}#tf-dialog[data-raster] #tf-slots>.tf-slot:nth-child(4){left:58.45%}#tf-dialog[data-raster] #tf-slots>.tf-slot:nth-child(5){left:70.77%}
#tf-dialog[data-raster] #tf-slots>.tf-slot:is(button){left:86.15%;top:30.97%;height:40%;width:7.51%;font-size:clamp(15px,5cqw,22px);background:#302638;color:#ffc36e;z-index:5}
#tf-dialog[data-raster] #tf-slots[data-count="6"]>.tf-slot{left:calc((174 + var(--tf-i,0)*107.833 + 5)*100%/852);width:calc(94*100%/852);top:23.9%;height:54.8%}
#tf-dialog[data-raster] #tf-slots[data-count="6"]>.tf-slot:nth-child(1){--tf-i:0}#tf-dialog[data-raster] #tf-slots[data-count="6"]>.tf-slot:nth-child(2){--tf-i:1}#tf-dialog[data-raster] #tf-slots[data-count="6"]>.tf-slot:nth-child(3){--tf-i:2}#tf-dialog[data-raster] #tf-slots[data-count="6"]>.tf-slot:nth-child(4){--tf-i:3}#tf-dialog[data-raster] #tf-slots[data-count="6"]>.tf-slot:nth-child(5){--tf-i:4}#tf-dialog[data-raster] #tf-slots[data-count="6"]>.tf-slot:nth-child(6){--tf-i:5}
#tf-dialog[data-raster] #tf-slots>.tf-slot .tf-team-content{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:0;width:100%;height:100%;color:#f8ead4;background:var(--team,#392f3c)}
#tf-dialog[data-raster] #tf-slots>.tf-slot img{width:clamp(15px,5.4cqw,24px);height:clamp(15px,5.4cqw,24px)}
#tf-dialog[data-raster] .tf-queue-panel{display:block;height:max(148px,44.25cqw)}
#tf-dialog[data-raster] .tf-queue-panel>.tf-panel-label{display:none}
#tf-dialog[data-raster] #tf-reserve{position:absolute;inset:0;display:block;background:transparent;gap:0;z-index:2}
#tf-dialog[data-raster] #tf-reserve>.tf-col{position:absolute;left:5.16%;top:var(--tf-qtop,10.6%);width:26.88%;height:var(--tf-qheight,76.1%);min-height:0;max-height:none;overflow:hidden;clip-path:none;border:0!important;border-image:none!important;box-shadow:none;background:#302637;margin:0;padding:2px 5px 1px;gap:2px;display:flex;flex-direction:column}
#tf-dialog[data-raster] #tf-reserve>.tf-col:nth-child(2){left:36.50%}#tf-dialog[data-raster] #tf-reserve>.tf-col:nth-child(3){left:67.84%}
#tf-dialog[data-raster] #tf-reserve>.tf-col[data-select="true"]{overflow-y:auto;scrollbar-width:thin}
#tf-dialog[data-raster] #tf-reserve>.tf-col::before{min-height:12px;height:12px;line-height:12px;flex:none;font-size:clamp(8px,2.4cqw,10px)}
#tf-dialog[data-raster] #tf-reserve>.tf-col .tf-team{flex:0 0 auto;height:clamp(23px,6.6cqw,31px);min-height:0;max-height:none}
#tf-dialog[data-raster] #tf-reserve>.tf-col .tf-team-content{height:100%;min-height:0;box-sizing:border-box;border-width:4px;gap:2px}
#tf-dialog[data-raster] #tf-reserve>.tf-col .tf-team img{width:clamp(15px,5.3cqw,22px);height:clamp(15px,5.3cqw,22px)}
#tf-dialog[data-raster] #tf-reserve>.tf-col .tf-tail-count{font-size:9px;line-height:10px;min-height:10px;flex:none}
#tf-dialog[data-raster] .tf-actions{display:block;height:27.58cqw}
#tf-dialog[data-raster] .tf-actions .tf-crt,#tf-dialog[data-raster] .tf-actions .tf-skill{position:absolute;top:26.81%;height:59.15%;width:19.13%;left:37.79%;min-height:0;border:0!important;border-image:none!important;box-shadow:none;clip-path:none;margin:0;padding:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:1px;background:#183422;z-index:2;font-size:clamp(8px,2.35cqw,10px);line-height:1.08;color:#a7ed7c;white-space:nowrap;overflow:hidden}
#tf-dialog[data-raster] .tf-actions .tf-crt{left:6.69%;top:21.28%;height:68.09%;width:26.52%;background:#14271a}
#tf-dialog[data-raster] .tf-actions .tf-crt canvas{max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain}
#tf-dialog[data-raster] .tf-actions #tf-bomb{left:60.45%;width:15.03%}#tf-dialog[data-raster] .tf-actions #tf-fly{left:79.34%;width:15.61%}
#tf-dialog[data-raster] .tf-actions .tf-skill .tf-icon{width:clamp(14px,5.6cqw,24px);height:clamp(14px,5.6cqw,24px)}
#tf-dialog[data-raster] .tf-actions .tf-skill small{font-size:clamp(8px,2.2cqw,10px)}
#tf-dialog[data-raster] .tf-actions .tf-skill[aria-pressed="true"]{background:#315b31}
#tf-dialog[data-raster] .tf-machine-strip{height:8.80cqw;pointer-events:none}
#tf-dialog[data-raster] #tf-status,#tf-dialog[data-raster] #tf-confirm,#tf-dialog[data-raster] #tf-colors,#tf-dialog[data-raster] .tf-footer{flex:none}
`;
// Segments share exact adjoining source scanlines. Only the straight middle
// portion of stage and queue can stretch vertically. No artwork is redrawn.
const segments=[['.tf-header',88,229],['.tf-stage',229,913,400,750],['.tf-slots-panel',913,1068],['.tf-queue-panel',1068,1445,1170,1320],['.tf-actions',1445,1680],['.tf-machine-strip',1680,1755]];
const slots=dialog.querySelector('#tf-slots'),board=dialog.querySelector('#tf-board'),stage=dialog.querySelector('.tf-stage');
const entries=[];
let canvas,drawKey="";
function resizeBoard(){const [cols,rows]=String(board.dataset.size||'21x15').split('x').map(Number);if(!cols||!rows)return;const w=stage.clientWidth,h=stage.clientHeight;const limit=Math.max(1,Math.min(w*.88,340,cols*25,(h-56)*cols/rows));board.style.setProperty('--tf-board-w',Math.floor(limit)+'px')}
function drawChassis(){
 const base=entries[0].element.getBoundingClientRect(),last=entries[entries.length-1].element.getBoundingClientRect(),root=dialog.getBoundingClientRect();
 if(!base.width||last.bottom<=base.top)return;
 const width=base.width,height=last.bottom-base.top,ratio=Math.min(3,globalThis.devicePixelRatio||1),w=Math.round(width*ratio),h=Math.round(height*ratio);
 const count=slots.dataset.count||'5',ys=entries.map(e=>Math.round((e.element.getBoundingClientRect().top-base.top)*ratio));ys.push(h);
 const key=[w,h,count,...ys].join(':');if(key===drawKey)return;
 canvas.style.left=(base.left-root.left+dialog.scrollLeft)+'px';canvas.style.top=(base.top-root.top+dialog.scrollTop)+'px';canvas.style.width=width+'px';canvas.style.height=height+'px';canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
 const scale=w/852,paint=(sx,sy,sw,sh,dx,dy,dw,dh)=>{if(dw>0&&dh>0)ctx.drawImage(image,sx,sy-88,sw,sh,dx,dy,dw,dh)};
 entries.forEach(({element,seg},i)=>{
 const [,start,end,midA,midB]=seg,top=ys[i],bottom=ys[i+1],len=bottom-top;
 const cap1=midA?Math.round((midA-start)*scale):0,cap2=midB?Math.round((end-midB)*scale):0;
 if(midA&&midB&&cap1+cap2<len){
 paint(0,start,852,midA-start,0,top,w,cap1);
 paint(0,midA,852,midB-midA,0,top+cap1,w,len-cap1-cap2);
 paint(0,midB,852,end-midB,0,bottom-cap2,w,cap2);
 if(start===1068){element.style.setProperty('--tf-qtop',((1108-start)*scale/len*100)+'%');element.style.setProperty('--tf-qheight',((len-(1108-start+end-1395)*scale)/len*100)+'%')}
 }else{
 paint(0,start,852,end-start,0,top,w,len);
 if(start===1068){element.style.removeProperty('--tf-qtop');element.style.removeProperty('--tf-qheight')}
 }
 if(start===913&&count==='6'){
 const y=930,sh=121,dy=top+Math.round((y-start)*len/(end-start)),dh=Math.round((y-start+sh)*len/(end-start))-(dy-top),x0=174,x1=821;
 ctx.clearRect(Math.round(x0*scale),dy,Math.round(x1*scale)-Math.round(x0*scale),dh);
 for(let i=0;i<6;i++){const a=Math.round((x0+(x1-x0)*i/6)*scale),b=Math.round((x0+(x1-x0)*(i+1)/6)*scale);const sx=i===0?175:i===5?596:280,sw=i===0?105:i===5?110:106;paint(sx,y,sw,sh,a,dy,b-a,dh)}
 }
 });
 drawKey=key;
}
let scheduled=false;function refresh(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(!dialog.open)return;resizeBoard();drawChassis()})}
function mount(){
 if(image.naturalWidth!==852||image.naturalHeight!==1667||dialog.dataset.raster)return;
 for(const seg of segments){const element=dialog.querySelector(seg[0]);if(!element)return;entries.push({element,seg})}
 const style=document.createElement('style');style.textContent=rules;document.head.append(style);
 canvas=document.createElement('canvas');canvas.className='tf-raster-frame';canvas.setAttribute('aria-hidden','true');dialog.append(canvas);dialog.dataset.raster='1';
 const ro=new ResizeObserver(refresh);entries.forEach(e=>ro.observe(e.element));
 const mo=new MutationObserver(()=>{if(dialog.open)drawKey="";refresh()});mo.observe(dialog,{attributes:true,attributeFilter:['open']});mo.observe(slots,{attributes:true,attributeFilter:['data-count']});mo.observe(board,{attributes:true,attributeFilter:['data-size']});refresh();
}
if(image.complete&&image.naturalWidth)mount();else image.addEventListener('load',mount,{once:true});
})();
