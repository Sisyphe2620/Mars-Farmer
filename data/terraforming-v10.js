globalThis.MarsTerraformingV10Config = {
  "colors": {
    "b": {
      "name": "蓝",
      "symbol": "●",
      "hue": 215
    },
    "g": {
      "name": "绿",
      "symbol": "▲",
      "hue": 105
    },
    "r": {
      "name": "红",
      "symbol": "■",
      "hue": 5
    }
  },
  "slots": 5,
  "extraCost": 30,
  "coinsPerWin": 20,
  "skills": [
    "shuffle",
    "bomb",
    "fly"
  ],
  "levels": [
    {
      "id": "sector-01",
      "name": "火箭像素矿区",
      "oreShape": "nugget",
      "rows": [
        ".........rrr.........",
        "........rrrrr........",
        ".......rrrrrrr.......",
        "......bbbbbbbbb......",
        "......bbbgggbbb......",
        "......bbgggggbb......",
        "......bbgggggbb......",
        "......bbbgggbbb......",
        "......bbbbbbbbb......",
        "......bbbbbbbbb......",
        ".....rrbbbbbbbrr.....",
        "...rrrrbbbbbbbrrrr...",
        ".rrrrrrbbbbbbbrrrrrr.",
        "rrrrrrrrrrrrrrrrrrrrr",
        ".......rgggggr......."
      ],
      "queues": [
        [
          "b7",
          "r7",
          "b10",
          "b6",
          "g9",
          "r6",
          "b9"
        ],
        [
          "r6",
          "b7",
          "b9",
          "r9",
          "r7",
          "g6",
          "b6"
        ],
        [
          "g6",
          "r9",
          "r8",
          "b8",
          "b6",
          "r10"
        ]
      ]
    },
    {
      "id": "sector-02",
      "name": "二号拓荒区",
      "oreShape": "gem",
      "rows": [
        "..rrrrr..",
        ".rrrrrrr.",
        "rrgggggrr",
        "rrgbbbgrr",
        "rrgbrbgrr",
        "rrgbbbgrr",
        "rrgggggrr",
        ".rrrrrrr.",
        "..rrrrr.."
      ],
      "queues": [
        [
          "r7",
          "r7",
          "b4",
          "r7",
          "g5"
        ],
        [
          "r7",
          "r7",
          "g5",
          "g1"
        ],
        [
          "g5",
          "b4",
          "r7",
          "r3"
        ]
      ]
    },
    {
      "id": "starter",
      "name": "采掘站周边矿脉",
      "oreShape": "cube",
      "starter": true,
      "rows": [
        ".bbbb.",
        "bbbbbb",
        "bbbbbb",
        ".bbbb."
      ],
      "queues": [
        ["b5", "b5", "b5", "b5"]
      ]
    }
  ],
  "haul": {
    "pixelsPerSecond": 125,
    "minLegMs": 650,
    "maxLegMs": 2200,
    "launchGapMs": 175,
    "pickupMs": 220
  },
  "speedCost": 10,
  "flyMotion": {
    "entryMs": 450,
    "legMinMs": 110,
    "legMaxMs": 320,
    "pickupMs": 100,
    "exitMs": 400
  }
};
