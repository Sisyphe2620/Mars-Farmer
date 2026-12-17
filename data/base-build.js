/* V0.23.0 base construction & story chapters (user-confirmed 2026-12-10). Costs/times are tentative and tuned here only. */
window.MarsBaseBuildConfig={
 saveKey:"mars-base-v023",backupKey:"mars-backup-test-v023",
 // Ore income: each won mining round; the first clear of a mining level adds a bonus.
 orePerWin:12,oreFirstClear:20,
 announceMs:16000,
 sprites:{
  B10_00:{src:"assets/buildings/B10_trade_depot.png",w:112,h:78},
  B11_00:{src:"assets/buildings/B11_methane_station.png",w:112,h:68,smoke:{x:91,y:16,clear:[84,0,112,16],period:3.6,puffs:5,rise:14,drift:5}},
  B12_00:{src:"assets/buildings/B12_engineering_workshop.png",w:96,h:69},
  B13_00:{src:"assets/buildings/B13_comm_tower.png",w:50,h:102},
  B14_00:{src:"assets/buildings/B14_seed_lab.png",w:100,h:69},
  B15_00:{src:"assets/buildings/B15_landing_pad_empty.png",w:88,h:82}
 },
 // Intro / cargo rocket: separate sprite drawn above the pad; flame stays procedural. nozzle = px above the leg line (native px).
 crates:{src:"assets/buildings/E02_supply_crates.png",w:28,h:28,dx:30,dy:2},
 // V0.40.7 auto-mining cart (E08): 3 frames 24x24 native — empty / half / full.
 minecart:{src:"assets/buildings/E08_minecart.png",w:24,h:24,frames:3,gap:13},
 rocket:{src:"assets/buildings/B15_rocket.png",w:36,h:59,nozzle:5},
 // Roads: always-built start road (pad -> habitat) plus buildable segments paved by Bob. Rects in world coords.
 startRoads:[{x:-156,y:147,w:202,h:14},{x:44,y:147,w:114,h:14},{x:146,y:117,w:12,h:37}],
 startOre:60,
 // Storage: the habitat base holds only a little; the warehouse expands it. produce = harvested crop units.
 store:{base:{ore:80,produce:20},warehouse:{ore:300,produce:200},warehouseExtra:{ore:150,produce:100}},
// V0.40.0 auto mining: the mining station digs 1 ore every everyMs into its carts (perCart each; 1 cart comes with the station), even offline; tap to collect.
mineAuto:{everyMs:300000,perCart:20},
 // place: [spriteId, worldX, worldY (bottom anchor), label]. area: ground rects for farmland. roads: rects paved on completion.
 catalog:[
  {key:"pad",name:"着陆台",start:true,place:[["B15_00",-150,148,"着陆台"]]},
  {key:"habitat",name:"生活基地",start:true,place:[["B01_01",151,119,"生活基地"]]},
  {key:"mining",name:"矿石采掘站",chapter:1,cost:{ore:20},buildMs:15000,desc:"开采蓝晶矿，点击它进入矿石拓荒",place:[["B09_00",63,348,"矿石采掘站"]]},
  {key:"solar",name:"太阳能板",chapter:1,multi:true,cost:{ore:5},buildMs:10000,desc:"每次建一块光伏板，可以多建几块",place:[["B03_00",95,110,"太阳能板"],["B03_00",95,137,"太阳能板"]]},
  {key:"road",name:"修路",chapter:1,repeat:true,orePer:8,msPer:120,cost:{ore:1},desc:"自由画路：点起点和终点，Bob 铺设。每 8 格长度 1 矿石，路上行走速度翻倍",place:[]},
  {key:"water",name:"水资源提取站",chapter:1,multi:true,waterPer:4,cost:{ore:16},costGrow:1.5,buildMs:20000,desc:"从冻土中提取水，每座可灌溉 4 块农田；不限数量，每多一座贵一半",place:[["B04_01",183,197,"水资源提取站"]]},
  {key:"farmland",name:"开垦农田",chapter:1,multi:true,max:64,needWater:true,cost:{},costTiers:{per:4,first:10},buildMs:12000,desc:"Bob 犁地；每块田要 1 份水站供水（每座水站供 4 块）。不限数量：前 4 块免费，之后每 4 块一档，10、20、40 矿石……逐档翻倍",place:[],area:[{x:17,y:179,w:40,h:29}],testArea:[{x:17,y:179,w:40,h:29},{x:64,y:179,w:40,h:29},{x:17,y:208,w:40,h:29},{x:64,y:208,w:40,h:29}]},
  {key:"roadMain",preset:true,name:"修路 · 南北主干道",chapter:1,cost:{ore:6},buildMs:15000,desc:"Bob 铺设路面，路上行走速度翻倍",place:[],roads:[{x:119,y:154,w:14,h:190}]},
  {key:"roadFarm",preset:true,name:"修路 · 农田小路",chapter:1,cost:{ore:6},buildMs:15000,desc:"农田两侧的小路",place:[],roads:[{x:22,y:170,w:106,h:7},{x:22,y:204,w:106,h:6}]},
  {key:"roadStore",preset:true,name:"修路 · 仓库支路",chapter:2,cost:{ore:6},buildMs:12000,desc:"通往仓库门口",place:[],roads:[{x:126,y:332,w:90,h:12},{x:184,y:325,w:14,h:15}]},
  {key:"roadWest",preset:true,name:"修路 · 西侧支路",chapter:2,cost:{ore:8},buildMs:15000,desc:"通往猪舍与采掘站",place:[],roads:[{x:26,y:234,w:100,h:12},{x:65,y:307,w:62,h:12}]},
  {key:"roadEast",preset:true,name:"修路 · 东侧支路",chapter:2,cost:{ore:8},buildMs:15000,desc:"通往水站与机器人工作站（农业机器人只走路面）",place:[],roads:[{x:126,y:203,w:78,h:12},{x:174,y:196,w:14,h:15},{x:126,y:274,w:75,h:12},{x:171,y:267,w:14,h:15}]},
  {key:"roadNorth",preset:true,name:"修路 · 温室与生活舱支路",chapter:2,cost:{ore:6},buildMs:12000,desc:"北侧的两段短路",place:[],roads:[{x:46,y:138,w:13,h:17},{x:158,y:147,w:43,h:14},{x:195,y:117,w:12,h:37}]},
  {key:"warehouse",name:"模块化仓库",chapter:2,multi:true,cost:{ore:24},costGrow:1.5,buildMs:25000,desc:"扩容：第一座矿石上限 300、物资上限 200；之后每座再加 150 / 100，每多一座贵一半",place:[["B07_01",191,326,"模块化仓库"]]},
  {key:"robot",name:"纳米机器人工作站",chapter:2,multi:true,needFlag:"robotReady",needText:"收获里程碑完成后开放",cost:{ore:24},costGrow:1.5,buildMs:25000,desc:"农业机器人的家，开启自动化；第一座可养 4 台机器人，之后每座多 2 台，每多一座贵一半",place:[["B06_01",182,268,"纳米机器人工作站"]]},
  {key:"robotPlus",name:"增购农业机器人",chapter:3,repeat:true,buy:true,max:3,maxPerStation:2,costs:[{ore:40},{coins:120},{coins:200}],cost:{ore:40},desc:"再派一台农业机器人，和第一台共享工作设置、一起照顾农田",place:[]},
  {key:"minecart",name:"矿车",chapter:1,buy:true,needKey:"mining",max:2,costs:[{ore:20},{ore:40}],cost:{ore:20},desc:"停在采掘站旁，每辆多存 20 块自动挖出的矿石（采掘站自带 1 辆，最多 3 辆）",place:[]},
  {key:"pig",name:"火星猪舍",chapter:2,cost:{ore:24},buildMs:25000,desc:"补给船送来的第一批火星猪",place:[["B05_01",63,278,"火星猪舍"]]},
  {key:"greenhouse",name:"玻璃圆顶温室",chapter:2,cost:{ore:30},buildMs:30000,desc:"更稳定的室内种植环境",place:[["B02_02",51,139,"玻璃圆顶温室"]]},
  {key:"trade",name:"装箱贸易站",chapter:4,cost:{ore:36},buildMs:30000,desc:"农产品装箱，卖给地球换银河币",place:[["B10_00",-62,262,"装箱贸易站"]]},
  {key:"padRepair",name:"修复着陆台",chapter:4,cost:{ore:30},buildMs:25000,desc:"让货运火箭可以定期往返",repairs:"pad",place:[]},
  {key:"habitat2",name:"生活舱",chapter:5,cost:{ore:20,coins:60},buildMs:30000,desc:"更多居住空间",place:[["B01_00",201,119,"生活舱"]]},
  {key:"methane",name:"甲烷能源站",chapter:3,needs:"pig",cost:{ore:30},buildMs:35000,desc:"收集火星猪的甲烷发电，每座供电 8",place:[["B11_00",300,242,"甲烷能源站"]]},
  {key:"workshop",name:"工程站",chapter:5,cost:{ore:40,coins:100},buildMs:35000,desc:"扩建与升级基地设施",place:[["B12_00",410,196,"工程站"]]},
  {key:"lab",name:"种子基因实验室",chapter:5,cost:{ore:30,coins:120},buildMs:40000,desc:"培育新的作物品种",place:[["B14_00",300,330,"种子基因实验室"]]},
  {key:"tower",name:"通讯塔",chapter:5,cost:{ore:50,coins:150},buildMs:45000,desc:"与地球稳定通话，解锁火星日记",place:[["B13_00",430,318,"通讯塔"]]}
 ],
 // V0.36.0 workstation levels (robots can't exceed them) and per-robot upgrades (robot walks home and stays inside for ms).
 station:{levels:{2:{ore:40,chapter:2},3:{ore:80,chapter:3}},robotUp:{2:{ore:20,ms:60000},3:{ore:40,ms:120000}}},
 // V0.35.0 power: solar panels and the methane station supply it, buildings use it; not enough power blocks new construction only.
 power:{base:6,supply:{solar:5,methane:8},use:{mining:3,water:2,robot:3,greenhouse:3,warehouse:1,pig:1,trade:2,lab:3,workshop:3,tower:2,habitat2:1}},
 // V0.31.0 Earth supply orders (V0.35.0: open once chapter 3「自己种的饭」is done); the trade station + repaired pad make them bigger and more frequent.
 orders:{unlockChapter:4,price:[2,3,4,5,5,8],cooldownMs:[300000,120000],maxOffers:[1,2],qty:[[8,16],[14,30]],tradeBonus:1.25,seedBonus:3},
 // V0.48.0 demolish from the build panel: latest copy, half its cost back.
 demolish:{refund:.5,keys:["solar","water","farmland","warehouse","robot","mining","pig","greenhouse","trade","methane","workshop","lab","tower"]},
 // V0.48.0 mining 2× speed price (story): by chapter, +10% per 10 shipped orders, at most ×2.
 miningSpeed:{byChapter:[10,10,20,40,60],per:10,step:.1,maxMult:2},
 // V0.47.0 seed lab incubator (方案 C): best = [温度, 光照, 水分] on 1–5. Crop 4 火星甜菜 (one watering), crop 5 太阳辣椒 (slow, sells high).
 lab:{trialMs:180000,trialCoins:20,firstSeeds:6,seedPack:{n:6,coins:30},orderChapter:5,newCropChance:.45,orderQty:[6,12],
  crops:{4:{best:[2,2,4],hint:"火星甜菜喜欢凉快的地方，水要浇足。"},5:{best:[5,4,2],hint:"太阳辣椒喜欢热，越晒越辣，水别太多。"}}},
 chapters:[
  {n:1,name:"你好，火星",need:["mining","solar","water","farmland"],harvest:1,done:"第一批作物入库了。火星上，第一次有了我们自己种出来的食物。第二章「小小的家」：仓库、机器人工作站、猪舍和更多道路已加入建造列表。"},
  {n:2,name:"小小的家",need:["warehouse","robot","pig"],done:"工作站的灯亮了，猪舍里也有了动静。第三章「自己种的饭」：先把基地扩大——多开农田、把猪舍的甲烷收集起来发电，等产量稳定了再考虑和地球做生意。"},
  {n:3,name:"自己种的饭",need:["methane"],needCount:{farmland:6},harvest:60,done:"六块农田、甲烷电站，仓库里的作物吃不完了。基地第一次真正自给自足。第四章「遥远的邻居」：装箱贸易站和着陆台维修已加入建造列表。"},
  {n:4,name:"遥远的邻居",need:["trade","padRepair"],done:"贸易站和着陆台都准备好了。贸易航线开通后，基地就能赚取银河币。第五章「慢慢长大的家」的建筑需要银河币。"},
  {n:5,name:"慢慢长大的家",need:["habitat2","workshop","lab","tower"],done:"通讯塔接通了地球。这里已经是一座真正的基地。"}
 ],

 // Story steps before the farm guide takes over. Sophie: reliable, calm, restrained; status first, then the task.
 steps:[
  {id:"mining",msg:"欢迎回家。我是 Sophie，基地管理系统。在你到达之前，这里一直由我照看。\n生活基地里还有一台服务机器人 Bob，施工和修路都交给它。基地储藏室剩下 60 块矿石和一包种子，够先建几样必需的设施。储藏室不大，矿石最多放 80 块，收获的物资最多放 20 份。\n点击底部「建造」，先建矿石采掘站。"},
  {id:"solar",msg:"采掘站就位。以后矿石不够时，点击采掘站进入矿石拓荒就能补充。\n电力有点吃紧，下一步建太阳能板。"},
  {id:"water",msg:"太阳能板运转正常。接下来是水——无论是你还是作物，都离不开它。建一座水资源提取站，从冻土里取水。"},
  {id:"farmland",msg:"水源稳定。生活基地西南边的空地土质不错，开垦一片农田吧——翻土不花材料，只要有水站供水。\n提示：路面上走得快一倍，矿石宽裕时可以让 Bob 修路。"},
  {id:"seeds",msg:"农田已开垦。储藏室里有一箱基因适应型种子，可以在火星的农业环境中生长。\n打开种子箱，我们从土豆开始。"}
 ],
 intro:[
  {at:0,msg:"着陆程序启动。外部气压 0.6 千帕，气温零下 63 度。"},
  {at:2500,msg:"着陆程序启动。外部气压 0.6 千帕，气温零下 63 度。\n着陆台信标已锁定。"},
  {at:9000,msg:"着陆完成。货箱已卸载。"},
  {at:12500,msg:"补给船已返航。下一个补给窗口：26 个月后。\n沿着这条路，走到生活基地去。"}
 ],
 introMaxMs:45000
};
// V0.45.1 trade-station packing match-3 (src/trade/pack-model.js): 8x8 board, 6 crops per box, endless empty boxes; moves = baseMoves + movesPerBox × order boxes; 4+ in a row gives +1 move.
// V0.46.0 board grows with the number of crop varieties: ≤4 → 6×6, 5–6 → 7×7, 7+ → 8×8 (7×7 moves are a first guess; re-simulate when crop 5 arrives). Random-bot win rate ≈ 75% on 6×6 and 8×8.
window.MarsPackConfig={size:8,maxBoard:5,tiers:[{maxKinds:4,size:6,baseMoves:3,movesPerBox:1.5},{maxKinds:6,size:7,baseMoves:3,movesPerBox:1.25},{maxKinds:99,size:8,baseMoves:3,movesPerBox:1}],boxSize:6,kinds:4,baseMoves:3,movesPerBox:1,wantWeight:1.2,box:{src:"assets/buildings/E09_pack_box.png",w:64,h:48,frames:4}};
