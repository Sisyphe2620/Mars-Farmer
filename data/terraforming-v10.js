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
      "name": "一号拓荒区",
      "rows": [
        "bbbbbbb",
        "bgggggb",
        "bgrrrgb",
        "bgrbrgb",
        "bgrrrgb",
        "bgggggb",
        "bbbbbbb"
      ],
      "queues": [
        [
          "b6",
          "b8",
          "b6",
          "b5"
        ],
        [
          "g4",
          "r2",
          "g4",
          "r2",
          "g4"
        ],
        [
          "r2",
          "g4",
          "r2"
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
