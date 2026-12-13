/* V0.14.0 prototype tuning; not final economy. */
window.MarsFarmConfig={
  "names": [
    "土豆",
    "小麦",
    "番茄",
    "紫蘑菇",
    "火星甜菜",
    "太阳辣椒"
  ],
  "_newCrops": "V0.47.0: crops 4-5 come from the seed lab (no starting seeds). Beet needs one watering; chili grows slowly and sells high.",
  "oneWater": [4],
  "growthMs": [120000, 150000, 180000, 240000, 150000, 330000],
  "tutorialGrowthMs": 30000,
  "initialSeeds": [
    6,
    6,
    6,
    6,
    0,
    0
  ],
  "yield": [
    2,
    2,
    3,
    3,
    3,
    2
  ],
  "workSeconds": 0.38,
  "waterSeconds": 0.65,
  "agri": {"unlockHarvests":8,"upgradeWaters":8,"speed":32,"waterSeconds":0.8,"plantSeconds":0.75,"harvestSeconds":0.9,"upgradeSows":8,"warehouse":{"x":191,"y":335},"idleReturnMs":30000,"home":{"x":182,"y":268}},
  "warehouseDoor": {"x":191,"y":335,"approachRadius":18,"holdRadius":13,"openSeconds":0.30,"closeSeconds":0.30,"closeDelay":0.40,"spriteRect":{"x":39,"y":32,"w":34,"h":22}},
  "mapBubbles": {"robotStation": {"x": 182, "y": 236}},
  "saveKey": "mars-farm-v014",
  "cells": 256,
  "twoWaterings": true,
  "secondWaterAt": 0.5,
  "cellsPerPlot": 4,
  "initialPreparedPlots": 2,
  "bobEncounter": {"enter": 15, "exit": 30, "replyDelay": 0.65, "firstEnd": 2.1, "duration": 2.9}
};
