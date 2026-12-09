/* Reusable base dialogue presenter, independent of farm state and actions. */
window.createMarsTerminal=function createMarsTerminal(A){
 const {hint,screen,toggle}=A;let full="",at=0,typed=0,collapsed=false;
 function tick(now){const n=Math.min(full.length,Math.floor(Math.max(0,now-at)/48)+1);if(n>typed){const follow=screen.scrollHeight-screen.scrollTop-screen.clientHeight<24;typed=n;hint.textContent=full.slice(0,n);if(follow)screen.scrollTop=screen.scrollHeight;}const typing=String(typed<full.length);if(hint.dataset.typing!==typing)hint.dataset.typing=typing}
 function show(message,now){if(message===full)return;full=message;at=now;typed=0;hint.textContent="";screen.scrollTop=0;tick(now)}
 function complete(){typed=full.length;hint.textContent=full;hint.dataset.typing="false"}
 function collapse(value){collapsed=!!value;screen.hidden=collapsed;toggle.setAttribute("aria-expanded",String(!collapsed));toggle.textContent=collapsed?"展开":"收起"}
 hint.onclick=complete;hint.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();complete()}};
 return {show,tick,complete,collapse,isCollapsed:()=>collapsed};
};
