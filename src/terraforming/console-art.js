/* F-series: reusable retro control-console skin; no raster screenshot in runtime. */
(function(){
const icons={
 shuffle:'M2 5H6L15 15H20V12L24 17L20 22V19H13L4 9H2ZM2 15H5L8 12L11 15L7 19H2ZM13 9L17 5H20V2L24 7L20 12V9H18L16 11Z',
 bomb:'M12 1L14 8L21 4L19 10L26 12L19 14L22 21L15 17L12 24L10 17L3 21L6 14L0 12L6 10L3 3L10 8Z M12 10H15V14H12Z',
 fly:'M8 8H18V17H8ZM10 10V13M16 10V13M8 9L1 5V9L7 12M8 13L2 11V14L8 16M18 9L25 5V9L19 12M18 13L24 11V14L18 16M11 17V21M15 17V21',
 speed:'M3 4L12 12L3 20ZM13 4L22 12L13 20Z'
};
function icon(k){const filled=k==="shuffle"||k==="speed";return '<svg class="tf-icon" viewBox="0 0 26 26" aria-hidden="true" shape-rendering="crispEdges"><path d="'+icons[k]+'" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>'}
const css=`
#tf-dialog{width:min(100vw,440px);height:min(100dvh,953px);max-height:100dvh;max-width:100vw;margin:auto;padding:5px;border:4px solid #806477;background:#493746;color:#f4dec1;box-shadow:inset 0 0 0 2px #d0a895;overflow:auto;font:600 12px system-ui;scrollbar-width:thin}
#tf-dialog[open]{display:flex;flex-direction:column;gap:4px}#tf-dialog .tf-row{margin:0;gap:4px}#tf-dialog button{font:600 11px system-ui;min-height:32px;color:#fff1cd;box-shadow:inset 0 2px #ffffff25,inset 0 -2px #1e172c80;border:2px solid #a88a97;background:#41303c;border-radius:3px}
#tf-dialog .tf-metal{border:3px solid #b48e8b;outline:1px solid #3b2639;background:#44313f;box-shadow:inset 0 0 0 2px #705360;padding:5px;position:relative}
#tf-dialog .tf-header{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:4px;min-height:38px;flex:none;background:#342936}#tf-dialog h2{font-size:12px;text-align:center;line-height:1.2}#tf-dialog .tf-titleplate,#tf-coins{padding:5px 4px;background:#201e27;border:2px solid #a48892;color:#f4dec1;white-space:nowrap;font-size:11px}
#tf-dialog .tf-stage{min-height:250px;flex:1 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:#a84932;border:3px solid #ad8d87;position:relative;padding:30px 14px 27px}
#tf-dialog .tf-stage::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='117' height='91' viewBox='0 0 117 91' shape-rendering='crispEdges'%3E%3Cpath fill='%238e3b2b' d='M8 16h8v2H8zM92 41h4v2h-4zM51 80h10v2H51zM24 55h3v2h-3z'/%3E%3Cpath fill='%23c36343' d='M42 8h5v2h-5zM77 72h7v2h-7zM11 86h4v2h-4z'/%3E%3C/svg%3E")}
#tf-dialog .tf-board{z-index:1;flex:none;width:min(100%,340px);margin:0;gap:0;padding:0;border:0;background:transparent}
#tf-dialog .tf-cell[data-ore]{border:0;background:transparent}#tf-dialog .tf-cell[data-ore] img{display:block;width:100%;height:100%;object-fit:contain}#tf-dialog .tf-cell[data-exposed=true]{outline:0}#tf-dialog .tf-cell[data-mode=true]{outline:1px solid #ffde74;outline-offset:-1px}
#tf-dialog .tf-stage #tf-speed{position:absolute;z-index:2;right:5px;top:5px;height:27px;min-height:27px;display:flex;align-items:center;gap:4px;justify-content:center;background:#123b2b;border-color:#73936b;color:#a0ed78;padding:1px 5px;box-shadow:inset 0 0 0 2px #294a37}
#tf-dialog #tf-speed .tf-icon{width:19px;height:19px}#tf-dialog #tf-speed::after{content:"";display:block;width:6px;height:6px;background:#427447;border:1px solid #9de071}#tf-dialog #tf-speed[aria-pressed=true]::after{background:#a6ff75}
#tf-dialog #tf-land{position:absolute;z-index:2;left:5px;bottom:3px;background:#382a2d;color:#ffdbb2;padding:2px 5px;font-size:10px}
#tf-dialog .tf-stage-decor{position:absolute;pointer-events:none;z-index:0;bottom:2px;right:8px;opacity:.9}#tf-dialog .tf-stage-decor img{display:block;width:50px;height:auto}
#tf-dialog .tf-slots{grid-template-columns:repeat(6,minmax(0,1fr));gap:3px;background:#302b30;padding:3px 2px}#tf-dialog .tf-slot{min-height:43px;border:2px solid #9a7a79;background:#453c44;color:#fff0d1;padding:1px;position:relative;box-shadow:inset 0 -4px #b76d3f;line-height:1}
#tf-dialog .tf-slot img{width:23px;height:23px}#tf-dialog .tf-slot[data-sig=empty]{color:#bda89f;box-shadow:inset 0 -4px #69535b;background:#392d37}#tf-dialog .tf-slot:last-child:is(button){background:#35283e;color:#ffbc60;font-size:17px;box-shadow:inset 0 0 0 2px #59425c}
#tf-dialog .tf-panel-label{color:#a5e492;font-size:10px;display:flex;align-items:center;justify-content:space-between;margin:0 0 3px;padding:0 2px}
#tf-dialog .tf-queues{gap:4px}#tf-dialog .tf-col{background:#292430;border:2px solid #997c8c;padding:3px;gap:3px;overflow:hidden;min-height:0}#tf-dialog .tf-col[data-select=true]{max-height:143px;overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain}
#tf-dialog .tf-team{display:flex;align-items:center;justify-content:center;min-height:30px;max-height:36px;padding:0 3px;overflow:hidden;flex:none;white-space:nowrap;border:2px solid #856f7b;background:var(--team,#453342);color:#fff6d9}
#tf-dialog .tf-team:disabled{opacity:1;filter:brightness(.82)}#tf-dialog .tf-team[data-select=true]{filter:none;border-color:#b5e97c;box-shadow:inset 0 0 0 1px #40634b}
#tf-dialog .tf-team .tf-team-content{display:flex;align-items:center;justify-content:center;gap:4px;width:100%;pointer-events:none}#tf-dialog .tf-team img{width:25px;height:25px}#tf-dialog .tf-tail-count{font-size:10px;color:#bfa99c;text-align:center;min-height:12px}
#tf-dialog .tf-actions{display:grid;grid-template-columns:1.18fr repeat(3,1fr);gap:4px;align-items:stretch;padding:5px 4px 11px;min-height:74px}
#tf-dialog .tf-actions::after{content:"";position:absolute;height:4px;bottom:3px;left:12%;right:12%;background:#b97943;border:1px solid #3d2938;box-shadow:0 1px #d1a18a}
#tf-dialog .tf-crt{display:flex;align-items:center;justify-content:center;background:#11261d;border:3px solid #73966a;box-shadow:inset 0 0 0 2px #243c2d;min-width:0;overflow:hidden}
#tf-dialog .tf-crt canvas{width:100%;height:auto;max-height:65px;aspect-ratio:96/64;border:0;margin:0;background:#11261d;image-rendering:pixelated}
#tf-dialog .tf-actions .tf-skill{align-self:center;min-height:51px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:1px;background:#193629;color:#a7ed7c;border:2px solid #779675;box-shadow:inset 0 0 0 2px #294739;font-size:10px;line-height:1.12;white-space:nowrap}
#tf-dialog .tf-skill .tf-icon{width:22px;height:22px;flex:none}#tf-dialog .tf-skill small{color:#f1d7a5;font-size:9px}#tf-dialog .tf-skill[aria-pressed=true]{border-color:#d3fa9c;background:#35513b}
#tf-dialog #tf-status{font-size:10px;min-height:14px;line-height:1.25;color:#f1d8b8;margin:0 2px}#tf-dialog .tf-footer button{min-height:25px;font-size:10px}#tf-dialog #tf-confirm{border:2px solid #97ac75;background:#25352c;padding:5px}
#tf-dialog .tf-fly{z-index:10}#tf-dialog .tf-robot-body{display:block;position:relative;animation:tf-roll .18s steps(2,end) infinite}#tf-dialog .tf-dust{position:absolute;bottom:1px;left:-5px;width:3px;height:3px;background:#d49a71;box-shadow:-5px 2px #c48261,3px -2px #e2ae86;animation:tf-dust .3s steps(3,end) infinite}#tf-dialog .tf-grab{position:absolute;right:0;top:0;width:5px;height:5px;background:#f1ce75;box-shadow:4px -4px #f1ce75,-4px -3px #f1ce75;animation:tf-flash .18s steps(2,end) infinite}
@keyframes tf-roll{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}@keyframes tf-dust{0%{opacity:1;transform:translateX(0)}100%{opacity:0;transform:translateX(-7px)}}@keyframes tf-flash{50%{opacity:.2}}
@media(min-height:800px){#tf-dialog .tf-stage{min-height:360px}#tf-dialog .tf-slot{min-height:52px}#tf-dialog .tf-team{min-height:36px}#tf-dialog .tf-actions{min-height:90px}}
@media(max-height:670px){#tf-dialog .tf-stage{min-height:205px;padding:26px 24px 20px}#tf-dialog .tf-board{width:min(100%,260px)}#tf-dialog .tf-team{min-height:25px}#tf-dialog .tf-team img{width:20px;height:20px}#tf-dialog .tf-slot{min-height:36px}#tf-dialog .tf-actions{min-height:65px}#tf-dialog .tf-actions .tf-skill{min-height:45px;height:48px}}

#tf-dialog .tf-col .tf-team{background:transparent;border:0;box-shadow:none;padding:0;overflow:visible;position:relative;min-height:30px;filter:none}
#tf-dialog .tf-col .tf-team .tf-team-content{height:100%;min-height:30px;border:2px solid #b69a9c;border-color:inherit;border:2px solid var(--team,#856f7b);background:var(--team,#453342);box-shadow:inset 0 2px #ffffff32,inset 0 -2px #291f3266;border-radius:3px;color:#fff6d9;position:relative}
#tf-dialog .tf-col .tf-team:disabled .tf-team-content{filter:brightness(.82)}
#tf-dialog .tf-col .tf-team[data-select=true] .tf-team-content{filter:none;border-color:#d9f6ab}
#tf-dialog .tf-col .tf-team[data-sig=empty]{border:1px solid #856f7b;background:#3b303b;color:#bfa99c}
@media(min-height:800px){#tf-dialog .tf-col .tf-team,#tf-dialog .tf-col .tf-team .tf-team-content{min-height:36px}}
@media(max-height:670px){#tf-dialog .tf-col .tf-team,#tf-dialog .tf-col .tf-team .tf-team-content{min-height:25px}}

@media(prefers-reduced-motion:reduce){#tf-dialog .tf-robot-body,#tf-dialog .tf-dust,#tf-dialog .tf-grab{animation:none}}
`;
function drawCRT(canvas,t){const ctx=canvas.getContext("2d");if(!ctx)return;const W=96,H=64;ctx.clearRect(0,0,W,H);ctx.fillStyle="#11261d";ctx.fillRect(0,0,W,H);ctx.fillStyle="#1c3828";for(let x=0;x<W;x+=8)ctx.fillRect(x,0,1,H);for(let y=0;y<H;y+=8)ctx.fillRect(0,y,W,1);const a=t*.0012,co=Math.cos(a),si=Math.sin(a);const p=([x,y,z])=>[Math.round(45+(x*co-z*si)*1.35),Math.round(27+y+(x*si+z*co)*.35)];function line(v,w){let [x,y]=p(v),[xx,yy]=p(w),dx=Math.abs(xx-x),dy=-Math.abs(yy-y),sx=x<xx?1:-1,sy=y<yy?1:-1,e=dx+dy;while(true){ctx.fillRect(x,y,1,1);if(x===xx&&y===yy)break;const d=2*e;if(d>=dy){e+=dy;x+=sx}if(d<=dx){e+=dx;y+=sy}}}function box(x,y,z,w,h,d){const v=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];for(const [i,j] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])line(v[i],v[j])}ctx.fillStyle="#8de66e";box(-13,-13,-9,20,19,18);box(7,0,-9,10,6,18);box(-12,6,-11,27,5,4);box(-12,6,7,27,5,4);box(-10,-10,-10,12,7,1);ctx.fillStyle="#4caa58";ctx.fillRect(7,51,32,3);ctx.fillRect(7,57,19,2);for(let i=0;i<5;i++){const h=4+Math.round((Math.sin(t/400+i)+1)*4);ctx.fillRect(65+i*5,59-h,3,h)}}
globalThis.MarsTerraformingConsole={css,icon,drawCRT};
})();