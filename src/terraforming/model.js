function makeTerraforming(cfg){
 const colors=Object.keys(cfg.colors);
 function initial(){return {stacks:cfg.stacks.map(x=>x.slice()),reserve:Object.fromEntries(colors.map(k=>[k,cfg.robotsPerColor])),slots:Array(cfg.slots).fill(null),delivered:Object.fromEntries(colors.map(k=>[k,0]))}}
 function actions(s){const a=[];if(s.stacks.every(x=>!x.length))return a;
  if(s.slots.includes(null))for(const color of colors)if(s.reserve[color]>0)a.push({type:"dispatch",color});
  s.stacks.forEach((stack,index)=>{const color=stack[stack.length-1];if(color&&s.slots.some(r=>r&&r.color===color))a.push({type:"collect",index})});return a}
 function status(s){return s.stacks.every(x=>!x.length)?"won":actions(s).length?"playing":"lost"}
 function apply(s,a){if(!a||!actions(s).some(x=>x.type===a.type&&(x.type==="dispatch"?x.color===a.color:x.index===a.index)))return null;
  const n=JSON.parse(JSON.stringify(s));if(a.type==="dispatch"){n.reserve[a.color]--;n.slots[n.slots.indexOf(null)]={color:a.color,left:cfg.capacity}}
  else{const k=n.stacks[a.index].pop(),i=n.slots.findIndex(x=>x&&x.color===k);n.delivered[k]++;if(--n.slots[i].left===0)n.slots[i]=null}return n}
 const empty=()=>({version:1,claimed:false,region:null,ore:Object.fromEntries(colors.map(k=>[k,0]))});
 const reward=Object.fromEntries(colors.map(k=>[k,cfg.stacks.flat().filter(x=>x===k).length]));
 function read(storage){try{const s=JSON.parse(storage.getItem("mars-farmer:terraforming:"+cfg.id));if(s&&s.version===1&&s.claimed===true)return {version:1,claimed:true,region:cfg.id,ore:{...reward}}}catch{}return empty()}
 function claim(storage,s,previous){const latest=read(storage);if(latest.claimed||previous.claimed)return {save:latest.claimed?latest:previous,awarded:false,persisted:latest.claimed};if(status(s)!=="won")return {save:previous,awarded:false,persisted:false};const save={version:1,claimed:true,region:cfg.id,ore:{...reward}};let persisted=false;try{storage.setItem("mars-farmer:terraforming:"+cfg.id,JSON.stringify(save));persisted=read(storage).claimed}catch{}return {save,awarded:true,persisted}}
 return {initial,actions,status,apply,read,claim};
}
globalThis.makeTerraforming = makeTerraforming;
