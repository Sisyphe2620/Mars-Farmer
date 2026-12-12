/* V0.29.0 chapter-end cutscenes: a square room picture on top, an amber CRT diary below.
   The window area of the room picture is transparent; the view outside is drawn by code from the player's real base. */
window.MarsCutscenes={
 room:{src:"assets/cutscenes/K01_habitat_window.png",size:480,win:{x:57,y:24,w:170,h:103},
  steam:{x:56,y:186}},
 // Sky bands sampled from the approved reference: top to horizon, wavy hard edges, no gradients.
 sky:[["#31131f",0],["#4d1624",46],["#7d292b",55],["#9e382d",60],["#c8502a",63],["#f06f1c",65]],
 horizon:68,mountain:"#502023",ground:["#84352f","#93402f","#a04a33"],
 chapters:{
  1:{title:"第一章「你好，火星」完",lines:[
   "今天，第一批作物收进了库存。",
   "不多，但每一株都是我自己种出来的。",
   "窗外的地球还是那么小，小得像一颗种子。",
   "Sophie 说我该休息了。再看一会儿就睡。"]}
 }
};
