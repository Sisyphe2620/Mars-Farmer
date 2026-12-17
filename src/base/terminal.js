/* Reusable base dialogue presenter, independent of farm state and actions. */
window.createMarsTerminal=function createMarsTerminal(A){
 const {hint,screen,toggle,root,stage}=A;let full="",at=0,typed=0,collapsed=false;
 function tick(now){const n=Math.min(full.length,Math.floor(Math.max(0,now-at)/48)+1);if(n>typed){if(/\S/.test(full.charAt(n-1)))globalThis.MarsAudio?.play("type");const follow=screen.scrollHeight-screen.scrollTop-screen.clientHeight<24;typed=n;hint.textContent=full.slice(0,n);if(follow)screen.scrollTop=screen.scrollHeight;}const typing=String(typed<full.length);if(hint.dataset.typing!==typing)hint.dataset.typing=typing}
 // V0.48.0 a message that only changes its numbers (a countdown) updates in place: no retyping, no typing sound.
 function show(message,now){if(message===full)return;if(full&&typeof message==="string"&&message.replace(/\d+/g,"#")===full.replace(/\d+/g,"#")){const done=typed>=full.length;full=message;typed=done?full.length:Math.min(typed,full.length);hint.textContent=full.slice(0,typed);return}full=message;at=now;typed=0;hint.textContent="";screen.scrollTop=0;tick(now)}
 function complete(){typed=full.length;hint.textContent=full;hint.dataset.typing="false"}
 function collapse(value){collapsed=!!value;screen.hidden=collapsed;toggle.setAttribute("aria-expanded",String(!collapsed));toggle.textContent=collapsed?"展开":"收起"}
 // Dock placement uses a stable bottom candidate, never the current dock,
 // so reflow and typing cannot cause alternating positions.
 function place({canvas,target=null,avoidBottom=false,protectedTop=0}={}){
  if(!root?.style?.setProperty||!stage||!canvas||!root.offsetHeight)return;
  const st=stage.getBoundingClientRect(),map=canvas.getBoundingClientRect(),h=root.offsetHeight;
  if(!st.height||!map.height)return;
  const bottom=st.height-h-3;
  const upper=Math.max(3,map.top-st.top+map.height*protectedTop+4);
  const top=target?map.top-st.top+map.height*target.top:0;
  const end=target?map.top-st.top+map.height*target.bottom:0;
  const overlap=y=>target?Math.max(0,Math.min(y+h,end+6)-Math.max(y,top-6)):0;
  const useUpper=upper+h<=st.height-3&&(avoidBottom||overlap(bottom)>0)&&overlap(upper)<=overlap(bottom);
  root.style.setProperty("--sophie-upper",upper+"px");
  root.dataset.dock=useUpper?"upper":"bottom";
 }
 hint.onclick=complete;hint.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();complete()}};
 return {show,tick,complete,collapse,place,isCollapsed:()=>collapsed};
};
