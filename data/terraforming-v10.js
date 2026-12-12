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
      "id": "sector-tomato",
      "name": "番茄温室",
      "rows": [
        "....ggg....",
        "...g.g.g...",
        "..rrrgrrr..",
        ".rrrrrrrrr.",
        "rrrrrrrrrrr",
        "rrrrrrrrrrr",
        "rrrrrrrrrrr",
        ".rrrrrrrrr.",
        "..rrrrrrr.."
      ],
      "queues": [
        [
          "r6",
          "r7",
          "g1"
        ],
        [
          "r6",
          "g3",
          "r7",
          "r9",
          "r9"
        ],
        [
          "r6",
          "g3",
          "r6",
          "r6",
          "r2"
        ]
      ]
    },
    {
      "id": "sector-cactus",
      "name": "沙丘仙人掌",
      "rows": [
        "....rrr....",
        "...ggggg...",
        "r..ggggg...",
        "gg.ggggg.gg",
        "gg.ggggg.gg",
        "ggggggggggg",
        "...ggggg...",
        "...ggggg...",
        "..bbbbbbb..",
        "..bbbbbbb.."
      ],
      "queues": [
        [
          "b5",
          "g6",
          "b5",
          "g6",
          "g3"
        ],
        [
          "r2",
          "g8",
          "g8",
          "g8"
        ],
        [
          "r2",
          "g5",
          "g5",
          "b4"
        ]
      ]
    },
    {
      "id": "sector-02",
      "name": "二号拓荒区",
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
      "id": "sector-solar",
      "name": "太阳能阵列",
      "rows": [
        "ggggggggggggg",
        "gbbbgbbbgbbbg",
        "gbbbgbbbgbbbg",
        "ggggggggggggg",
        "gbbbgbbbgbbbg",
        "gbbbgbbbgbbbg",
        "ggggggggggggg",
        "......r......",
        "......r......",
        "....rrrrr...."
      ],
      "queues": [
        [
          "g4",
          "g4",
          "r3",
          "g4",
          "b6",
          "b6",
          "g2"
        ],
        [
          "g4",
          "g9",
          "r3",
          "b8",
          "g4",
          "g4",
          "r1"
        ],
        [
          "g4",
          "g3",
          "b5",
          "g9",
          "b9",
          "g4",
          "b2"
        ]
      ]
    },
    {
      "id": "sector-pig",
      "name": "火星猪牧场",
      "rows": [
        "..g.......g..",
        "...g.....g...",
        "..rrrrrrrrr..",
        ".rrrrrrrrrrr.",
        "rrrbrrrrrbrrr",
        "rrrrrrrrrrrrr",
        "rrrrrgggrrrrr",
        "rrrrgrgrgrrrr",
        ".rrrrgggrrrr.",
        "..rrrrrrrrr..",
        "..rr.....rr.."
      ],
      "queues": [
        [
          "r4",
          "r4",
          "g3",
          "r5",
          "r4",
          "r7",
          "b1"
        ],
        [
          "r4",
          "r9",
          "g4",
          "r6",
          "r6",
          "r3",
          "g6"
        ],
        [
          "r4",
          "r3",
          "b1",
          "r9",
          "r9",
          "r8"
        ]
      ]
    },
    {
      "id": "sector-earth",
      "name": "望见地球",
      "rows": [
        "....bbbbb....",
        "..bbggbbbbb..",
        ".bbgggbbbggb.",
        ".bggggbbgggb.",
        "bbbgggbbbggbb",
        "bbbbggbbbbbbb",
        "bbbbbbbggbbbb",
        "bbbbbbggggbbb",
        "bggbbbbgggbbb",
        ".bgggbbbbbbb.",
        ".bbggbbbbrrb.",
        "..bbbbbbrrb..",
        "....bbbbb...."
      ],
      "queues": [
        [
          "b4",
          "b5",
          "r2",
          "b10",
          "b10",
          "b6",
          "g3",
          "g10"
        ],
        [
          "b4",
          "b10",
          "r2",
          "b6",
          "b4",
          "b5",
          "b7",
          "b2"
        ],
        [
          "b4",
          "b3",
          "g5",
          "b7",
          "g9",
          "g9",
          "b9",
          "g1"
        ]
      ]
    },
    {
      "id": "starter",
      "name": "采掘站周边矿脉",
      "starter": true,
      "rows": [
        ".bbbb.",
        "bbbbbb",
        "bbbbbb",
        ".bbbb."
      ],
      "queues": [
        [
          "b5",
          "b5",
          "b5",
          "b5"
        ]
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
