const fs=require("node:fs"),path=require("node:path");
function testRaster(src){
const assert=(v,msg)=>{if(!v)throw Error(msg)};let checks=0;const a=(v,msg)=>{assert(v,msg);checks++};const sizes=[[320,568],[375,667],[390,844],[440,950]];
for(const [width,height] of sizes){
 const q=[],mut=[],calls=[],styles=[];const root={left:0,top:0,width,height};let y=0;
 const mkStyle=()=>({setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}});
 const selectors=['.tf-header','.tf-stage','.tf-slots-panel','.tf-queue-panel','.tf-actions','.tf-machine-strip'];
 const heights=[.1655*width,Math.max(220,Math.min(height-1.1538*width-64,.8028*width)),.1819*width,Math.max(148,.4425*width),.2758*width,.088*width];
 const els=Object.fromEntries(selectors.map((k,i)=>{const top=y;y+=heights[i];const rect={left:0,top,width,height:heights[i],bottom:y};return [k,{style:mkStyle(),clientWidth:width,clientHeight:heights[i],getBoundingClientRect:()=>rect,append(){throw Error("nested canvas")}}]}));
 const slots={dataset:{count:"5"}},board={dataset:{size:"21x15"},style:mkStyle()};els["#tf-slots"]=slots;els["#tf-board"]=board;
 const dialog={dataset:{},open:true,scrollLeft:0,scrollTop:0,children:[],querySelector:k=>els[k],getBoundingClientRect:()=>root,append(e){this.children.push(e)}};
 const canvas={style:mkStyle(),setAttribute(){},getContext(type,options){a(type==="2d"&&options.alpha===true,"transparent context");return {clearRect(...args){calls.push(["clear",...args])},drawImage(_, ...args){calls.push(["paint",...args])}}}};
 const document={baseURI:"https://example.test/",getElementById:()=>dialog,createElement:k=>k==="canvas"?canvas:{textContent:""},head:{append:e=>styles.push(e.textContent)}};
 class Image{constructor(){this.naturalWidth=852;this.naturalHeight=1667;this.complete=true}}
 class ResizeObserver{observe(){}}
 class MutationObserver{constructor(fn){mut.push(fn)}observe(){}}
 class URL{constructor(p,b){this.href=b+p}}
 const globalThis={ResizeObserver,MutationObserver,devicePixelRatio:2};
 const requestAnimationFrame=fn=>q.push(fn);new Function("document","Image","ResizeObserver","MutationObserver","globalThis","requestAnimationFrame","URL",src)(document,Image,ResizeObserver,MutationObserver,globalThis,requestAnimationFrame,URL);
 q.shift()();a(dialog.children.length===1,"single direct-child overlay");a(styles[0].includes("background:transparent!important;border:0!important"),"override inherited opaque canvas and border");a(styles[0].includes("pointer-events:none"),"overlay cannot block taps");a(canvas.height===Math.round(y*2),"full chassis height");a(canvas.width===width*2,"full chassis width");
 const main=calls.filter(c=>c[0]==="paint");let prev=0;for(const c of main){const [_,sx,sy,sw,sh,dx,dy,dw,dh]=c;a(dy===prev&&dx===0&&dw===canvas.width,"contiguous full-width shared rows");prev=dy+dh}a(prev===canvas.height,"no missing row");
 a(parseInt(board.style["--tf-board-w"])>0,"board sized");
 calls.length=0;slots.dataset.count="6";mut[0]();q.shift()();const six=calls.filter(c=>c[0]==="paint"&&c[7]<width*2);a(six.length===6,"six ordinary slot crops");let edge=six[0][5];for(const c of six){a(c[5]===edge,"adjacent slot crops");edge=c[5]+c[7]}
 a(dialog.children.length===1,"expansion no extra overlay");
 }
 return {checks,sizes:sizes.length}
}

console.log(testRaster(fs.readFileSync(path.join(__dirname,"../src/terraforming/console-raster-v106.js"),"utf8")));
