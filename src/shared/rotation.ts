/**
 * Precomputed 50-day board rotation for Lumen.
 *
 * GENERATED — do not edit by hand. Run `npm run verify:rotation` to
 * regenerate and verify. The generator is seeded by cycle, so the file
 * is deterministic: regenerating it produces identical bytes.
 *
 * Runtime never solves: GET /api/today looks the board up by day number
 * (see getRotationBoard below). Each board carries its solver-computed
 * par and one optimal mirror layout; the optimal layout is revealed in
 * the Yesterday panel the day after the board runs.
 */
import type { Board } from './game';
import { dayInCycleForDate, gameNumberForDate } from './game';

export const ROTATION: Board[] = [
  {
    "date": "2026-12-06",
    "gameNumber": 1,
    "dayInCycle": 0,
    "difficulty": "calm",
    "sources": [
      {
        "x": 4,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 3,
        "y": 5,
        "color": "amber"
      },
      {
        "x": 2,
        "y": 4,
        "color": "amber"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 2,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-07",
    "gameNumber": 2,
    "dayInCycle": 1,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 0,
        "y": 5,
        "dir": "up",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 0,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 0,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 2,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 2
      },
      {
        "x": 5,
        "y": 0
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 0,
        "y": 3,
        "color": "amber"
      }
    ],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 2,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 2,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-08",
    "gameNumber": 3,
    "dayInCycle": 2,
    "difficulty": "wild",
    "sources": [
      {
        "x": 0,
        "y": 0,
        "dir": "right",
        "color": "cyan"
      },
      {
        "x": 4,
        "y": 5,
        "dir": "up",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 1,
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 0,
        "y": 3,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 2,
        "y": 4
      },
      {
        "x": 2,
        "y": 5
      },
      {
        "x": 5,
        "y": 5
      },
      {
        "x": 5,
        "y": 3
      }
    ],
    "splitter": {
      "x": 0,
      "y": 4
    },
    "filters": [
      {
        "x": 0,
        "y": 2,
        "color": "amber"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 2,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 1,
        "orientation": "/"
      },
      {
        "x": 4,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 2,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-09",
    "gameNumber": 4,
    "dayInCycle": 3,
    "difficulty": "calm",
    "sources": [
      {
        "x": 5,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 5,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 4,
        "y": 0,
        "color": "cyan"
      },
      {
        "x": 0,
        "y": 1,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 1,
        "y": 2
      }
    ],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-10",
    "gameNumber": 5,
    "dayInCycle": 4,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 4,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 2,
        "y": 5,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 5,
        "y": 0
      },
      {
        "x": 5,
        "y": 1
      }
    ],
    "splitter": {
      "x": 2,
      "y": 2
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 0,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 4,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 5,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-11",
    "gameNumber": 6,
    "dayInCycle": 5,
    "difficulty": "wild",
    "sources": [
      {
        "x": 4,
        "y": 5,
        "dir": "up",
        "color": "magenta"
      },
      {
        "x": 5,
        "y": 3,
        "dir": "left",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 2,
        "color": "magenta"
      },
      {
        "x": 5,
        "y": 1,
        "color": "magenta"
      },
      {
        "x": 1,
        "y": 0,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 0,
        "y": 5
      },
      {
        "x": 1,
        "y": 4
      },
      {
        "x": 1,
        "y": 2
      }
    ],
    "splitter": {
      "x": 2,
      "y": 0
    },
    "filters": [
      {
        "x": 3,
        "y": 0,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 0,
        "color": "amber"
      }
    ],
    "inventory": 7,
    "par": 5,
    "optimal": [
      {
        "x": 4,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-12",
    "gameNumber": 7,
    "dayInCycle": 6,
    "difficulty": "calm",
    "sources": [
      {
        "x": 5,
        "y": 5,
        "dir": "up",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 5,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 0,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 1,
        "color": "amber"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-13",
    "gameNumber": 8,
    "dayInCycle": 7,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 5,
        "y": 2,
        "dir": "left",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 1,
        "color": "magenta"
      },
      {
        "x": 2,
        "y": 0,
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 3,
        "color": "magenta"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 3
      },
      {
        "x": 5,
        "y": 0
      }
    ],
    "splitter": {
      "x": 1,
      "y": 0
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 3,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 2,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-14",
    "gameNumber": 9,
    "dayInCycle": 8,
    "difficulty": "wild",
    "sources": [
      {
        "x": 5,
        "y": 3,
        "dir": "left",
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 0,
        "dir": "right",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 4,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 5,
        "color": "magenta"
      },
      {
        "x": 2,
        "y": 4,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 2,
        "y": 0
      },
      {
        "x": 0,
        "y": 3
      },
      {
        "x": 5,
        "y": 1
      },
      {
        "x": 2,
        "y": 3
      }
    ],
    "splitter": {
      "x": 3,
      "y": 3
    },
    "filters": [
      {
        "x": 2,
        "y": 5,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 1,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 3,
        "orientation": "/"
      },
      {
        "x": 1,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-15",
    "gameNumber": 10,
    "dayInCycle": 9,
    "difficulty": "calm",
    "sources": [
      {
        "x": 0,
        "y": 5,
        "dir": "right",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 5,
        "color": "amber"
      },
      {
        "x": 3,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 0,
        "color": "amber"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 3,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 3,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-16",
    "gameNumber": 11,
    "dayInCycle": 10,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 3,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 5,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 3,
        "y": 5,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 2,
        "y": 4
      },
      {
        "x": 1,
        "y": 4
      }
    ],
    "splitter": {
      "x": 4,
      "y": 5
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 3,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-17",
    "gameNumber": 12,
    "dayInCycle": 11,
    "difficulty": "wild",
    "sources": [
      {
        "x": 1,
        "y": 0,
        "dir": "down",
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 5,
        "dir": "right",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 0,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 1,
        "y": 4,
        "color": "magenta"
      },
      {
        "x": 2,
        "y": 1,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 1
      },
      {
        "x": 2,
        "y": 5
      },
      {
        "x": 4,
        "y": 2
      },
      {
        "x": 4,
        "y": 0
      }
    ],
    "splitter": {
      "x": 2,
      "y": 3
    },
    "filters": [
      {
        "x": 2,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 3,
        "y": 0,
        "color": "magenta"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 0,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 1,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 4,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-18",
    "gameNumber": 13,
    "dayInCycle": 12,
    "difficulty": "calm",
    "sources": [
      {
        "x": 5,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 5,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 2,
        "y": 0,
        "color": "cyan"
      },
      {
        "x": 0,
        "y": 1,
        "color": "cyan"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-19",
    "gameNumber": 14,
    "dayInCycle": 13,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 4,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 5,
        "y": 1,
        "color": "cyan"
      },
      {
        "x": 2,
        "y": 0,
        "color": "magenta"
      }
    ],
    "blockers": [
      {
        "x": 2,
        "y": 2
      },
      {
        "x": 4,
        "y": 1
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 4,
        "y": 0,
        "color": "magenta"
      }
    ],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 2,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-20",
    "gameNumber": 15,
    "dayInCycle": 14,
    "difficulty": "wild",
    "sources": [
      {
        "x": 5,
        "y": 3,
        "dir": "left",
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 0,
        "dir": "down",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 4,
        "y": 1,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 0
      },
      {
        "x": 2,
        "y": 1
      },
      {
        "x": 5,
        "y": 4
      },
      {
        "x": 4,
        "y": 2
      }
    ],
    "splitter": {
      "x": 2,
      "y": 2
    },
    "filters": [
      {
        "x": 2,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 1,
        "y": 3,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 3,
        "y": 1,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 3,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 3,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-21",
    "gameNumber": 16,
    "dayInCycle": 15,
    "difficulty": "calm",
    "sources": [
      {
        "x": 0,
        "y": 0,
        "dir": "down",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 1,
        "color": "cyan"
      },
      {
        "x": 5,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 2,
        "y": 5,
        "color": "cyan"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 0,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-22",
    "gameNumber": 17,
    "dayInCycle": 16,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 5,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 5,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 2,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 2,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 1,
        "y": 2
      },
      {
        "x": 4,
        "y": 5
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 5,
        "y": 1,
        "color": "amber"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 3,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-23",
    "gameNumber": 18,
    "dayInCycle": 17,
    "difficulty": "wild",
    "sources": [
      {
        "x": 4,
        "y": 5,
        "dir": "up",
        "color": "magenta"
      },
      {
        "x": 5,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 4,
        "color": "magenta"
      },
      {
        "x": 1,
        "y": 5,
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 2,
        "color": "magenta"
      }
    ],
    "blockers": [
      {
        "x": 4,
        "y": 2
      },
      {
        "x": 3,
        "y": 2
      },
      {
        "x": 3,
        "y": 5
      },
      {
        "x": 5,
        "y": 4
      }
    ],
    "splitter": {
      "x": 0,
      "y": 4
    },
    "filters": [
      {
        "x": 2,
        "y": 0,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 1,
        "color": "amber"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 2,
        "y": 3,
        "orientation": "/"
      },
      {
        "x": 4,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-24",
    "gameNumber": 19,
    "dayInCycle": 18,
    "difficulty": "calm",
    "sources": [
      {
        "x": 3,
        "y": 0,
        "dir": "down",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 4,
        "y": 5,
        "color": "cyan"
      },
      {
        "x": 5,
        "y": 4,
        "color": "cyan"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 3,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-25",
    "gameNumber": 20,
    "dayInCycle": 19,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 5,
        "y": 3,
        "dir": "left",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 4,
        "color": "magenta"
      },
      {
        "x": 4,
        "y": 5,
        "color": "magenta"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 0
      },
      {
        "x": 0,
        "y": 2
      }
    ],
    "splitter": {
      "x": 1,
      "y": 5
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 0,
        "y": 3,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 4,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-26",
    "gameNumber": 21,
    "dayInCycle": 20,
    "difficulty": "wild",
    "sources": [
      {
        "x": 2,
        "y": 0,
        "dir": "down",
        "color": "cyan"
      },
      {
        "x": 3,
        "y": 5,
        "dir": "up",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 1,
        "y": 1,
        "color": "cyan"
      },
      {
        "x": 0,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 5,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 0
      },
      {
        "x": 3,
        "y": 1
      },
      {
        "x": 5,
        "y": 5
      },
      {
        "x": 3,
        "y": 3
      }
    ],
    "splitter": {
      "x": 0,
      "y": 1
    },
    "filters": [
      {
        "x": 2,
        "y": 5,
        "color": "magenta"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 1,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 4,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-27",
    "gameNumber": 22,
    "dayInCycle": 21,
    "difficulty": "calm",
    "sources": [
      {
        "x": 3,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 5,
        "color": "amber"
      },
      {
        "x": 5,
        "y": 1,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 2,
        "y": 1
      }
    ],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 3,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-28",
    "gameNumber": 23,
    "dayInCycle": 22,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 2,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 4,
        "color": "amber"
      },
      {
        "x": 3,
        "y": 5,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 1
      },
      {
        "x": 1,
        "y": 3
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 4,
        "y": 5,
        "color": "cyan"
      }
    ],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 2,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-29",
    "gameNumber": 24,
    "dayInCycle": 23,
    "difficulty": "wild",
    "sources": [
      {
        "x": 4,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 5,
        "dir": "up",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 2,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 1,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 5
      },
      {
        "x": 5,
        "y": 1
      },
      {
        "x": 0,
        "y": 3
      },
      {
        "x": 4,
        "y": 0
      }
    ],
    "splitter": {
      "x": 2,
      "y": 1
    },
    "filters": [
      {
        "x": 1,
        "y": 2,
        "color": "magenta"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 1,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 2,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 3,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2026-12-30",
    "gameNumber": 25,
    "dayInCycle": 24,
    "difficulty": "calm",
    "sources": [
      {
        "x": 0,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 0,
        "y": 4,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 5,
        "color": "amber"
      },
      {
        "x": 5,
        "y": 3,
        "color": "amber"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 0,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2026-12-31",
    "gameNumber": 26,
    "dayInCycle": 25,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 5,
        "y": 5,
        "dir": "up",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 4,
        "color": "magenta"
      },
      {
        "x": 2,
        "y": 5,
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 3,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 1,
        "y": 1
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 0,
        "y": 4,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 4,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-01",
    "gameNumber": 27,
    "dayInCycle": 26,
    "difficulty": "wild",
    "sources": [
      {
        "x": 4,
        "y": 0,
        "dir": "down",
        "color": "magenta"
      },
      {
        "x": 2,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 5,
        "y": 2,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 2,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 5,
        "y": 5
      },
      {
        "x": 4,
        "y": 5
      },
      {
        "x": 4,
        "y": 2
      },
      {
        "x": 0,
        "y": 4
      }
    ],
    "splitter": {
      "x": 2,
      "y": 3
    },
    "filters": [
      {
        "x": 4,
        "y": 3,
        "color": "amber"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 4,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 2,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 3,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-02",
    "gameNumber": 28,
    "dayInCycle": 27,
    "difficulty": "calm",
    "sources": [
      {
        "x": 3,
        "y": 0,
        "dir": "down",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 4,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 5,
        "color": "amber"
      },
      {
        "x": 5,
        "y": 4,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 5
      }
    ],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 3,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-03",
    "gameNumber": 29,
    "dayInCycle": 28,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 2,
        "y": 0,
        "dir": "down",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 4,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 5,
        "color": "magenta"
      }
    ],
    "blockers": [
      {
        "x": 4,
        "y": 1
      },
      {
        "x": 3,
        "y": 0
      }
    ],
    "splitter": {
      "x": 2,
      "y": 2
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 0,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 3,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-04",
    "gameNumber": 30,
    "dayInCycle": 29,
    "difficulty": "wild",
    "sources": [
      {
        "x": 1,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      },
      {
        "x": 0,
        "y": 2,
        "dir": "right",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 3,
        "y": 0,
        "color": "cyan"
      },
      {
        "x": 4,
        "y": 2,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 4
      },
      {
        "x": 5,
        "y": 2
      },
      {
        "x": 5,
        "y": 0
      },
      {
        "x": 1,
        "y": 3
      }
    ],
    "splitter": {
      "x": 4,
      "y": 1
    },
    "filters": [
      {
        "x": 2,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 2,
        "y": 1,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 2,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 4,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 1,
        "y": 4,
        "orientation": "/"
      },
      {
        "x": 2,
        "y": 4,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-05",
    "gameNumber": 31,
    "dayInCycle": 30,
    "difficulty": "calm",
    "sources": [
      {
        "x": 0,
        "y": 0,
        "dir": "down",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 0,
        "y": 4,
        "color": "magenta"
      },
      {
        "x": 2,
        "y": 5,
        "color": "magenta"
      },
      {
        "x": 5,
        "y": 4,
        "color": "magenta"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 0,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-06",
    "gameNumber": 32,
    "dayInCycle": 31,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 0,
        "y": 1,
        "dir": "right",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 4,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 5,
        "y": 5
      },
      {
        "x": 5,
        "y": 0
      }
    ],
    "splitter": {
      "x": 3,
      "y": 5
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 2,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 3,
        "orientation": "/"
      },
      {
        "x": 2,
        "y": 3,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-07",
    "gameNumber": 33,
    "dayInCycle": 32,
    "difficulty": "wild",
    "sources": [
      {
        "x": 0,
        "y": 0,
        "dir": "right",
        "color": "amber"
      },
      {
        "x": 5,
        "y": 0,
        "dir": "down",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 5,
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 3,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 4,
        "y": 3
      },
      {
        "x": 3,
        "y": 1
      },
      {
        "x": 5,
        "y": 3
      },
      {
        "x": 5,
        "y": 5
      }
    ],
    "splitter": {
      "x": 2,
      "y": 2
    },
    "filters": [
      {
        "x": 2,
        "y": 5,
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 4,
        "color": "cyan"
      }
    ],
    "inventory": 7,
    "par": 5,
    "optimal": [
      {
        "x": 2,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 5,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 5,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-08",
    "gameNumber": 34,
    "dayInCycle": 33,
    "difficulty": "calm",
    "sources": [
      {
        "x": 3,
        "y": 5,
        "dir": "up",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 1,
        "color": "magenta"
      },
      {
        "x": 1,
        "y": 0,
        "color": "magenta"
      },
      {
        "x": 1,
        "y": 1,
        "color": "magenta"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 3,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 1,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-09",
    "gameNumber": 35,
    "dayInCycle": 34,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 0,
        "y": 0,
        "dir": "right",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 1,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 4,
        "y": 4,
        "color": "cyan"
      },
      {
        "x": 3,
        "y": 5,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 3
      },
      {
        "x": 4,
        "y": 2
      }
    ],
    "splitter": {
      "x": 4,
      "y": 5
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 1,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 1,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 3,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-10",
    "gameNumber": 36,
    "dayInCycle": 35,
    "difficulty": "wild",
    "sources": [
      {
        "x": 5,
        "y": 0,
        "dir": "down",
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 0,
        "dir": "down",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 2,
        "y": 4,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 5,
        "y": 4
      },
      {
        "x": 5,
        "y": 5
      },
      {
        "x": 3,
        "y": 1
      },
      {
        "x": 5,
        "y": 3
      }
    ],
    "splitter": {
      "x": 1,
      "y": 2
    },
    "filters": [
      {
        "x": 3,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 2,
        "color": "amber"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 4,
        "y": 1,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 1,
        "orientation": "/"
      },
      {
        "x": 1,
        "y": 4,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 4,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-11",
    "gameNumber": 37,
    "dayInCycle": 36,
    "difficulty": "calm",
    "sources": [
      {
        "x": 5,
        "y": 2,
        "dir": "left",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 4,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 5,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 5,
        "y": 1
      }
    ],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 0,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 5,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-12",
    "gameNumber": 38,
    "dayInCycle": 37,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 2,
        "y": 0,
        "dir": "down",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 4,
        "color": "amber"
      },
      {
        "x": 3,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 0,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 2
      },
      {
        "x": 1,
        "y": 2
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 2,
        "y": 3,
        "color": "amber"
      }
    ],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 3,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 2,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-13",
    "gameNumber": 39,
    "dayInCycle": 38,
    "difficulty": "wild",
    "sources": [
      {
        "x": 5,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      },
      {
        "x": 0,
        "y": 5,
        "dir": "right",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 5,
        "y": 1,
        "color": "magenta"
      },
      {
        "x": 4,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 4,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 2
      },
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 2,
        "y": 5
      },
      {
        "x": 2,
        "y": 3
      }
    ],
    "splitter": {
      "x": 5,
      "y": 2
    },
    "filters": [
      {
        "x": 5,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 4,
        "y": 4,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 4,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 5,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 5,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-14",
    "gameNumber": 40,
    "dayInCycle": 39,
    "difficulty": "calm",
    "sources": [
      {
        "x": 3,
        "y": 5,
        "dir": "up",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 0,
        "color": "amber"
      },
      {
        "x": 5,
        "y": 1,
        "color": "amber"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 3,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-15",
    "gameNumber": 41,
    "dayInCycle": 40,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 0,
        "y": 0,
        "dir": "right",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 4,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 5,
        "y": 4,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 0,
        "y": 1
      },
      {
        "x": 3,
        "y": 4
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 5,
        "y": 3,
        "color": "cyan"
      }
    ],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 2,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 2,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 2,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-16",
    "gameNumber": 42,
    "dayInCycle": 41,
    "difficulty": "wild",
    "sources": [
      {
        "x": 5,
        "y": 5,
        "dir": "left",
        "color": "amber"
      },
      {
        "x": 1,
        "y": 0,
        "dir": "down",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 4,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 2,
        "y": 2,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 5,
        "y": 1
      },
      {
        "x": 4,
        "y": 3
      },
      {
        "x": 1,
        "y": 4
      },
      {
        "x": 2,
        "y": 1
      }
    ],
    "splitter": {
      "x": 1,
      "y": 2
    },
    "filters": [
      {
        "x": 4,
        "y": 2,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 2,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 0,
        "y": 2,
        "orientation": "/"
      },
      {
        "x": 0,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 5,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-17",
    "gameNumber": 43,
    "dayInCycle": 42,
    "difficulty": "calm",
    "sources": [
      {
        "x": 0,
        "y": 3,
        "dir": "right",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 3,
        "color": "cyan"
      },
      {
        "x": 3,
        "y": 1,
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 0,
        "color": "cyan"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 3,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 3,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-18",
    "gameNumber": 44,
    "dayInCycle": 43,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 1,
        "y": 0,
        "dir": "down",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 1,
        "y": 2,
        "color": "cyan"
      },
      {
        "x": 2,
        "y": 4,
        "color": "cyan"
      },
      {
        "x": 3,
        "y": 5,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 3
      },
      {
        "x": 1,
        "y": 4
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 4,
        "y": 5,
        "color": "amber"
      }
    ],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 1,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 3,
        "orientation": "\\"
      },
      {
        "x": 2,
        "y": 5,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-19",
    "gameNumber": 45,
    "dayInCycle": 44,
    "difficulty": "wild",
    "sources": [
      {
        "x": 5,
        "y": 0,
        "dir": "down",
        "color": "amber"
      },
      {
        "x": 0,
        "y": 0,
        "dir": "right",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 3,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 2,
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 1,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 3
      },
      {
        "x": 4,
        "y": 2
      },
      {
        "x": 0,
        "y": 5
      },
      {
        "x": 3,
        "y": 4
      }
    ],
    "splitter": {
      "x": 4,
      "y": 1
    },
    "filters": [
      {
        "x": 2,
        "y": 1,
        "color": "magenta"
      },
      {
        "x": 0,
        "y": 2,
        "color": "amber"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 1,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 4,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 1,
        "y": 1,
        "orientation": "/"
      },
      {
        "x": 5,
        "y": 1,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-20",
    "gameNumber": 46,
    "dayInCycle": 45,
    "difficulty": "calm",
    "sources": [
      {
        "x": 0,
        "y": 2,
        "dir": "right",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 5,
        "y": 1,
        "color": "amber"
      },
      {
        "x": 2,
        "y": 0,
        "color": "amber"
      }
    ],
    "blockers": [],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 5,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 2,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-21",
    "gameNumber": 47,
    "dayInCycle": 46,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 0,
        "y": 3,
        "dir": "right",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 4,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 3,
        "y": 2,
        "color": "magenta"
      },
      {
        "x": 2,
        "y": 1,
        "color": "magenta"
      }
    ],
    "blockers": [
      {
        "x": 3,
        "y": 5
      },
      {
        "x": 4,
        "y": 0
      }
    ],
    "splitter": {
      "x": 3,
      "y": 3
    },
    "filters": [],
    "inventory": 5,
    "par": 3,
    "optimal": [
      {
        "x": 2,
        "y": 2,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 2,
        "orientation": "\\"
      },
      {
        "x": 5,
        "y": 3,
        "orientation": "/"
      }
    ]
  },
  {
    "date": "2027-01-22",
    "gameNumber": 48,
    "dayInCycle": 47,
    "difficulty": "wild",
    "sources": [
      {
        "x": 5,
        "y": 1,
        "dir": "left",
        "color": "amber"
      },
      {
        "x": 2,
        "y": 5,
        "dir": "up",
        "color": "cyan"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 0,
        "color": "amber"
      },
      {
        "x": 0,
        "y": 1,
        "color": "cyan"
      },
      {
        "x": 1,
        "y": 4,
        "color": "amber"
      }
    ],
    "blockers": [
      {
        "x": 1,
        "y": 5
      },
      {
        "x": 3,
        "y": 3
      },
      {
        "x": 2,
        "y": 2
      },
      {
        "x": 0,
        "y": 5
      }
    ],
    "splitter": {
      "x": 0,
      "y": 3
    },
    "filters": [
      {
        "x": 0,
        "y": 2,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 0,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 0,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 3,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 3,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 0,
        "y": 4,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-23",
    "gameNumber": 49,
    "dayInCycle": 48,
    "difficulty": "calm",
    "sources": [
      {
        "x": 0,
        "y": 1,
        "dir": "right",
        "color": "magenta"
      }
    ],
    "crystals": [
      {
        "x": 2,
        "y": 1,
        "color": "magenta"
      },
      {
        "x": 4,
        "y": 3,
        "color": "magenta"
      },
      {
        "x": 5,
        "y": 4,
        "color": "magenta"
      }
    ],
    "blockers": [
      {
        "x": 4,
        "y": 0
      }
    ],
    "splitter": undefined,
    "filters": [],
    "inventory": 5,
    "par": 2,
    "optimal": [
      {
        "x": 4,
        "y": 1,
        "orientation": "\\"
      },
      {
        "x": 4,
        "y": 4,
        "orientation": "\\"
      }
    ]
  },
  {
    "date": "2027-01-24",
    "gameNumber": 50,
    "dayInCycle": 49,
    "difficulty": "brisk",
    "sources": [
      {
        "x": 0,
        "y": 4,
        "dir": "right",
        "color": "amber"
      }
    ],
    "crystals": [
      {
        "x": 1,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 2,
        "y": 3,
        "color": "amber"
      },
      {
        "x": 1,
        "y": 5,
        "color": "cyan"
      }
    ],
    "blockers": [
      {
        "x": 5,
        "y": 0
      },
      {
        "x": 3,
        "y": 4
      }
    ],
    "splitter": undefined,
    "filters": [
      {
        "x": 2,
        "y": 4,
        "color": "cyan"
      }
    ],
    "inventory": 6,
    "par": 4,
    "optimal": [
      {
        "x": 1,
        "y": 0,
        "orientation": "/"
      },
      {
        "x": 2,
        "y": 0,
        "orientation": "\\"
      },
      {
        "x": 1,
        "y": 4,
        "orientation": "/"
      },
      {
        "x": 2,
        "y": 5,
        "orientation": "/"
      }
    ]
  }
];

/**
 * The board for a UTC date: the cycle board, stamped with the date's own
 * game number. Day 51 repeats day 1 exactly (the rotation wraps).
 */
export const getRotationBoard = (date: string): Board => {
  const board = ROTATION[dayInCycleForDate(date)] as Board;
  return { ...board, date, gameNumber: gameNumberForDate(date) };
};
