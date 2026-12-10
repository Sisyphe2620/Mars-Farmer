/* Base-only tutorial and aligned console. Does not mutate farm save or game mechanics. */
window.createMarsSceneUI=function({stage,map,dock,hint,status,storage,key,clock=()=>Date.now()}){
 let step=0,expires=0;
 try{const n=Number(storage().getItem(key));if(n===1||n===2)step=n}catch(_){}
 function render(){hint.hidden=step===2;hint.textContent=step===0?"点击地面移动宇航员，路上走得更快":step===1?"点击建筑查看名称":""}
 function setStep(n){if(n<=step)return;step=n;try{storage().setItem(key,String(step))}catch(_){}render()}
 function show(text,ms=2600){status.textContent=text;status.hidden=!text;expires=clock()+ms}
 function tick(){if(!status.hidden&&clock()>=expires){status.hidden=true;status.textContent=""}}
 function road(){if(step===0)setStep(1)}
 function building(name){if(step===1)setStep(2);show(name)}
 function layout(){
  const m=map.getBoundingClientRect(),s=stage.getBoundingClientRect();if(!(m.width>0&&m.height>0))return;
  // CSS canvas width may shrink with viewport height. Align all controls to its measured border box.
  const width=m.width+"px";if(dock.style.getPropertyValue("--map-width")!==width)dock.style.setProperty("--map-width",width);
  stage.style.setProperty("--sky-left",(m.left-s.left+m.width*.34)+"px");
  stage.style.setProperty("--sky-top",(m.top-s.top+m.height*.025)+"px");
  stage.style.setProperty("--sky-width",(m.width*.63)+"px");
  stage.style.setProperty("--sky-font",Math.max(8,Math.min(12,m.width*.034))+"px");
 }
 render();status.hidden=true;layout();
 if(typeof ResizeObserver!=="undefined"){const observer=new ResizeObserver(layout);observer.observe(map);observer.observe(stage)}
 if(typeof window.addEventListener==="function")window.addEventListener("resize",layout);
 return {road,building,status:show,tick,layout,step:()=>step};
};
