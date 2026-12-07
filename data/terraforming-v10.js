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
          "b6",
          "b9",
          "b7",
          "b8",
          "b10",
          "b6",
          "b9",
          "b7",
          "b6"
        ],
        [
          "g6",
          "g9",
          "g6"
        ],
        [
          "r6",
          "r9",
          "r7",
          "r8",
          "r10",
          "r6",
          "r9",
          "r7"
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
          "r7",
          "r7",
          "r7",
          "r7",
          "r3"
        ],
        [
          "g5",
          "g5",
          "g5",
          "g1"
        ],
        [
          "b4",
          "b4"
        ]
      ]
    }
  ]
};
