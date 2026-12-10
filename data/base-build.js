/* V0.23.0 base construction & story chapters (user-confirmed 2026-12-10). Costs/times are tentative and tuned here only. */
window.MarsBaseBuildConfig={
 saveKey:"mars-base-v023",backupKey:"mars-backup-test-v023",
 // Ore income: each won mining round; the first clear of a mining level adds a bonus.
 orePerWin:12,oreFirstClear:20,
 announceMs:16000,
 sprites:{
  B10_00:{src:"assets/buildings/B10_trade_depot.png",w:112,h:78},
  B11_00:{src:"assets/buildings/B11_methane_station.png",w:112,h:68},
  B12_00:{src:"assets/buildings/B12_engineering_workshop.png",w:96,h:69},
  B13_00:{src:"assets/buildings/B13_comm_tower.png",w:50,h:102},
  B14_00:{src:"assets/buildings/B14_seed_lab.png",w:100,h:69},
  B15_00:{src:"assets/buildings/B15_landing_pad_empty.png",w:88,h:82}
 },
 // Intro / cargo rocket: separate sprite drawn above the pad; flame stays procedural. nozzle = px above the leg line (native px).
 rocket:{src:"assets/buildings/B15_rocket.png",w:36,h:59,nozzle:5},
 // place: [spriteId, worldX, worldY (bottom anchor), label]. Fixed build sites for now; free placement comes with land expansion.
 catalog:[
  {key:"pad",name:"着陆台",start:true,place:[["B15_00",-176,204,"着陆台"]]},
  {key:"habitat",name:"宇航员生活舱",start:true,place:[["B01_01",151,119,"宇航员生活舱"]]},
  {key:"mining",name:"矿石采掘站",start:true,place:[["B09_00",63,348,"矿石采掘站"]]},
  {key:"solar",name:"太阳能板",chapter:1,cost:{ore:10},buildMs:15000,desc:"两块光伏板，夜间也能稳定供电",place:[["B03_00",95,110,"太阳能板"],["B03_00",95,137,"太阳能板"]]},
  {key:"water",name:"水资源提取站",chapter:1,cost:{ore:16},buildMs:20000,desc:"从冻土中提取灌溉用水",place:[["B04_01",183,197,"水资源提取站"]]},
  {key:"warehouse",name:"模块化仓库",chapter:1,cost:{ore:20},buildMs:20000,desc:"存放收获的农产品",place:[["B07_01",191,326,"模块化仓库"]]},
  {key:"robot",name:"纳米机器人工作站",chapter:2,cost:{ore:24},buildMs:25000,desc:"农业机器人的家，开启自动化",place:[["B06_01",182,268,"纳米机器人工作站"]]},
  {key:"pig",name:"火星猪舍",chapter:2,cost:{ore:24},buildMs:25000,desc:"补给船送来的第一批火星猪",place:[["B05_01",63,278,"火星猪舍"]]},
  {key:"greenhouse",name:"玻璃圆顶温室",chapter:2,cost:{ore:30},buildMs:30000,desc:"更稳定的室内种植环境",place:[["B02_02",51,139,"玻璃圆顶温室"]]},
  {key:"trade",name:"装箱贸易站",chapter:3,cost:{ore:36},buildMs:30000,desc:"农产品装箱，卖给地球换金币",place:[["B10_00",-62,262,"装箱贸易站"]]},
  {key:"padRepair",name:"修复着陆台",chapter:3,cost:{ore:30},buildMs:25000,desc:"让货运火箭可以定期往返",repairs:"pad",place:[]},
  {key:"habitat2",name:"生活舱",chapter:4,cost:{ore:20,coins:60},buildMs:30000,desc:"更多居住空间",place:[["B01_00",201,119,"生活舱"]]},
  {key:"methane",name:"甲烷能源站",chapter:4,cost:{ore:30,coins:80},buildMs:35000,desc:"火星猪产生的甲烷转为能源",place:[["B11_00",300,242,"甲烷能源站"]]},
  {key:"workshop",name:"工程站",chapter:4,cost:{ore:40,coins:100},buildMs:35000,desc:"扩建与升级基地设施",place:[["B12_00",410,196,"工程站"]]},
  {key:"lab",name:"种子基因实验室",chapter:4,cost:{ore:30,coins:120},buildMs:40000,desc:"培育新的作物品种",place:[["B14_00",300,330,"种子基因实验室"]]},
  {key:"tower",name:"通讯塔",chapter:4,cost:{ore:50,coins:150},buildMs:45000,desc:"与地球稳定通话，解锁火星日记",place:[["B13_00",430,318,"通讯塔"]]}
 ],
 chapters:[
  {n:1,name:"活下去",need:["solar","water","warehouse"],harvest:1,done:"第一批作物入库了。火星上，第一次有了我们自己种出来的食物。第二章「不再孤单」：机器人工作站和火星猪舍已加入建造列表。"},
  {n:2,name:"不再孤单",need:["robot","pig"],done:"工作站的灯亮了，猪舍里也有了动静。第三章「与地球做生意」：装箱贸易站和着陆台维修已加入建造列表。"},
  {n:3,name:"与地球做生意",need:["trade","padRepair"],done:"贸易站和着陆台都准备好了。贸易航线开通后，基地就能赚取金币。第四章「繁荣」的建筑需要金币。"},
  {n:4,name:"繁荣",need:["habitat2","methane","workshop","lab","tower"],done:"通讯塔接通了地球。这里已经是一座真正的基地。"}
 ],
 // Story steps before the farm guide takes over. Sophie: reliable, calm, restrained; status first, then the task.
 steps:[
  {id:"mine",msg:"补给船已返航。下一个补给窗口：26 个月后。\n你好，我是 Sophie，基地管理系统。在你到达之前，这里一直由我照看。\n居住舱供氧正常，但储备只够基础运转。左下角的采掘站已就位，地下有蓝晶矿——点击采掘站，挖出第一批矿石吧。"},
  {id:"solar",msg:"矿石入库。电力有点吃紧，两块太阳能板就能让夜里安静一些。\n点击底部「建造」，选择太阳能板，再点地图上的虚线位置。"},
  {id:"water",msg:"太阳能板运转正常。下一步是水——水资源提取站可以从冻土里取水。矿石不够的话，再去采掘站挖一轮。"},
  {id:"warehouse",msg:"水源稳定。收获的东西需要地方存放，建一座仓库吧。仓库建好后，我会帮你记账。"},
  {id:"seeds",msg:"仓库就绪。货箱里有一箱基因适应型种子，可以在火星的农业环境中生长。\n打开种子箱，我们从土豆开始。"}
 ],
 intro:[
  {at:0,msg:"着陆程序启动。外部气压 0.6 千帕，气温零下 63 度。"},
  {at:2500,msg:"着陆程序启动。外部气压 0.6 千帕，气温零下 63 度。\n着陆台信标已锁定。"},
  {at:9000,msg:"着陆完成。货箱已卸载。"},
  {at:12500,msg:"补给船已返航。下一个补给窗口：26 个月后。"}
 ],
 introMs:16000
};
