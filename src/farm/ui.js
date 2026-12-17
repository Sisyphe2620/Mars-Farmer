/* V0.15.0 farm operation adapter; Sophie uses a reusable base terminal.
   V0.21.0: map-as-menu. Legacy row buttons stay as hidden internal controls for regression tests;
   players use tap-on-field context popups, finger swipe batches and the Sophie one-tap harvest. */
window.createMarsFarmUI=function farmUI(A,C,M){
 const {cv,c,plots,player,draw,pixelRect,movingShadow,W,H,roadNav,seedIcon,robotIcon}=A,$=id=>document.getElementById(id);
 const panel=$("farm-panel"),hint=$("farm-hint"),notice=$("farm-notice"),seed=$("farm-seed"),open=$("farm-open"),batchBtn=$("farm-batch"),confirm=$("farm-confirm"),cancel=$("farm-cancel"),toggle=$("farm-guide"),stats=$("farm-stock");
 const saveKey=typeof location!=="undefined"&&new URLSearchParams(location.search).get("farmTutorial")==="1"?C.saveKey+"-tutorial-v143":C.saveKey;
 let saved=null,storageOK=true;try{saved=localStorage.getItem(saveKey)}catch(_){storageOK=false}let s=M.restore(saved);
 let lastStory=null,batch=false,drag=null,swipe=null,cellPop=null,robotAlert=false,selected=[],queue=[],active=null,review=false,message="",lastUI=0,now=Date.now();
 let lastWork=now,lastSaved=now,held=false,replaying=false;
 const readyEl=$("farm-ready"),cards=$("farm-seed-cards"),quick=$("farm-quick"),quickGrid=$("farm-quick-grid"),seedToggle=$("farm-seeds"),seedPop=$("farm-seed-pop"),inventory=$("farm-inventory");
 const sophieRoot=$("sophie-terminal");
 const terminal=window.createMarsTerminal({hint,screen:$("sophie-screen"),toggle,root:sophieRoot});window.MarsBaseTerminal=terminal;let popup="";
 const cells=plots.flatMap((p,k)=>[0,1,2,3].map(i=>({id:k*4+i,p,x:p.x+11+(i%2)*18,y:p.y+12+Math.floor(i/2)*10,left:p.x+2+(i%2)*18,top:p.y+2+Math.floor(i/2)*11,w:18,h:11})));
 // V0.29.9: a harvest that would exceed the storage cap only fills it up; the rest is wasted.
 let lastWaste=0;function capApply(st,id,op,crop,at){const k=op==="harvest"?st.tiles[id]?.crop:null;const ok=M.apply(st,id,op,crop,at);lastWaste=0;if(ok&&op==="harvest"&&k!=null){const cap=A.storeCap?.();if(cap!=null&&Number.isFinite(cap)){const over=st.stock.reduce((a,b)=>a+(b|0),0)-cap;if(over>0){const cut=Math.min(over,st.stock[k]);st.stock[k]-=cut;lastWaste=cut}}}return ok}
 const MC={...M,apply:capApply};
 let helpers=[];const STORY=()=>!!A.freeService?.();function syncBot(h){if(STORY())syncStory(h);else if(h!==agri)syncHelper(h)}function advanceAll(at){syncBot(agri);let c=agri.advance(at);for(const h of helpers){syncBot(h);c=h.advance(at)||c}return c}function pauseAll(v,at){syncBot(agri);agri.pause(v,at);for(const h of helpers){syncBot(h);h.pause(v,at)}}
 const agri=window.createMarsAgri(s,C,MC,A.robotNav||roadNav,cells,service,id=>active?.id===id||queue.some(j=>j.id===id)||helpers.some(h=>h.r.task?.id===id),now);
 const botBtn=$("farm-robot"),botPanel=$("farm-robot-panel"),botActivate=$("farm-robot-activate"),botSwitch=$("farm-robot-switch"),botStatus=$("farm-robot-status"),botConfirm=$("farm-robot-confirm"),botAll=$("farm-robot-all"),botCount=$("farm-robot-count");
 let robotExpanded=false,robotFinished=false,robot2Finished=false;
 const botUpgrade=$("farm-robot-upgrade"),botPlan=$("farm-robot-plan");
 // A new module can request attention independently of the old farm guide preference.
 function robotTeaching(){return ["open","activate","assign","practice"].includes(s.robotGuide)}
 function levelTeaching(){return ["upgrade","plan","practice"].includes(s.robot2Guide)}
 function setLevelStep(step){if(s.robot2Guide===step)return;s.robot2Guide=step;robotExpanded=true;robot2Finished=step==="done";robotFinished=false;save()}
 function syncLevelGuide(busy){if(s.robotGuide!=="done"||busy||batch)return;if(agri.canUpgrade()&&!s.robot2Guide)setLevelStep("upgrade");if(agri.r.level>=2&&s.robot2Guide==="practice"&&agri.r.sown>(s.robot2Start||0))setLevelStep("done")}
 function levelHint(){switch(s.robot2Guide){case "upgrade":return "机器人已熟练完成灌溉，可以免费升级 Lv.2。点击地图上冒出气泡的机器人工作站，点击升级。";case "plan":return "进入农业机器人，在种植计划中选择作物并应用到已管理农田，再点击开始自动作业。";case "practice":return !agri.r.enabled?"自动作业已暂停，打开机器人面板恢复。":!agri.hasPlan()?"请在机器人面板为负责的农田指定作物。":agri.r.task?"观察机器人在田边自动播种和浇水。":"机器人需要已开垦的空地和足够种子。收获成熟作物，或开垦空地；机器人会按规划播种。";case "done":return "第一次自动播种完成！机器人会继续浇水。累计自动播种8格后，可在机器人面板升级自动收获与入库。";default:return ""}}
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
   case "open":return "收获里程碑和批量作业已完成。工作站有一台农业机器人可以启用。点击地图上冒出气泡的机器人工作站。";
   case "activate":return popup==="robot"?"这台机器人可以替你浇水。点击「激活机器人」，我们来设置它负责的区域。":"点击地图上的机器人工作站，打开控制面板并激活它。";
   case "assign":return popup==="robot"?"进入农业机器人。默认全自动管理，也可展开精细选区；点击开始浇水。":"打开机器人面板，选择负责的农田并点击「开始浇水」。";
   case "practice":
    if(!agri.r.mask)return "还没有分配农田。打开机器人面板，至少选择一块农田。";
    if(!agri.r.enabled)return "自动浇水已暂停。打开机器人面板，点击「开启自动浇水」。";
    if(agri.r.task||cells.some(q=>(agri.r.mask&(1<<Math.floor(q.id/4)))&&s.tiles[q.id].phase==="dry"))return "机器人会沿道路前往缺水的农田。观察它完成第一次自动浇水吧。";
    return "机器人会在田边等待30秒，随后返回工作站。请在它负责的农田播下一颗种子；若农田已有作物，成熟后先收获。播种后不用手动浇水，交给机器人吧。";
   case "done":return "第一次自动浇水完成！以后只要在负责的农田播种，它就会自动灌溉。离开基地也能继续作业，你仍可以亲自照料农田。";
   default:return "";
  }
 }
 const botPlots=plots.map((p,k)=>{const b=document.createElement("button");b.type="button";b.textContent=(["左上","右上","左下","右下"][k]||(k+1)+"号")+"农田";$("farm-robot-plots").append(b);b.onclick=()=>{agri.assign(k,Date.now());save();refresh(true)};return b});
 const planRows=plots.map((p,k)=>{const row=document.createElement("label"),name=document.createElement("span"),sel=document.createElement("select"),status=document.createElement("small");row.className="farm-robot-plan-row";name.textContent=["左上","右上","左下","右下"][k]+"农田";sel.setAttribute("aria-label",name.textContent+"种植品种");for(const [i,label] of [[-1,"只浇水"],...C.names.map((n,i)=>[i,n])]){const opt=document.createElement("option");opt.value=String(i);opt.textContent=label;sel.append(opt)}sel.onchange=()=>{agri.setPlan(k,Number(sel.value),Date.now());save();refresh(true)};row.append(name,sel,status);$("farm-robot-plan-rows").append(row);return {sel,status}});

 // Robot dispatch console. Existing tutorial elements and footer remain available as fallbacks.
 let robotView="overview",robotModern=null,scopeSelection=new Set(),scopeDrag=null;
 if(botPanel.querySelector&&document.head&&agri.covered){
  robotModern=document.createElement("div");robotModern.className="robot-console";
  robotModern.innerHTML=`
<div class="rc-overview"><div class="rc-strip"><span>MF / ROBOT SYSTEM</span><span>MODULE SELECT</span></div><div class="rc-crt"><span class="rc-robot-icon" data-rc="robotIcon" aria-hidden="true"></span><div class="rc-crt-readout"><small>AGR-01 / TELEMETRY</small><strong data-rc="telemetry"></strong><span data-rc="coverage"></span></div></div><div class="rc-list"><button type="button" class="rc-module" data-rc="agri"><span class="rc-channel" aria-hidden="true">01</span><span class="rc-module-label"><small>AGR-01</small><strong>农业机器人</strong><small data-rc="listStatus"></small></span><span class="rc-module-end"><i class="rc-lamp" data-rc="lamp"></i><b aria-hidden="true">▶</b></span></button><button type="button" class="rc-module" disabled><span class="rc-channel" aria-hidden="true">02</span><span class="rc-module-label"><small>MIN-02</small><strong>采矿机器人</strong><small >尚未解锁</small></span><span class="rc-module-end"><i class="rc-lamp" ></i><b aria-hidden="true">—</b></span></button><button type="button" class="rc-module" disabled><span class="rc-channel" aria-hidden="true">03</span><span class="rc-module-label"><small>BLD-03</small><strong>建筑机器人</strong><small >尚未解锁</small></span><span class="rc-module-end"><i class="rc-lamp" ></i><b aria-hidden="true">—</b></span></button><button type="button" class="rc-module" disabled><span class="rc-channel" aria-hidden="true">04</span><span class="rc-module-label"><small>TRN-04</small><strong>运输机器人</strong><small >尚未解锁</small></span><span class="rc-module-end"><i class="rc-lamp" ></i><b aria-hidden="true">—</b></span></button></div><div class="rc-strip rc-bottom"><span>● SYS READY</span><span>01 / 04</span></div></div>
<div data-rc="detail" hidden><div class="rc-detail-head"><button type="button" data-rc="back">‹ 返回列表</button><strong data-rc="detailTitle"></strong><i class="rc-lamp" data-rc="detailLamp"></i></div><div class="rc-status" data-rc="detailStatus" role="status"></div>
<div class="rc-section"><div class="rc-section-title">01 / 自动作业</div><button type="button" data-rc="activate">激活农业机器人</button><div class="rc-note" data-rc="taskSummary"></div><details data-rc="taskAdvanced"><summary>独立任务设置</summary><div class="rc-line"><i class="rc-lamp" data-rc="waterLamp"></i><span>自动浇水</span><button type="button" data-rc="water"></button></div><div class="rc-line"><i class="rc-lamp" data-rc="plantLamp"></i><span>自动播种</span><button type="button" data-rc="plant"></button></div><div class="rc-line"><i class="rc-lamp" data-rc="harvestLamp"></i><span>自动收获入库</span><button type="button" data-rc="harvest"></button></div></details></div>
<div class="rc-section" data-rc="scopeSection"><div class="rc-section-title">02 / 管理范围</div><div class="rc-summary"><span>已管理<b data-rc="managed">0</b></span><span>已开垦<b data-rc="total">0</b></span><span>未分配<b class="rc-missing" data-rc="missing">0</b></span><span>已排除<b data-rc="excluded">0</b></span></div><div class="rc-actions"><button type="button" data-rc="all">全自动管理</button><button type="button" data-rc="custom">自定义范围</button></div><div data-rc="missingRow" class="rc-actions"><button type="button" data-rc="includeMissing">纳入未分配农田</button></div><details data-rc="scopeAdvanced"><summary>精细选区及排除</summary><div class="rc-note">点击或拖动选择农田。绿=已管理，橙=未分配，灰=主动排除。</div><div class="rc-map" data-rc="map"></div><div class="rc-actions"><button type="button" data-rc="findMissing">定位未分配</button><button type="button" data-rc="selectAll">全选</button><button type="button" data-rc="clear">清除选区</button></div><div class="rc-actions"><button type="button" data-rc="include">纳入选区</button><button type="button" data-rc="exclude">排除选区</button></div><div class="rc-note" data-rc="selectionLabel"></div><button type="button" data-rc="applyCrop">将下方作物应用到选区</button></details></div>
<div class="rc-section" data-rc="plan"><div class="rc-section-title">03 / 种植计划</div><div class="rc-note" data-rc="planSummary"></div><select class="rc-plan" data-rc="crop" aria-label="种植品种"><option value="">选择作物</option></select><button type="button" data-rc="allCrop">应用到已管理农田</button><div class="rc-note">只改变未来播种，不替换现有作物。单独选区可在上方精细设置中应用。</div></div>
<div class="rc-section" data-rc="upgradeSection"><div class="rc-section-title">04 / 机器人升级</div><div class="rc-line"><i class="rc-lamp" data-rc="level2Lamp"></i><span data-rc="upgradeProgress"></span></div><div class="rc-note" data-rc="harvestProgress"></div><button type="button" data-rc="upgradeHarvest">升级 Lv.3 · 自动收获</button></div></div>`;
  botPanel.querySelector(".farm-robot-body").append(robotModern);
  const el=k=>robotModern.querySelector('[data-rc="'+k+'"]');
  const sprite=robotIcon?.();if(sprite){const icon=el("robotIcon");icon.style.backgroundImage='url("'+sprite.url+'")';icon.style.backgroundPosition=(-sprite.x)+"px "+(-sprite.y)+"px";icon.dataset.loaded="true"}
  const prepared=()=>cells.filter(q=>(!window.MarsPlotOn||window.MarsPlotOn(Math.floor(q.id/4)))&&s.tiles[q.id]?.phase!=="raw"); // V0.29.6: only plots that are actually built
  const mode=()=>agri.r.scope||(agri.r.mask===15?"all":"custom");
  const missing=()=>prepared().filter(q=>!agri.covered(q.id)&&!agri.r.excluded?.includes(q.id));
  const action=fn=>{fn();save();refresh(true)};
  const body=botPanel.querySelector(".farm-robot-body");
  el("agri").onclick=()=>{robotView="detail";body.scrollTop=0;refresh(true)};
  el("back").onclick=()=>{robotView="overview";body.scrollTop=0;refresh(true)};el("back").hidden=true;
  el("activate").onclick=()=>{botActivate.onclick();if(agri.r.unlocked){agri.setScope("all",Date.now());save();refresh(true)}};
  el("water").onclick=()=>action(()=>agri.setCapability("water",!agri.r.waterOn,Date.now()));
  el("plant").onclick=()=>action(()=>agri.setCapability("plant",!agri.r.plantOn,Date.now()));
   el("harvest").onclick=()=>action(()=>agri.setCapability("harvest",!agri.r.harvestOn,Date.now()));
   el("upgradeHarvest").onclick=()=>action(()=>{if(s.robot2Guide==="done"&&agri.upgradeHarvest(Date.now()))setMessage("Lv.3 已升级：成熟作物将自动收割并运入仓库。")});
  el("all").onclick=()=>action(()=>agri.setScope("all",Date.now()));
  el("custom").onclick=()=>{el("scopeAdvanced").open=true;action(()=>agri.setScope("custom",Date.now()))};
  el("findMissing").onclick=()=>{scopeSelection=new Set(missing().map(q=>q.id));refresh(true)};
  el("includeMissing").onclick=()=>action(()=>{if(!agri.r.scope)agri.setScope("custom",Date.now());agri.includeMissing(Date.now())});
  el("selectAll").onclick=()=>{scopeSelection=new Set(prepared().map(q=>q.id));refresh(true)};
  el("clear").onclick=()=>{scopeSelection.clear();refresh(true)};
  el("include").onclick=()=>action(()=>agri.setCoverage([...scopeSelection],true,Date.now()));
  el("exclude").onclick=()=>action(()=>agri.setCoverage([...scopeSelection],false,Date.now()));
  for(const [i,label] of [[-1,"只浇水（不自动播种）"],...C.names.map((n,i)=>[i,n])]){const o=document.createElement("option");o.value=String(i);o.textContent=label;el("crop").append(o)}
  const apply=ids=>{if(el("crop").value!==""&&ids.length)action(()=>agri.setCellPlan(ids,Number(el("crop").value),Date.now()))};
  el("crop").onchange=()=>refresh(true);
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
  robotModern.render=()=>{
   const r=agri.r,p=prepared(),un=missing(),ex=p.filter(q=>r.excluded?.includes(q.id)&&!agri.covered(q.id)),managed=p.filter(q=>agri.covered(q.id));
   const status=!r.unlocked?"等待激活":!r.enabled?"已暂停":r.task?r.task.phase==="deliver"?"运往仓库":r.task.op==="harvest"?"自动收割":r.task.op==="plant"?"自动播种":"自动浇水":r.returning?"返回工作站":r.inside?"工作站休眠":"田边待命";
   const light=!r.unlocked||!r.enabled||r.inside?"off":r.task?"work":r.returning?"return":"off";
   botPanel.classList.add("robot-modern","robot-cassette");botPanel.classList.toggle("robot-overview",robotView==="overview");
   botBtn.classList.toggle("rc-unmanaged",r.unlocked&&un.length>0);botBtn.setAttribute("aria-label",r.unlocked&&un.length?"机器人，"+un.length+" 格新农田未分配":"机器人");
   $("farm-robot-title").textContent=robotView==="overview"?"机器人控制面板":"农业机器人 · Lv."+r.level;
   robotModern.querySelector(".rc-overview").hidden=robotView!=="overview";el("detail").hidden=robotView!=="detail";
   el("telemetry").textContent=status;el("coverage").textContent="管理 "+managed.length+"/"+p.length+" 格 · Lv."+r.level;el("lamp").dataset.state=light;el("detailLamp").dataset.state=light;el("listStatus").textContent="Lv."+r.level+" · "+status+(r.unlocked?" / "+managed.length+" 格":"");
   el("detailTitle").textContent="AGR-01 · Lv."+r.level;el("detailStatus").textContent=status+(un.length?" · "+un.length+" 格未分配":"");
   el("taskSummary").textContent=!r.unlocked?"启用后自动灌溉农田。":(r.waterOn?"浇水已启用":"浇水已关闭")+(r.level>=2?(r.plantOn?" · 播种已启用":" · 播种已关闭"):"")+(r.level===3?(r.harvestOn?" · 收获已启用":" · 收获已关闭"):"");
   el("taskAdvanced").hidden=!r.unlocked;el("scopeSection").hidden=!r.unlocked;el("upgradeSection").hidden=!r.unlocked;
   el("activate").hidden=r.unlocked;el("water").disabled=!r.unlocked;el("plant").disabled=!r.unlocked||r.level<2;el("water").textContent=r.waterOn?"开启":"关闭";el("plant").textContent=r.level<2?"Lv.2 锁定":r.plantOn?"开启":"关闭";
   for(const [k,on] of [["water",r.waterOn&&r.unlocked],["plant",r.plantOn&&r.unlocked&&r.level>=2]]){el(k).setAttribute("aria-pressed",String(on));el(k+"Lamp").dataset.state=on?"work":"off"}
   el("harvest").disabled=!r.unlocked||r.level<3;el("harvest").textContent=r.level<3?"Lv.3 锁定":r.harvestOn?"开启":"关闭";el("harvest").setAttribute("aria-pressed",String(r.harvestOn));el("harvestLamp").dataset.state=r.harvestOn?"work":"off";
   el("harvestProgress").textContent=r.level===3?"Lv.3 已解锁 · 已收获入库 "+r.reaped+" 格":"Lv.3 自动收获与入库 · "+Math.min(r.sown,C.agri.upgradeSows)+"/"+C.agri.upgradeSows+" 格自动播种";el("upgradeHarvest").hidden=r.level!==2;el("upgradeHarvest").disabled=s.robot2Guide!=="done"||!agri.canUpgradeHarvest();
   el("total").textContent=p.length;el("managed").textContent=managed.length;el("missing").textContent=un.length;el("excluded").textContent=ex.length;
   el("missingRow").hidden=!r.unlocked||!un.length;for(const k of ["all","custom"]) {el(k).disabled=!r.unlocked;el(k).setAttribute("aria-pressed",String(mode()===k))}
   for(const {q,b} of mapButtons){b.disabled=s.tiles[q.id]?.phase==="raw";b.dataset.cover=agri.covered(q.id)?"managed":r.excluded?.includes(q.id)?"excluded":"missing";b.setAttribute("aria-pressed",String(scopeSelection.has(q.id)));const crop=agri.cropFor(q.id);b.textContent=crop>=0?C.names[crop].slice(0,1):"·"}
   el("include").disabled=!r.unlocked||!scopeSelection.size||mode()==="all";el("exclude").disabled=!r.unlocked||!scopeSelection.size;
   el("plan").hidden=!r.unlocked||r.level<2;el("selectionLabel").textContent="已选择 "+scopeSelection.size+" 格 · 只改变未来播种，不更换现有作物";el("applyCrop").hidden=r.level<2;el("applyCrop").disabled=el("crop").value===""||![...scopeSelection].some(id=>agri.covered(id));el("allCrop").disabled=!managed.length||el("crop").value==="";
   const cropSet=[...new Set(managed.map(q=>agri.cropFor(q.id)))];el("planSummary").textContent=!cropSet.length?"暂无管理农田":cropSet.length>1?"当前：混合种植计划":"当前："+(cropSet[0]<0?"只浇水":C.names[cropSet[0]]);
   el("level2Lamp").dataset.state=r.level>=2?"work":"off";el("upgradeProgress").textContent=r.level>=2?"Lv.2 已解锁 · 自动播种":"Lv.2 自动播种 · 免费升级 · "+Math.min(r.count,C.agri.upgradeWaters)+"/"+C.agri.upgradeWaters+" 格自动浇水";
  };
 }

 botUpgrade.onclick=()=>{if(s.robotGuide==="done"&&agri.upgrade(Date.now())){setLevelStep("plan");refresh(true)}};
 botAll.onclick=()=>{if(!agri.r.unlocked)return;agri.setMask(agri.r.mask===15?0:15,Date.now());save();refresh(true)};
 botBtn.onclick=()=>{if(!batch&&!active&&!queue.length&&agri.ready()){if(s.robotGuide==="open")setRobotStep("activate");if(popup!=="robot"){robotView="detail";scopeSelection.clear()}setPopup("robot");refresh(true)}};
 $("farm-robot-close").onclick=()=>{if(popup==="robot"){closePopup();refresh(true)}};
 botActivate.onclick=()=>{if(agri.activate(Date.now(),!robotTeaching())){if(robotTeaching())setRobotStep("assign");save();setMessage("农业机器人 Lv.1 已激活。")}};
 botSwitch.onclick=()=>{if(agri.r.unlocked&&s.robotGuide!=="assign"&&s.robot2Guide!=="plan"){agri.enabled(!agri.r.enabled,Date.now());save();refresh(true)}};
 botConfirm.onclick=()=>{if(!agri.r.unlocked||!agri.r.mask)return;if(s.robot2Guide==="plan"){if(!agri.hasPlan())return;s.robot2Start=agri.r.sown;agri.enabled(true,Date.now());setLevelStep("practice")}else if(s.robotGuide==="assign"){s.robotGuideStart=agri.r.count;agri.enabled(true,Date.now());setRobotStep("practice")}else return;closePopup();refresh(true)};
 const labels={till:"开垦",plant:"播种",water:"浇水",harvest:"收获"};
 const seedButtons=C.names.map((name,i)=>{const b=document.createElement("button");b.type="button";b.className="farm-seed-card";const icon=document.createElement("span");icon.className="farm-seed-icon";const detail=document.createElement("span");detail.className="farm-seed-info";const title=document.createElement("strong");title.textContent=name;const qty=document.createElement("span");qty.className="farm-seed-qty";detail.append(title,qty);b.append(icon,detail);cards.append(b);b.onclick=()=>{seed.value=String(i);closePopup();refresh(true)};return {b,icon,qty}});
 const stockRows=C.names.map(name=>{const row=document.createElement("tr"),label=document.createElement("th"),crop=document.createElement("td"),seedQty=document.createElement("td");label.setAttribute("scope","row");label.textContent=name;row.append(label,crop,seedQty);$("farm-stock-rows").append(row);return {row,crop,seedQty}});
 const quickOrder=[...cells].sort((a,b)=>a.top-b.top||a.left-b.left);
 const quickButtons=quickOrder.map((q,i)=>{const b=document.createElement("button");b.type="button";b.className="farm-cell";quickGrid.append(b);b.onclick=()=>{if(active||queue.length)return;if(batch){selected=selected.includes(q.id)?selected.filter(id=>id!==q.id):[...selected,q.id];refresh(true)}else {closePopup();chooseCell(q)}};return {b,q,i}});
 function setPopup(kind){popup=popup===kind?"":kind;seedPop.hidden=popup!=="seeds";quickGrid.hidden=popup!=="quick";stats.hidden=popup!=="stock";botPanel.hidden=popup!=="robot";sophieRoot.hidden=popup==="stock"||(popup==="robot"&&!robotTeaching()&&!robotFinished&&!levelTeaching()&&!robot2Finished);botBtn.setAttribute("aria-expanded",String(popup==="robot"));seedToggle.setAttribute("aria-expanded",String(popup==="seeds"));quick.setAttribute("aria-expanded",String(popup==="quick"));inventory.setAttribute("aria-expanded",String(popup==="stock"));}
 function closePopup(){if(popup)setPopup(popup);closeCellPop()}
 seedToggle.onclick=()=>{if(!batch)setPopup("seeds")};
 quick.onclick=()=>setPopup("quick");inventory.onclick=()=>{if(!batch)setPopup("stock")};$("farm-stock-close").onclick=()=>{if(popup==="stock")closePopup()};
 function readyCount(){return cells.filter(q=>M.action(s.tiles[q.id],now)==="harvest"&&!(active?.id===q.id&&active.phase==="deliver")).length}
 // Legacy: stand on the nearest farm road row. V0.26 story (free farmland): stand just below the cell.
 function service(q){if(A.freeService?.())return {x:q.x,y:q.top+q.h+2};const ys=[173,207,240];const y=ys.reduce((a,b)=>Math.abs(b-q.y)<Math.abs(a-q.y)?b:a);return {x:q.x,y}}
 // Farmland can be relocated: recompute every cell from its (mutated) plot.
 // V0.38.2: in the story Bob already ploughs each farmland plot, so a built plot never keeps "raw" (invisible) cells.
 function tillBuilt(){if(!STORY()||!window.MarsPlotOn)return false;let ch=false;for(const q of cells)if(window.MarsPlotOn(Math.floor(q.id/4))&&s.tiles[q.id]?.phase==="raw"){s.tiles[q.id].phase="tilled";ch=true}if(ch)save();return ch}
 function relayout(){for(const q of cells){const i=q.id%4,p=q.p;q.x=p.x+11+(i%2)*18;q.y=p.y+12+Math.floor(i/2)*10;q.left=p.x+2+(i%2)*18;q.top=p.y+2+Math.floor(i/2)*11}tillBuilt();refresh(true)}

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
  const a=w.actor,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(roadNav.inWorld||roadNav.onRoad)(p.x,p.y);
  if(!point(a)||!Array.isArray(a.route)||a.route.length>W*H||!a.route.every(point))return;
  if(w.active&&(!validJob(w.active)||!["walk","work","deliver"].includes(w.active.phase)||!Number.isFinite(w.active.elapsed)||w.active.elapsed<0||w.active.elapsed>duration(w.active)+.1||(w.active.phase==="deliver"&&(w.active.op!=="harvest"||w.active.carry!==s.tiles[w.active.id].crop))))return;
  const seen=new Set();if(w.active)seen.add(w.active.id);
  queue=w.queue.filter(j=>{if(!validJob(j)||seen.has(j.id))return false;seen.add(j.id);return true}).map(j=>({id:j.id,op:j.op,crop:j.crop,batch:!!j.batch}));
  active=w.active?{id:w.active.id,op:w.active.op,crop:w.active.crop,batch:!!w.active.batch,phase:w.active.phase,elapsed:w.active.elapsed,carry:w.active.carry}:null;
  Object.assign(player,{x:a.x,y:a.y,dir:[0,1,2,3].includes(a.dir)?a.dir:0,walk:false,route:[],tx:a.x,ty:a.y});
  if(active&&active.phase!=="work"){
   const p=active.phase==="deliver"?depot():service(cells[active.id]);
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
 // V0.24.2: harvest goes to the warehouse, or to the habitat base (small capacity) before the warehouse exists.
 const depot=()=>A.depot?.()||{x:191,y:335};
 const stockTotal=()=>s.stock.reduce((a,b)=>a+(b|0),0);
 function storeFull(){const cap=A.storeCap?.();return cap!=null&&Number.isFinite(cap)&&stockTotal()>=cap}
 function fullMessage(){const name=A.storeName?.()||"仓库";return name+"储物已满（"+stockTotal()+"/"+A.storeCap?.()+"）"+(name==="生活基地"?"，建造仓库可以扩容。":"。")}
 const plotOn=id=>!window.MarsPlotOn||window.MarsPlotOn(Math.floor(id/4));
 function jobs(ids){const crop=currentCrop(),full=storeFull();return [...new Set(ids)].filter(id=>plotOn(id)&&!queue.some(j=>j.id===id)&&active?.id!==id).map(id=>({id,op:M.action(s.tiles[id],now),crop})).filter(j=>j.op&&M.can(s,j.id,j.op,j.crop,now)&&!(full&&j.op==="harvest"))}
 // V0.30.0: countdowns read as minutes and seconds now that crops take minutes.
 const dur=ms=>{const v=Math.max(0,Math.ceil(ms/1000));return v>=60?Math.floor(v/60)+" 分"+(v%60?" "+v%60+" 秒":""):v+" 秒"};
 function refresh(force=false){if(!force&&now-lastUI<200)return;lastUI=now;const g=M.guide(s,now,review);
  const busy=!!active||queue.length>0;
  syncRobotGuide(busy);syncLevelGuide(busy);
  const levelLesson=levelTeaching()||robot2Finished,robotLesson=robotTeaching()||robotFinished||levelLesson;
  const storyMsg=window.MarsStory?.message?.()||null;if(storyMsg&&storyMsg!==lastStory){s.guide=true}lastStory=storyMsg;terminal.show(storyMsg||(levelLesson?levelHint():robotLesson?robotHint():g.msg),now);terminal.collapse(batch||(storyMsg?!s.guide:robotLesson?!robotExpanded:!s.guide));toggle.disabled=batch;
  sophieRoot.hidden=popup==="stock"||(popup==="robot"&&!robotLesson);
  const ready=readyCount();let countdown="";
  if(s.guide&&g.key==="wait"&&g.id>=0){const q=s.tiles[g.id];countdown=" · 约 "+dur(M.readyAt(q)-now);}
  readyEl.dataset.action=ready&&!batch&&jobs(cells.filter(q=>M.action(s.tiles[q.id],now)==="harvest").map(q=>q.id)).length?"harvest":"";const brief=window.MarsStory?.brief?.()||"";readyEl.textContent=!ready&&brief?brief:ready?"◆ "+(brief&&brief.endsWith("，")?brief:"")+ready+" 格作物已成熟"+(readyEl.dataset.action?" · 点我一键收获":storeFull()?" · "+fullMessage():" · 收获排队中"):"暂无成熟作物"+countdown;readyEl.setAttribute("role",readyEl.dataset.action?"button":"status");readyEl.hidden=terminal.isCollapsed()&&!ready&&!brief;sophieRoot.classList.toggle("compact",terminal.isCollapsed()&&!!(ready||brief));/* V0.42.5: collapsed Sophie + ripe crops = one slim line */
  for(let i=0;i<seedButtons.length;i++){const {b,icon,qty}=seedButtons[i];b.hidden=!cropKnown(i);b.disabled=busy||!s.seeds[i];b.setAttribute("aria-pressed",String(i===currentCrop()));b.classList.toggle("farm-target",false);qty.textContent="种子 ×"+s.seeds[i];if(!icon.firstChild&&seedIcon){const source=seedIcon(i);if(source){const img=document.createElement("img");img.src=source.toDataURL();img.alt="";img.style.width="100%";img.style.height="100%";img.style.objectFit="contain";img.style.imageRendering="pixelated";icon.append(img)}}}
  for(const {b,q,i} of quickButtons){const t=s.tiles[q.id],op=M.action(t,now);const status=op?labels[op]:t.phase==="growing"?"生长中":"等待";const n=String(i+1);b.textContent=n+" · "+status;b.dataset.ready=String(op==="harvest"&&!(active?.id===q.id&&active.phase==="deliver"));b.disabled=busy;b.setAttribute("aria-pressed",String(selected.includes(q.id)))}

  open.hidden=s.opened;$("farm-controls").hidden=!s.opened;toggle.setAttribute("aria-pressed",String(!terminal.isCollapsed()));
  batchBtn.setAttribute("aria-pressed",String(batch));batchBtn.textContent=batch?"框选中":"批量操作";seedToggle.hidden=batch||busy;inventory.hidden=batch||busy;quick.hidden=busy;batchBtn.disabled=busy;seed.disabled=busy;
  botBtn.hidden=batch||busy||!agri.ready();botBtn.classList.toggle("farm-target",!busy&&!batch&&popup!=="robot"&&((robotTeaching()&&(s.robotGuide!=="practice"||!agri.r.enabled||!agri.r.mask))||(levelTeaching()&&(s.robot2Guide!=="practice"||!agri.r.enabled||!agri.hasPlan()))));
  botActivate.hidden=agri.r.unlocked;botActivate.disabled=!agri.ready();botSwitch.hidden=!agri.r.unlocked||s.robotGuide==="assign"||s.robot2Guide==="plan";botSwitch.textContent=(agri.r.enabled?"暂停":"开启")+(agri.r.level>=2?"自动作业":"自动浇水");botSwitch.setAttribute("aria-pressed",String(agri.r.enabled));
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
  botPlan.hidden=!agri.r.unlocked||agri.r.level<2;
  for(let k=0;k<planRows.length;k++){const {sel,status}=planRows[k],crop=agri.r.plan[k],assigned=!!(agri.r.mask&(1<<k));if(sel.value!==String(crop))sel.value=String(crop);status.textContent=!assigned?"未分配":crop<0?"只浇水":("种子 "+s.seeds[crop]+(s.seeds[crop]===0?" · 缺种":""))}
  botStatus.textContent=!agri.r.unlocked?(agri.ready()?"基础灌溉模块已就绪，可免费激活。":"累计收获入库 "+C.agri.unlockHarvests+" 格并完成一次批量作业后解锁。"):("Lv."+agri.r.level+" · "+(!agri.r.enabled?"暂停":agri.r.task?(agri.r.task.phase==="walk"?"前往农田":agri.r.task.phase==="deliver"?"运输中":agri.r.task.op==="harvest"?"收割中":agri.r.task.op==="plant"?"播种中":"浇水中"):agri.r.inside?"工作站待命":agri.r.returning?"返回工作站":"田边待命 "+Math.max(0,Math.ceil((C.agri.idleReturnMs-agri.r.idleMs)/1000))+" 秒")+" · 已浇灌 "+agri.r.count+" 格"+(agri.r.level>=2?" · 已播种 "+agri.r.sown+" 格":""));
  if(robotModern)robotModern.render();
  const unassigned=agri.r.unlocked&&cells.some(q=>s.tiles[q.id]?.phase!=="raw"&&agri.covered&&!agri.covered(q.id)&&!agri.r.excluded?.includes(q.id));
  robotAlert=agri.ready()&&!busy&&popup!=="robot"&&(!agri.r.unlocked||(robotTeaching()&&s.robotGuide!=="practice")||["upgrade","plan"].includes(s.robot2Guide)||(robotTeaching()&&!agri.r.enabled)||(agri.r.level===2&&s.robot2Guide==="done"&&!!agri.canUpgradeHarvest?.())||unassigned);
  renderCellPop(busy);
  const js=jobs(selected),counts={};for(const j of js)counts[j.op]=(counts[j.op]||0)+1;
  confirm.hidden=!batch;confirm.disabled=!js.length||busy;confirm.textContent=js.length?"执行 "+js.length+" 格":"先框选农田";cancel.hidden=!batch&&!busy;
  seedToggle.textContent=C.names[currentCrop()]+" ×"+s.seeds[currentCrop()];
  for(let i=0;i<stockRows.length;i++){if(stockRows[i].row)stockRows[i].row.hidden=!cropKnown(i);stockRows[i].crop.textContent=String(s.stock[i]);stockRows[i].seedQty.textContent=String(s.seeds[i])}{const ph=$("stock-prod-h"),sh=$("stock-seed-h"),tot=s.stock.reduce((x,y)=>x+(y|0),0),cap=STORY()?A.storeCap?.():null;const lbl=(el,t,n)=>{if(!el)return;el.textContent="";const a=document.createElement("span"),b=document.createElement("b");a.textContent=t+" ";b.className="stock-num";b.textContent=String(n);el.append(a,b)};lbl(ph,"收获",Number.isFinite(cap)?tot+"/"+cap:tot);lbl(sh,"种子",s.seeds.reduce((x,y)=>x+(y|0),0))}
  {const dk=document.getElementById?.("base-dock"),sr=sophieRoot;if(dk&&sr?.getBoundingClientRect){const h=sr.hidden?0:Math.round(sr.getBoundingClientRect().height);dk.style?.setProperty?.("--sophie-h",h+"px")}}/* V0.44.0: job notice + 取消 float above Sophie, not over her */
  notice.textContent=(busy?(active?labels[active.op]+(active.phase==="deliver"?" → 仓库":""):"准备作业")+" · 待处理 "+queue.length:batch?"已选 "+selected.length+" 格"+(js.length?" · "+Object.entries(counts).map(([k,v])=>labels[k]+v).join(" / "):""):"")+((busy||batch)&&message?" · ":"")+message+(storageOK?"":" · 本地存档不可用");
  open.classList.toggle("farm-target",s.guide&&!s.opened);batchBtn.classList.toggle("farm-target",s.guide&&g.key==="batch"&&!batch&&!busy);
 }
 open.onclick=()=>{if(s.opened)return;s.opened=true;save();setMessage("种子箱已开启。")};
 toggle.onclick=()=>{if(batch)return;if(robotTeaching()||levelTeaching()){robotExpanded=!robotExpanded;refresh(true);return}if(robotFinished||robot2Finished){robotFinished=false;robot2Finished=false;robotExpanded=false;s.guide=false;save();refresh(true);return}s.guide=!s.guide;review=s.guide;save();refresh(true)};
 seed.onchange=()=>refresh(true);
 batchBtn.onclick=()=>{if(active||queue.length)return;batch=!batch;closePopup();drag=null;selected=[];cv.style.touchAction=batch?"none":"pan-y";setMessage(batch?"在农田上拖动，框选后确认。":"单格模式")};
 function leaveBatch(){batch=false;closePopup();drag=null;selected=[];cv.style.touchAction="pan-y"}
 function enqueue(js,isBatch){if(!js.length)return;now=Date.now();lastWork=now;queue.push(...js.map(j=>({...j,batch:isBatch})));advanceAll(now);leaveBatch();save();setMessage("");}
 confirm.onclick=()=>enqueue(jobs(selected),selected.length>1);
 function cancelJobs(){queue=[];active=null;leaveBatch();roadNav.stop(player);lastWork=now=Date.now();save();setMessage("已取消未完成作业；已完成的收获和播种保留。")}
 cancel.onclick=cancelJobs;
 function coords(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left-2)*W/(r.width-4)+(A.cameraX?.()||0),(e.clientY-r.top-2)*H/(r.height-4)+(A.cameraY?.()||0)]}
 function selectRect(x,y){if(!drag)return;const l=Math.min(x,drag.x),r=Math.max(x,drag.x),top=Math.min(y,drag.y),bottom=Math.max(y,drag.y);selected=cells.filter(q=>q.left<r+.01&&q.left+q.w>l&&q.top<bottom+.01&&q.top+q.h>top).map(q=>q.id);refresh(true)}
 cv.addEventListener("pointerdown",e=>{if(!s.opened||!batch||drag||e.button>0||e.isPrimary===false)return;const [x,y]=coords(e);drag={x,y,id:e.pointerId};selected=[];try{cv.setPointerCapture(e.pointerId)}catch(_){}selectRect(x,y);e.preventDefault()});
 cv.addEventListener("pointermove",e=>{if(drag&&drag.id===e.pointerId){selectRect(...coords(e));e.preventDefault();return}if(swipe&&swipe.id===e.pointerId){swipeTo(...coords(e));e.preventDefault()}});
 // V0.21 finger swipe: press on a field and drag across others; release executes each field's own next action.
 function pointerDown(e,x,y){if(!s.opened||batch||swipe||assign||(e.button||0)>0)return false;if(STORY()&&agri.r.unlocked&&botAt(x,y))return false;/* V0.41.1: a finger on a robot never starts a field swipe, so the tap reaches the robot */const q=hit(x,y);if(!q)return false;swipe={id:e.pointerId,x0:x,y0:y,lx:x,ly:y,ids:[q.id],moved:false,first:q};try{cv.setPointerCapture(e.pointerId)}catch(_){}return true}
 function swipeTo(x,y){const w=swipe;if(!w.moved&&Math.hypot(x-w.x0,y-w.y0)<4)return;if(!w.moved){w.moved=true;closeCellPop()}const n=Math.max(1,Math.ceil(Math.hypot(x-w.lx,y-w.ly)/2));for(let i=1;i<=n;i++){const q=cells.find(c=>{const px=w.lx+(x-w.lx)*i/n,py=w.ly+(y-w.ly)*i/n;return px>=c.left-1&&px<c.left+c.w+1&&py>=c.top-1&&py<c.top+c.h+1});if(q&&!w.ids.includes(q.id))w.ids.push(q.id)}w.lx=x;w.ly=y;refresh(true)}
 function finishSwipe(e){const w=swipe;swipe=null;try{cv.releasePointerCapture(e.pointerId)}catch(_){}if(!w.moved){openCellPop(w.first);return}openBatchPop(w.ids)}
 function harvestAll(){if(batch||swipe)return false;const js=jobs(cells.filter(q=>M.action(s.tiles[q.id],now)==="harvest").map(q=>q.id));if(!js.length)return false;closePopup();enqueue(js,js.length>1);return true}
 readyEl.onclick=()=>{if(readyEl.dataset.action==="harvest")harvestAll()};
 // Context popup: only the field's single next action, plus seed choice when sowing.
 const stage=$("base-stage"),pop=document.createElement("div"),popSeeds=document.createElement("div"),popText=document.createElement("div"),popAct=document.createElement("button");
 pop.id="farm-cell-pop";pop.className="farm-cell-pop";pop.hidden=true;popSeeds.className="farm-cell-seeds";popText.className="farm-cell-text";popAct.id="farm-cell-act";popAct.type="button";pop.append(popText,popSeeds,popAct);stage?.append?.(pop);
 // V0.34.0: after swiping across fields, choose what to do (sow which crop / water / harvest) instead of running every next action.
 const bpop=document.createElement("div");bpop.id="farm-batch-pop";bpop.hidden=true;stage?.append?.(bpop);let batchIds=null;
 function openBatchPop(ids){batchIds=[...new Set(ids)].filter(id=>plotOn(id));if(!batchIds.length){setMessage("划过的农田暂时没有可执行的作业。");return}renderBatchPop()}
 function renderBatchPop(){if(!batchIds){bpop.hidden=true;return}const by={plant:[],water:[],harvest:[]};for(const id of batchIds){const op=M.action(s.tiles[id],now);if(by[op]&&!queue.some(j=>j.id===id)&&active?.id!==id)by[op].push(id)}
  bpop.textContent="";const head=document.createElement("div");head.className="farm-cell-text";head.textContent="已选 "+batchIds.length+" 格农田";bpop.append(head);let any=false;
  const btn=(txt,fn,dis)=>{const b=document.createElement("button");b.type="button";b.textContent=txt;b.disabled=!!dis;b.onclick=fn;bpop.append(b);return b};
  if(by.plant.length){any=true;const row=document.createElement("div");row.className="farm-cell-seeds";for(let i=0;i<C.names.length;i++){if(!(s.harvestMask&(1<<i))&&!s.seeds[i])continue;const b=document.createElement("button");b.type="button";b.textContent=C.names[i]+" ×"+s.seeds[i];b.disabled=!s.seeds[i];b.setAttribute("aria-pressed",String(i===currentCrop()));b.onclick=()=>{seed.value=String(i);renderBatchPop()};row.append(b)}bpop.append(row);
   btn("播种 "+C.names[currentCrop()]+"（"+by.plant.length+" 格）",()=>runBatch(by.plant,"plant"),!s.seeds[currentCrop()])}
  if(by.water.length){any=true;btn("浇水（"+by.water.length+" 格）",()=>runBatch(by.water,"water"))}
  if(by.harvest.length){any=true;btn(storeFull()?"收获（储物已满）":"收获（"+by.harvest.length+" 格）",()=>runBatch(by.harvest,"harvest"),storeFull())}
  if(!any){head.textContent="这 "+batchIds.length+" 格农田暂时没有可做的作业"}btn("取消",()=>{batchIds=null;bpop.hidden=true});bpop.hidden=false;
  try{const ids=batchIds,last=cells[ids[ids.length-1]],cr=cv.getBoundingClientRect(),sr=stage.getBoundingClientRect(),sx=(last.x-(A.cameraX?.()||0))/W,sy=(last.top-(A.cameraY?.()||0))/H,half=(bpop.offsetWidth||140)/2,lx=cr.left-sr.left+2+sx*(cr.width-4);bpop.style.left=Math.round(Math.max(half+2,Math.min(sr.width-half-2,lx)))+"px";bpop.style.top=Math.round(cr.top-sr.top+2+sy*(cr.height-4))+"px"}catch(_){}}
 function chooseBatch(op){if(!batchIds)return false;const by={};for(const id of batchIds){const o=M.action(s.tiles[id],now);if(o&&!(o==="harvest"&&storeFull()))(by[o]||=[]).push(id)}op=op||Object.keys(by)[0];if(!by[op])return false;runBatch(by[op],op);return true}
 function runBatch(ids,op){const js=jobs(ids).filter(j=>j.op===op);batchIds=null;bpop.hidden=true;if(js.length)enqueue(js,js.length>1);else setMessage(op==="harvest"&&storeFull()?fullMessage():"这些农田暂时不能"+labels[op]+"。")}
 // V0.29.9: short speech bubble over a tapped crop (e.g. storage full), so the reason is seen where the player tapped.
 const tip=document.createElement("div");tip.id="farm-cell-tip";tip.hidden=true;tip.setAttribute("role","status");stage?.append?.(tip);let tipTimer=0;
 function cellTip(q,text){tip.textContent=text;tip.hidden=false;try{const cr=cv.getBoundingClientRect(),sr=stage.getBoundingClientRect(),sx=(q.x-(A.cameraX?.()||0))/W,sy=(q.top-(A.cameraY?.()||0))/H,half=Math.min(115,(tip.offsetWidth||180)/2),lx=cr.left-sr.left+2+sx*(cr.width-4);tip.style.left=Math.round(Math.max(half+4,Math.min(sr.width-half-4,lx)))+"px";tip.style.top=Math.round(cr.top-sr.top+2+sy*(cr.height-4))+"px"}catch(_){}clearTimeout(tipTimer);tipTimer=setTimeout(()=>{tip.hidden=true},3200)}
 // V0.47.0 lab crops (index ≥ 4) stay hidden until the player has their seeds, stock or a harvest.
 function cropKnown(i){return i<4||!!(s.harvestMask&(1<<i))||s.seeds[i]>0||s.stock[i]>0}
 const popSeedButtons=C.names.map((name,i)=>{const b=document.createElement("button");b.type="button";b.className="farm-cell-seed";b.onclick=()=>{seed.value=String(i);if(cellPop)act(cellPop)};popSeeds.append(b);return b});
 popAct.onclick=()=>{if(cellPop)act(cellPop)};
 function act(q){closeCellPop();chooseCell(q)}
 function openCellPop(q){cellPop=q;openSec=null;planRow.dataset.sig="";if(s.tiles[q.id]&&M.action(s.tiles[q.id],now)==="plant"&&!s.seeds[currentCrop()]){const k=s.seeds.findIndex(n=>n>0);if(k>=0)seed.value=String(k)}refresh(true)}
 // V0.36.0: in the story, each field carries its own planting plan that robots (Lv.2+) follow.
 const planRow=document.createElement("div");planRow.className="farm-plan-row";
 // V0.39.1: story popup = two folding sections「我来种」(astronaut) and「机器人托管」; only one open at a time, both closed when the popup opens.
 const secMine=document.createElement("button"),secBot=document.createElement("button"),mineBody=document.createElement("div");let openSec=null;
 secMine.type=secBot.type="button";secMine.className=secBot.className="farm-sec";mineBody.className="farm-sec-body";
 secMine.onclick=()=>{openSec=openSec==="mine"?null:"mine";renderCellPop()};secBot.onclick=()=>{openSec=openSec==="bot"?null:"bot";renderCellPop()};
 try{pop.insertBefore(planRow,popSeeds);pop.insertBefore(secMine,popSeeds);pop.insertBefore(mineBody,popSeeds);mineBody.append(popSeeds,popAct);pop.append(secBot)}catch(_){pop.append?.(planRow)}
 const robotMode=()=>STORY()&&agri.r.unlocked;
 function giveToRobot(k){const free=allBots().filter(h=>!h.r.upg&&robotPlotsOf(h).length<4).sort((a,b)=>robotPlotsOf(a).length-robotPlotsOf(b).length);const h=free[0];if(!h){setMessage("机器人都已管满 4 块田，先在工作站再造一台，或给某台机器人腾出位置。");return}h.r.plots=[...robotPlotsOf(h),k];advanceAll(Date.now());for(const o of allBots())syncStory(o);save();setMessage((k+1)+" 号田交给农业机器人 #"+(allBots().indexOf(h)+1)+" 托管。")}
 function renderPlanRow(q){const k=Math.floor(q.id/4),rm=robotMode();if(!rm){planRow.hidden=true;return}const md=modeOf(k),cur=planOf(k),ac=autoCrop(),lv=Math.max(0,...allBots().filter(h=>h.r.unlocked).map(h=>h.r.level|0));
  const sig=[k,md,lv,cur,ac,s.seeds.map(x=>x>0?1:0).join(""),s.harvestMask].join("|");planRow.hidden=false;if(planRow.dataset.sig===sig)return;planRow.dataset.sig=sig;planRow.textContent="";
  const btn=(txt,fn,cls)=>{const b=document.createElement("button");b.type="button";b.textContent=txt;if(cls)b.className=cls;b.onclick=fn;return b},line=txt=>{const d=document.createElement("div");d.className="farm-plan-note";d.textContent=txt;return d};
  const redo=()=>{for(const h of allBots())syncStory(h);save();planRow.dataset.sig="";renderPlanRow(q);renderCellPop()};
  const seg=document.createElement("div");seg.className="farm-mode";for(const [m,txt] of [["self","我自己种"],["robot","交给机器人"]]){const b=btn(txt,()=>{if(modeOf(k)===m)return;s.plotMode[k]=m;advanceAll(Date.now());setMessage((k+1)+" 号田"+(m==="self"?"改为你亲手照料，机器人不再来。":"交给机器人照料。"));redo()},"farm-sec");b.setAttribute("aria-pressed",String(md===m));seg.append(b)}planRow.append(seg);
  if(md!=="robot")return;
  const pick=document.createElement("div");pick.className="farm-plan-pick";const sel=document.createElement("select");sel.setAttribute("aria-label","这块田种什么");
  const opts=[...C.names.map((nm,i)=>[i,nm+(s.seeds[i]>0?"":"（无种子）")]).filter(([i])=>(s.harvestMask&(1<<i))||s.seeds[i]>0||cur===i),[-1,"不种"]];
  for(const [i,nm] of opts){const op=document.createElement("option");op.value=String(i);op.textContent=nm;sel.append(op)}
  const autoOn=cur===-2;sel.value=String(autoOn?(ac>=0?ac:-1):cur);sel.disabled=autoOn;sel.onchange=()=>{s.plotPlan[k]=Number(sel.value);redo()};
  const au=btn("自动分配",()=>{s.plotPlan[k]=autoOn?(ac>=0?ac:-1):-2;redo()});au.setAttribute("aria-pressed",String(autoOn));pick.append(sel,au);planRow.append(pick);
  planRow.append(line(lv>=3?"浇水、播种、收获都由机器人负责"+(autoOn&&ac>=0?"；自动分配现在种"+C.names[ac]:"")+"。":lv>=2?"机器人会浇水、播种；收获还要你来（机器人升到 Lv.3 后自动收）。":"机器人目前只浇水；播种和收获还要你来（升到 Lv.2 会播种）。"))}
 function closeCellPop(){if(batchIds){batchIds=null;bpop.hidden=true}if(!cellPop)return;cellPop=null;pop.hidden=true}
 function renderCellPop(busy){
  if(!cellPop||batch||(active?.id===cellPop.id)||queue.some(j=>j.id===cellPop.id)){pop.hidden=true;cellPop=null;return}
  const q=cellPop,t=s.tiles[q.id],op=M.action(t,now);pop.hidden=false;popSeeds.hidden=op!=="plant";
  popText.textContent=op?"农田 "+(q.id+1):t.phase==="growing"?"生长中 · 约 "+dur(M.readyAt(t)-now):"暂无作业";
  renderPlanRow(q);
  const rm=robotMode();pop.classList.toggle("wide",rm);secMine.hidden=true;secBot.hidden=true;mineBody.hidden=!op;if(rm&&op)popText.textContent="农田 "+(q.id+1)+" 种植情况";else if(rm)popText.textContent="农田 "+(q.id+1)+" · "+popText.textContent;
  popAct.hidden=!op;popAct.textContent=op==="plant"?"播种 "+C.names[currentCrop()]+" ×"+s.seeds[currentCrop()]:op?labels[op]:"";popAct.disabled=!!op&&!M.can(s,q.id,op,currentCrop(),now);popAct.dataset.op=op||"";
  for(let i=0;i<popSeedButtons.length;i++){const b=popSeedButtons[i];b.hidden=!cropKnown(i);b.textContent=C.names[i]+" ×"+s.seeds[i];b.disabled=!s.seeds[i];b.setAttribute("aria-pressed",String(i===currentCrop()))}
  try{const cr=cv.getBoundingClientRect(),sr=stage.getBoundingClientRect(),sx=(q.x-(A.cameraX?.()||0))/W,sy=(q.top-(A.cameraY?.()||0))/H;const half=(pop.offsetWidth||110)/2,lx=cr.left-sr.left+2+sx*(cr.width-4);pop.style.left=Math.round(Math.max(half+2,Math.min(sr.width-half-2,lx)))+"px";pop.style.top=Math.round(Math.max((pop.offsetHeight||0)+8,cr.top-sr.top+2+sy*(cr.height-4)))+"px"}catch(_){}
 }
 cv.addEventListener("pointercancel",e=>{if(drag&&drag.id===e.pointerId){drag=null;selected=[];refresh(true)}if(swipe&&swipe.id===e.pointerId){swipe=null;refresh(true)}});
 cv.addEventListener("pointerdown",()=>{if(cellPop&&!swipe)closeCellPop()});
 function pointerUp(e,x,y){
  if(assign){e.stopImmediatePropagation();swipe=null;assignTap(x,y);return true}
  if(swipe&&swipe.id===e.pointerId){e.stopImmediatePropagation();finishSwipe(e);return true}
  if(batch){if(drag&&drag.id===e.pointerId){selectRect(x,y);drag=null;try{cv.releasePointerCapture(e.pointerId)}catch(_){}}e.stopImmediatePropagation();return true}
  if(STORY()&&agri.r.unlocked){const h=botAt(x,y);if(h){e.stopImmediatePropagation();closePopup();openRobotPop(h);return true}}if(rpopBot){rpop.hidden=true;rpopBot=null}
  closePopup();const q=hit(x,y);
  // V0.34.0: while the astronaut works, taps off the field fall through to buildings (e.g. the mining station).
  if(!q)return false;
  e.stopImmediatePropagation();if(!s.opened){setMessage("先打开种子箱。");return true}
  openCellPop(q);return true;
 }
 function chooseCell(q){const js=jobs([q.id]);if(js.length)enqueue(js,false);else{const t=s.tiles[q.id];if(M.action(t,now)==="harvest"&&storeFull()){setMessage(fullMessage());cellTip(q,fullMessage());return}setMessage(t.phase==="growing"?"作物尚未成熟。":t.phase==="tilled"?"这种种子不足，请选择其他品种。":"目前没有可执行的作业。")}}
 function startNext(at){
  while(!active&&queue.length){const j=queue.shift();if(!M.can(s,j.id,j.op,j.crop,at)){message="部分地块状态或种子数量变化，已跳过不可执行作业。";continue}if(j.op==="harvest"&&storeFull()){message=fullMessage();continue}
   const p=service(cells[j.id]);if(!roadNav.go(player,p.x,p.y)){message="作业道路不可达，已跳过该地块。";continue}
   active={...j,phase:"walk",elapsed:0};
  }
 }
 function beginWork(){active.phase="work";active.elapsed=0;if(active.op==="water")player.dir=cells[active.id].y>=player.y?0:3}
 function completeWork(at){if(active.op==="harvest"){active.carry=s.tiles[active.id].crop;active.phase="deliver";const dp=depot();if(!roadNav.go(player,dp.x,dp.y)){active=null;message="仓库道路不可达，作物保留。"}}else finish(at)}
 function finish(at){const j=active;active=null;if(capApply(s,j.id,j.op,j.crop,at)){globalThis.MarsAudio?.play(j.op);if(j.batch)s.batchDone=true;message=labels[j.op]+"完成"+(j.op==="harvest"?(lastWaste?"，储物已满，多出的 "+lastWaste+" 份放不下浪费了":"，农产品已入库"):"");return true}message="作业状态已变化，未重复结算。";return false}
 function distanceLeft(){let d=0,x=player.x,y=player.y;for(const p of player.route||[]){d+=Math.hypot(p.x-x,p.y-y);x=p.x;y=p.y}return d}
 // One event timeline for both foreground and offline work.
 function advanceWork(at,offline=false){
  now=at;if(held)return false;
  let completed=0,delivered=0,counts={},changed=false;replaying=true;
  try{
   window.MarsOffline.run(lastWork,at,(cursor,budget)=>{
    if(!active){startNext(cursor);changed=true;if(!active)return null}
    const j=active,work=j.phase==="work";
    const ms=work?Math.max(0,(duration(j)-j.elapsed)*1000):(roadNav.timeLeft?roadNav.timeLeft(player,36):distanceLeft()/36)*1000;
    const used=Math.min(budget,ms);
    if(work)j.elapsed+=used/1000;else roadNav.step(player,used/1000);
    if(used+1e-6<ms)return null;
    const eventAt=cursor+used;
    changed=advanceAll(eventAt)||changed;
    if(!work){if(j.phase==="walk")beginWork();else if(finish(eventAt)){completed++;delivered++;counts.harvest=(counts.harvest||0)+1}}
    else if(j.op==="harvest")completeWork(eventAt);
    else {const ok=finish(eventAt);if(ok){completed++;counts[j.op]=(counts[j.op]||0)+1}}
    changed=true;return used;
   });
   changed=advanceAll(at)||changed;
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
  held=!!value;pauseAll(value,at);lastWork=now=at;if(active||queue.length||agri.r.unlocked)save();
 }
 function tick(dt,paused){
  now=Date.now();terminal.tick(now);botUpgradeTick(now);if(rpopBot&&!rpop.hidden&&Math.floor(now/1000)!==Math.floor((now-dt*1000)/1000))renderRobotPop();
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
 function field(p){if(!s.opened)return true;for(const q of cells.filter(v=>v.p===p)){const t=s.tiles[q.id],stage=M.stage(t,now);if(t.phase!=="raw"){pixelRect(q.left+2,q.top+7,14,2,t.phase==="growing"?"#593e32":"#65402f");pixelRect(q.left+3,q.top+5,12,1,"#a56b46")}if(stage>=0&&!(active?.id===q.id&&active.phase==="deliver")&&!(agri.r.task?.id===q.id&&agri.r.task.phase==="deliver")){const id="Dgrowth_"+String(t.crop*4+stage).padStart(2,"0");movingShadow(id,q.x,q.y);draw(id,q.x,q.y);if(stage===3){pixelRect(q.x-1,q.y-15,2,2,"#f5db83",false)}else if(t.phase==="dry"||M.thirsty?.(t,now)){pixelRect(q.x+5,q.y-10,2,3,"#82a5b7",false)}}}return true}
 // Ground markers and crop progress must be painted before world actors.
 function groundOverlay(){if(!s.opened)return;const g=M.guide(s,now,review);const mark=(q,col)=>{const x=q.left,y=q.top,w=q.w,h=q.h,k=3;c.fillStyle=col;for(const [a,b,dx,dy] of [[x,y,1,1],[x+w-1,y,-1,1],[x,y+h-1,1,-1],[x+w-1,y+h-1,-1,-1]]){c.fillRect(dx>0?a:a-k+1,b,k,1);c.fillRect(a,dy>0?b:b-k+1,1,k)}};
  if(batch)for(const q of cells)mark(q,selected.includes(q.id)?"#b6ed8b":"#b98b66");
  if(swipe?.moved)for(const id of swipe.ids)mark(cells[id],"#b6ed8b");
  if(cellPop&&!active)mark(cellPop,"#f5db83");
  for(const q of cells)if(M.action(s.tiles[q.id],now)==="harvest"&&active?.id!==q.id){mark(q,Math.floor(now/500)%2?"#c6f68e":"#76b85c");pixelRect(q.x-2,q.top-3,4,2,"#c6f68e",false)}
  if(s.guide&&g.id>=0&&!batch&&!active&&!queue.length&&g.key!=="wait"){const col=Math.floor(now/500)%2?"#a9ea7d":"#639d52";mark(cells[g.id],col);}
  if(active){mark(cells[active.id],"#f5db83");if(active.phase==="work"){const q=cells[active.id];pixelRect(q.x-4,q.y-17,8,2,"#4c302a",false);pixelRect(q.x-4,q.y-17,Math.max(1,Math.floor(8*active.elapsed/duration(active))),2,"#a9ea7d",false)}}
 }
 function warehouseVisitors(){const robot=robotActor();return [{x:player.x,y:player.y,delivering:active?.phase==="deliver"},...(robot?[{x:robot.x,y:robot.y,delivering:agri.r.task?.phase==="deliver"}]:[]),...(robot?helpers.filter(h=>h.r.unlocked&&!h.r.inside).map(h=>({x:h.actor.x,y:h.actor.y,delivering:h.r.task?.phase==="deliver"})):[])]}
 function robotActor(){return agri.r.unlocked&&!agri.r.inside&&(!window.MarsBaseHas||window.MarsBaseHas("robot"))?agri.actor:null}
 function robotEffect(R=agri){if(R===agri?!robotActor():(!R.r.unlocked||R.r.inside))return;const a=R.actor,j=R.r.task;pixelRect(a.x-3,a.y-10,6,4,"#493831",false);pixelRect(a.x-2,a.y-9,4,2,j?.op==="harvest"?"#d8ae67":j?.op==="plant"?"#9db578":"#82a5b7",false);
  if(!j||j.phase==="walk")return;if(j.phase==="deliver"){draw("D05_"+String(j.crop).padStart(2,"0"),a.x+5,a.y-8);return}const q=cells[j.id],p=j.elapsed/(j.op==="harvest"?C.agri.harvestSeconds:j.op==="plant"?C.agri.plantSeconds:C.agri.waterSeconds);if(j.op==="harvest"){pixelRect(q.x-4+Math.floor(p*7),q.y-5,4,1,"#d7bd9f",false);return}
  for(let i=0;i<4;i++){const v=(p*3+i/4)%1;pixelRect(Math.round(a.x+(q.x-a.x)*v),Math.round(a.y-7+(q.y-a.y+2)*v-7*v*(1-v)),1,j.op==="plant"?1:2,j.op==="plant"?"#e3bd76":"#85b6c2",false)}
 }
 // Map attention bubble above the robot station (V0.29.6: follows the freely placed station; data config is the fallback).
 function robotBubble(){if(!robotAlert||(window.MarsBaseHas&&!window.MarsBaseHas("robot")))return;const b=A.robotBubbleAt?.()||C.mapBubbles?.robotStation||{x:182,y:236},bob=Math.floor(now/400)%2,x=b.x-5,y=b.y-bob;pixelRect(x,y,11,9,"#3e2b27",false);pixelRect(x+1,y+1,9,7,"#efe1c4",false);pixelRect(x+4,y+9,3,1,"#3e2b27",false);pixelRect(x+5,y+10,1,1,"#3e2b27",false);pixelRect(x+5,y+2,1,3,"#d0722f",false);pixelRect(x+5,y+6,1,1,"#d0722f",false)}
 function openRobot(){if(!agri.ready()){setMessage("机器人工作站：累计收获入库 "+C.agri.unlockHarvests+" 格并完成一次批量作业后解锁。");return false}if(active||queue.length||batch){setMessage("作业进行中，完成后再打开机器人工作站。");return false}botBtn.onclick();return popup==="robot"}
 function openStock(){if(batch)return false;setPopup("stock");refresh(true);return true} // V0.29.10: stock can be viewed while the astronaut works
 // Held tools and carried produce stay above the actor, separate from ground markers.
 // V0.39.0: a robot without fields asks to be tapped.
 // V0.39.1: a small triangular flag (astronaut-suit orange since V0.39.2) on the bottom-right corner of every robot-managed field; 4 dots on each robot (green = fields it manages).
 // V0.42.0: every built plot gets a small flag on its bottom-right corner — orange =「我自己种」, light grey-blue =「交给机器人」 (only once robots exist).
 function robotMarks(){if(!STORY()||!agri.r.unlocked)return;for(const k of builtPlots()){const p=plots[k];if(!p)continue;const x=Math.round(p.x+38),y=Math.round(p.y+16),rb=modeOf(k)==="robot",hi=rb?"#b9c8d4":"#d26234",lo=rb?"#7f95a6":"#a0432b";
   pixelRect(x,y-1,1,10,"#2a2427",false);pixelRect(x-5,y,5,1,hi,false);pixelRect(x-4,y+1,4,1,hi,false);pixelRect(x-3,y+2,3,1,lo,false);pixelRect(x-2,y+3,2,1,lo,false);pixelRect(x-6,y,1,1,"#2a2427",false);pixelRect(x-5,y+1,1,1,"#2a2427",false);pixelRect(x-4,y+2,1,1,"#2a2427",false);pixelRect(x-3,y+3,1,1,"#2a2427",false);pixelRect(x-2,y+4,2,1,"#2a2427",false)}}
 // V0.40.1: progress bars above the workstation for robots being upgraded inside it.
 function upgradeBars(){if(!STORY())return;const ups=allBots().map((h,i)=>({h,i})).filter(o=>o.h.r.upg);if(!ups.length)return;const at=A.robotBubbleAt?.();if(!at)return;
  ups.forEach(({h,i},j)=>{const u=h.r.upg,span=Math.max(1,u.until-(u.from||u.until-60000)),f=Math.max(0,Math.min(1,1-(u.until-now)/span)),x=Math.round(at.x-14),y=Math.round(at.y-6-j*7);
   pixelRect(x-1,y-1,30,5,"#1b2425",false);pixelRect(x,y,28,3,"#4c4540",false);pixelRect(x,y,Math.max(1,Math.round(28*f)),3,"#cf7943",false);pixelRect(x,y,Math.max(1,Math.round(28*f)),1,"#e3a06a",false);
   c.save();c.font="5px monospace";c.fillStyle="#efe1c4";c.textBaseline="middle";c.fillText("#"+(i+1)+"↑Lv."+u.to,x+30,y+1.5);c.restore()})}
 function taskBubbles(){robotMarks();upgradeBars();return;for(const h of allBots()){if(h.r.inside||h.r.upg||robotPlotsOf(h).some(k=>plotOn(k*4)))continue;const a=h.actor,txt="点我分配任务",bob=Math.floor(now/500)%2;c.save();c.font="6px sans-serif";const w=Math.ceil(c.measureText(txt).width)+6,x=Math.round(a.x-w/2),y=Math.round(a.y-24-bob);
  c.fillStyle="#3e2b27";c.fillRect(x-1,y-1,w+2,11);c.fillStyle="#efe1c4";c.fillRect(x,y,w,9);c.fillStyle="#3e2b27";c.fillRect(Math.round(a.x)-1,y+10,3,2);c.fillStyle="#3e2b27";c.textBaseline="middle";c.fillText(txt,x+3,y+5);c.restore()}}
 // V0.48.0 robot level marks: Lv.2 green head lamp + seed pouch, Lv.3 gold lamp, gold trim and harvest basket; a bobbing ↑ when an upgrade can start now.
 function levelMarks(){if(!robotActor())return;const t=performance.now()/1000;for(const h of allBots()){if(!h.r.unlocked||h.r.inside)continue;const a=h.actor,x=Math.round(a.x),y=Math.round(a.y),lv=h.r.level|0,R=(px,py,w,hh,col)=>pixelRect(x+px,y+py,w,hh,col,false);
  if(lv>=2){const on=Math.floor(t*2+x)%3!==0,lc=lv>=3?"#f2cf63":"#8fe36b";R(-1,-35,2,3,"#2a2427");R(-1,-35,2,2,on?lc:"#4c4540");R(-15,-14,4,6,"#2a2427");R(-14,-13,2,4,"#9db578");R(-14,-13,2,1,"#c5d79c")}
  if(lv>=3){R(-7,-23,14,1,"#f2cf63");R(-11,-17,21,1,"#d8a545");R(10,-15,5,6,"#2a2427");R(11,-14,3,4,"#c9934e");R(11,-12,3,1,"#9a6a35")}
  const up=lv<3&&!h.r.upg&&!!A.robotUpgradeInfo?.(lv+1)?.ok;if(up){const b=Math.round(Math.sin(t*4)*1.5),yy=-43+b;R(-1,yy,2,1,"#2a2427");R(-2,yy+1,4,1,"#2a2427");R(-3,yy+2,6,1,"#2a2427");R(-1,yy+3,2,3,"#2a2427");R(-1,yy+1,2,1,"#b6e99c");R(-2,yy+2,4,1,"#b6e99c");R(0,yy+3,1,2,"#b6e99c")}}}
 function overlay(){robotBubble();taskBubbles();levelMarks();if(!s.opened)return;drawAssign();robotEffect();if(robotActor())for(const h of helpers)robotEffect(h);if(!active)return;watering();if(active.phase==="deliver")draw("D05_"+String(active.carry).padStart(2,"0"),player.x+6,player.y-6);
 }
 // V0.32.0 extra agri robots: each has its own runtime state in s.helpers[i] (via a proxy), copies the first robot's settings and skips cells another worker has claimed.
 s.helpers=Array.isArray(s.helpers)?s.helpers.slice(0,8):[];
 function helperProxy(i){return new Proxy(s,{get:(o,k)=>k==="agri"?o.helpers[i]:o[k],set:(o,k,v)=>{if(k==="agri")o.helpers[i]=v;else o[k]=v;return true},deleteProperty:(o,k)=>{if(k==="agri")o.helpers[i]=null;else delete o[k];return true}})}
 function syncHelper(h){const r=agri.r,q=h.r;if(!q.unlocked)return;for(const k of ["enabled","held","level","waterOn","plantOn","harvestOn","mask"])q[k]=r[k];q.plan=r.plan.slice();if(r.scope){q.scope=r.scope;q.managed=(r.managed||[]).slice();q.excluded=(r.excluded||[]).slice();q.cellPlan=r.cellPlan||{}}else{delete q.scope;delete q.managed;delete q.excluded;delete q.cellPlan}}
 function makeHelper(i,at){let h=null;h=window.createMarsAgri(helperProxy(i),C,MC,A.robotNav||roadNav,cells,service,id=>active?.id===id||queue.some(j=>j.id===id)||agri.r.task?.id===id||helpers.some(o=>o!==h&&o.r.task?.id===id),at);if(!h.r.unlocked&&agri.r.unlocked){h.activate(at,true);h.r.at=at;if(STORY()){h.r.level=1;h.r.plots=[]}}syncBot(h);return h}
 for(let i=0;i<s.helpers.length;i++)helpers.push(makeHelper(i,now));
 // V0.36.0 story robots: every robot owns up to 4 plots, its own level (≤ workstation level) and upgrades; crops are planned per plot (s.plotPlan).
 s.plotPlan=Array.isArray(s.plotPlan)?s.plotPlan:[];
 const allBots=()=>[agri,...helpers].filter(h=>h.r.unlocked);
 function builtPlots(){return plots.map((p,k)=>k).filter(k=>plotOn(k*4))}
 function robotPlotsOf(h){if(!Array.isArray(h.r.plots))h.r.plots=[];return h.r.plots}
 function claimFree(h){const taken=new Set(allBots().filter(o=>o!==h).flatMap(robotPlotsOf)),mine=robotPlotsOf(h);for(const k of builtPlots())if(mine.length<4&&!taken.has(k)&&!mine.includes(k))mine.push(k)}
 // V0.42.0: no per-robot fields. Each plot is「我自己种」(self) or「交给机器人」(robot); all robots share every robot plot (reserved() keeps two robots off the same cell).
 function modeOf(k){const v=s.plotMode?.[k];return v==="self"||v==="robot"?v:(agri.r.unlocked?"robot":"self")}
 function poolPlots(){return builtPlots().filter(k=>modeOf(k)==="robot")}/* hoisted: helpers are rebuilt (and synced) before this line runs */
 function syncStory(h){const r=h.r;if(!r.unlocked)return;const ps=poolPlots();r.scope="custom";r.managed=ps.flatMap(k=>[0,1,2,3].map(i=>k*4+i));r.excluded=[];r.plan=[-1,-1,-1,-1];const cp={},auto=autoCrop();for(const id of r.managed){const v=planOf(Math.floor(id/4)),c=v===-2?auto:v;if(Number.isInteger(c)&&c>=0&&c<C.names.length)cp[id]=c}r.cellPlan=cp;r.waterOn=true;r.plantOn=r.level>=2;r.harvestOn=r.level>=3;if(!r.upg)r.enabled=true;else r.enabled=false}
 // V0.39.0: a plot's plan is a crop, -1 (不种) or -2 (系统自动分配, the default): the crop with the least stock among those with seeds.
 function planOf(k){const v=s.plotPlan[k];return Number.isInteger(v)&&v>=-2&&v<C.names.length?v:-2}
 function autoCrop(){let best=-1;for(let i=0;i<C.names.length;i++)if(s.seeds[i]>0&&(best<0||s.stock[i]<s.stock[best]))best=i;return best}
 const ownerOf=k=>modeOf(k)==="robot"&&agri.r.unlocked?agri:null;
 // V0.39.0: idle story robots wait beside their first field, or outside the workstation (side by side) when they have none.
 globalThis.MarsAgriPark=r=>{if(!STORY()||r.upg)return null;const bots=allBots(),i=bots.findIndex(h=>h.r===r);if(i<0)return null;const hm=C.agri.home;return {x:hm.x-16+i*11,y:hm.y+8}};
 function storyMigrate(){if(!STORY())return;if(!Array.isArray(s.plotMode)){s.plotMode=[];if(agri.r.unlocked){const owned=new Set(allBots().flatMap(h=>Array.isArray(h.r.plots)?h.r.plots:[]));for(const k of builtPlots())s.plotMode[k]=owned.has(k)?"robot":"self"}}for(const h of allBots()){if(Array.isArray(h.r.plots))continue;h.r.plots=h.r.scope==="custom"?[...new Set((h.r.managed||[]).map(id=>Math.floor(id/4)))].filter(k=>plotOn(k*4)).slice(0,4):[];if(!h.r.plots.length)claimFree(h)}if(agri.r.unlocked){s.robotGuide="done";s.robot2Guide=s.robot2Guide||"done"}}
 function botUpgradeTick(at){for(const h of allBots()){const u=h.r.upg;if(u&&at>=u.until){h.r.level=u.to;delete h.r.upg;h.r.enabled=true;setMessage("农业机器人 #"+(allBots().indexOf(h)+1)+" 升级到 Lv."+u.to+(u.to>=3?"：可以自动收获入库了。":u.to>=2?"：可以按田里的种植计划自动播种了。":"。"));save()}}}
 function robotInfo(){return allBots().map((h,i)=>({n:i+1,level:h.r.level|0,plots:robotPlotsOf(h).map(k=>k+1),upg:h.r.upg?{to:h.r.upg.to,left:Math.max(0,h.r.upg.until-now)}:null,busy:!!h.r.task}))}
 function activateStory(at){if(agri.r.unlocked||!agri.ready())return false;agri.activate(at,true);agri.r.level=1;agri.r.plots=[];s.robotGuide="done";s.robot2Guide="done";syncStory(agri);save();refresh(true);return true}
 function upgradeBot(h,at){const to=(h.r.level|0)+1;if(h.r.upg||to>3)return false;const ok=A.robotUpgrade?.(to);if(!ok)return false;advanceAll(at);h.r.upg={to,from:at,until:at+ok.ms};h.r.enabled=false;save();setMessage("农业机器人 #"+(allBots().indexOf(h)+1)+" 回工作站升级，约 "+Math.round(ok.ms/60000)+" 分钟。");return true}
 // Robot popover (tap a robot on the map) and plot-assignment mode (tap fields, then 确定).
 const rpop=document.createElement("div");rpop.id="robot-pop";rpop.hidden=true;stage?.append?.(rpop);let rpopBot=null;
 const abar=document.createElement("div");abar.id="assign-bar";abar.hidden=true;stage?.append?.(abar);let assign=null;
 function botAt(x,y){for(const h of allBots()){if(h.r.inside)continue;const a=h.actor;if(Math.hypot(a.x-x,a.y-6-y)<12)return h}return null}
 function openRobotPop(h){rpopBot=h;renderRobotPop()}
 function renderRobotPop(){const h=rpopBot;if(!h||!h.r.unlocked){rpop.hidden=true;rpopBot=null;return}const i=allBots().indexOf(h)+1,r=h.r,lv=r.level|0,abil=["","只负责浇水","浇水 · 播种","浇水 · 播种 · 收获"][lv]||"";rpop.textContent="";
  const head=document.createElement("div");head.className="farm-cell-text";head.textContent="农业机器人 #"+i+" · Lv."+lv+"（"+abil+"）";const sub=document.createElement("div");sub.className="robot-pop-sub";sub.textContent="自动照料所有「交给机器人」的田，哪里需要就去哪里。";rpop.append(head,sub);
  const btn=(txt,fn,dis)=>{const b=document.createElement("button");b.type="button";b.textContent=txt;b.disabled=!!dis;b.onclick=fn;rpop.append(b);return b};

  if(r.upg)btn("升级中 → Lv."+r.upg.to+"（还剩 "+dur(r.upg.until-now)+"）",()=>{},true);else if(lv<3){const q=A.robotUpgradeInfo?.(lv+1);btn(q?.text||"升级",()=>{if(upgradeBot(h,Date.now())){globalThis.MarsAudio?.play("upgrade");rpop.hidden=true;rpopBot=null}},!q?.ok)}
  btn("关闭",()=>{rpop.hidden=true;rpopBot=null});rpop.hidden=false;
  try{const a=h.actor,cr=cv.getBoundingClientRect(),sr=stage.getBoundingClientRect(),sx=(a.x-(A.cameraX?.()||0))/W,sy=(a.y-14-(A.cameraY?.()||0))/H,half=(rpop.offsetWidth||160)/2,lx=cr.left-sr.left+2+sx*(cr.width-4);rpop.style.left=Math.round(Math.max(half+2,Math.min(sr.width-half-2,lx)))+"px";rpop.style.top=Math.round(cr.top-sr.top+2+sy*(cr.height-4))+"px"}catch(_){}}
 function startAssign(h){assign={h,set:new Set(robotPlotsOf(h))};renderAssign()}
 function renderAssign(){if(!assign){abar.hidden=true;return}abar.textContent="";const tx=document.createElement("span");
  if(assign.ask!=null){const k=assign.ask,o=ownerOf(k);tx.textContent=(k+1)+" 号田归农业机器人 #"+(allBots().indexOf(o)+1)+" 管，要转过来吗？";const yes=document.createElement("button");yes.type="button";yes.textContent="转过来";yes.onclick=()=>{assign.set.add(k);assign.ask=null;renderAssign()};const nob=document.createElement("button");nob.type="button";nob.textContent="不用";nob.onclick=()=>{assign.ask=null;renderAssign()};abar.append(tx,yes,nob);abar.hidden=false;return}
  tx.textContent="请在地图上点选农田（农业机器人 #"+(allBots().indexOf(assign.h)+1)+"）："+assign.set.size+"/4";
  const ok=document.createElement("button");ok.type="button";ok.textContent="确定";ok.onclick=()=>{const ks=[...assign.set];for(const o of allBots())if(o!==assign.h)o.r.plots=robotPlotsOf(o).filter(k=>!ks.includes(k));assign.h.r.plots=ks;advanceAll(Date.now());for(const o of allBots())syncStory(o);save();setMessage("农业机器人 #"+(allBots().indexOf(assign.h)+1)+" 现在负责 "+(ks.length?ks.map(k=>k+1).join("、")+" 号田，正赶过去。":"0 块田，回工作站外待命。"));assign=null;renderAssign()};
  const no=document.createElement("button");no.type="button";no.textContent="取消";no.onclick=()=>{assign=null;renderAssign()};abar.append(tx,ok,no);abar.hidden=false}
 function assignTap(x,y){const q=hit(x,y);if(!q||assign.ask!=null)return;const k=Math.floor(q.id/4);if(assign.set.has(k))assign.set.delete(k);else if(assign.set.size>=4){setMessage("一台机器人最多负责 4 块田。");return}else{const o=ownerOf(k);if(o&&o!==assign.h){assign.ask=k;renderAssign();return}assign.set.add(k)}renderAssign()}
 function drawAssign(){const sel=assign?assign.set:null;if(!STORY()||!agri.r.unlocked)return;if(!sel)return;const focus=assign?assign.h:rpopBot;allBots().forEach((h,i)=>{for(const k of (h===focus&&sel)?[...sel]:robotPlotsOf(h)){const p=plots[k];if(!p||!plotOn(k*4))continue;const mine=h===focus;c.strokeStyle=mine?"#b6ff8a":"rgba(239,225,196,.55)";c.lineWidth=mine?1:.5;c.strokeRect(p.x-2.5,p.y-2.5,45,30);c.fillStyle=mine?"#b6ff8a":"rgba(239,225,196,.8)";c.fillRect(p.x-2,p.y-6,7,4);c.fillStyle="#1b2425";c.font="4px monospace";c.fillText("#"+(i+1),p.x-1.5,p.y-2.8)}})}
 function addHelper(at){if(!agri.r.unlocked)return false;s.helpers.push(null);helpers.push(makeHelper(s.helpers.length-1,at));save();return true}
 storyMigrate();
 restoreWork();if(agri.r.unlocked){pauseAll(false,agri.r.held?now:agri.r.at);advanceAll(now);save()}refresh(true);
 tillBuilt();
 return {field,plotReady,soilRegions,waterPose,groundOverlay,overlay,tick,pointerUp,cancelJobs,resume,setPaused,checkpoint:save,summary:()=>({opened:!!s.opened,harvested:s.harvested|0,robotReady:agri.ready(),lesson:!!(robotTeaching()||levelTeaching()),ready:readyCount(),empty:cells.filter(q=>plotOn(q.id)&&s.tiles[q.id].phase==="tilled").length,cells:cells.filter(q=>plotOn(q.id)).length,robot:!!agri.r.unlocked,robotHarvest:!!agri.r.harvestOn,full:storeFull(),mask:s.harvestMask|0,robots:1+helpers.length}),addHelper,chooseBatch,robotInfo,activateStory,openRobotPop:i=>{const h=allBots()[i];if(h)openRobotPop(h)},batchOpen:()=>!!batchIds,canAddHelper:()=>!!agri.r.unlocked,plotEmpty:k=>[0,1,2,3].every(j=>{const t=s.tiles[k*4+j];return !t||t.crop==null||t.phase==="raw"||t.phase==="tilled"}),helperActors:()=>robotActor()?helpers.filter(h=>h.r.unlocked&&!h.r.inside).map(h=>h.actor):[],stock:()=>s.stock.slice(),takeStock:items=>{/* V0.31.0 orders */if(!items.every(q=>s.stock[q.crop]>=q.qty))return false;for(const q of items)s.stock[q.crop]-=q.qty;save();refresh(true);return true},addSeeds:(crop,n)=>{s.seeds[crop]+=n;save();refresh(true)},stockTotal,rehome:()=>agri.rehome(),relayout,hasWork:()=>!!active||queue.length>0,isBatchMode:()=>batch||!!swipe,pointerDown,openRobot,openStock,harvestAll,closePopups:closePopup,robotActor,warehouseVisitors};
};
