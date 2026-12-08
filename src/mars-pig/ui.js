/* V0.13.2 Mars Pig; fixed weighted settlement and matching animations. */
(()=>{
"use strict";
const model=globalThis.MarsPigModel;if(!model)return;
const C=model.config, DIR=["下","左","右","上"], W=256, LS="mars-pig-v011", GREEN="#8cda59", BUILD="V0.13.3";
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
#mp-hit button{-webkit-tap-highlight-color:transparent;appearance:none;-webkit-appearance:none;user-select:none;-webkit-user-select:none}
#mp-hit button:not([aria-pressed=true]):active,#mp-hit button:not([aria-pressed=true]):focus:not(:focus-visible){background:transparent;box-shadow:none;outline:none}
#mp-hit button:focus-visible{outline:2px solid #f5db83;outline-offset:0}#mp-hit button[aria-pressed=true]{outline:2px solid #a6d76b;outline-offset:-2px}
#mp-hit button:disabled{pointer-events:none;opacity:1}
#mp-actions{display:flex;gap:5px;padding:5px 8px 8px}#mp-actions button{flex:1;min-width:0;min-height:32px;background:#bca18f;color:#382822;font:600 12px system-ui;border:2px solid #755448}
#mp-actions button[hidden]{display:none}#mp-note{min-height:19px;margin:0;padding:4px 8px 0;line-height:1.4;color:#e4c6ad}#mp-open{background:none;color:#f5db83;border:0;box-shadow:none;padding:0;font:inherit;text-decoration:underline;min-height:0}
`;document.head.append(style);
const dialog=document.createElement("dialog");dialog.id="mp-dialog";dialog.setAttribute("aria-label","火星猪回栏");
dialog.innerHTML='<div id="mp-stage"><canvas id="mp-canvas" width="256" height="432" aria-hidden="true"></canvas><div id="mp-hit"></div></div><p id="mp-note" role="status"></p><div id="mp-actions"><button id="mp-back" type="button">返回基地</button><button id="mp-retry" type="button">重试</button><button id="mp-next" type="button" hidden>下一关</button><button id="mp-density" type="button">密度测试</button></div>';
document.body.append(dialog);
const $=id=>document.getElementById(id), canvas=$("mp-canvas"), ctx=canvas.getContext("2d"), hit=$("mp-hit");
const motions=new Map(), hitButtons=new Map();
let shakeX=0,shakeY=0; // physical backing-store pixels, never CSS dialog transforms
let normalSnapshot=null;
let hintFx=null;
let rescue=null; // A reserved pig; commit only after the aircraft has left the arena.
// Retain the original choreography clock; only flight legs run at 70% speed.
const RESCUE_BASE_MS=2400, RESCUE_FLIGHT_SPEED=.7;
const RESCUE_ENTER_MS=RESCUE_BASE_MS*.20/RESCUE_FLIGHT_SPEED;
const RESCUE_GRAB_MS=RESCUE_BASE_MS*(.72-.20);
const RESCUE_LEAVE_MS=RESCUE_BASE_MS*.28/RESCUE_FLIGHT_SPEED;
const RESCUE_MS=RESCUE_ENTER_MS+RESCUE_GRAB_MS+RESCUE_LEAVE_MS;
const HINT_MS=1100, SHUFFLE_MS=1100, WIN_MS=3600, LOSS_MS=3200;
function rescueTime(elapsed){
 const e=Math.max(0,Math.min(RESCUE_MS,elapsed));
 if(e<RESCUE_ENTER_MS)return e*RESCUE_FLIGHT_SPEED/RESCUE_BASE_MS;
 if(e<RESCUE_ENTER_MS+RESCUE_GRAB_MS)return .20+(e-RESCUE_ENTER_MS)/RESCUE_BASE_MS;
 return Math.min(1,.72+(e-RESCUE_ENTER_MS-RESCUE_GRAB_MS)*RESCUE_FLIGHT_SPEED/RESCUE_BASE_MS);
}
function save(){try{localStorage.setItem(LS,JSON.stringify({herd}));storageError=false}catch(e){storageError=true}}
function geom(){const w=Math.min(window.innerWidth||390,440),h=Math.max(310,(window.innerHeight||800)-65);const compact=C.levels[s.level].compact;const available=Math.min(440,Math.floor(h*W/w)-218),minMid=compact?(available>=286?300:260):C.levels[s.level].test?Math.max(182,s.rows*15+24):s.rows*15+32;const mid=Math.max(minMid,available);const H=218+mid,cell=Math.max(C.levels[s.level].test?1:12,Math.min(30,Math.floor((C.levels[s.level].test?180:174)/s.cols),Math.floor((mid-(compact?20:24))/(s.rows+(C.levels[s.level].test?0:1)))));return {mid,H,cell,x0:Math.floor((W-s.cols*cell)/2),y0:100+Math.floor((mid-s.rows*cell)/2),bottomY:100+mid,consoleY:126+mid}}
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
 ctx.save();ctx.setTransform(1,0,0,1,shakeX,shakeY);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(img,a,b,c,d,X,Y,R-X,B-Y);ctx.restore();
}
function pos(p){const {w,h}=model.footprint(p);return {x:layout.x0+(p.x+w/2)*layout.cell,y:layout.y0+(p.y+h/2)*layout.cell}}
function rect(x,y,w,h,color){ctx.save();ctx.setTransform(1,0,0,1,shakeX,shakeY);ctx.fillStyle=color;ctx.fillRect(dx(x),dy(y),Math.max(0,dx(x+w)-dx(x)),Math.max(0,dy(y+h)-dy(y)));ctx.restore()}
function label(t,x,y,size=9,color=GREEN,align="center"){ctx.save();ctx.setTransform(1,0,0,1,shakeX,shakeY);ctx.font="600 "+Math.max(1,Math.round(size*canvas.width/W))+"px system-ui,sans-serif";ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(t,dx(x),dy(y));ctx.restore()}
// Compact original stroke-built bitmap glyphs for the HUD. No system font or antialiasing.
const CRT_STROKES={
 "火":[[5,0,5,5,4,7,0,10],[5,5,7,8,10,10],[2,2,1,5],[9,2,7,5]],
 "星":[[2,0,8,0,8,4,2,4,2,0],[2,2,8,2],[2,5,1,7],[2,6,9,6],[5,5,5,10],[2,8,9,8],[0,10,10,10]],
 "猪":[[0,0,3,3,3,8,2,10,0,10],[3,0,1,3,0,4],[3,4,0,7],[5,1,9,1],[7,0,7,4],[4,3,10,3],[10,0,7,4,4,6],[6,5,10,5,10,10,6,10,6,5],[6,7,10,7]],
 "回":[[0,0,10,0,10,10,0,10,0,0],[3,3,7,3,7,7,3,7,3,3]],
 "栏":[[2,0,2,10],[0,3,4,3],[2,4,0,8],[2,5,4,7],[5,0,6,2],[9,0,8,2],[5,3,10,3],[5,6,10,6],[4,10,10,10]],
 "第":[[2,0,0,3],[2,1,4,1],[3,1,4,2],[7,0,5,3],[7,1,10,1],[8,1,9,2],[1,4,9,4,9,6,2,6,1,8,10,8,9,10,7,10],[5,3,5,10],[5,8,3,9,0,10]],
 "关":[[2,0,4,2],[8,0,6,2],[1,3,9,3],[0,6,10,6],[5,3,5,6,3,8,0,10],[5,6,7,8,10,10]],
 "已":[[1,1,9,1,9,5,2,5],[1,4,1,9,2,10,9,10,10,9,10,7]]
};
const CRT_NUM={
 "0":["01110","10001","10001","10001","10001","10001","01110"],
 "1":["00100","01100","00100","00100","00100","00100","01110"],
 "2":["01110","10001","00001","00110","01000","10000","11111"],
 "3":["11110","00001","00001","01110","00001","00001","11110"],
 "4":["00010","00110","01010","10010","11111","00010","00010"],
 "5":["11111","10000","10000","11110","00001","00001","11110"],
 "6":["01110","10000","10000","11110","10001","10001","01110"],
 "7":["11111","00001","00010","00100","01000","01000","01000"],
 "8":["01110","10001","10001","01110","10001","10001","01110"],
 "9":["01110","10001","10001","01111","00001","00001","01110"],
 "/":["00001","00001","00010","00100","01000","10000","10000"]
};
const CRT_GLYPHS={};
for(const [ch,strokes] of Object.entries(CRT_STROKES)){
 const rows=Array.from({length:11},()=>Array(11).fill(0));
 for(const stroke of strokes)for(let i=2;i<stroke.length;i+=2){
  let x=stroke[i-2],y=stroke[i-1];const X=stroke[i],Y=stroke[i+1],a=Math.abs(X-x),b=-Math.abs(Y-y),sx=x<X?1:-1,sy=y<Y?1:-1;let e=a+b;
  for(;;){rows[y][x]=1;if(x===X&&y===Y)break;const t=e*2;if(t>=b){e+=b;x+=sx}if(t<=a){e+=a;y+=sy}}
 }
 CRT_GLYPHS[ch]={w:11,h:11,rows};
}
for(const [ch,rows] of Object.entries(CRT_NUM))CRT_GLYPHS[ch]={w:5,h:7,rows:rows.map(r=>Array.from(r,Number))};
function crtLabel(t,x,y,maxW,size=10,align="center"){
 const glyphs=Array.from(t,ch=>ch===" "?{w:3,h:11,rows:[]}:CRT_GLYPHS[ch]);
 if(glyphs.some(g=>!g)){label(t,x,y,size,GREEN,align);return}
 const widths=glyphs.map(g=>g.w*(g.h===7?1.45:1)+1),units=widths.reduce((a,b)=>a+b,0)-1;
 const k=Math.min(size/11,maxW/units),w=units*k,left=align==="right"?x-w:x-w/2;
 for(const shadow of [true,false]){
  let cursor=left;for(let i=0;i<glyphs.length;i++){
   const g=glyphs[i],d=k*(g.h===7?1.45:1),top=y-g.h*d/2;
   for(let j=0;j<g.rows.length;j++){const row=g.rows[j];for(let a=0;a<row.length;){if(!row[a]){a++;continue}let b=a+1;while(row[b])b++;rect(cursor+a*d+(shadow?k*.65:0),top+j*d+(shadow?k:0),(b-a)*d,d,shadow?"#38602f":GREEN);a=b}}
   cursor+=widths[i]*k;
  }
 }
}
let cleanedSkin=null;
function cleanSkin(){
 if(cleanedSkin)return cleanedSkin;
 const c=document.createElement("canvas");c.width=skin.naturalWidth;c.height=skin.naturalHeight;
 const g=c.getContext("2d");g.imageSmoothingEnabled=false;g.drawImage(skin,0,0);
 // Remove the cropped rock fragment in the top soil strip.
 g.drawImage(skin,75,98,8,2,67,98,8,2);
 // Remove baked green flecks above the CRT grid; keep the rotating wireframe.
 g.drawImage(skin,44,144,3,2,47,144,3,2);
 // Restore the missing teleport-button right bezel using the matching shuffle bezel.
 g.drawImage(skin,235,161,4,27,190,161,4,27);
 cleanedSkin=c;return c;
}
function piece(id,x,y,w,h,sourceH){const [a,b,c,d]=slices[id];if(!skin.complete||!skin.naturalWidth)return;pixelImage(id==="top"||id==="console"?cleanSkin():skin,a*atlasScale,b*atlasScale,c*atlasScale,(sourceH||d)*atlasScale,x,y,w,h)}
function sprite(id,x,y,size,sx=1,sy=1){const m=M[id];if(!m||!atlas.complete||!atlas.naturalWidth)return;
 let w=Math.max(1,size*sx),h=Math.max(1,size*m.h/m.w*sy);
 // Idle and uncompressed sprites prefer integer source-pixel magnification,
 // when close to the original size; collision deformation remains free.
 if(sx===1&&sy===1){const scale=canvas.width/W,desired=w*scale,step=Math.max(1,Math.round(desired/m.w)),snapped=m.w*step;if(Math.abs(snapped-desired)<=desired*.15){w=snapped/scale;h=m.h*step/(canvas.height/layout.H)}}
 pixelImage(atlas,m.x,m.y,m.w,m.h,x-w/2,y-h/2,w,h)}
function spriteId(p,frame=-1){return frame<0?"C03_"+String(p.dir).padStart(2,"0"):"C04_"+String(p.dir*4+frame%4).padStart(2,"0")}
function pigSize(){return Math.floor(layout.cell*.94)}
// The approved, naturally elongated sprite sheet: 5 columns x 4 directions,
// each in a 32-pixel tile. Farm and newborn sprites still use the old atlas.
// Synchronous lossless indexed pixel atlas, no Image decode or silent old-pig fallback.
const variantCache=new Map();
const pigPalettes={
 jelly:[[52,48,33],[81,86,57],[110,121,76],[135,147,98],[155,167,116],[179,189,137],[196,205,160],[217,222,182],[235,238,211]],
 chocolate:[[49,30,24],[81,47,34],[111,64,45],[138,81,57],[163,100,70],[181,117,83],[199,140,104],[219,168,129],[237,199,166]]
};
const sourcePigPalette=[[52,24,25],[92,43,43],[145,71,70],[184,101,97],[214,131,127],[237,157,150],[248,183,173],[255,216,198],[255,239,215]];
function recolorPigPixel(r,g,b,variant){
 const palette=pigPalettes[variant];if(!palette)return [r,g,b];
 let best=0,dist=Infinity;
 sourcePigPalette.forEach(([x,y,z],i)=>{const v=(r-x)**2+(g-y)**2+(b-z)**2;if(v<dist){dist=v;best=i}});
 return palette[best];
}
const longPigRLE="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";
function decodeLongPigIndices(encoded,length=160*128){
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",pixels=new Uint8Array(length);
 let n=0,b=0,pos=0;
 for(const c of encoded){if(c==="=")break;const digit=alphabet.indexOf(c);if(digit<0)throw Error("invalid pig asset");b=b*64+digit;n+=6;if(n>=8){n-=8;const v=(b>>n)&255;b&=(1<<n)-1;const run=Math.floor(v/10)+1,k=v%10;if(pos+run>pixels.length)throw Error("pig asset overflow");pixels.fill(k,pos,pos+run);pos+=run}}
 if(pos!==pixels.length)throw Error("pig asset incomplete");return pixels;
}
const longPigIndices=decodeLongPigIndices(longPigRLE);
function longPigAtlas(variant){
 const key=pigPalettes[variant]?variant:"normal";
 if(!variantCache.has(key)){
  const c=document.createElement("canvas");c.width=160;c.height=128;c.marsLongPig=true;c.marsPigVariant=key;
  const g=c.getContext("2d"),img=g.createImageData(c.width,c.height),d=img.data;
  d.fill(0);
  const palette=pigPalettes[key]||sourcePigPalette;
  for(let j=0;j<longPigIndices.length;j++){
   const k=longPigIndices[j];if(!k)continue;const rgb=palette[k-1],q=j*4;
   d[q]=rgb[0];d[q+1]=rgb[1];d[q+2]=rgb[2];d[q+3]=255;
  }
  g.putImageData(img,0,0);variantCache.set(key,c);
 }
 return variantCache.get(key);
}
function pigSprite(p,frame,x,y,size,sx=1,sy=1){
 const {w,h}=model.footprint(p),dw=size*w*sx,dh=size*h*sy;
 pixelImage(longPigAtlas(p.variant),32*(frame<0?0:1+frame%4),32*p.dir,16*w,16*h,x-dw/2,y-dh/2,dw,dh);
}
// Four new running poses per direction, same footprint and palette.
const runPigRLE="8KABUAESCgIHAUYBBgILBAFaAQQGBQABRgEQBCQBMgMFES4EASgDBhEuBQEeAQQHTAQBFAEFB0wEARQBBVYEARQBBVYEARQBBVYEARQBBVYEARQBBVYEARQBBVYEARQBBUwOARQBBQQLGgUBDgEUAQQBCBoFAQcBBAEeAwUVDgsFASgBDgEDBgUBDgsUAQQFQgUEAwoBBQRWBAUBAAEEBRABBRABEA4BAAEYBg8HGhgBCgEEDwQQAQQFCwQeHwYFBgsPASgLKBXw8PCCARQLRgEQAQABBQYBRgsKAQUBWgYLBgFQCxAPAQI8BhkaDwYBHgEFETgEAh4BBRE4BAIUAQURQgUEAQoBBRFMBAEKAQVgBAEKAQVgBAEKAQVgBAEKAQVgBQEKAQRgBQEKAQ9MBAUBCgEPCwUQBQsEBQEKFQUkDwYBAhQLBQsaAgEDBQEeBAUEAQIQAgEPBBQBAgVCBAEEFAtWCx4BBgwaAxABMgYLDgUBBgUBMgQFBAcGBwQGCzIBBAMaBAs8AQQFHwQFATwLHgvw8PAUC1ALCgEFBkYBCAYBCg1GAQUEAAEEAVAVEAULPAIQBSQFBDIFETgFAR4BBhE4BAEUAQQRTAQBCgEFEUwFAQoBBQYFTAQBCgEFYAQBCgEFYAQBCgEFYAQBCgEEYAQBCgEFBEwEBQEKAQQFCwUaCwUEARQBBAgHAxAFBggCAR4LAgsOFQUBHgsEAwUQBQEEAgEeGUIEAxQBDkwOAQoBBQQGASQBBg4BCgEOBgUECAcEBg8EARQLBAUGCwYFBAseDwIBBRAFAQ8BFBU8C/Dw8KALUAsUBQYBRgcGAQoBBgFGAgUVBloLJAsyAQU4DwMeAQURQgQeAQYRQgUUAQQRTAUEAQABBBFMBQQBAAEEYAUEAQABBWAPAQABBWAFBAEAAQVgDwEAAQRgBQQBAAEPCyQFCw4BAAEFBAYHARoBCAcOAQoBBAIBBSQBAgQBFAsFBAEYAQIPARQYBSQPDgUUBAFMBQEFHgFWAigBBgQBGAECBgIyAwYECBEEBgQBMgECBAUGBQ4BPAEFBBUEBQJGCxQL8PB4C/AACwABCAcB5gEGBQIBAgQB8AEDFQQADSwDBAGCAQQFBAUDBgNNBQYFAWQBBxAFEAUBBTkGBRAFCgE8AQU4AUIFOAEGAigL2AIDBQEUAREGAgGwDwYDHgEEBQQCAbAOASgBDwTEDgEyCwU4cyJQAw9yBSwFAVoLGQFUARkLbgEPBGUZBHgVeBWgC/ALCgEGBwHcAREBCgIB5gsCCgEFAQAB3AECFQYBDxA5BgtkAQUQGQIGBVcPAVABCC4BBAUaLxAEEAFG7AIABAEKCAcEBQu6BQ4GAQoFAQQFC7ojAQoPBAXODgEeFQO6IgEoAUtoDxgBRgEMASIFNg8OAhVuAhkAWw8GAXgfZBV4CxQL5gEHAwoCBwTmAgYEAQABBQHwAAMBAAEFARciDQGCAQQFDgEGAVcZAVoBBwUkBQEFQw8aUAEFOAEFQgUkBQYBBygLQgWSAwQBFAEIBgUEAboFEAEUAQMGDgGwBQQLHgEPBMQOATILBTgFVA8iAUYiAwQFfAEEAVoVGQFABQEZC3gFBgVbBg8BjBVaFYwLFAvmARIBCgcGAdwBDAEKAgvwBgEAAQYBXAFuAQQQDwMGAQ9NDwFQAREkDwEkOQQQAQABKAFMBIgFAQUBFAsQBcQEARABChAFBgu6GQEUBQEFEAW6BAUBHhYBuiMBMg9CaBkOATIBAjYFchkBUB8GBQZRAg8EC4IVWhXw8EYLFAvmAQcGAQACCAcB8AEAAQYLggsFJQYZHwIBeAECBQZNAwYCGQYFbgQaOQ8DBg8QBQYCRgEHBAVqBQEEEAUQBQEyAQUBsAUGDwsoAQUOsAsFBwYBKAEEBaYFBg8GBAEoARgFsAUEBgEoARgZVEIFCzwBDgWGAQ4FAVoLGQEFQAEGBQYVbgQFBgUAURkCghV4C/AUC/AeDwYLCAcC5gEFAQABBQYBgmUGAQAGAAF4CwYvGgQFBgEDBgMCZAEQBTkaBAYFJAcBUAEPVgUQCy4FATIEC8QFBgseAQYOBbABBAUHBgEeCwQFpgUQBAUDASgBGbAFBA8BKAEEBQQFpgUVPAEOBXIFLAFaFQQFVAEPH24BBQYFWxkBggENbgvwUAvmAREBAAMHCPABAgABBgt4AQ8uGQYPAAEDAW4BAwVXBQMGBwYZbhAPQxABGRAFCAE8BAUGBXQFARoFEAUBKAEFAQWwBQYPCygPBLoBBgUQKAEZuiMoAQ4Pug4GKAEPNg82BTgFCzIBDgUEGUAFDgMBDgMBWgEGDwtKAQ8fbgEQBVsZAZYVZAvwAAsUC+YBEAEAARAB8AMKAwYLgl0BBgEKAXgBEE0GBQEGAQUaAVoBBQYFORAPAQUQDwYHATwBBIgEAQUkBQYBKAEGAc4PCx4BBQ4FsAEFBBIoCwWwBQMPBAYyAQ/EBBAyARiwBRUyAQQFBA8OQQRCBVACDg8sNywLWgsPWxkBjBVaFfAoARQLUAEHFBBQAQ8AAQ9aAQIBAAMBWgECBgUAAVABBgQGBQQFATwBTAEyAQQHBS4BMgUGBzgEMgQFBzgEKAEEB0IFAx4BBQdCBAMeAQQHQgQDHgEETAQDHgEETAQDHgEETAQDHgEETAQDHgEETAQDHgEETAQDHgEETAQDHgEEBTgFDh4CBEwEAxQBDkwOAQoBDgUQBQEQBQ4BCgEYBQYBBgMFDgUBFAEiDwMiAR4LDg8YCygBBAEPDgEOMgEPHwAEBTIVKBXw8CgLFAtGAQYHCgEGB0YBAwEKAQMBUAEECwYBUAsFBg8LMgEGBS4PBCgEBgdCBAEUAQUbOAQBFAEFEUIFARQFBgdWBAEKBAYHBUIPAQoEYAUEAQoFYAUEAQoPVgUEAQoPEAU4BQQBCg9WBQQBCgQFVgUEAQoEBVYFBAEKBQRWDgEKBAVWDgEKAQ4FOBkBCgEOEAEHBBAFBAEUARgFCwQFDgUBHgEEBQ4BAgQPAjILAwUOBQILMgYFAxQBBQQBMhUeC/Dw8HgLFAtQCAYBChJQEAQAAQ9aAQMAFVoBBRVQAQQDJAQ8AQVMMgEFBzgFMgMFES4PHgEFB0wEHgEFB0wEAxQBBAdMBAMUAQVWBAMUAQVWBAMUAQRWBAMUAQRWBAMUAQVWBAMUAQVWBAMUAQ9CBQ4UAQRWBAEKAQ5WBQQBAAEOBRAFCxAEBQQBAAEODwYCBBAFBA8BAAECBRgDBAUsAQoBDgUODQ4CAQIeBQQLBRgABAUBHg8BAB8ADwEeFfDw8CgLFAFQARAKAQYBRgEEAwEAAQYBWgMfUAsDGQABPAEPJAMFATIEVjIFETgEAR4BBhE4BQEUAQURTAQBCgEFEUwEAQoBBRFMBQEKAQVgBAEKAQVgBAEKAQVgBAEKAQVgBAEKAQVgBAEKAQVgBAEKAQVgBQEKAQUETA4BCgEPQhkBFAEPOA8CHgEFBAUGAwQCDwQoASMGBQEOBTIDGQsPBAUyCwIFBAUEFTwPHwQFATwLHgvwZA==";
const runPigIndices=decodeLongPigIndices(runPigRLE,8192),runPigCache=new Map();
function runPigAtlas(variant){
 const key=pigPalettes[variant]?variant:"normal";
 if(!runPigCache.has(key)){
  const c=document.createElement("canvas");c.width=c.height=128;c.marsLongPig=true;c.marsRunPig=true;c.marsPigVariant=key;
  const g=c.getContext("2d"),img=g.createImageData(128,128),data=img.data,palette=pigPalettes[key]||sourcePigPalette;
  data.fill(0);
  for(let dir=0;dir<4;dir++){
   const w=dir===1||dir===2?32:16,h=512/w;
   for(let f=0;f<4;f++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=runPigIndices[(dir*4+f)*512+y*w+x];if(!k)continue;
    const at=((dir*32+y)*128+f*32+x)*4,rgb=palette[k-1];
    data[at]=rgb[0];data[at+1]=rgb[1];data[at+2]=rgb[2];data[at+3]=255;
   }
  }
  g.putImageData(img,0,0);runPigCache.set(key,c);
 }
 return runPigCache.get(key);
}
// 100ms anticipation, two footfalls per 280ms cycle, damped landing.
function runPose(elapsed,duration,dir,cell){
 const t=Math.max(0,Math.min(duration,elapsed)),clamp=v=>Math.max(0,Math.min(1,v));
 const start=clamp(t/100),end=clamp((duration-t)/115),strength=Math.min(start,end);
 const phase=((Math.max(0,t-65)%280)/280),bounce=Math.abs(Math.sin(phase*Math.PI*2));
 const squish=Math.sin((1-start)*Math.PI)*.11+(1-bounce)*.055*strength;
 const stretch=bounce*.075*strength;
 const horizontal=dir===1||dir===2,axis=1+stretch-squish,cross=1-stretch*.65+squish*.8;
 return {frame:Math.floor(phase*4)%4,hop:Math.round(Math.min(2.8,cell*.17)*bounce*strength),sx:horizontal?axis:cross,sy:horizontal?cross:axis};
}
function drawRunningPig(p,x,y,elapsed,duration){
 const size=pigSize(),{w,h}=model.footprint(p),v=runPose(elapsed,duration,p.dir,layout.cell);
 pigShadow(p,x,y,size);
 const dw=size*w*v.sx,dh=size*h*v.sy;
 pixelImage(runPigAtlas(p.variant),v.frame*32,p.dir*32,w*16,h*16,x-dw/2,y-v.hop-dh/2,dw,dh);
}
function pigShadow(p,x,y,size){const {w,h}=model.footprint(p);rect(x-size*w*.29,y+size*h*.29,size*w*.58,Math.max(2,size*.09),"#713027")}
function pig(p,x,y,scale=1,frame=-1,sx=1,sy=1,alpha=1){const size=pigSize()*scale;ctx.save();ctx.globalAlpha=alpha;pigShadow(p,x,y,size);pigSprite(p,frame,x,y,size,sx,sy);ctx.restore()}
function rail(id,x){let rest=layout.mid,y=100;while(rest>0){const h=Math.min(rest,24);piece(id,x,y,26,h,h/2);y+=h;rest-=h}}

// Draw stable 1-logical-pixel CRT artwork, independent of the original raster arrows.
function line(x0,y0,x1,y1,color=GREEN){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const ax=Math.abs(x1-x0),ay=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let err=ax+ay;for(;;){rect(x0,y0,1,1,color);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=ay){err+=ay;x0+=sx}if(e<=ax){err+=ax;y0+=sy}}}
function outline(points,x,y,scale=1,color=GREEN){for(let i=1;i<points.length;i++)line(x+points[i-1][0]*scale,y+points[i-1][1]*scale,x+points[i][0]*scale,y+points[i][1]*scale,color)}
function lifeIcon(x,y,alive){const c=alive?GREEN:"#64814e";outline([[-6,-3],[-7,0],[-6,4],[-3,6],[3,6],[6,4],[7,0],[6,-3],[3,-5],[-3,-5],[-6,-3]],x,y,1,c);outline([[-4,-5],[-5,-8],[-6,-8]],x,y,1,c);outline([[4,-5],[5,-8],[6,-8]],x,y,1,c);rect(x-4,y-1,1,1,c);rect(x+3,y-1,1,1,c);outline([[-3,2],[-2,1],[2,1],[3,2],[3,4],[-3,4],[-3,2]],x,y,1,c);rect(x-2,y+2,1,1,c);rect(x+1,y+2,1,1,c);if(!alive){line(x-7,y-7,x+7,y+7,"#c1d99b");line(x+7,y-7,x-7,y+7,"#c1d99b")}}
function crtPig(x,y,now){
 const frame=Math.floor(now/170)%16,a=frame*Math.PI/8,cs=Math.cos(a),sn=Math.sin(a);
 // A small orthographic wireframe, with a complete pig silhouette and snout.
 const proj=p=>[p[0]*cs+p[2]*sn,-p[1]+.27*(-p[0]*sn+p[2]*cs)];
 const strokes=[],dots=[];
 const wire=(pts,c=GREEN)=>{for(let i=1;i<pts.length;i++)strokes.push({p:proj(pts[i-1]),q:proj(pts[i]),c})};
 const ring=(xx,cy,ry,rz)=>Array.from({length:9},(_,i)=>{const q=i*Math.PI/4;return [xx,cy+ry*Math.cos(q),rz*Math.sin(q)]});
 const rings=[ring(-13,3,8,8),ring(-4,3,10,10),ring(7,3,8,8),ring(13,5,8,7),ring(19,3,4,5),ring(23,3,4,5)];
 for(const r of rings)wire(r);
 for(let n=0;n<rings.length-1;n++)for(const i of [0,2,4,6])wire([rings[n][i],rings[n+1][i]],"#65ad4b");
 for(const xx of [-9,9])for(const zz of [-6,6])wire([[xx,-4,zz],[xx,-10,zz],[xx+4,-10,zz],[xx+4,-4,zz]]);
 for(const zz of [-4,4]){wire([[12,11,zz],[10,16,zz],[8,17,zz]]);const p=proj([8,17,zz]);dots.push({p:[p[0]-1,p[1]-1],w:2,h:2})}
 for(const zz of [-2,2]){const p=proj([23,3,zz]);dots.push({p,w:1,h:2})}
 wire([[-13,5,0],[-17,7,0],[-19,5,0],[-17,3,0]]);
 // Center the visible wireframe bounds at every rotation angle, including antennas.
 const points=strokes.flatMap(v=>[v.p,v.q]).concat(dots.flatMap(v=>[v.p,[v.p[0]+v.w-1,v.p[1]+v.h-1]]));
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const ox=x-(Math.min(...xs)+Math.max(...xs))/2,oy=y-(Math.min(...ys)+Math.max(...ys))/2;
 for(const v of strokes)line(v.p[0]+ox,v.p[1]+oy,v.q[0]+ox,v.q[1]+oy,v.c);
 for(const v of dots)rect(Math.round(v.p[0]+ox),Math.round(v.p[1]+oy),v.w,v.h,GREEN);
}
let groundCache=null;
function ground(){
 const top=104,bottom=layout.bottomY-4;
 if(!groundCache||groundCache.bottom!==bottom){
  const runs=[],a=[1,3,2,4,1,2,0,3],b=[2,0,3,1,4,2,1],d=[1,3,2,0,2,4,1],e=[2,0,3,1,4,2];
  function inside(x,y,inset){
   const j=Math.floor((y-top)/3),i=Math.floor((x-29)/3);
   return x>=29+a[j%a.length]+inset&&x<227-b[j%b.length]-inset&&y>=top+d[i%d.length]+inset&&y<bottom-e[i%e.length]-inset;
  }
  for(let y=top;y<bottom;y++){let start=29,prev=0;
   for(let x=29;x<=227;x++){const v=x===227?0:inside(x,y,3)?2:inside(x,y,0)?1:0;
    if(v!==prev){if(prev)runs.push([start,y,x-start,1,prev===1?"#7e3427":"#913d2a"]);start=x;prev=v}
   }
  }
  groundCache={bottom,runs};
 }
 for(const r of groundCache.runs)rect(...r);
 for(let i=0;i<42;i++){const x=36+i*79%184,y=top+9+i*37%Math.max(1,bottom-top-18);rect(x,y,2+i%3,1,i%2?"#9d4831":"#843726")}
}
function lamp(x,y){rect(x-4,y-4,8,13,"#563b37");rect(x-3,y-3,6,11,"#a47b5d");rect(x-3,y-4,6,6,"#7d4e30");rect(x-2,y-3,4,4,"#ffc65b");rect(x-2,y-3,2,1,"#fff0a6");rect(x-2,y+4,4,2,"#d2ad87")}
function gate(open){const x=110,y=85,w=36;rect(x,y,w,15,"#a83e28");rect(x,y+13,w,2,"#873b29");const gap=Math.round(30*open),each=Math.ceil((30-gap)/2);for(const left of [true,false]){const xx=left?113:143-each;if(each>0){rect(xx,y+3,each,9,"#604443");rect(xx,y+4,each,2,"#d1ac87");rect(xx,y+8,each,2,"#aa805e");for(let i=xx;i<xx+each;i+=5)rect(i,y+4,1,7,"#765543")}}lamp(110,y+5);lamp(146,y+5)}
function exitRoute(p){const a=pos(p),compact=C.levels[s.level].compact,half=Math.ceil(layout.cell/2),left=compact?26+Math.max(half,Math.floor((layout.x0-26)/2)):34,right=compact?256-left:222,top=compact?100+Math.max(half,Math.floor((layout.y0-100)/2)):112,bottom=compact?layout.bottomY-(top-100):layout.bottomY-12,side=a.x<128?left:right,pts=[a];const add=(x,y)=>{const q=pts[pts.length-1];if(q.x!==x||q.y!==y)pts.push({x,y})};
 if(p.dir===0){add(a.x,bottom);add(side,bottom);add(side,top)}
 if(p.dir===1){add(left,a.y);add(left,top)}
 if(p.dir===2){add(right,a.y);add(right,top)}
 if(p.dir===3)add(a.x,top);
 add(128,top);add(128,64);let total=0;for(let i=1;i<pts.length;i++)total+=Math.abs(pts[i].x-pts[i-1].x)+Math.abs(pts[i].y-pts[i-1].y);return {pts,total};
}
function routeSample(route,t){let d=route.total*Math.min(1,Math.max(0,t));const pts=route.pts;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],len=Math.abs(b.x-a.x)+Math.abs(b.y-a.y);if(d<=len||i===pts.length-1){const f=Math.min(1,d/len);return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,dir:b.x>a.x?2:b.x<a.x?1:b.y>a.y?0:3,gate:i===pts.length-1?1:i===pts.length-2?Math.max(0,(f-.65)/.35):0}}d-=len}return {...pts[pts.length-1],dir:3,gate:1}}

// Restore the sky behind the baked globe and render the same rotating map as the farm.
const pigEarth=document.createElement("canvas");pigEarth.width=pigEarth.height=26;
const pigEarthCtx=pigEarth.getContext("2d");let earthFrame=-1;
function rotatingEarth(now){
 if(typeof tex==="undefined"||!skin.complete||!skin.naturalWidth)return;
 pixelImage(skin,54,1,20,20,34,1,20,20);
 const seconds=now/1000,frame=Math.floor(seconds*3);
 if(frame!==earthFrame){earthFrame=frame;
  const img=pigEarthCtx.createImageData(26,26),p=img.data;
  for(let y=0;y<26;y++)for(let x=0;x<26;x++){
   const nx=(x-12.5)/12.6,ny=(y-12.5)/12.6,r=nx*nx+ny*ny;if(r>1)continue;
   const nz=Math.sqrt(1-r),lon=Math.atan2(nx,nz)+seconds*Math.PI*2/180,lat=Math.asin(ny);
   const u=((Math.floor((lon/(2*Math.PI)+.5)*128)%128)+128)%128,v=Math.max(0,Math.min(63,Math.floor((lat/Math.PI+.5)*64)));
   const k=(v*128+u)*4,i=(y*26+x)*4;let light=Math.max(.48,Math.min(1.12,.78+.34*nz-.17*nx-.15*ny));if(r>.91)light*=.76;
   for(let j=0;j<3;j++)p[i+j]=Math.round(tex[k+j]*light);p[i+3]=255;
  }
  pigEarthCtx.putImageData(img,0,0);
 }
 pixelImage(pigEarth,0,0,26,26,37,4,14,14);
}
// Keep only the luminous strokes of the skill sprites; leave the original CRT panel visible.

// One shared 20x20 CRT glyph grid, one palette, one integral pixel scale.
// Identical icon box; the skill count and touch rectangle are unchanged.
const SKILL_GLYPHS={"hint":["00000000000000000000","00000000011000000000","00110000011000001100","00011001111110011000","00000011111111000000","00000111000011100000","00001110000001110000","00001110000001110000","00001110000001110000","00000111000011100000","00000011100111000000","00000001111110000000","00000001111110000000","00000001111110000000","00000001111110000000","00000001111110000000","00000000111100000000","00000000111100000000","00000000000000000000","00000000000000000000"],"teleport":["00000000000000000000","00000000011000000000","00000000111100000000","00000001111110000000","00000011111111000000","00000111111111100000","00000000111100000000","00000000111100000000","00001100111100110000","00001110000001110000","00011111111111111000","00011000000000011000","00011011000011011000","00011000000000011000","00111000111100011100","00111100000000111100","00011111111111111000","00000111111111100000","00000000000000000000","00000000000000000000"],"shuffle":["00000000000000000000","00000000000000000000","00000000000000110000","00000000000000111000","01111000000001111100","01111100000011111110","00011110000111111000","00001111001111100000","00000111111110000000","00000001111100000000","00000000111100000000","00000001111110000000","00000011110111100000","00000111100011111000","01111111000001111110","01111110000000111100","01111100000000111000","00000000000000110000","00000000000000000000","00000000000000000000"]};
function transparentSkill(id,x,y,w,h){
 const rows=SKILL_GLYPHS[id];if(!rows)return;
 const k=Math.max(1,Math.floor(Math.min(w,h)/20)),ox=Math.round(x+(w-20*k)/2),oy=Math.round(y+(h-20*k)/2);
 for(let j=0;j<20;j++){
  const row=rows[j];for(let a=0;a<20;){
   if(row[a]!=="1"){a++;continue}
   let b=a+1;while(b<20&&row[b]==="1")b++;
   rect(ox+a*k,oy+j*k,(b-a)*k,k,GREEN);a=b;
  }
 }
}
function lowerLamps(){
 // Replace the original cropped corners with the complete top-corner lamp sprites.
 if(skin.complete&&skin.naturalWidth){
  pixelImage(skin,15,80,19,20,15,layout.bottomY-5,19,20);
  pixelImage(skin,222,80,19,20,222,layout.bottomY-5,19,20);
 }else{lamp(24,layout.bottomY+2);lamp(232,layout.bottomY+2)}
}
function resultPanel(){
 const x=42,y=result.kind==="won"?108:39,w=172,h=result.kind==="won"?49:37;
 rect(x+3,y,w-6,h,"#795c52");rect(x,y+3,w,h-6,"#795c52");
 rect(x+3,y+2,w-6,h-4,"#c2a28b");rect(x+2,y+4,w-4,h-8,"#c2a28b");
 rect(x+5,y+4,w-10,h-8,"#193224");
 rect(x+8,y+7,w-16,1,"#36523b");rect(x+8,y+h-8,w-16,1,"#36523b");
 for(const a of [x+3,x+w-5])for(const b of [y+5,y+h-7])rect(a,b,2,2,"#58443e");
 if(result.kind==="won"){
  label("全部安全回栏！",128,y+12,9,GREEN);
  label("获得新生小猪崽"+result.delta+"头",128,y+25,9,GREEN);
  label("养殖存栏："+herd+"头",128,y+38,8,GREEN);
 }else{
  const hitCount=result.victims.length,charged=Math.abs(result.delta);
  label(hitCount===charged?"陨石风暴！ -"+charged+" 头":"陨石风暴！ 本局损失"+hitCount+"头",128,y+13,9,GREEN);
  label(hitCount===charged?"养殖存栏："+herd+" 头":"养殖存栏："+herd+"头（扣"+charged+"头）",128,y+25,8,GREEN);
 }
}
function backdrop(now,gateOpen=0){rect(0,0,W,layout.H,"#a83e28");rect(26,100,204,layout.mid,"#d25831");if(skin.complete&&skin.naturalWidth){piece("horizon",0,0,256,36);piece("hud",0,36,256,44);piece("top",0,80,256,20);rail("left",0);rail("right",230);piece("bottom",0,layout.bottomY,256,26);piece("console",0,layout.consoleY,256,92)}else{rect(0,0,W,36,"#28131c");rect(0,36,W,44,"#302c35");rect(0,80,24,layout.mid+46,"#bca18f");rect(232,80,24,layout.mid+46,"#bca18f");rect(0,layout.consoleY,W,92,"#43323f")}
 rotatingEarth(now);ground();gate(gateOpen);lowerLamps();
 crtLabel("火星猪回栏 第"+String(s.level+1).padStart(2,"0")+"关",60,55,91,10);
 const total=C.levels[s.level].count,done=total-s.pigs.length-Array.from(motions.values()).filter(v=>v.kind==="exit").length;
 crtLabel("已回栏 "+done+"/"+total,139,55,55,10);
 for(let i=0;i<3;i++)lifeIcon(185+i*21,57,i<s.lives);
 const y=layout.consoleY;crtPig(54,y+44,now);
 const ks=["hint","teleport","shuffle"];ks.forEach((k,i)=>{const cx=130+i*45;ctx.save();ctx.globalAlpha=s.skills[k]?1:.35;transparentSkill(k,cx-12,y+37,24,24);ctx.restore();crtLabel(String(s.skills[k]),cx+14,y+63,12,7.5,"right");if(mode===k){rect(cx-19,y+29,38,1,"#f5db83");rect(cx-19,y+71,38,1,"#f5db83")}});
}
function eased(t){return 1-Math.pow(1-t,3)}
function progress(f,now){return Math.min(1,Math.max(0,(now-f.start)/f.duration))}
// Reuse the existing mining robot body, with the same cropped wheel section and thruster palette.
function rescueDrone(x,y,now){
 const m=M.C06_00;
 if(m&&atlas.complete&&atlas.naturalWidth)pixelImage(atlas,m.x,m.y,m.w,Math.floor(m.h*.78),x-13,y-12,26,20);
 else{rect(x-10,y-9,20,16,"#49383d");rect(x-9,y-8,18,12,"#b4a28e");rect(x-5,y-4,10,7,"#5c4c48");rect(x-3,y-2,2,2,"#d6e5c4");rect(x+2,y-2,2,2,"#d6e5c4")}
 for(const q of [-10,5]){rect(x+q,y+6,6,6,"#49383d");rect(x+q+1,y+6,4,3,"#a89983");rect(x+q+1,y+10,4,2,"#779b78");rect(x+q+2,y+12,2,2+Math.floor(now/65)%2,"#bbeb8e")}
 rect(x-3,y+7,6,3,"#8caab1");rect(x-3,y+10,6,2,"#49383d");
}
function rescuePose(f,now){
 const t=rescueTime(now-f.start),a=pos(f.p),size=pigSize(),hoverY=a.y-size*model.footprint(f.p).h*.5-33;
 const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
 const enter=smooth(t/.20),extend=smooth((t-.27)/.17),close=smooth((t-.44)/.11),lift=smooth((t-.55)/.17),leave=smooth((t-.72)/.28);
 const x=mix(mix(252,a.x,enter),Math.min(222,a.x+35),leave),y=mix(mix(66,hoverY,enter)-lift*19,28-size,leave);
 const hookY=t<=.55?mix(y+14,a.y-2,extend):y+(a.y-2-hoverY);
 // Once lifted, the pig stays attached to the claw, even on the outbound leg.
 const pigY=lift>0?hookY+2:a.y, pigX=lift>0?x:a.x;
 return {t,x,y,hookY,open:mix(6,size*model.footprint(f.p).w*.47,extend)*(1-close)+size*model.footprint(f.p).w*.34*close,pigX,pigY,size,grab:close,lift};
}
function drawRescue(f,now){
 const a=pos(f.p),v=rescuePose(f,now),{x,y,hookY,open,size}=v;
 const metal="#a89983",dark="#49383d",light="#d8bfa2";
 if(v.lift===0)pig(f.p,a.x,a.y,1,-1,1-.08*Math.sin(v.grab*Math.PI),1+.07*Math.sin(v.grab*Math.PI));
 else{const sw=Math.max(2,size*model.footprint(f.p).w*.58*(1-v.lift*.6));rect(a.x-sw/2,a.y+size*model.footprint(f.p).h*.29,sw,2,"#713027");pigSprite(f.p,-1,v.pigX,v.pigY,size)}
 // Telescoping shaft and two mechanical fingers, opening on descent and closing on the pig.
 if(v.t>=.20){
 const hinge=hookY-5;
 rect(x-2,y+10,4,Math.max(2,hinge-y-9),dark);rect(x-1,y+11,2,Math.max(1,hinge-y-10),metal);
 rect(x-4,hinge-2,8,4,dark);rect(x-3,hinge-1,6,2,light);
 for(const side of [-1,1]){
  const elbow=x+side*open,tip=x+side*Math.max(2,open-4);
  line(x+side*3,hinge,elbow,hinge+3,dark);line(elbow,hinge+3,elbow,hookY+4,dark);line(elbow,hookY+4,tip,hookY+6,dark);
  line(x+side*3,hinge-1,elbow,hinge+2,metal);line(elbow-side,hinge+3,elbow-side,hookY+3,light);line(elbow,hookY+3,tip,hookY+5,metal);
 }
 }
 rescueDrone(x,y,now);
}
// Four-direction sprite art: switch facing at the apex of a small planted-foot turn.
function drawShuffle(f,t){
 const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 const size=pigSize();
 const poses=f.moves.map(({from,to})=>{
  const a=pos(from),b=pos(to),mx=b.x-a.x,my=b.y-a.y;
  const delay=(from.id%5)*.018,travel=clamp((t-.15-delay)/(.64-delay)),v=smooth(travel);
  const prep=t<.15?Math.sin(t/.15*Math.PI)*.09:0;
  const hop=Math.sin(travel*Math.PI)*(4+(from.id%3)*2);
  const land=t>.79?Math.sin(clamp((t-.79)/.21)*Math.PI)*.085:0;
  const walking=travel>0&&travel<1,dir=Math.abs(mx)>=Math.abs(my)?(mx>=0?2:1):(my>=0?0:3);
  const facing=travel===0?from.dir:travel>=.88?to.dir:mx||my?dir:from.dir;
  // Short curved offsets make the shuffle feel like a lively scurry, not a teleport.
  const bend=Math.sin(travel*Math.PI)*(from.id%2?1:-1)*Math.min(5,Math.hypot(mx,my)*.06);
  const len=Math.hypot(mx,my)||1;
  return {p:{...from,dir:facing},x:a.x+mx*v-my/len*bend,y:a.y+my*v+mx/len*bend,hop,frame:walking?Math.floor(travel*12)%4:-1,sx:1+(prep+land)*.6,sy:1-prep-land};
 }).sort((a,b)=>a.y-b.y);
 for(const v of poses)pigShadow(v.p,v.x,v.y,size);
 for(const v of poses)pigSprite(v.p,v.frame,v.x,v.y-v.hop,size,v.sx,v.sy);
}
// Celebration uses the same four-direction astronaut and Mars Pig atlas.
function winGate(t){return Math.min(1,Math.max(0,t/.075),Math.max(0,(.74-t)/.08))}
function winPose(t){
 const y=100+Math.max(77,Math.min(layout.mid-52,layout.mid*.52));
 const travel=Math.min(1,Math.max(0,t/.30));
 const walk=travel<1;
 const cheer=t>=.76&&t<.98?Math.sin((t-.76)/.22*Math.PI*2)**2:0;
 return {x:128,y:65+(y-65)*travel,groundY:y,dir:walk?0:t<.74?3:0,frame:walk?Math.floor(t*WIN_MS/115)%4:-1,cheer};
}
function drawWin(t){
 const a=winPose(t),size=25,actors=[];
 const babies=Math.max(0,result.delta);
 // Newborns emerge one by one through the gate, then toddle around the astronaut.
 for(let i=0;i<babies;i++){
  const delay=.31+i*.032,arrive=.68+i*.023;
  if(t<delay)continue;
  const v=Math.min(1,(t-delay)/(arrive-delay)),x=128+(i-(babies-1)/2)*Math.min(29,144/Math.max(1,babies-1));
  const side=i%2?162:94;
  const route={pts:[{x:128,y:64},{x:128,y:116},{x:side,y:116},{x:side,y:a.groundY+35},{x,y:a.groundY+35}]};
  route.total=route.pts.slice(1).reduce((sum,p,j)=>sum+Math.abs(p.x-route.pts[j].x)+Math.abs(p.y-route.pts[j].y),0);
  // Avoid a zero-length final segment when a future reward configuration changes.
  route.pts=route.pts.filter((p,j,pts)=>!j||p.x!==pts[j-1].x||p.y!==pts[j-1].y);
  const q=v>=1?{x,y:a.groundY+35,dir:0}:routeSample(route,v);
  const hop=v>=1&&t<1?Math.sin(Math.max(0,(t-arrive)*25))**2*2*Math.sin(Math.PI*Math.min(1,(t-arrive)/(1-arrive))):0;
  actors.push({kind:"baby",...q,hop,frame:v<1?Math.floor((t-delay)*WIN_MS/105)%4:-1});
 }
 actors.push({kind:"astronaut",...a,hop:a.cheer*7});
 actors.sort((p,q)=>p.y-q.y);
 for(const p of actors){
  if(p.kind==="astronaut"){
   rect(p.x-7,p.y+size*.62,14,2,"#713027");
   const id=p.frame<0?"C01_"+String(p.dir).padStart(2,"0"):"C02_"+String(p.dir*4+p.frame).padStart(2,"0");
   sprite(id,p.x,p.y-p.hop,size,1+.035*p.cheer,1-.045*p.cheer);
  }else{
   const bs=Math.max(11,Math.min(18,Math.floor(layout.cell*.60)));
   rect(p.x-bs*.27,p.y+bs*.29,bs*.54,2,"#713027");
   sprite(spriteId(p,p.frame),p.x,p.y-p.hop,bs);
  }
 }
 // A small pixel exclamation marks the discovery; warm stars mark the happy jump.
 if(t>=.39&&t<.52){const y=a.y-30;rect(127,y,3,6,"#f5db83");rect(127,y+8,3,2,"#f5db83")}
 if(t>=.76&&t<.98){
  const v=(t-.76)/.22;
  for(const side of [-1,1])for(let j=0;j<2;j++){
   const x=a.x+side*(18+j*8+v*8),y=a.y-20-j*8-v*12;
   rect(x-2,y,5,1,"#f5db83");rect(x,y-2,1,5,"#f5db83");
  }
 }
}
// Randomized targets without replacement; prefer a spatially separated group.
function selectLossVictims(pigs,count,random=Math.random){
 const pool=pigs.slice(),n=Math.max(0,Math.min(count,pool.length));
 if(!n)return [];
 for(let j=pool.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[pool[j],pool[k]]=[pool[k],pool[j]]}
 const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
 // The current loss cap is three. Search shuffled combinations for separated targets;
 // only relax spacing if the surviving cells cannot accommodate it.
 function find(gap,start,chosen){
  if(chosen.length===n)return chosen;
  for(let j=start;j<=pool.length-(n-chosen.length);j++){
   const p=pool[j];
   if(chosen.every(q=>distance(p,q)>=gap)){
    const match=find(gap,j+1,[...chosen,p]);if(match)return match;
   }
  }
  return null;
 }
 for(const gap of [3,2,1]){const found=find(gap,0,[]);if(found)return found.map(p=>p.id)}
 return pool.slice(0,n).map(p=>p.id);
}
// Use existing four-direction walking sprites at a quick, staggered cadence.
function panicPose(p,t){
 const ms=t*LOSS_MS,phase=p.id*73,step=Math.floor((ms+phase)/72)%4;
 const dirs=[0,1,3,2],base=dirs.indexOf(p.dir);
 const look=[0,0,2,0,2,0][Math.floor((ms+phase)/235)%6];
 const strength=Math.max(0,Math.min(1,(1-t)/.13));
 const pulse=Math.sin((ms+phase)/57),bounce=Math.abs(Math.sin((ms+phase)/46));
 return {p:{...p,dir:dirs[(base+look)%4]},frame:step,jitter:Math.round(pulse*1.5*strength),hop:Math.round(bounce*2*strength),sx:1+.045*pulse*strength,sy:1-.05*pulse*strength};
}
// Meteor choreography follows the exact settled loss count; no extra damage.
// Three sculpted crater profiles, rasterized once in hard-edged pixel colors.
const CRATER_PROFILES=[
 {w:23,h:15,phase:.4,rough:.12,depth:1},
 {w:19,h:16,phase:2.3,rough:.18,depth:.86},
 {w:25,h:13,phase:4.1,rough:.15,depth:1.15}
];
function craterRows({w,h,phase,rough,depth}){
 const rows=[];
 for(let y=0;y<h;y++){
  let row="";
  for(let x=0;x<w;x++){
   const nx=(x-(w-1)/2)/(w*.45),ny=(y-(h-1)/2)/(h*.43);
   const angle=Math.atan2(ny,nx),edge=1+rough*Math.sin(angle*5+phase)+.045*Math.sin(angle*9-phase);
   const r=Math.hypot(nx,ny)/edge,light=-(nx*.60+ny*.80);
   const inner=Math.hypot((nx+.045*depth)/.73,(ny+.11*depth)/.70)/edge;
   let c=".";
   if(r<1.08&&ny>0&&r>=.98)c="s";
   if(r<1){
    if(r>.91)c=light>.15?"h":light<-.25?"s":"r";
    else if(r>.76)c=light>.25?"H":light<-.3?"b":"r";
    else if(inner>.90)c=light>.06?"m":"l";
    else if(inner>.68)c=light>0?"s":light<-.30?"L":"m";
    else if(inner>.49)c=light>.18?"d":"m";
    else c=depth>1.05?"D":"d";
   }
   row+=c;
  }
  rows.push(row);
 }
 return rows;
}
const CRATER_ROWS=CRATER_PROFILES.map(craterRows);
const CRATER_COLORS={H:"#d2945c",h:"#bd7648",r:"#9f5135",b:"#77382b",s:"#602c27",m:"#71382e",l:"#a35a39",L:"#bb7247",d:"#542b29",D:"#542b29"};
function lossEvents(victims,random=Math.random){
 const variant=Math.floor(random()*CRATER_ROWS.length);
 const ids=victims.length?victims:[null];
 return ids.map((id,i)=>({id,impact:victims.length?.43+i*.13:.48,variant:(variant+i)%CRATER_ROWS.length,seed:Math.floor(random()*65536)}));
}
function impactShake(events,elapsed){
 const offsets=[[9,-5],[-8,4],[7,3],[-6,-3],[4,2],[-2,-1],[1,0],[0,0]];
 let x=0,y=0;
 for(const e of events){
  const age=elapsed-e.impact*LOSS_MS;
  if(age<0||age>=320)continue;
  const [a,b]=offsets[Math.floor(age/40)];x=a;y=b;
 }
 return {x,y};
}
function applyShake(now){
 const a=fx?.kind==="lost"?impactShake(fx.events,now-fx.start):{x:0,y:0};
 shakeX=Math.round(a.x*canvas.width/W);shakeY=Math.round(a.y*canvas.height/layout.H);
}
function drawCrater(a,e){
 const rows=CRATER_ROWS[e.variant],unit=Math.min(1.25,layout.cell/18);
 const width=Math.max(...rows.map(r=>r.length))*unit,height=rows.length*unit;
 const x=Math.round(a.x-width/2),y=Math.round(a.y-height/2+2);
 for(let j=0;j<rows.length;j++){
  const r=rows[j];
  for(let k=0;k<r.length;){
   const c=r[k];let end=k+1;while(r[end]===c)end++;
   if(CRATER_COLORS[c])rect(x+k*unit,y+j*unit,(end-k)*unit,unit,CRATER_COLORS[c]);
   k=end;
  }
 }
 // A few settled clods outside the broken rim; fixed for the life of the result.
 for(let j=0;j<3;j++){
  const v=(e.seed+j*311)%997,side=j%2?1:-1;
  rect(a.x+side*(width/2+1+v%4),a.y+2+(v%9)-4,2,1,"#82402f");
 }
}
function drawEjecta(a,e,v){
 const age=v*LOSS_MS;
 if(age<0||age>=970)return;
 for(let j=0;j<32;j++){
  const seed=(e.seed*37+j*977)%4093,delay=seed%38;
  const q=(age-delay)/(560+seed%360);
  if(q<0||q>=1)continue;
  const angle=j*Math.PI*2/32+(e.seed%37)*.11;
  const travel=19+seed%33,arc=15+seed%25;
  const x=a.x+Math.cos(angle)*travel*q,y=a.y+Math.sin(angle)*travel*.68*q-4*arc*q*(1-q);
  const z=Math.max(1,(2+seed%4)-(q>.8?1:0));
  const color=j%3===0?"#67332b":j%3===1?"#b96d46":"#d28a58";
  rect(x-z/2,y-z/2,z,z,color);
  if(z>=3)rect(x-z/2,y-z/2,z-1,1,"#df9d68");
 }
}
function impactPoint(e){
 const p=s.pigs.find(p=>p.id===e.id);
 return p?pos(p):{x:35,y:layout.bottomY-13};
}
function lossHidden(f,id,t){return f.events.some(e=>e.id===id&&t>=e.impact+.095)}
function lossUnder(f,t){
 for(const e of f.events){
  const a=impactPoint(e),v=t-e.impact;
  if(v>=0)drawCrater(a,e);
 }
}
function drawLoss(f,t){
 if(t<.25){
  // CRT-compatible amber alarm, without changing the permanent HUD or frame.
  const y=108;
  rect(69,y,118,16,"#503229");rect(70,y+1,116,14,"#302722");
  rect(73,y+3,2,6,"#e7ad68");rect(73,y+10,2,2,"#e7ad68");
  label("陨石风暴警报",128,y+8,8,"#edbd76");
 }
 for(const e of f.events){
  const a=impactPoint(e),v=t-e.impact;
  if(v>=-.21&&v<0){
   const q=(v+.21)/.21,x=a.x+62*(1-q),y=a.y-106*(1-q);
   // Chunky, stepped ember trail, with a dark brown rocky core.
   for(let k=7;k>=1;k--){const xx=x+k*6,yy=y-k*9,r=Math.max(2,9-k);
    rect(xx-r,yy-r,2*r,2*r,k>4?"#a24e34":"#d17a45");
    if(k<5)rect(xx-2,yy-3,4,6,"#f0bc72");
   }
   rect(x-8,y-5,16,11,"#63372c");rect(x-5,y-8,10,17,"#63372c");
   rect(x-5,y-5,10,10,"#a75b3a");rect(x-4,y-6,8,3,"#edac63");rect(x+2,y,5,5,"#82402f");
  }
  if(v>=0&&v<.30){
   const age=v*LOSS_MS,q=v/.30;
   if(age<105){
    const r=Math.round(7+age*.10),col=age<45?"#ffe3a0":"#eeb36c";
    rect(a.x-3,a.y-r,6,2*r,col);rect(a.x-r,a.y-3,2*r,6,col);
    for(const side of [-1,1]){
     line(a.x,a.y,a.x+side*r,a.y-r*.65,"#edaa61");
     line(a.x,a.y,a.x+side*r,a.y+r*.65,"#edaa61");
    }
   }
   if(age<300){
    const rad=8+age*.12,ry=rad*.51;
    for(let j=0;j<24;j++){
     const angle=j*Math.PI/12;
     if((j+e.seed)%5===0)continue;
     const x=a.x+Math.cos(angle)*rad,y=a.y+Math.sin(angle)*ry;
     rect(x-2,y-1,4,2,age<125?"#e9ad68":"#bb744b");
    }
   }
   const cloud=q<.42?"#bd7952":q<.72?"#a95c3d":"#94503a";
   for(let j=0;j<12;j++){
    const angle=j*Math.PI/6+e.impact,rad=4+q*30;
    const rise=(j%3)*5*Math.sin(q*Math.PI);
    const x=a.x+Math.cos(angle)*rad,y=a.y+Math.sin(angle)*rad*.56-rise;
    const z=Math.max(1,Math.round(9*(1-q)));
    rect(x-z/2,y-z/2,z,z,cloud);
    if(z>5)rect(x-z/2+1,y-z/2,z-2,2,"#cf8c5a");
   }
   if(q<.34){
    const w=22+q*18,h=17+q*25;
    rect(a.x-w/2,a.y-h*.65,w,h*.65,"#b9774d");
    rect(a.x-w*.34,a.y-h,w*.68,h,"#b9774d");
    rect(a.x-w*.25,a.y-h,w*.48,4,"#d4925d");
   }
  }
  drawEjecta(a,e,v);
 }
}
// Cosmetic-only scheduler. Independent PRNG; never consume gameplay randomness.
function createIdleMotion(seed){
 let r=seed>>>0,board=null,next=Infinity,active=new Map(),previous=new Set();
 const rand=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296};
 function reset(){board=null;next=Infinity;active.clear();previous.clear()}
 function update(state,now,enabled){
  if(!enabled){reset();return active}
  if(board!==state){reset();board=state;next=now+220+rand()*350}
  for(const [id,a] of active)if(now>=a.start+a.duration)active.delete(id);
  if(now>=next&&state.pigs.length){
   // Small batches, individually staggered; no movement of logical coordinates.
   const cap=Math.max(1,Math.min(10,Math.ceil(state.pigs.length*.10)));
   const count=Math.min(state.pigs.length,cap,2+Math.floor(rand()*Math.max(1,cap-1)));
   let pool=state.pigs.filter(p=>!previous.has(p.id));if(pool.length<count)pool=state.pigs.slice();
   const chosen=new Set();let end=now;
   for(let j=0;j<count;j++){
    const pig=pool.splice(Math.floor(rand()*pool.length),1)[0];
    const start=now+j*35+Math.floor(rand()*60),duration=850+Math.floor(rand()*250);
    active.set(pig.id,{start,duration,kind:rand()<.8?"step":"wiggle"});chosen.add(pig.id);end=Math.max(end,start+duration);
   }
   previous=chosen;next=end+220+rand()*680;
  }
  return active;
 }
 return {update,reset};
}
function idlePose(action,now){
 const elapsed=now-action.start;if(elapsed<0||elapsed>=action.duration)return null;
 const t=elapsed/action.duration,envelope=Math.sin(Math.PI*t),pulse=Math.abs(Math.sin(t*Math.PI*3))*envelope;
 // Only shrink slightly within the original cell, with a fixed ground shadow.
 return {frame:action.kind==="step"?Math.floor(elapsed/170)%4:-1,sx:1-.035*pulse,sy:1-.09*pulse};
}
const idleMotion=createIdleMotion((Date.now()^0x5e71a9b3)>>>0);
function paint(now=performance.now()){if(!layout)return;applyShake(now);const t=fx?progress(fx,now):0;
 const idle=idleMotion.update(s,now,dialog.open&&s.phase==="play"&&!busy&&!fx&&!rescue&&!motions.size);
 const exits=[];let gateOpen=fx?.kind==="won"?winGate(t):0;
 for(const f of motions.values())if(f.kind==="exit"){const t=progress(f,now),exit=routeSample(f.route,Math.min(1,t/.93));gateOpen=Math.max(gateOpen,t>.93?Math.max(0,(1-t)/.07):exit.gate);if(t<.93)exits.push({f,exit})}
 // Clear the fixed viewport, then draw every layer and clip in the same displaced coordinate system.
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,canvas.width,canvas.height);
 if(shakeX||shakeY){ctx.fillStyle="#30232e";ctx.fillRect(0,0,canvas.width,canvas.height)}
 ctx.setTransform(canvas.width/W,0,0,canvas.height/layout.H,shakeX,shakeY);backdrop(now,gateOpen);ctx.save();ctx.beginPath();ctx.rect(26,100,204,layout.mid);ctx.clip();
 if(fx?.kind==="lost")lossUnder(fx,t);
 else if(result?.kind==="lost")lossUnder(result,1);
 for(const p of s.pigs){if(motions.has(p.id)||rescue?.p.id===p.id||fx?.kind==="shuffle")continue;const a=pos(p);let sx=1,sy=1,jitter=0;
 for(const f of motions.values()){const t=progress(f,now);if(f.kind==="collision"&&p.id===f.hit&&t>=.4&&t<=.78){const v=Math.sin((t-.4)/.38*Math.PI*2)*(1-(t-.4)/.38);sx=1+.09*v;sy=1-.06*v;jitter=v*2}}
 if((fx?.kind==="lost"&&lossHidden(fx,p.id,t))||(!fx&&result?.kind==="lost"&&result.victims.includes(p.id)))continue;
 if(fx?.kind==="lost"){
  const panic=panicPose(p,t);
  let flinch=0;
  // Every pig is already agitated; nearby pigs briefly recoil on top of that.

  for(const e of fx.events){const v=t-e.impact,b=impactPoint(e);
   if(v>=0&&v<.12&&Math.hypot(a.x-b.x,a.y-b.y)<layout.cell*2.1){
    const q=Math.sin(v/.12*Math.PI);flinch=Math.max(flinch,q);
   }
  }
  const size=pigSize();
  pigShadow(p,a.x,a.y,size);
  pigSprite(panic.p,panic.frame,a.x+panic.jitter,a.y-panic.hop,size,panic.sx+.06*flinch,panic.sy-.10*flinch);
  continue;
 }
 const pose=idle.has(p.id)?idlePose(idle.get(p.id),now):null;
 if(pose)pig(p,a.x,a.y,1,pose.frame,pose.sx,pose.sy);else pig(p,a.x+jitter,a.y,1,-1,sx,sy)}
 for(const fx of motions.values()){const t=progress(fx,now);const p=fx.p,a=pos(p),[dx,dy]=model.vectors[p.dir];let d=0,sx=1,sy=1,alpha=1,frame=Math.floor(t*12)%4;
 if(fx.kind==="exit"){/* The routed sprite is drawn after the arena clip. */}
 else{const dist=Math.max(3,(fx.steps-.90)*layout.cell);d=t<.42?dist*eased(t/.42):t<.57?dist-(t-.42)/.15*5:Math.max(0,(dist-5)*(1-eased((t-.57)/.43)));const v=t<.42?0:t<.57?Math.sin((t-.42)/.15*Math.PI):Math.sin((t-.57)/.43*Math.PI*4)*(1-(t-.57)/.43)*.45;const comp=1-.27*v,expand=1+.22*v;sx=dx?comp:expand;sy=dy?comp:expand;if(t>=.4&&t<.65){const bx=a.x+dx*(dist+layout.cell*model.footprint(p).w/2),by=a.y+dy*(dist+layout.cell*model.footprint(p).h/2);rect(bx-2,by-1,5,2,"#f5db83");rect(bx,by-4,2,7,"#f5db83")}}
 if(fx.kind!=="exit"){if(t<.42)drawRunningPig(p,a.x+dx*d,a.y+dy*d,now-fx.start,fx.duration*.42);else pig(p,a.x+dx*d,a.y+dy*d,1,frame,sx,sy,alpha)}}
 if(hintFx&&now>=hintFx.until){hintFx=null;notice="提示已结束，点击火星猪安全回栏。";info()}
 if(hintFx&&s.phase==="play"){
  const p=s.pigs.find(q=>q.id===hintFx.id);
  if(p&&!motions.has(p.id)){
   const a=pos(p),{w,h}=model.footprint(p),c=layout.cell,x=a.x-w*c/2,y=a.y-h*c/2,ww=w*c,hh=h*c;
   const color=Math.floor((hintFx.until-now)/170)%2?"#e3ff8b":"#8cda59",k=Math.max(3,Math.floor(c*.28));
   for(const xx of [x,x+ww-k])for(const yy of [y,y+hh-1])rect(xx,yy,k,1,color);
   for(const xx of [x,x+ww-1])for(const yy of [y,y+hh-k])rect(xx,yy,1,k,color);
  }
 }
 if(fx?.kind==="shuffle")drawShuffle(fx,t);
 if(fx?.kind==="lost")drawLoss(fx,t);
 ctx.restore();
 if(result?.kind==="won"){ctx.save();ctx.beginPath();ctx.rect(26,100,204,layout.mid);ctx.rect(113,80,30,20);ctx.clip();drawWin(fx?.kind==="won"?t:1);ctx.restore()}
 if(exits.length){ctx.save();ctx.beginPath();ctx.rect(26,100,204,layout.mid);ctx.rect(113,80,30,20);ctx.clip();for(const {f,exit} of exits)drawRunningPig({...f.p,dir:exit.dir},exit.x,exit.y,now-f.start,f.duration*.93);ctx.restore()}
 if(rescue){ctx.save();ctx.beginPath();ctx.rect(26,80,204,layout.mid+20);ctx.clip();drawRescue(rescue,now);ctx.restore()}
 if(result&&!fx)resultPanel()}
function info(){ $("mp-note").textContent=notice+(C.levels[s.level].test?" · 密度 "+C.levels[s.level].count+"头 / 不影响存档":" · 测试存栏 "+herd+" 头")+(storageError?"（存档不可用）":"")+" · "+BUILD+" · 长身图集20帧+跑步16帧"}
function button(key,label,x,y,w,h,onClick,disabled=false,pressed=false){
 let b=hitButtons.get(key);if(!b){b=document.createElement("button");b.type="button";hitButtons.set(key,b);hit.append(b)}
 b.setAttribute("aria-label",label);b.style.cssText="left:"+(x/W*100)+"%;top:"+(y/layout.H*100)+"%;width:"+(w/W*100)+"%;height:"+(h/layout.H*100)+"%";b.disabled=disabled;b.setAttribute("aria-pressed",String(pressed));b.onclick=onClick;
}
function controls(){if(!layout)return;const live=new Set();
 for(const p of s.pigs){const key="pig-"+p.id,a=pos(p),c=layout.cell,{w,h}=model.footprint(p);live.add(key);button(key,"火星猪 "+(p.id+1)+" 朝"+DIR[p.dir],a.x-c*w/2,a.y-c*h/2,c*w,c*h,()=>choose(p.id),motions.has(p.id)||s.phase!=="play"||!!fx||!!rescue)}
 ["hint","teleport","shuffle"].forEach((k,i)=>{live.add(k);button(k,["提示","传送","重排"][i]+" 剩余"+s.skills[k]+"次",109+i*45,layout.consoleY+28,41,44,()=>skill(k),busy||s.phase!=="play"||!s.skills[k],mode===k)});
 for(const [key,b] of hitButtons)if(!live.has(key)){b.remove();hitButtons.delete(key)}
 $("mp-back").disabled=busy;$("mp-retry").disabled=busy;$("mp-next").disabled=busy;$("mp-next").hidden=s.phase!=="won"||s.level>=C.normalLevels-1;$("mp-density").disabled=busy;$("mp-density").textContent=!C.levels[s.level].test?"密度测试":s.level+1<C.levels.length?"测试"+C.levels[s.level+1].count+"头":"退出测试";info()}
function schedule(){if(!raf)raf=requestAnimationFrame(tick)}
function tick(now){
 raf=0;let changed=false;
 for(const [id,f] of motions)if(progress(f,now)>=1){motions.delete(id);changed=true}
 if(rescue&&progress(rescue,now)>=1){const r=model.act(s,rescue.p.id,"teleport");rescue=null;notice=r?"飞行机器人已将火星猪安全带回栏。":"抓取取消，技能未消耗。";changed=true}
 if(fx&&progress(fx,now)>=1){if(fx.kind==="shuffle")notice="已重排，剩余猪群可解。";fx=null;changed=true}
 if(!motions.size&&!fx&&!rescue&&s.phase!=="play"&&!result)outcome();
 busy=motions.size>0||!!fx||!!rescue;
 if(!busy&&pendingResize){resize()}else{paint(now);if(changed||!busy)controls()}
 if(busy)schedule();
}
function outcome(){if(s.phase==="play"||result)return;const change=model.settle(s,herd);herd=change.herd;if(!C.levels[s.level].test)save();result={kind:s.phase,delta:change.delta,bonus:change.bonus,victims:s.phase==="lost"?selectLossVictims(s.pigs,change.lossCount):[]};result.events=s.phase==="lost"?lossEvents(result.victims):[];notice=s.phase==="won"?"发现 "+change.delta+" 头新生火星猪！"+(change.bonus?"（满生命奖励 "+change.bonus+" 头）":""):"陨石风暴，本局损失 "+result.victims.length+" 头火星猪，存栏扣减 "+Math.abs(change.delta)+" 头。";fx={kind:s.phase,victims:result.victims,events:result.events,start:performance.now(),duration:s.phase==="won"?WIN_MS:LOSS_MS}}
function choose(id){if(fx||rescue||motions.has(id)||s.phase!=="play")return;const p={...s.pigs.find(p=>p.id===id)};if(p.id===undefined)return;hintFx=null;
 if(mode==="teleport"){if(busy||!s.skills.teleport)return;mode="move";rescue={p,start:performance.now(),duration:RESCUE_MS};busy=true;notice="飞行机器人正在抓取火星猪…";paint();controls();schedule();return}
 const r=model.act(s,id,mode);if(!r)return;
 mode="move";
 notice=r.kind==="collision"?"碰撞！扣除一枚生命。":"正在回栏！";const route=r.kind==="exit"?exitRoute(p):null;
 // Commit the board move in click order, then animate each pig independently.
 motions.set(id,{kind:r.kind,p,steps:r.steps||0,hit:r.hit,route,start:performance.now(),duration:r.kind==="collision"?530:Math.max(650,Math.round(route.total*6+180))});
 busy=true;paint();controls();schedule();
}
function skill(k){if(busy||!s.skills[k]||s.phase!=="play")return;hintFx=null;
 if(k==="hint"){
  mode="move";const id=model.hint(s);
  if(id===null){notice="暂无安全回栏的火星猪，未消耗提示。";}else{hintFx={id,until:performance.now()+HINT_MS};notice="提示：绿色角框标记的火星猪可以安全回栏。"}
  paint();controls();return;
 }
 if(k==="shuffle"){
 const before=new Map(s.pigs.map(p=>[p.id,{...p}]));
 if(model.shuffle(s)){
  mode="move";notice="火星猪正在重新排列…";
  fx={kind:"shuffle",moves:s.pigs.map(p=>({from:before.get(p.id),to:{...p}})),start:performance.now(),duration:SHUFFLE_MS};
  busy=true;paint();controls();schedule();
 }
 return
}mode=mode===k?"move":k;notice=mode==="move"?"已取消技能。":"请选择一头猪使用"+"传送。";paint();controls()}
function start(level){if(busy)return;hintFx=null;s=model.create(level);mode="move";result=null;notice=C.levels[level].test?"深度阻挡测试：不规则布局，寻找安全出口。":"点击火星猪，沿头部朝向安全回栏。";resize()}
function density(){if(busy)return;hintFx=null;if(!C.levels[s.level].test){normalSnapshot={s,mode,result,notice,herd};herd=C.startHerd;start(C.normalLevels)}else if(s.level+1<C.levels.length){herd=C.startHerd;start(s.level+1)}else if(normalSnapshot){({s,mode,result,notice,herd}=normalSnapshot);normalSnapshot=null;resize()}}
function open(){if(dialog.open)return;if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");resize()}
function close(){if(busy)return;hintFx=null;idleMotion.reset();if(normalSnapshot){({s,mode,result,notice,herd}=normalSnapshot);normalSnapshot=null}if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open")}
$("mp-back").onclick=close;$("mp-retry").onclick=()=>start(s.level);$("mp-next").onclick=()=>{if(s.phase==="won"&&s.level+1<C.normalLevels)start(s.level+1)};$("mp-density").onclick=density;
dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault();else{hintFx=null;idleMotion.reset()}});window.addEventListener("resize",resize);
// One bounded idle timer; animation loop already drives the CRT while busy.
if(typeof window.setInterval==="function")window.setInterval(()=>{if(dialog.open&&!busy&&layout)paint()},170);
skin.onload=()=>{if(dialog.open)paint()};skin.onerror=()=>{notice="控制台素材未加载，请刷新。";info()};
if(atlas.addEventListener)atlas.addEventListener("load",()=>{if(dialog.open)paint()});
$("mp-open").onclick=open;
cv.addEventListener("pointerup",e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left-2)*windowBaseW()/(r.width-4),y=(e.clientY-r.top-2)*windowBaseH()/(r.height-4),h=objectAt(x,y);if(h&&h[0]==="B05_01")open()});
function windowBaseW(){return 240}function windowBaseH(){return 368}
})();
