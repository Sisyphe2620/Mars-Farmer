/* V0.15.0 farm operation adapter; Sophie uses a reusable base terminal. */
window.createMarsFarmUI=function farmUI(A,C,M){
 const {cv,c,plots,player,draw,pixelRect,movingShadow,W,H,roadNav,seedIcon}=A,$=id=>document.getElementById(id);
 const panel=$("farm-panel"),hint=$("farm-hint"),notice=$("farm-notice"),seed=$("farm-seed"),open=$("farm-open"),batchBtn=$("farm-batch"),confirm=$("farm-confirm"),cancel=$("farm-cancel"),toggle=$("farm-guide"),stats=$("farm-stock");
 const saveKey=typeof location!=="undefined"&&new URLSearchParams(location.search).get("farmTutorial")==="1"?C.saveKey+"-tutorial-v143":C.saveKey;
 let saved=null,storageOK=true;try{saved=localStorage.getItem(saveKey)}catch(_){storageOK=false}let s=M.restore(saved);
 let batch=false,drag=null,selected=[],queue=[],active=null,review=false,message="",lastUI=0,now=Date.now();
 let lastWork=now,lastSaved=now,held=false,replaying=false;
 const readyEl=$("farm-ready"),cards=$("farm-seed-cards"),quick=$("farm-quick"),quickGrid=$("farm-quick-grid"),seedToggle=$("farm-seeds"),seedPop=$("farm-seed-pop"),inventory=$("farm-inventory");
 const sophieRoot=$("sophie-terminal");
 const terminal=window.createMarsTerminal({hint,screen:$("sophie-screen"),toggle,root:sophieRoot});window.MarsBaseTerminal=terminal;let popup="";
 const cells=plots.flatMap((p,k)=>[0,1,2,3].map(i=>({id:k*4+i,p,x:p.x+11+(i%2)*18,y:p.y+12+Math.floor(i/2)*10,left:p.x+2+(i%2)*18,top:p.y+2+Math.floor(i/2)*11,w:18,h:11})));
 const agri=window.createMarsAgri(s,C,M,roadNav,cells,service,id=>active?.id===id||queue.some(j=>j.id===id),now);
 const botBtn=$("farm-robot"),botPanel=$("farm-robot-panel"),botActivate=$("farm-robot-activate"),botSwitch=$("farm-robot-switch"),botStatus=$("farm-robot-status"),botConfirm=$("farm-robot-confirm"),botAll=$("farm-robot-all"),botCount=$("farm-robot-count");
 let robotExpanded=false,robotFinished=false,robot2Finished=false;
 const botUpgrade=$("farm-robot-upgrade"),botPlan=$("farm-robot-plan");
 // A new module can request attention independently of the old farm guide preference.
 function robotTeaching(){return ["open","activate","assign","practice"].includes(s.robotGuide)}
 function levelTeaching(){return ["upgrade","plan","practice"].includes(s.robot2Guide)}
 function setLevelStep(step){if(s.robot2Guide===step)return;s.robot2Guide=step;robotExpanded=true;robot2Finished=step==="done";robotFinished=false;save()}
 function syncLevelGuide(busy){if(s.robotGuide!=="done"||busy||batch)return;if(agri.canUpgrade()&&!s.robot2Guide)setLevelStep("upgrade");if(agri.r.level===2&&s.robot2Guide==="practice"&&agri.r.sown>(s.robot2Start||0))setLevelStep("done")}
 function levelHint(){switch(s.robot2Guide){case "upgrade":return "机器人已熟练完成灌溉，可以免费升级 Lv.2。打开机器人面板，点击升级。";case "plan":return "进入农业机器人的作业范围，选择农田或全部已管理农田，再应用种植品种，点击开始自动作业。";case "practice":return !agri.r.enabled?"自动作业已暂停，打开机器人面板恢复。":!agri.hasPlan()?"请在机器人面板为负责的农田指定作物。":agri.r.task?"观察机器人在田边自动播种和浇水。":"机器人需要已开垦的空地和足够种子。收获成熟作物，或开垦空地；机器人会按规划播种。";case "done":return "第一次自动播种完成！机器人会继续浇水。成熟后仍需你亲自收获，收获后的空地会按规划再次播种。";default:return ""}}
 function setRobotStep(step){if(s.robotGuide===step)return;s.robotGuide=step;robotExpanded=true;robotFinished=step==="done";save()}
 function syncRobotGuide(busy){
  if(!agri.ready())return;
  if(!["open","activate","assign","practice","done"].includes(s.robotGuide)){
   if(agri.r.unlocked&&agri.r.count>0){s.robotGuide="done";save()}
   else if(!busy&&!batch)setRobotStep(agri.r.unlocked?"assign":"open");
  }else if(s.robotGuide!=="done"&&!agri.r.unlocked&&["assign","practice"].includes(s.robotGuide))setRobotStep("open");
  if(s.robotGuide==="practice"&&agri.r.count>(s.robotGuideStart||0))setRobotStep("done");
 }
 // Existing unfinished tutorials reopen on reload, even if the farm guide was collapsed.
 if(robotTeaching()||levelTeaching())robotExpanded=true;
 function robotHint(){
  switch(s.robotGuide){
   case "open":return "收获里程碑和批量作业已完成。工作站有一台农业机器人可以启用。点击下方高亮的「机器人」。";
   case "activate":return popup==="robot"?"这台机器人可以替你浇水。点击「激活机器人」，我们来设置它负责的区域。":"点击「机器人」，打开控制面板并激活它。";
   case "assign":return popup==="robot"?"进入农业机器人，打开作业范围。推荐全自动管理；也可以在地图上自定义范围，然后点击开始浇水。":"打开机器人面板，选择负责的农田并点击「开始浇水」。";
   case "practice":
    if(!agri.r.mask)return "还没有分配农田。打开机器人面板，至少选择一块农田。";
    if(!agri.r.enabled)return "自动浇水已暂停。打开机器人面板，点击「开启自动浇水」。";
    if(agri.r.task||cells.some(q=>(agri.r.mask&(1<<Math.floor(q.id/4)))&&s.tiles[q.id].phase==="dry"))return "机器人会沿道路前往缺水的农田。观察它完成第一次自动浇水吧。";
    return "机器人会在田边等待30秒，随后返回工作站。请在它负责的农田播下一颗种子；若农田已有作物，成熟后先收获。播种后不用手动浇水，交给机器人吧。";
   case "done":return "第一次自动浇水完成！以后只要在负责的农田播种，它就会自动灌溉。离开基地也能继续作业，你仍可以亲自照料农田。";
   default:return "";
  }
 }
 const botPlots=plots.map((p,k)=>{const b=document.createElement("button");b.type="button";b.textContent=["左上","右上","左下","右下"][k]+"农田";$("farm-robot-plots").append(b);b.onclick=()=>{agri.assign(k,Date.now());save();refresh(true)};return b});
 const planRows=plots.map((p,k)=>{const row=document.createElement("label"),name=document.createElement("span"),sel=document.createElement("select"),status=document.createElement("small");row.className="farm-robot-plan-row";name.textContent=["左上","右上","左下","右下"][k]+"农田";sel.setAttribute("aria-label",name.textContent+"种植品种");for(const [i,label] of [[-1,"只浇水"],...C.names.map((n,i)=>[i,n])]){const opt=document.createElement("option");opt.value=String(i);opt.textContent=label;sel.append(opt)}sel.onchange=()=>{agri.setPlan(k,Number(sel.value),Date.now());save();refresh(true)};row.append(name,sel,status);$("farm-robot-plan-rows").append(row);return {sel,status}});

 // Robot dispatch console. Existing tutorial elements and footer remain available as fallbacks.
 let robotView="overview",robotTab="tasks",robotModern=null,scopeSelection=new Set(),scopeDrag=null;
 if(botPanel.querySelector&&document.head&&agri.covered){
  const style=document.createElement("style");style.textContent=`
#farm-robot-panel.robot-modern{background:#393238!important;border:3px ridge #77716a!important;max-height:min(52dvh,380px)!important}
#farm-robot-panel.robot-modern .farm-robot-body{padding:3px;min-height:0}
#farm-robot-panel.robot-modern .farm-robot-body>div:not(.robot-console),#farm-robot-panel.robot-modern .farm-robot-body>section,#farm-robot-panel.robot-modern .farm-robot-body>button{display:none!important}
#farm-robot-panel.robot-overview .farm-robot-footer,#farm-robot-panel.robot-modern:not(.robot-upgrade-tab) #farm-robot-upgrade{display:none!important}
#farm-robot-panel .robot-console{font-size:12px;color:#e4d7bb}
#farm-robot-panel .robot-console button{min-height:36px;white-space:normal;touch-action:manipulation}
#farm-robot-panel .robot-console button[aria-pressed=true]{background:#344b35;color:#c7f69a;border-color:#71865d}
#farm-robot-panel .rc-overview{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:6px}
#farm-robot-panel .rc-screen{background:#101c17;border:4px ridge #69665b;box-shadow:inset 0 0 14px #070e0a;padding:4px;min-width:0;color:#a7de83}
#farm-robot-panel .rc-screen canvas{display:block;width:100%;height:auto;aspect-ratio:1;image-rendering:pixelated;background:#101c17}
#farm-robot-panel .rc-screen small{font-size:10px;display:block;overflow-wrap:anywhere}
#farm-robot-panel .rc-list{display:grid;gap:4px;align-content:start}
#farm-robot-panel .rc-list button{text-align:left;position:relative;padding:5px 16px 5px 5px;min-height:44px;background:#50454a;border:2px outset #746963}
#farm-robot-panel .rc-list button:disabled{opacity:.58}
#farm-robot-panel .rc-list small{display:block;font-size:10px;line-height:1.25}
#farm-robot-panel .rc-lamp{display:inline-block;width:7px;height:7px;border:1px solid #131b17;border-radius:50%;background:#54534d;box-shadow:inset 0 0 2px #151515;flex:none}
#farm-robot-panel .rc-list .rc-lamp{position:absolute;right:5px;top:8px}
#farm-robot-panel .rc-lamp[data-state=work]{background:#a4f578;box-shadow:0 0 5px #83e467}
#farm-robot-panel .rc-lamp[data-state=warn]{background:#f2ad60;box-shadow:0 0 5px #e89c49}
#farm-robot-panel .rc-lamp[data-state=return]{background:#85b6dc}
#farm-robot-panel .rc-tabs,#farm-robot-panel .rc-actions{display:flex;gap:4px;margin:5px 0;flex-wrap:wrap}
#farm-robot-panel .rc-tabs button,#farm-robot-panel .rc-actions button{flex:1 1 auto}
#farm-robot-panel .rc-line{display:flex;gap:5px;align-items:center;padding:5px 0;border-bottom:1px solid #6b5b50}
#farm-robot-panel .rc-line>span:nth-child(2){flex:1}
#farm-robot-panel .rc-line small{display:block;color:#b6aa98}
#farm-robot-panel .rc-summary{display:flex;gap:4px;text-align:center;margin:5px 0}
#farm-robot-panel .rc-summary>span{flex:1;background:#282d29;border:1px solid #73665a;padding:4px 2px;font-size:10px}
#farm-robot-panel .rc-summary b{display:block;font-size:17px;color:#b6ed91}
#farm-robot-panel .rc-summary .rc-missing{color:#f2ad60}
#farm-robot-panel .rc-map{position:relative;background:#603f36;border:2px inset #827165;touch-action:none;overflow:hidden;min-height:75px}
#farm-robot-panel .rc-map button{position:absolute;min-height:0!important;padding:0!important;font-size:10px;border:1px solid #a8d67b;background:#426449;color:#f3ead2;touch-action:none}
#farm-robot-panel .rc-map button[data-cover=missing]{background:#a46639;border-color:#efb471}
#farm-robot-panel .rc-map button[data-cover=excluded]{background:#595050;border-color:#978984}
#farm-robot-panel .rc-map button[aria-pressed=true]{outline:2px solid #fff1bd;outline-offset:-2px;z-index:1}
#farm-robot-panel .rc-map button:disabled{display:none}
#farm-robot-panel .rc-mapbox{position:relative}
#farm-robot-panel .rc-detail-head{display:flex;align-items:center;gap:5px}
#farm-robot-panel .rc-detail-head strong{flex:1}
#farm-robot-panel .rc-note{color:#bfb19c;font-size:11px;line-height:1.4;margin:3px 0}
#farm-robot-panel .rc-plan{width:100%;min-height:34px;color:#e9d8b9;background:#312d2e}
#farm-robot-panel .robot-console [hidden]{display:none!important}
#farm-robot.rc-unmanaged{position:relative;box-shadow:inset 0 0 0 1px #f2ad60!important}#farm-robot.rc-unmanaged::after{content:'';position:absolute;top:3px;right:4px;width:7px;height:7px;background:#f2ad60;border-radius:50%;box-shadow:0 0 4px #f2ad60}
@media(max-height:480px){#farm-robot-panel.robot-modern{max-height:47dvh!important}}
`;document.head.append(style);
  robotModern=document.createElement("div");robotModern.className="robot-console";
  robotModern.innerHTML=`
<div class="rc-overview"><div class="rc-screen"><small>ROBOT / TELEMETRY</small><canvas width="160" height="160" aria-label="农业机器人三维线框诊断"></canvas><small data-rc="telemetry"></small></div><div class="rc-list"><button data-rc="agri"><i class="rc-lamp" data-rc="lamp"></i><strong>农业机器人</strong><small data-rc="listStatus"></small></button><button disabled><i class="rc-lamp"></i><strong>采矿机器人</strong><small>尚未解锁</small></button><button disabled><i class="rc-lamp"></i><strong>建筑机器人</strong><small>尚未解锁</small></button><button disabled><i class="rc-lamp"></i><strong>运输机器人</strong><small>尚未解锁</small></button></div></div>
<div data-rc="detail" hidden><div class="rc-detail-head"><button data-rc="back">‹ 总览</button><strong data-rc="detailTitle"></strong><i class="rc-lamp" data-rc="detailLamp"></i></div><div class="rc-note" data-rc="detailStatus"></div>
<div class="rc-tabs"><button data-tab="tasks">工作任务</button><button data-tab="scope">作业范围</button><button data-tab="upgrade">机器人升级</button></div>
<div data-page="tasks"><button data-rc="activate">激活农业机器人</button><div class="rc-line"><i class="rc-lamp" data-rc="waterLamp"></i><span>自动浇水<small>寻找缺水作物</small></span><button data-rc="water"></button></div><div class="rc-line"><i class="rc-lamp" data-rc="plantLamp"></i><span>自动播种<small>遵循区域种植计划</small></span><button data-rc="plant"></button></div><div class="rc-line"><i class="rc-lamp"></i><span>自动收获<small>成熟作物运输入库</small></span><button disabled>Lv.3 锁定</button></div></div>
<div data-page="scope" hidden><div class="rc-summary"><span>已开垦<b data-rc="total">0</b></span><span>已管理<b data-rc="managed">0</b></span><span>未分配<b class="rc-missing" data-rc="missing">0</b></span><span>主动排除<b data-rc="excluded">0</b></span></div><div class="rc-actions"><button data-rc="all">全自动管理</button><button data-rc="custom">自定义范围</button></div><div data-rc="missingRow" class="rc-actions"><button data-rc="findMissing">定位未管理</button><button data-rc="includeMissing">一键纳入</button></div><div class="rc-note">农田地图 · 点击或拖动框选；绿=已管理，橙=未分配，灰=主动排除。</div><div class="rc-map" data-rc="map"></div><div class="rc-actions"><button data-rc="selectAll">全选已开垦</button><button data-rc="clear">清除选区</button></div><div class="rc-actions"><button data-rc="include">纳入选区</button><button data-rc="exclude">排除选区</button></div><div data-rc="plan"><div class="rc-note" data-rc="selectionLabel"></div><select class="rc-plan" data-rc="crop" aria-label="种植品种"></select><div class="rc-actions"><button data-rc="applyCrop">应用到选区</button><button data-rc="allCrop">应用到已管理农田</button></div></div></div>
<div data-page="upgrade" hidden><div class="rc-line"><i class="rc-lamp" data-state="work"></i><span>Lv.1 · 自动浇水</span></div><div class="rc-line"><i class="rc-lamp" data-rc="level2Lamp"></i><span>Lv.2 · 自动播种<small data-rc="upgradeProgress"></small></span></div><div class="rc-line"><i class="rc-lamp"></i><span>Lv.3 · 自动收获</span><small>未解锁</small></div><div class="rc-line"><i class="rc-lamp"></i><span>Lv.4 · 全自动经营</span><small>未解锁</small></div></div></div>`;
  botPanel.querySelector(".farm-robot-body").append(robotModern);
  const el=k=>robotModern.querySelector('[data-rc="'+k+'"]');
  const prepared=()=>cells.filter(q=>s.tiles[q.id]?.phase!=="raw");
  const mode=()=>agri.r.scope||(agri.r.mask===15?"all":"custom");
  const missing=()=>prepared().filter(q=>!agri.covered(q.id)&&!agri.r.excluded?.includes(q.id));
  const action=fn=>{fn();save();refresh(true)};
  const setTab=t=>{robotTab=t;refresh(true)};
  el("agri").onclick=()=>{robotView="detail";robotTab=s.robotGuide==="assign"||s.robot2Guide==="plan"?"scope":s.robot2Guide==="upgrade"?"upgrade":"tasks";refresh(true)};
  el("back").onclick=()=>{robotView="overview";refresh(true)};
  for(const b of robotModern.querySelectorAll("[data-tab]"))b.onclick=()=>setTab(b.dataset.tab);
  el("activate").onclick=()=>{botActivate.onclick();if(agri.r.unlocked){agri.setScope("all",Date.now());robotTab="scope";save();refresh(true)}};
  el("water").onclick=()=>action(()=>agri.setCapability("water",!agri.r.waterOn,Date.now()));
  el("plant").onclick=()=>action(()=>agri.setCapability("plant",!agri.r.plantOn,Date.now()));
  el("all").onclick=()=>action(()=>agri.setScope("all",Date.now()));
  el("custom").onclick=()=>action(()=>agri.setScope("custom",Date.now()));
  el("findMissing").onclick=()=>{scopeSelection=new Set(missing().map(q=>q.id));refresh(true)};
  el("includeMissing").onclick=()=>action(()=>{if(!agri.r.scope)agri.setScope("custom",Date.now());agri.includeMissing(Date.now())});
  el("selectAll").onclick=()=>{scopeSelection=new Set(prepared().map(q=>q.id));refresh(true)};
  el("clear").onclick=()=>{scopeSelection.clear();refresh(true)};
  el("include").onclick=()=>action(()=>agri.setCoverage([...scopeSelection],true,Date.now()));
  el("exclude").onclick=()=>action(()=>agri.setCoverage([...scopeSelection],false,Date.now()));
  for(const [i,label] of [[-1,"只浇水（不自动播种）"],...C.names.map((n,i)=>[i,n])]){const o=document.createElement("option");o.value=String(i);o.textContent=label;el("crop").append(o)}
  const apply=ids=>action(()=>agri.setCellPlan(ids,Number(el("crop").value),Date.now()));
  el("applyCrop").onclick=()=>apply([...scopeSelection].filter(id=>agri.covered(id)));
  el("allCrop").onclick=()=>apply(prepared().filter(q=>agri.covered(q.id)).map(q=>q.id));
  const map=el("map"),x0=Math.min(...cells.map(q=>q.left)),y0=Math.min(...cells.map(q=>q.top)),mw=Math.max(...cells.map(q=>q.left+q.w))-x0,mh=Math.max(...cells.map(q=>q.top+q.h))-y0;
  map.style.aspectRatio=mw+"/"+mh;
  const mapButtons=cells.map(q=>{const b=document.createElement("button");b.type="button";b.style.left=(q.left-x0)/mw*100+"%";b.style.top=(q.top-y0)/mh*100+"%";b.style.width=q.w/mw*100+"%";b.style.height=q.h/mh*100+"%";b.setAttribute("aria-label","农田 "+(q.id+1));map.append(b);b.onclick=e=>{if(e.detail===0){if(scopeSelection.has(q.id))scopeSelection.delete(q.id);else scopeSelection.add(q.id);refresh(true)}};return {q,b}});
  function mapPoint(e){const r=map.getBoundingClientRect();return {x:x0+(e.clientX-r.left)/r.width*mw,y:y0+(e.clientY-r.top)/r.height*mh}}
  map.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const p=mapPoint(e);scopeDrag={id:e.pointerId,p,base:new Set(scopeSelection)};map.setPointerCapture(e.pointerId)};
  map.onpointermove=e=>{if(!scopeDrag||scopeDrag.id!==e.pointerId)return;const p=mapPoint(e),a=scopeDrag.p;if(Math.hypot(p.x-a.x,p.y-a.y)<3)return;scopeDrag.moved=true;scopeSelection=new Set(scopeDrag.base);for(const q of prepared())if(q.left<=Math.max(a.x,p.x)&&q.left+q.w>=Math.min(a.x,p.x)&&q.top<=Math.max(a.y,p.y)&&q.top+q.h>=Math.min(a.y,p.y))scopeSelection.add(q.id);refresh(true)};
  map.onpointerup=e=>{if(!scopeDrag||scopeDrag.id!==e.pointerId)return;if(!scopeDrag.moved){const p=mapPoint(e),q=prepared().find(q=>p.x>=q.left&&p.x<q.left+q.w&&p.y>=q.top&&p.y<q.top+q.h);if(q){if(scopeSelection.has(q.id))scopeSelection.delete(q.id);else scopeSelection.add(q.id)}}scopeDrag=null;refresh(true)};
  map.onpointercancel=()=>{scopeDrag=null};
  const cv=robotModern.querySelector("canvas"),ctx=cv.getContext("2d");
  const wireParts=[[0,-12,0,32,26,26],[-13,11,0,8,20,31],[13,11,0,8,20,31],[0,-25,0,22,9,20],[0,-32,0,4,8,4],[0,-7,20,12,7,14]];
  function wire(t){if(!ctx)return;const ang=t*.00065,cs=Math.cos(ang),sn=Math.sin(ang),project=([x,y,z])=>{const xx=x*cs-z*sn,zz=x*sn+z*cs;return [80+xx*1.55,78+(y*.93+zz*.32)*1.55]};
   ctx.fillStyle="#101c17";ctx.fillRect(0,0,160,160);ctx.strokeStyle="#223a2b";ctx.lineWidth=1;for(let k=0;k<160;k+=16){ctx.beginPath();ctx.moveTo(k,0);ctx.lineTo(k,160);ctx.moveTo(0,k);ctx.lineTo(160,k);ctx.stroke()}
   ctx.strokeStyle=agri.r.inside?"#608b54":"#9be878";for(const [x,y,z,w,h,d] of wireParts){const pts=Array.from({length:8},(_,i)=>project([x+(i&1?w/2:-w/2),y+(i&2?h/2:-h/2),z+(i&4?d/2:-d/2)]));for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit)){ctx.beginPath();ctx.moveTo(...pts[i]);ctx.lineTo(...pts[i|bit]);ctx.stroke()}}
   const label=["CORE","DRIVE","SENSOR","IRRIGATION"][Math.floor(t/2400)%4];if(t%2400<1750){const p=project([0,-12,12]);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(110,35);ctx.lineTo(153,35);ctx.stroke();ctx.font="8px monospace";ctx.fillStyle="#b6ed91";ctx.fillText(label,106,30)}
   ctx.fillStyle="#7cc66b22";ctx.fillRect(0,(t/19)%160,160,3);ctx.fillStyle="#a0d58b";ctx.font="8px monospace";ctx.fillText("AGR-01 / SYS",5,12);ctx.fillText(agri.r.inside?"STANDBY":"LINK ACTIVE",5,150)
  }
  let drawing=false;function animate(t){if(popup!=="robot"||robotView!=="overview"){drawing=false;return}wire(t);requestAnimationFrame(animate)}
  robotModern.render=()=>{
   const r=agri.r,p=prepared(),un=missing(),ex=p.filter(q=>r.excluded?.includes(q.id)&&!agri.covered(q.id)),managed=p.filter(q=>agri.covered(q.id));
   const status=!r.unlocked?"等待激活":!r.enabled?"已暂停":r.task?r.task.op==="plant"?"自动播种":"自动浇水":r.returning?"返回工作站":r.inside?"工作站休眠":"田边待命";
   const light=!r.unlocked||!r.enabled||r.inside?"off":r.task?"work":r.returning?"return":"off";
   botPanel.classList.add("robot-modern");botPanel.classList.toggle("robot-overview",robotView==="overview");botPanel.classList.toggle("robot-upgrade-tab",robotView==="detail"&&robotTab==="upgrade");
   botBtn.classList.toggle("rc-unmanaged",r.unlocked&&un.length>0);botBtn.setAttribute("aria-label",r.unlocked&&un.length?"机器人，"+un.length+" 格新农田未分配":"机器人");
   $("farm-robot-title").textContent=robotView==="overview"?"机器人调度中心":"农业机器人 · Lv."+r.level;
   robotModern.querySelector(".rc-overview").hidden=robotView!=="overview";el("detail").hidden=robotView!=="detail";
   el("lamp").dataset.state=light;el("detailLamp").dataset.state=light;el("listStatus").textContent="Lv."+r.level+" · "+status+(r.unlocked?" / "+managed.length+" 格":"");
   el("telemetry").textContent=status+" · "+managed.length+"/"+p.length+" 格";
   el("detailTitle").textContent="AGR-01 · Lv."+r.level;el("detailStatus").textContent=status+(un.length?" · "+un.length+" 格未分配":"");
   for(const b of robotModern.querySelectorAll("[data-tab]"))b.setAttribute("aria-pressed",String(b.dataset.tab===robotTab));
   for(const e of robotModern.querySelectorAll("[data-page]"))e.hidden=e.dataset.page!==robotTab;
   el("activate").hidden=r.unlocked;el("water").disabled=!r.unlocked;el("plant").disabled=!r.unlocked||r.level<2;el("water").textContent=r.waterOn?"开启":"关闭";el("plant").textContent=r.level<2?"Lv.2 锁定":r.plantOn?"开启":"关闭";
   for(const [k,on] of [["water",r.waterOn&&r.unlocked],["plant",r.plantOn&&r.unlocked&&r.level===2]]){el(k).setAttribute("aria-pressed",String(on));el(k+"Lamp").dataset.state=on?"work":"off"}
   el("total").textContent=p.length;el("managed").textContent=managed.length;el("missing").textContent=un.length;el("excluded").textContent=ex.length;
   el("missingRow").hidden=!r.unlocked||!un.length;for(const k of ["all","custom"]) {el(k).disabled=!r.unlocked;el(k).setAttribute("aria-pressed",String(mode()===k))}
   for(const {q,b} of mapButtons){b.disabled=s.tiles[q.id]?.phase==="raw";b.dataset.cover=agri.covered(q.id)?"managed":r.excluded?.includes(q.id)?"excluded":"missing";b.setAttribute("aria-pressed",String(scopeSelection.has(q.id)));const crop=agri.cropFor(q.id);b.textContent=crop>=0?C.names[crop].slice(0,1):"·"}
   el("include").disabled=!r.unlocked||!scopeSelection.size||mode()==="all";el("exclude").disabled=!r.unlocked||!scopeSelection.size;
   el("plan").hidden=!r.unlocked||r.level!==2;el("selectionLabel").textContent="已选择 "+scopeSelection.size+" 格 · 只改变未来播种，不更换现有作物";el("applyCrop").disabled=!scopeSelection.size;el("allCrop").disabled=!managed.length;
   el("level2Lamp").dataset.state=r.level===2?"work":"off";el("upgradeProgress").textContent=r.level===2?"已解锁":Math.min(r.count,C.agri.upgradeWaters)+"/"+C.agri.upgradeWaters+" 格自动浇水";
   if(popup==="robot"&&robotView==="overview"&&!drawing&&typeof requestAnimationFrame==="function"){drawing=true;requestAnimationFrame(animate)}
  };
 }

 botUpgrade.onclick=()=>{if(s.robotGuide==="done"&&agri.upgrade(Date.now())){setLevelStep("plan");robotTab="scope";refresh(true)}};
 botAll.onclick=()=>{if(!agri.r.unlocked)return;agri.setMask(agri.r.mask===15?0:15,Date.now());save();refresh(true)};
 botBtn.onclick=()=>{if(!batch&&!active&&!queue.length&&agri.ready()){if(s.robotGuide==="open")setRobotStep("activate");if(popup!=="robot"){robotView="overview";robotTab="tasks";scopeSelection.clear()}setPopup("robot");refresh(true)}};
 $("farm-robot-close").onclick=()=>{if(popup==="robot"){closePopup();refresh(true)}};
 botActivate.onclick=()=>{if(agri.activate(Date.now(),!robotTeaching())){if(robotTeaching())setRobotStep("assign");save();setMessage("农业机器人 Lv.1 已激活。")}};
 botSwitch.onclick=()=>{if(agri.r.unlocked&&s.robotGuide!=="assign"&&s.robot2Guide!=="plan"){agri.enabled(!agri.r.enabled,Date.now());save();refresh(true)}};
 botConfirm.onclick=()=>{if(!agri.r.unlocked||!agri.r.mask)return;if(s.robot2Guide==="plan"){if(!agri.hasPlan())return;s.robot2Start=agri.r.sown;agri.enabled(true,Date.now());setLevelStep("practice")}else if(s.robotGuide==="assign"){s.robotGuideStart=agri.r.count;agri.enabled(true,Date.now());setRobotStep("practice")}else return;closePopup();refresh(true)};
 const labels={till:"开垦",plant:"播种",water:"浇水",harvest:"收获"};
 const seedButtons=C.names.map((name,i)=>{const b=document.createElement("button");b.type="button";b.className="farm-seed-card";const icon=document.createElement("span");icon.className="farm-seed-icon";const detail=document.createElement("span");detail.className="farm-seed-info";const title=document.createElement("strong");title.textContent=name;const qty=document.createElement("span");qty.className="farm-seed-qty";detail.append(title,qty);b.append(icon,detail);cards.append(b);b.onclick=()=>{seed.value=String(i);closePopup();refresh(true)};return {b,icon,qty}});
 const stockRows=C.names.map(name=>{const row=document.createElement("tr"),label=document.createElement("th"),crop=document.createElement("td"),seedQty=document.createElement("td");label.setAttribute("scope","row");label.textContent=name;row.append(label,crop,seedQty);$("farm-stock-rows").append(row);return {crop,seedQty}});
 const quickOrder=[...cells].sort((a,b)=>a.top-b.top||a.left-b.left);
 const quickButtons=quickOrder.map((q,i)=>{const b=document.createElement("button");b.type="button";b.className="farm-cell";quickGrid.append(b);b.onclick=()=>{if(active||queue.length)return;if(batch){selected=selected.includes(q.id)?selected.filter(id=>id!==q.id):[...selected,q.id];refresh(true)}else {closePopup();chooseCell(q)}};return {b,q,i}});
 function setPopup(kind){popup=popup===kind?"":kind;seedPop.hidden=popup!=="seeds";quickGrid.hidden=popup!=="quick";stats.hidden=popup!=="stock";botPanel.hidden=popup!=="robot";sophieRoot.hidden=popup==="stock"||(popup==="robot"&&!robotTeaching()&&!robotFinished&&!levelTeaching()&&!robot2Finished);botBtn.setAttribute("aria-expanded",String(popup==="robot"));seedToggle.setAttribute("aria-expanded",String(popup==="seeds"));quick.setAttribute("aria-expanded",String(popup==="quick"));inventory.setAttribute("aria-expanded",String(popup==="stock"));}
 function closePopup(){if(popup)setPopup(popup)}
 seedToggle.onclick=()=>{if(!batch)setPopup("seeds")};
 quick.onclick=()=>setPopup("quick");inventory.onclick=()=>{if(!batch&&!active&&!queue.length)setPopup("stock")};$("farm-stock-close").onclick=()=>{if(popup==="stock")closePopup()};
 function readyCount(){return cells.filter(q=>M.action(s.tiles[q.id],now)==="harvest"&&!(active?.id===q.id&&active.phase==="deliver")).length}
 function service(q){const ys=[173,207,240];const y=ys.reduce((a,b)=>Math.abs(b-q.y)<Math.abs(a-q.y)?b:a);return {x:q.x,y}}

 // Farm state and pending work are committed in a single localStorage record.
 const save=()=>{if(replaying)return;
  if(active||queue.length)s.work={at:lastWork,held,queue:queue.map(j=>({...j})),active:active?{...active}:null,actor:{x:player.x,y:player.y,dir:player.dir,tx:player.tx,ty:player.ty,route:(player.route||[]).map(p=>({...p}))}};else delete s.work;
  try{localStorage.setItem(saveKey,JSON.stringify(s));storageOK=true;lastSaved=Date.now()}catch(_){storageOK=false}
 };
 function validJob(j){return j&&Number.isInteger(j.id)&&j.id>=0&&j.id<cells.length&&["till","plant","water","harvest"].includes(j.op)&&Number.isInteger(j.crop)&&j.crop>=0&&j.crop<4}
 function restoreWork(){
  const w=s.work;if(!w)return;
  delete s.work;
  if(!s.opened||!Number.isFinite(w.at)||w.at<0||!Array.isArray(w.queue)||w.queue.length>cells.length)return;
  const a=w.actor,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&roadNav.onRoad(p.x,p.y);
  if(!point(a)||!Array.isArray(a.route)||a.route.length>W*H||!a.route.every(point))return;
  if(w.active&&(!validJob(w.active)||!["walk","work","deliver"].includes(w.active.phase)||!Number.isFinite(w.active.elapsed)||w.active.elapsed<0||w.active.elapsed>duration(w.active)+.1||(w.active.phase==="deliver"&&(w.active.op!=="harvest"||w.active.carry!==s.tiles[w.active.id].crop))))return;
  const seen=new Set();if(w.active)seen.add(w.active.id);
  queue=w.queue.filter(j=>{if(!validJob(j)||seen.has(j.id))return false;seen.add(j.id);return true}).map(j=>({id:j.id,op:j.op,crop:j.crop,batch:!!j.batch}));
  active=w.active?{id:w.active.id,op:w.active.op,crop:w.active.crop,batch:!!w.active.batch,phase:w.active.phase,elapsed:w.active.elapsed,carry:w.active.carry}:null;
  Object.assign(player,{x:a.x,y:a.y,dir:[0,1,2,3].includes(a.dir)?a.dir:0,walk:false,route:[],tx:a.x,ty:a.y});
  if(active&&active.phase!=="work"){
   const p=active.phase==="deliver"?{x:191,y:335}:service(cells[active.id]);
   // Preserve the exact remaining path when its end still matches this job.
   const dest=roadNav.nearest(p.x,p.y),end=a.route.at(-1);
   if(dest&&end&&end.x===dest.x&&end.y===dest.y){player.route=a.route.map(p=>({...p}));player.tx=dest.x;player.ty=dest.y}
   else if(!roadNav.go(player,p.x,p.y))active=null;
  }
  lastWork=w.held?now:Math.min(now,w.at);held=false;
  if(active||queue.length){resume(now,true);save()}
 }
 function setMessage(m){message=m;refresh(true)}
 function currentCrop(){return Number(seed.value)}
 function hit(x,y){const direct=cells.find(q=>x>=q.left&&x<q.left+q.w&&y>=q.top&&y<q.top+q.h);if(direct)return direct;if(roadNav.onRoad(x,y))return null;
  let best=null,d=Infinity;for(const q of cells){if(x<q.left-5||x>q.left+q.w+5||y<q.top-5||y>q.top+q.h+5)continue;const v=(x-q.x)**2+(y-q.top-q.h/2)**2;if(v<d){best=q;d=v}}return best}
 function jobs(ids){const crop=currentCrop();return [...new Set(ids)].filter(id=>!queue.some(j=>j.id===id)&&active?.id!==id).map(id=>({id,op:M.action(s.tiles[id],now),crop})).filter(j=>j.op&&M.can(s,j.id,j.op,j.crop,now))}
 function refresh(force=false){if(!force&&now-lastUI<200)return;lastUI=now;const g=M.guide(s,now,review);
  const busy=!!active||queue.length>0;
  syncRobotGuide(busy);syncLevelGuide(busy);
  const levelLesson=levelTeaching()||robot2Finished,robotLesson=robotTeaching()||robotFinished||levelLesson;
  terminal.show(levelLesson?levelHint():robotLesson?robotHint():g.msg,now);terminal.collapse(batch||(robotLesson?!robotExpanded:!s.guide));toggle.disabled=batch;
  sophieRoot.hidden=popup==="stock"||(popup==="robot"&&!robotLesson);
  const ready=readyCount();let countdown="";
  if(s.guide&&g.key==="wait"&&g.id>=0){const q=s.tiles[g.id];countdown=" · 约 "+Math.max(0,Math.ceil((q.wateredAt+C.growthMs[q.crop]-now)/1000))+" 秒";}
  readyEl.textContent=ready?"◆ "+ready+" 格作物已成熟 · 点击绿框收获":"暂无成熟作物"+countdown;readyEl.hidden=terminal.isCollapsed()&&!ready;
  for(let i=0;i<seedButtons.length;i++){const {b,icon,qty}=seedButtons[i];b.disabled=busy||!s.seeds[i];b.setAttribute("aria-pressed",String(i===currentCrop()));b.classList.toggle("farm-target",false);qty.textContent="种子 ×"+s.seeds[i];if(!icon.firstChild&&seedIcon){const source=seedIcon(i);if(source){const img=document.createElement("img");img.src=source.toDataURL();img.alt="";img.style.width="100%";img.style.height="100%";img.style.objectFit="contain";img.style.imageRendering="pixelated";icon.append(img)}}}
  for(const {b,q,i} of quickButtons){const t=s.tiles[q.id],op=M.action(t,now);const status=op?labels[op]:t.phase==="growing"?"生长中":"等待";const n=String(i+1);b.textContent=n+" · "+status;b.dataset.ready=String(op==="harvest"&&!(active?.id===q.id&&active.phase==="deliver"));b.disabled=busy;b.setAttribute("aria-pressed",String(selected.includes(q.id)))}

  open.hidden=s.opened;$("farm-controls").hidden=!s.opened;toggle.setAttribute("aria-pressed",String(!terminal.isCollapsed()));
  batchBtn.setAttribute("aria-pressed",String(batch));batchBtn.textContent=batch?"框选中":"批量操作";seedToggle.hidden=batch||busy;inventory.hidden=batch||busy;quick.hidden=busy;batchBtn.disabled=busy;seed.disabled=busy;
  botBtn.hidden=batch||busy||!agri.ready();botBtn.classList.toggle("farm-target",!busy&&!batch&&popup!=="robot"&&((robotTeaching()&&(s.robotGuide!=="practice"||!agri.r.enabled||!agri.r.mask))||(levelTeaching()&&(s.robot2Guide!=="practice"||!agri.r.enabled||!agri.hasPlan()))));
  botActivate.hidden=agri.r.unlocked;botActivate.disabled=!agri.ready();botSwitch.hidden=!agri.r.unlocked||s.robotGuide==="assign"||s.robot2Guide==="plan";botSwitch.textContent=(agri.r.enabled?"暂停":"开启")+(agri.r.level===2?"自动作业":"自动浇水");botSwitch.setAttribute("aria-pressed",String(agri.r.enabled));
  botConfirm.hidden=!agri.r.unlocked||(s.robotGuide!=="assign"&&s.robot2Guide!=="plan");botConfirm.disabled=!agri.r.mask||(s.robot2Guide==="plan"&&!agri.hasPlan());
  botActivate.classList.toggle("farm-target",s.robotGuide==="activate");
  botConfirm.classList.toggle("farm-target",!botConfirm.hidden&&!botConfirm.disabled);
  botSwitch.classList.toggle("farm-target",s.robotGuide==="practice"&&!agri.r.enabled);
  $("farm-robot-plots").hidden=!agri.r.unlocked;$("farm-robot-selection").hidden=!agri.r.unlocked;
  const selectedPlots=botPlots.filter((_,k)=>!!(agri.r.mask&(1<<k))).length;
  botCount.textContent="已选 "+selectedPlots+" / 4 块农田";
  botAll.textContent=selectedPlots===4?"取消全选":"全选";botAll.setAttribute("aria-pressed",String(selectedPlots===4));
  botConfirm.textContent=s.robot2Guide==="plan"?(agri.hasPlan()?"开始自动作业":"请指定作物"):(selectedPlots?"开始浇水（"+selectedPlots+" 块）":"请选择农田");
  for(let k=0;k<botPlots.length;k++){const selected=!!(agri.r.mask&(1<<k));botPlots[k].textContent=(selected?"✓ ":"□ ")+["左上","右上","左下","右下"][k]+"农田";botPlots[k].setAttribute("aria-pressed",String(selected))}
  $("farm-robot-title").textContent="农业机器人 · Lv."+agri.r.level;
  $("farm-robot-upgrade-box").hidden=!agri.r.unlocked||agri.r.level!==1||s.robotGuide!=="done";
  $("farm-robot-upgrade-progress").textContent="升级进度：自动浇水 "+Math.min(agri.r.count,C.agri.upgradeWaters)+"/"+C.agri.upgradeWaters+" 格";
  botUpgrade.hidden=$("farm-robot-upgrade-box").hidden||!agri.canUpgrade();botUpgrade.disabled=!agri.canUpgrade();botUpgrade.classList.toggle("farm-target",s.robot2Guide==="upgrade");
  botPlan.hidden=!agri.r.unlocked||agri.r.level!==2;
  for(let k=0;k<planRows.length;k++){const {sel,status}=planRows[k],crop=agri.r.plan[k],assigned=!!(agri.r.mask&(1<<k));if(sel.value!==String(crop))sel.value=String(crop);status.textContent=!assigned?"未分配":crop<0?"只浇水":("种子 "+s.seeds[crop]+(s.seeds[crop]===0?" · 缺种":""))}
  botStatus.textContent=!agri.r.unlocked?(agri.ready()?"基础灌溉模块已就绪，可免费激活。":"累计收获入库 "+C.agri.unlockHarvests+" 格并完成一次批量作业后解锁。"):("Lv."+agri.r.level+" · "+(!agri.r.enabled?"暂停":agri.r.task?(agri.r.task.phase==="walk"?"前往农田":agri.r.task.op==="plant"?"播种中":"浇水中"):agri.r.inside?"工作站待命":agri.r.returning?"返回工作站":"田边待命 "+Math.max(0,Math.ceil((C.agri.idleReturnMs-agri.r.idleMs)/1000))+" 秒")+" · 已浇灌 "+agri.r.count+" 格"+(agri.r.level===2?" · 已播种 "+agri.r.sown+" 格":""));
  if(robotModern)robotModern.render();
  const js=jobs(selected),counts={};for(const j of js)counts[j.op]=(counts[j.op]||0)+1;
  confirm.hidden=!batch;confirm.disabled=!js.length||busy;confirm.textContent=js.length?"执行 "+js.length+" 格":"先框选农田";cancel.hidden=!batch&&!busy;
  seedToggle.textContent=C.names[currentCrop()]+" ×"+s.seeds[currentCrop()];
  for(let i=0;i<stockRows.length;i++){stockRows[i].crop.textContent=String(s.stock[i]);stockRows[i].seedQty.textContent=String(s.seeds[i])}
  notice.textContent=(busy?(active?labels[active.op]+(active.phase==="deliver"?" → 仓库":""):"准备作业")+" · 待处理 "+queue.length:batch?"已选 "+selected.length+" 格"+(js.length?" · "+Object.entries(counts).map(([k,v])=>labels[k]+v).join(" / "):""):"")+((busy||batch)&&message?" · ":"")+message+(storageOK?"":" · 本地存档不可用");
  open.classList.toggle("farm-target",s.guide&&!s.opened);batchBtn.classList.toggle("farm-target",s.guide&&g.key==="batch"&&!batch&&!busy);
 }
 open.onclick=()=>{if(s.opened)return;s.opened=true;save();setMessage("种子箱已开启。")};
 toggle.onclick=()=>{if(batch)return;if(robotTeaching()||levelTeaching()){robotExpanded=!robotExpanded;refresh(true);return}if(robotFinished||robot2Finished){robotFinished=false;robot2Finished=false;robotExpanded=false;s.guide=false;save();refresh(true);return}s.guide=!s.guide;review=s.guide;save();refresh(true)};
 seed.onchange=()=>refresh(true);
 batchBtn.onclick=()=>{if(active||queue.length)return;batch=!batch;closePopup();drag=null;selected=[];cv.style.touchAction=batch?"none":"manipulation";setMessage(batch?"在农田上拖动，框选后确认。":"单格模式")};
 function leaveBatch(){batch=false;closePopup();drag=null;selected=[];cv.style.touchAction="manipulation"}
 function enqueue(js,isBatch){if(!js.length)return;now=Date.now();lastWork=now;queue.push(...js.map(j=>({...j,batch:isBatch})));agri.advance(now);leaveBatch();save();setMessage("");}
 confirm.onclick=()=>enqueue(jobs(selected),selected.length>1);
 function cancelJobs(){queue=[];active=null;leaveBatch();roadNav.stop(player);lastWork=now=Date.now();save();setMessage("已取消未完成作业；已完成的收获和播种保留。")}
 cancel.onclick=cancelJobs;
 function coords(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left-2)*W/(r.width-4),(e.clientY-r.top-2)*H/(r.height-4)]}
 function selectRect(x,y){if(!drag)return;const l=Math.min(x,drag.x),r=Math.max(x,drag.x),top=Math.min(y,drag.y),bottom=Math.max(y,drag.y);selected=cells.filter(q=>q.left<r+.01&&q.left+q.w>l&&q.top<bottom+.01&&q.top+q.h>top).map(q=>q.id);refresh(true)}
 cv.addEventListener("pointerdown",e=>{if(!s.opened||!batch||drag||e.button>0)return;const [x,y]=coords(e);drag={x,y,id:e.pointerId};selected=[];try{cv.setPointerCapture(e.pointerId)}catch(_){}selectRect(x,y);e.preventDefault()});
 cv.addEventListener("pointermove",e=>{if(drag&&drag.id===e.pointerId){selectRect(...coords(e));e.preventDefault()}});
 cv.addEventListener("pointercancel",e=>{if(drag&&drag.id===e.pointerId){drag=null;selected=[];refresh(true)}});
 function pointerUp(e,x,y){
  if(batch){if(drag&&drag.id===e.pointerId){selectRect(x,y);drag=null;try{cv.releasePointerCapture(e.pointerId)}catch(_){}}e.stopImmediatePropagation();return true}
  if(active||queue.length){setMessage("作业进行中，可取消剩余作业。");e.stopImmediatePropagation();return true}
  closePopup();const q=hit(x,y);if(!q)return false;
  e.stopImmediatePropagation();if(!s.opened){setMessage("先打开种子箱。");return true}
  chooseCell(q);return true;
 }
 function chooseCell(q){const js=jobs([q.id]);if(js.length)enqueue(js,false);else{const t=s.tiles[q.id];setMessage(t.phase==="growing"?"作物尚未成熟。":t.phase==="tilled"?"这种种子不足，请选择其他品种。":"目前没有可执行的作业。")}}
 function startNext(at){
  while(!active&&queue.length){const j=queue.shift();if(!M.can(s,j.id,j.op,j.crop,at)){message="部分地块状态或种子数量变化，已跳过不可执行作业。";continue}
   const p=service(cells[j.id]);if(!roadNav.go(player,p.x,p.y)){message="作业道路不可达，已跳过该地块。";continue}
   active={...j,phase:"walk",elapsed:0};
  }
 }
 function beginWork(){active.phase="work";active.elapsed=0;if(active.op==="water")player.dir=cells[active.id].y>=player.y?0:3}
 function completeWork(at){if(active.op==="harvest"){active.carry=s.tiles[active.id].crop;active.phase="deliver";if(!roadNav.go(player,191,335)){active=null;message="仓库道路不可达，作物保留。"}}else finish(at)}
 function finish(at){const j=active;active=null;if(M.apply(s,j.id,j.op,j.crop,at)){if(j.batch)s.batchDone=true;message=labels[j.op]+"完成"+(j.op==="harvest"?"，农产品已入库":"");return true}message="作业状态已变化，未重复结算。";return false}
 function distanceLeft(){let d=0,x=player.x,y=player.y;for(const p of player.route||[]){d+=Math.hypot(p.x-x,p.y-y);x=p.x;y=p.y}return d}
 // One event timeline for both foreground and offline work.
 function advanceWork(at,offline=false){
  now=at;if(held)return false;
  let completed=0,delivered=0,counts={},changed=false;replaying=true;
  try{
   window.MarsOffline.run(lastWork,at,(cursor,budget)=>{
    if(!active){startNext(cursor);changed=true;if(!active)return null}
    const j=active,work=j.phase==="work";
    const ms=work?Math.max(0,(duration(j)-j.elapsed)*1000):distanceLeft()/36*1000;
    const used=Math.min(budget,ms);
    if(work)j.elapsed+=used/1000;else roadNav.step(player,used/1000);
    if(used+1e-6<ms)return null;
    const eventAt=cursor+used;
    changed=agri.advance(eventAt)||changed;
    if(!work){if(j.phase==="walk")beginWork();else if(finish(eventAt)){completed++;delivered++;counts.harvest=(counts.harvest||0)+1}}
    else if(j.op==="harvest")completeWork(eventAt);
    else {const ok=finish(eventAt);if(ok){completed++;counts[j.op]=(counts[j.op]||0)+1}}
    changed=true;return used;
   });
   changed=agri.advance(at)||changed;
  }finally{replaying=false}
  lastWork=at;
  if(offline&&completed)message="离线完成 "+completed+" 格 · "+Object.entries(counts).map(([k,v])=>labels[k]+v).join(" / ")+(delivered?" · 已运入仓库":"");
  if(changed||((active||queue.length||agri.r.unlocked)&&at-lastSaved>=1000))save();
  refresh(changed);return changed;
 }
 function resume(at=Date.now(),force=false){
  now=at;if(held){lastWork=at;return false}
  const gap=Math.max(0,at-lastWork);
  if(!force&&gap<1000)return false;
  if(!active&&!queue.length&&!agri.r.unlocked){lastWork=at;return false}
  advanceWork(at,true);return true;
 }
 function setPaused(value){
  const at=Date.now();if(value&&!held)advanceWork(at);
  held=!!value;agri.pause(value,at);lastWork=now=at;if(active||queue.length||agri.r.unlocked)save();
 }
 function tick(dt,paused){
  now=Date.now();terminal.tick(now);
  if(paused){if(!held)setPaused(true);refresh();return}
  if(held)setPaused(false);
  if(document.hidden||document.querySelector("dialog[open]")){refresh();return}
  if(active||queue.length||agri.r.unlocked)advanceWork(now);else {lastWork=now;refresh()}
 }
 function plotReady(p){return M.plotReady(s,plots.indexOf(p))}
 // Partition the existing soil texture into four non-overlapping regions.
 // When every cell is ready, use the original full patch without seams.
 function soilRegions(p){
  const ready=cells.filter(q=>q.p===p&&s.tiles[q.id].phase!=="raw");
  if(ready.length===4)return [{x:p.x-2,y:p.y-2,w:44,h:29}];
  return ready.map(q=>{const i=q.id%4,right=i%2===1,lower=i>=2;return {x:p.x+(right?20:-2),y:p.y+(lower?13:-2),w:22,h:lower?14:15}});
 }
 function duration(j){return j.op==="water"?(C.waterSeconds||.65):C.workSeconds}
 function waterPose(){
  if(active?.op!=="water"||active.phase!=="work")return null;
  const q=cells[active.id],sign=q.y>=player.y?1:-1;
  const progress=Math.min(1,active.elapsed/duration(active)),tilt=Math.min(1,progress*5,(1-progress)*5);
  return {q,sign,progress,tilt,dx:0,dy:sign*(tilt>.5?1:0)};
 }
 function watering(){
  const p=waterPose();if(!p)return;
  const {q,sign,progress,tilt}=p;
  const x=Math.round(player.x+4),y=Math.round(player.y-7+p.dy);
  // Small held can: dark outline, muted steel body, handle and tilted spout.
  pixelRect(x-1,y-1,5,5,"#493831",false);
  pixelRect(x,y,3,3,"#8b9da0",false);
  pixelRect(x,y,3,1,"#c2c7b5",false);
  pixelRect(x-2,y-2,3,1,"#736c62",false);
  pixelRect(x-2,y-1,1,2,"#736c62",false);
  const spoutY=y+(sign>0?2:-1)+(tilt>.5?sign:0);
  pixelRect(x+3,spoutY,2,1,"#899b9d",false);
  pixelRect(x+4,spoutY+(sign>0?1:-1),1,1,"#b5c5bc",false);
  if(progress<.12||progress>.92)return;
  for(let i=0;i<4;i++){
   const a=(progress*4+i/4)%1;
   const px=Math.round(x+4+(q.x-x-4)*a+(i%2?1:-1)*a);
   const py=Math.round(spoutY+(q.y-5-spoutY)*a-3*4*a*(1-a));
   pixelRect(px,py,1,2,a>.6?"#85b6c2":"#b6d6d7",false);
  }
 }
 function field(p){if(!s.opened)return true;for(const q of cells.filter(v=>v.p===p)){const t=s.tiles[q.id],stage=M.stage(t,now);if(t.phase!=="raw"){pixelRect(q.left+2,q.top+7,14,2,t.phase==="growing"?"#593e32":"#65402f");pixelRect(q.left+3,q.top+5,12,1,"#a56b46")}if(stage>=0&&!(active?.id===q.id&&active.phase==="deliver")){const id="Dgrowth_"+String(t.crop*4+stage).padStart(2,"0");movingShadow(id,q.x,q.y);draw(id,q.x,q.y);if(stage===3){pixelRect(q.x-1,q.y-15,2,2,"#f5db83",false)}else if(t.phase==="dry"){pixelRect(q.x+5,q.y-10,2,3,"#82a5b7",false)}}}return true}
 // Ground markers and crop progress must be painted before world actors.
 function groundOverlay(){if(!s.opened)return;const g=M.guide(s,now,review);const mark=(q,col)=>{const x=q.left,y=q.top,w=q.w,h=q.h,k=3;c.fillStyle=col;for(const [a,b,dx,dy] of [[x,y,1,1],[x+w-1,y,-1,1],[x,y+h-1,1,-1],[x+w-1,y+h-1,-1,-1]]){c.fillRect(dx>0?a:a-k+1,b,k,1);c.fillRect(a,dy>0?b:b-k+1,1,k)}};
  if(batch)for(const q of cells)mark(q,selected.includes(q.id)?"#b6ed8b":"#b98b66");
  for(const q of cells)if(M.action(s.tiles[q.id],now)==="harvest"&&active?.id!==q.id){mark(q,Math.floor(now/500)%2?"#c6f68e":"#76b85c");pixelRect(q.x-2,q.top-3,4,2,"#c6f68e",false)}
  if(s.guide&&g.id>=0&&!batch&&!active&&!queue.length&&g.key!=="wait"){const col=Math.floor(now/500)%2?"#a9ea7d":"#639d52";mark(cells[g.id],col);}
  if(active){mark(cells[active.id],"#f5db83");if(active.phase==="work"){const q=cells[active.id];pixelRect(q.x-4,q.y-17,8,2,"#4c302a",false);pixelRect(q.x-4,q.y-17,Math.max(1,Math.floor(8*active.elapsed/duration(active))),2,"#a9ea7d",false)}}
 }
 function warehouseVisitors(){const robot=robotActor();return [{x:player.x,y:player.y,delivering:active?.phase==="deliver"},...(robot?[{x:robot.x,y:robot.y,delivering:agri.r.task?.phase==="deliver"}]:[])]}
 function robotActor(){return agri.r.unlocked&&!agri.r.inside?agri.actor:null}
 function robotEffect(){if(!robotActor())return;const a=agri.actor,j=agri.r.task;pixelRect(a.x-3,a.y-10,6,4,"#493831",false);pixelRect(a.x-2,a.y-9,4,2,"#82a5b7",false);
  if(!j||j.phase==="walk")return;const q=cells[j.id],p=j.elapsed/(j.op==="plant"?C.agri.plantSeconds:C.agri.waterSeconds);
  for(let i=0;i<4;i++){const v=(p*3+i/4)%1;pixelRect(Math.round(a.x+(q.x-a.x)*v),Math.round(a.y-7+(q.y-a.y+2)*v-7*v*(1-v)),1,j.op==="plant"?1:2,j.op==="plant"?"#e3bd76":"#85b6c2",false)}
 }
 // Held tools and carried produce stay above the actor, separate from ground markers.
 function overlay(){if(!s.opened)return;robotEffect();if(!active)return;watering();if(active.phase==="deliver")draw("D05_"+String(active.carry).padStart(2,"0"),player.x+6,player.y-6);
 }
 restoreWork();if(agri.r.unlocked){agri.pause(false,agri.r.held?now:agri.r.at);agri.advance(now);save()}refresh(true);
 return {field,plotReady,soilRegions,waterPose,groundOverlay,overlay,tick,pointerUp,cancelJobs,resume,setPaused,checkpoint:save,hasWork:()=>!!active||queue.length>0,robotActor,warehouseVisitors};
};
