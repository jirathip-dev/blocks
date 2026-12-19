export type Fault = { fault: "twice"; at: string[]; id: string } | { fault: "act-twice"; action: string; at: string[]; block: string } | { fault: "unnamed"; kind: string } | { fault: "unknown"; kind: string } | { fault: "shape"; kind: string; why: string } | { fault: "extra"; field: string; kind: string } | { fault: "clash"; kind: string } | { fault: "bare"; id: string; kind: string } | { fault: "state"; key: string } | { fault: "link"; at: string; url: string } | { fault: "aim"; field: string; id: string } | { fault: "land"; item: string; on: string };

export type Shape = boolean | { type?: string | string[]; $ref?: string; properties?: Record<string, Shape>; required?: string[]; anyOf?: Shape[]; oneOf?: Shape[]; items?: Shape; additionalProperties?: Shape; const?: unknown; enum?: unknown[]; not?: Shape; minimum?: number; maximum?: number; minItems?: number; maxItems?: number };

export const kinds: Record<string, string> = {
  "alert": "Alert",
  "boxplot": "Boxplot",
  "button": "Button",
  "card": "Card",
  "carousel": "Carousel",
  "chart": "Chart",
  "chips": "Choice",
  "choice": "Choice",
  "command": "Command",
  "composer": "Composer",
  "config": "Form",
  "diagram": "Diagram",
  "diff": "Diff",
  "editor": "Editor",
  "face": "Face",
  "filter": "Filter",
  "form": "Form",
  "gauge": "Gauge",
  "glance": "Glance",
  "heat": "Heat",
  "hero": "Hero",
  "hover_card": "HoverCard",
  "images": "Images",
  "import": "Import",
  "island": "Island",
  "keyrow": "Keyrow",
  "lines": "Lines",
  "list": "List",
  "media": "Media",
  "message": "Message",
  "modal": "Modal",
  "nav": "Nav",
  "pages": "Pages",
  "pagination": "Pagination",
  "plot": "Plot",
  "prose": "Text",
  "row": "Row",
  "run": "Run",
  "scene": "Scene",
  "screen": "Screen",
  "secret": "Secret",
  "section": "Section",
  "sheet": "Modal",
  "sidebar": "Nav",
  "skeleton": "Skeleton",
  "stat": "Stat",
  "steps": "Steps",
  "table": "Table",
  "terminal": "Terminal",
  "text": "Text",
  "timeline": "Timeline",
  "toast": "Toast",
  "tokens": "Tokens",
  "tool": "Tool",
  "toolbar": "Toolbar",
  "tree": "Tree",
  "web": "Web"
};

export const defs: Record<string, Shape> = {
  "Accept": {
    "anyOf": [
      {
        "enum": [
          "image",
          "pdf",
          "sheet"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Accessory": {
    "anyOf": [
      {
        "enum": [
          "chevron",
          "none"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Act": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "form": {
        "type": [
          "string",
          "null"
        ]
      },
      "haptic": {
        "anyOf": [
          {
            "$ref": "#/$defs/Haptic"
          },
          {
            "type": "null"
          }
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Activity": {
    "properties": {
      "phrase": {
        "type": "string"
      },
      "shimmer": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "since": {
        "type": "string"
      }
    },
    "required": [
      "phrase",
      "since"
    ],
    "type": "object"
  },
  "Affix": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/AffixPart"
      }
    ]
  },
  "AffixPart": {
    "properties": {
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Alert": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "body": {
        "type": [
          "string",
          "null"
        ]
      },
      "dismiss": {
        "anyOf": [
          {
            "$ref": "#/$defs/AlertDismiss"
          },
          {
            "type": "null"
          }
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/AlertTone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "AlertDismiss": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "type": "string"
      }
    ]
  },
  "AlertTone": {
    "anyOf": [
      {
        "enum": [
          "info",
          "ok",
          "warn",
          "bad"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Align": {
    "anyOf": [
      {
        "enum": [
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "AppBlock": {
    "additionalProperties": true,
    "properties": {
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "type": {
        "not": {
          "enum": [
            "screen",
            "modal",
            "sheet",
            "section",
            "list",
            "row",
            "card",
            "choice",
            "form",
            "config",
            "secret",
            "run",
            "button",
            "chips",
            "stat",
            "text",
            "images",
            "web",
            "diff",
            "editor",
            "scene",
            "diagram",
            "composer",
            "lines",
            "prose",
            "hero",
            "media",
            "nav",
            "sidebar",
            "island",
            "table",
            "steps",
            "chart",
            "toast",
            "pages",
            "timeline",
            "import",
            "message",
            "tool",
            "boxplot",
            "heat",
            "plot",
            "glance",
            "gauge",
            "terminal",
            "face",
            "keyrow",
            "tokens",
            "alert",
            "filter",
            "skeleton",
            "pagination",
            "tree",
            "command",
            "carousel",
            "toolbar",
            "hover_card"
          ]
        },
        "type": "string"
      }
    },
    "required": [
      "type"
    ],
    "type": "object"
  },
  "Attachment": {
    "properties": {
      "name": {
        "type": "string"
      },
      "src": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "$ref": "#/$defs/Tap"
      }
    },
    "required": [
      "name",
      "tap"
    ],
    "type": "object"
  },
  "Autosave": {
    "properties": {
      "action": {
        "type": "string"
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/SaveState"
          },
          {
            "type": "null"
          }
        ]
      },
      "version": {
        "type": [
          "string",
          "null"
        ]
      },
      "wait": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "AxisScale": {
    "anyOf": [
      {
        "enum": [
          "number",
          "time"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "BackdropFrames": {
    "properties": {
      "blink": {
        "type": [
          "string",
          "null"
        ]
      },
      "faces": {
        "anyOf": [
          {
            "$ref": "#/$defs/Facing"
          },
          {
            "type": "null"
          }
        ]
      },
      "looks": {
        "items": {
          "$ref": "#/$defs/BackdropLook"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "rest": {
        "type": "string"
      }
    },
    "required": [
      "rest"
    ],
    "type": "object"
  },
  "BackdropItem": {
    "properties": {
      "at": {
        "$ref": "#/$defs/BackdropSpot"
      },
      "compact": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropSpot"
          },
          {
            "type": "null"
          }
        ]
      },
      "depth": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      "image": {
        "$ref": "#/$defs/BackdropFrames"
      },
      "land": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropLand"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "image",
      "at",
      "depth"
    ],
    "type": "object"
  },
  "BackdropLand": {
    "properties": {
      "on": {
        "type": "string"
      },
      "x": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "on",
      "x"
    ],
    "type": "object"
  },
  "BackdropLayer": {
    "properties": {
      "items": {
        "items": {
          "$ref": "#/$defs/BackdropItem"
        },
        "type": "array"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "items"
    ],
    "type": "object"
  },
  "BackdropLook": {
    "properties": {
      "src": {
        "type": "string"
      },
      "toward": {
        "$ref": "#/$defs/Toward"
      }
    },
    "required": [
      "toward",
      "src"
    ],
    "type": "object"
  },
  "BackdropSpot": {
    "properties": {
      "x": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      "y": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "x",
      "y"
    ],
    "type": "object"
  },
  "Band": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "header": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/SceneRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "type": {
        "type": "string"
      }
    },
    "required": [
      "type",
      "id"
    ],
    "type": "object"
  },
  "Bar": {
    "properties": {
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "label",
      "value"
    ],
    "type": "object"
  },
  "BarSeries": {
    "anyOf": [
      {
        "$ref": "#/$defs/SeriesColour"
      },
      {
        "items": {
          "$ref": "#/$defs/SeriesColour"
        },
        "type": "array"
      }
    ]
  },
  "BarToken": {
    "properties": {
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "color": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "name"
    ],
    "type": "object"
  },
  "Block": {
    "anyOf": [
      {
        "$ref": "#/$defs/Screen",
        "properties": {
          "type": {
            "const": "screen",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Modal",
        "properties": {
          "type": {
            "const": "modal",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Modal",
        "properties": {
          "type": {
            "const": "sheet",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Section",
        "properties": {
          "type": {
            "const": "section",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/List",
        "properties": {
          "type": {
            "const": "list",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Row",
        "properties": {
          "type": {
            "const": "row",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Card",
        "properties": {
          "type": {
            "const": "card",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Choice",
        "properties": {
          "type": {
            "const": "choice",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Form",
        "properties": {
          "type": {
            "const": "form",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Form",
        "properties": {
          "type": {
            "const": "config",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Secret",
        "properties": {
          "type": {
            "const": "secret",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Run",
        "properties": {
          "type": {
            "const": "run",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Button",
        "properties": {
          "type": {
            "const": "button",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Choice",
        "properties": {
          "type": {
            "const": "chips",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Stat",
        "properties": {
          "type": {
            "const": "stat",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Text",
        "properties": {
          "type": {
            "const": "text",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Images",
        "properties": {
          "type": {
            "const": "images",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Web",
        "properties": {
          "type": {
            "const": "web",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Diff",
        "properties": {
          "type": {
            "const": "diff",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Editor",
        "properties": {
          "type": {
            "const": "editor",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Scene",
        "properties": {
          "type": {
            "const": "scene",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Diagram",
        "properties": {
          "type": {
            "const": "diagram",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Composer",
        "properties": {
          "type": {
            "const": "composer",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Lines",
        "properties": {
          "type": {
            "const": "lines",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Text",
        "properties": {
          "type": {
            "const": "prose",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Hero",
        "properties": {
          "type": {
            "const": "hero",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Media",
        "properties": {
          "type": {
            "const": "media",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Nav",
        "properties": {
          "type": {
            "const": "nav",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Nav",
        "properties": {
          "type": {
            "const": "sidebar",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Island",
        "properties": {
          "type": {
            "const": "island",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Table",
        "properties": {
          "type": {
            "const": "table",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Steps",
        "properties": {
          "type": {
            "const": "steps",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Chart",
        "properties": {
          "type": {
            "const": "chart",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Toast",
        "properties": {
          "type": {
            "const": "toast",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Pages",
        "properties": {
          "type": {
            "const": "pages",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Timeline",
        "properties": {
          "type": {
            "const": "timeline",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Import",
        "properties": {
          "type": {
            "const": "import",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Message",
        "properties": {
          "type": {
            "const": "message",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Tool",
        "properties": {
          "type": {
            "const": "tool",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Boxplot",
        "properties": {
          "type": {
            "const": "boxplot",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Heat",
        "properties": {
          "type": {
            "const": "heat",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Plot",
        "properties": {
          "type": {
            "const": "plot",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Glance",
        "properties": {
          "type": {
            "const": "glance",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Gauge",
        "properties": {
          "type": {
            "const": "gauge",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Terminal",
        "properties": {
          "type": {
            "const": "terminal",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Face",
        "properties": {
          "type": {
            "const": "face",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Keyrow",
        "properties": {
          "type": {
            "const": "keyrow",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Tokens",
        "properties": {
          "type": {
            "const": "tokens",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Alert",
        "properties": {
          "type": {
            "const": "alert",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Filter",
        "properties": {
          "type": {
            "const": "filter",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Skeleton",
        "properties": {
          "type": {
            "const": "skeleton",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Pagination",
        "properties": {
          "type": {
            "const": "pagination",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Tree",
        "properties": {
          "type": {
            "const": "tree",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Command",
        "properties": {
          "type": {
            "const": "command",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Carousel",
        "properties": {
          "type": {
            "const": "carousel",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Toolbar",
        "properties": {
          "type": {
            "const": "toolbar",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/HoverCard",
        "properties": {
          "type": {
            "const": "hover_card",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/AppBlock"
      }
    ]
  },
  "Bound": {
    "properties": {
      "get": {
        "type": "string"
      }
    },
    "required": [
      "get"
    ],
    "type": "object"
  },
  "Boxplot": {
    "additionalProperties": true,
    "properties": {
      "axis": {
        "type": "string"
      },
      "boxes": {
        "items": {
          "$ref": "#/$defs/PlotBox"
        },
        "type": "array"
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "selected": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "title",
      "axis",
      "boxes"
    ],
    "type": "object"
  },
  "BulkAction": {
    "properties": {
      "action": {
        "type": "string"
      },
      "bad": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "label"
    ],
    "type": "object"
  },
  "Button": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "form": {
        "type": [
          "string",
          "null"
        ]
      },
      "group": {
        "type": [
          "string",
          "null"
        ]
      },
      "hint": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon_only": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ButtonStyle": {
    "anyOf": [
      {
        "enum": [
          "primary",
          "plain",
          "destructive"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ButtonsAt": {
    "anyOf": [
      {
        "enum": [
          "footer",
          "header"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Card": {
    "additionalProperties": true,
    "properties": {
      "avatars": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "badges": {
        "items": {
          "$ref": "#/$defs/Chip"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "buttons": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "buttons_at": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonsAt"
          },
          {
            "type": "null"
          }
        ]
      },
      "buttons_joined": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "color": {
        "type": [
          "string",
          "null"
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "dot": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fold"
          },
          {
            "type": "null"
          }
        ]
      },
      "front": {
        "anyOf": [
          {
            "$ref": "#/$defs/Block"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "kind": {
        "anyOf": [
          {
            "$ref": "#/$defs/CardKind"
          },
          {
            "type": "null"
          }
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "meta": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      },
      "push": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "CardKind": {
    "anyOf": [
      {
        "enum": [
          "ask",
          "run",
          "secret",
          "config",
          "proposal"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Carousel": {
    "additionalProperties": true,
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "indicators": {
        "anyOf": [
          {
            "$ref": "#/$defs/CarouselIndicator"
          },
          {
            "type": "null"
          }
        ]
      },
      "item_width": {
        "anyOf": [
          {
            "$ref": "#/$defs/CarouselWidth"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "peek": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "blocks"
    ],
    "type": "object"
  },
  "CarouselIndicator": {
    "anyOf": [
      {
        "enum": [
          "none",
          "dots",
          "counter"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CarouselWidth": {
    "anyOf": [
      {
        "enum": [
          "compact",
          "medium",
          "wide",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CascaderField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "change_on_select": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "clear": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/CascaderOption"
        },
        "type": "array"
      },
      "path_separator": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "search": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "options"
    ],
    "type": "object"
  },
  "CascaderOption": {
    "properties": {
      "children": {
        "items": {
          "$ref": "#/$defs/CascaderOption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "value",
      "label"
    ],
    "type": "object"
  },
  "Cell": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      {
        "$ref": "#/$defs/Label"
      },
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/Act"
      },
      {
        "$ref": "#/$defs/DressedCell"
      }
    ]
  },
  "CellAlign": {
    "anyOf": [
      {
        "enum": [
          "auto",
          "start",
          "center",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CellBadge": {
    "properties": {
      "hint": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "CellValue": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      {
        "$ref": "#/$defs/Label"
      },
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/Act"
      }
    ]
  },
  "Chart": {
    "anyOf": [
      {
        "$ref": "#/$defs/Plot",
        "properties": {
          "chart": {
            "const": "plot",
            "type": "string"
          }
        },
        "required": [
          "chart"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Boxplot",
        "properties": {
          "chart": {
            "const": "box",
            "type": "string"
          }
        },
        "required": [
          "chart"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Heat",
        "properties": {
          "chart": {
            "const": "heat",
            "type": "string"
          }
        },
        "required": [
          "chart"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Named"
      }
    ]
  },
  "ChartFormat": {
    "anyOf": [
      {
        "enum": [
          "count",
          "money",
          "percent"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ChartKind": {
    "anyOf": [
      {
        "enum": [
          "bar",
          "stacked",
          "line",
          "combo",
          "donut"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Check": {
    "properties": {
      "ok": {
        "$ref": "#/$defs/Expr"
      },
      "say": {
        "type": "string"
      }
    },
    "required": [
      "ok",
      "say"
    ],
    "type": "object"
  },
  "Chip": {
    "properties": {
      "color": {
        "type": [
          "string",
          "null"
        ]
      },
      "glyph": {
        "type": [
          "string",
          "null"
        ]
      },
      "mono": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "popover": {
        "anyOf": [
          {
            "$ref": "#/$defs/Popover"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "$ref": "#/$defs/Shown"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Choice": {
    "additionalProperties": true,
    "properties": {
      "across": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "layout": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceLayout"
          },
          {
            "type": "null"
          }
        ]
      },
      "mode": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceMode"
          },
          {
            "type": "null"
          }
        ]
      },
      "multi": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/ChoiceOption"
        },
        "type": "array"
      },
      "other": {
        "anyOf": [
          {
            "$ref": "#/$defs/Other"
          },
          {
            "type": "null"
          }
        ]
      },
      "question": {
        "type": [
          "string",
          "null"
        ]
      },
      "recommended": {
        "type": [
          "string",
          "null"
        ]
      },
      "selected": {
        "anyOf": [
          {
            "$ref": "#/$defs/Picked"
          },
          {
            "type": "null"
          }
        ]
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "options"
    ],
    "type": "object"
  },
  "ChoiceDefault": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "until": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "value",
      "until"
    ],
    "type": "object"
  },
  "ChoiceLayout": {
    "anyOf": [
      {
        "enum": [
          "cards",
          "chips"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ChoiceMode": {
    "anyOf": [
      {
        "enum": [
          "send",
          "fill"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ChoiceOption": {
    "properties": {
      "acts": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      },
      "src": {
        "type": [
          "string",
          "null"
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": "string"
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "value",
      "label"
    ],
    "type": "object"
  },
  "ChoiceStyle": {
    "anyOf": [
      {
        "enum": [
          "follow_up"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ColourField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "palette": {
        "items": {
          "$ref": "#/$defs/SeriesHue"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesHue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Column": {
    "properties": {
      "align": {
        "anyOf": [
          {
            "$ref": "#/$defs/Align"
          },
          {
            "type": "null"
          }
        ]
      },
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "digits": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "edit": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "facet": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fill": {
        "anyOf": [
          {
            "$ref": "#/$defs/ColumnFill"
          },
          {
            "type": "null"
          }
        ]
      },
      "hide": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "highlight": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "$ref": "#/$defs/ColumnKind"
      },
      "label": {
        "type": "string"
      },
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/PickOption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/PhonePart"
          },
          {
            "type": "null"
          }
        ]
      },
      "pin": {
        "anyOf": [
          {
            "$ref": "#/$defs/Align"
          },
          {
            "type": "null"
          }
        ]
      },
      "sort": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "total": {
        "anyOf": [
          {
            "$ref": "#/$defs/Total"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "width": {
        "maximum": 65535,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "label",
      "kind"
    ],
    "type": "object"
  },
  "ColumnBand": {
    "properties": {
      "columns": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "columns"
    ],
    "type": "object"
  },
  "ColumnFill": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/FillScope"
      }
    ]
  },
  "ColumnKind": {
    "anyOf": [
      {
        "enum": [
          "text",
          "number",
          "money",
          "date",
          "tone",
          "bar",
          "spark",
          "check",
          "pick",
          "act"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Command": {
    "additionalProperties": true,
    "properties": {
      "empty": {
        "anyOf": [
          {
            "$ref": "#/$defs/EmptyState"
          },
          {
            "type": "null"
          }
        ]
      },
      "footer": {
        "items": {
          "$ref": "#/$defs/CommandHint"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "groups": {
        "items": {
          "$ref": "#/$defs/CommandGroup"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "groups"
    ],
    "type": "object"
  },
  "CommandGroup": {
    "properties": {
      "heading": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/CommandItem"
        },
        "type": "array"
      }
    },
    "required": [
      "items"
    ],
    "type": "object"
  },
  "CommandHint": {
    "properties": {
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "kbd",
      "label"
    ],
    "type": "object"
  },
  "CommandItem": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "keywords": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "shortcut": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "label"
    ],
    "type": "object"
  },
  "Composer": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "acts": {
        "additionalProperties": {
          "type": "string"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "add": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "caret": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "chips": {
        "items": {
          "$ref": "#/$defs/ComposerChip"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "dictating": {
        "anyOf": [
          {
            "$ref": "#/$defs/Dictating"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/ComposerLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "queued": {
        "items": {
          "$ref": "#/$defs/Queued"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      },
      "working": {
        "anyOf": [
          {
            "$ref": "#/$defs/Working"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "ComposerChip": {
    "properties": {
      "all": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "cur": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "all"
    ],
    "type": "object"
  },
  "ComposerLook": {
    "anyOf": [
      {
        "enum": [
          "box",
          "pill"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Confirm": {
    "properties": {
      "destructive": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "message": {
        "type": [
          "string",
          "null"
        ]
      },
      "ok": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "CursorShape": {
    "anyOf": [
      {
        "enum": [
          "block",
          "bar",
          "underline"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CustomPreset": {
    "properties": {
      "label": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "value"
    ],
    "type": "object"
  },
  "DateField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "string",
          "null"
        ]
      },
      "min": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "presets": {
        "items": {
          "$ref": "#/$defs/DatePreset"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "range": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "today": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "DatePreset": {
    "anyOf": [
      {
        "$ref": "#/$defs/DatePresetToken"
      },
      {
        "$ref": "#/$defs/CustomPreset"
      }
    ]
  },
  "DatePresetToken": {
    "anyOf": [
      {
        "enum": [
          "today",
          "yesterday",
          "last-7-days",
          "last-30-days",
          "this-month",
          "last-month",
          "this-quarter"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Density": {
    "anyOf": [
      {
        "enum": [
          "default",
          "compact"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Diagram": {
    "additionalProperties": true,
    "properties": {
      "counts": {
        "additionalProperties": {
          "type": "number"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "edges": {
        "items": {
          "$ref": "#/$defs/DiagramEdge"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "layout": {
        "anyOf": [
          {
            "$ref": "#/$defs/DiagramLayout"
          },
          {
            "type": "null"
          }
        ]
      },
      "nodes": {
        "anyOf": [
          {
            "$ref": "#/$defs/Nodes"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "source": {
        "type": "string"
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "source"
    ],
    "type": "object"
  },
  "DiagramEdge": {
    "properties": {
      "from": {
        "type": "string"
      },
      "to": {
        "type": "string"
      }
    },
    "required": [
      "from",
      "to"
    ],
    "type": "object"
  },
  "DiagramLayout": {
    "anyOf": [
      {
        "enum": [
          "states",
          "layers"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Dictating": {
    "properties": {
      "heard": {
        "type": [
          "string",
          "null"
        ]
      },
      "level": {
        "type": [
          "number",
          "null"
        ]
      },
      "send": {
        "type": "string"
      },
      "stop": {
        "type": "string"
      }
    },
    "required": [
      "stop",
      "send"
    ],
    "type": "object"
  },
  "Diff": {
    "additionalProperties": true,
    "properties": {
      "added": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "file": {
        "type": "string"
      },
      "folded": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "from": {
        "type": [
          "string",
          "null"
        ]
      },
      "hunks": {
        "items": {
          "$ref": "#/$defs/Hunk"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "removed": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "status": {
        "anyOf": [
          {
            "$ref": "#/$defs/DiffStatus"
          },
          {
            "type": "null"
          }
        ]
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "trimmed": {
        "anyOf": [
          {
            "$ref": "#/$defs/DiffTrim"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "file",
      "hunks"
    ],
    "type": "object"
  },
  "DiffStatus": {
    "anyOf": [
      {
        "enum": [
          "modified",
          "added",
          "deleted",
          "renamed",
          "binary"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "DiffTrim": {
    "anyOf": [
      {
        "enum": [
          "lockfile",
          "generated",
          "too-big"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "DressedCell": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/CellBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "$ref": "#/$defs/CellValue"
      }
    },
    "required": [
      "value"
    ],
    "type": "object"
  },
  "Editor": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "errors": {
        "items": {
          "$ref": "#/$defs/LineError"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "first": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "text",
      "action"
    ],
    "type": "object"
  },
  "EmptyState": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/RichEmpty"
      }
    ]
  },
  "Era": {
    "anyOf": [
      {
        "enum": [
          "ce",
          "be"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ExportFormat": {
    "anyOf": [
      {
        "enum": [
          "csv",
          "xlsx"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Expr": {
    "anyOf": [
      {
        "additionalProperties": false,
        "properties": {
          "get": {
            "type": "string"
          }
        },
        "required": [
          "get"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "not": {
            "$ref": "#/$defs/Expr"
          }
        },
        "required": [
          "not"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "all": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "type": "array"
          }
        },
        "required": [
          "all"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "any": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "type": "array"
          }
        },
        "required": [
          "any"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "eq": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "eq"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "lt": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "lt"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "len": {
            "$ref": "#/$defs/Expr"
          }
        },
        "required": [
          "len"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "has": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "has"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "is": {
            "$ref": "#/$defs/Match"
          }
        },
        "required": [
          "is"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "add": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "add"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "sub": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "sub"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "mul": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "mul"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "div": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "div"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "cat": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "type": "array"
          }
        },
        "required": [
          "cat"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "pick": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 3,
            "minItems": 3,
            "type": "array"
          }
        },
        "required": [
          "pick"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Lit"
      }
    ]
  },
  "Face": {
    "additionalProperties": true,
    "properties": {
      "face": {
        "anyOf": [
          {
            "$ref": "#/$defs/FaceName"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/LaneState"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "FaceName": {
    "anyOf": [
      {
        "enum": [
          "kook",
          "owo",
          "zap",
          "tin",
          "bit",
          "dj",
          "moss",
          "cat"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Facing": {
    "anyOf": [
      {
        "enum": [
          "left",
          "right"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Fallback": {
    "properties": {
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "Field": {
    "anyOf": [
      {
        "$ref": "#/$defs/TextField",
        "properties": {
          "type": {
            "const": "text",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/ToggleField",
        "properties": {
          "type": {
            "const": "toggle",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/PickerField",
        "properties": {
          "type": {
            "const": "picker",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SecretField",
        "properties": {
          "type": {
            "const": "secret",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SearchField",
        "properties": {
          "type": {
            "const": "search",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/UploadField",
        "properties": {
          "type": {
            "const": "upload",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/ScanField",
        "properties": {
          "type": {
            "const": "scan",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SliderField",
        "properties": {
          "type": {
            "const": "slider",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/TickField",
        "properties": {
          "type": {
            "const": "tick",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/DateField",
        "properties": {
          "type": {
            "const": "date",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/TimeField",
        "properties": {
          "type": {
            "const": "time",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/ColourField",
        "properties": {
          "type": {
            "const": "colour",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SignatureField",
        "properties": {
          "type": {
            "const": "signature",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/NumberField",
        "properties": {
          "type": {
            "const": "number",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/CascaderField",
        "properties": {
          "type": {
            "const": "cascader",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/OtherField"
      }
    ]
  },
  "FieldDefault": {
    "anyOf": [
      {
        "$ref": "#/$defs/FieldValue"
      },
      {
        "$ref": "#/$defs/NamedDefault"
      }
    ]
  },
  "FieldGroup": {
    "properties": {
      "fields": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": "array"
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "label",
      "fields"
    ],
    "type": "object"
  },
  "FieldValue": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "type": "boolean"
      }
    ]
  },
  "Figure": {
    "properties": {
      "act": {
        "type": [
          "string",
          "null"
        ]
      },
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "avatars": {
        "items": {
          "$ref": "#/$defs/Person"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "coat": {
        "type": [
          "string",
          "null"
        ]
      },
      "count": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "grow": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "issue": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "limit": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "load": {
        "type": [
          "string",
          "null"
        ]
      },
      "moment": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "swatch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Swatch"
          },
          {
            "type": "null"
          }
        ]
      },
      "tile": {
        "anyOf": [
          {
            "$ref": "#/$defs/FigureTile"
          },
          {
            "type": "null"
          }
        ]
      },
      "tool": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "FigureTile": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/Tone"
      }
    ]
  },
  "FileLink": {
    "properties": {
      "name": {
        "type": "string"
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "src"
    ],
    "type": "object"
  },
  "FileRef": {
    "properties": {
      "id": {
        "type": "string"
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "src": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id"
    ],
    "type": "object"
  },
  "FillScope": {
    "anyOf": [
      {
        "enum": [
          "group",
          "all"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Filter": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "active": {
        "items": {
          "$ref": "#/$defs/FilterClause"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "count": {
        "type": [
          "string",
          "null"
        ]
      },
      "fields": {
        "items": {
          "$ref": "#/$defs/FilterField"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "search": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "fields"
    ],
    "type": "object"
  },
  "FilterClause": {
    "properties": {
      "field": {
        "type": "string"
      },
      "op": {
        "$ref": "#/$defs/FilterOp"
      },
      "values": {
        "items": {
          "type": "string"
        },
        "type": "array"
      }
    },
    "required": [
      "field",
      "op",
      "values"
    ],
    "type": "object"
  },
  "FilterField": {
    "properties": {
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "$ref": "#/$defs/FilterKind"
      },
      "label": {
        "type": "string"
      },
      "ops": {
        "items": {
          "$ref": "#/$defs/FilterOp"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/PickOption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "label",
      "kind"
    ],
    "type": "object"
  },
  "FilterKind": {
    "anyOf": [
      {
        "enum": [
          "pick",
          "text",
          "number",
          "date",
          "bool"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "FilterOp": {
    "anyOf": [
      {
        "enum": [
          "is",
          "is_not",
          "contains",
          "gt",
          "lt",
          "between"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Fold": {
    "properties": {
      "line": {
        "type": "string"
      },
      "main": {
        "anyOf": [
          {
            "$ref": "#/$defs/FoldMain"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "line"
    ],
    "type": "object"
  },
  "FoldMain": {
    "properties": {
      "action": {
        "type": "string"
      },
      "block": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label",
      "action"
    ],
    "type": "object"
  },
  "Form": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "autosave": {
        "anyOf": [
          {
            "$ref": "#/$defs/Autosave"
          },
          {
            "type": "null"
          }
        ]
      },
      "beside": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "columns": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "fields": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": "array"
      },
      "groups": {
        "items": {
          "$ref": "#/$defs/FieldGroup"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "inline": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "live": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "more": {
        "type": [
          "string",
          "null"
        ]
      },
      "numpad": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "submit": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "Gauge": {
    "additionalProperties": true,
    "properties": {
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "marks": {
        "items": {
          "$ref": "#/$defs/GaugeMark"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sides": {
        "items": {
          "$ref": "#/$defs/GaugeSide"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "title": {
        "type": "string"
      },
      "value": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "GaugeMark": {
    "properties": {
      "at": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "at"
    ],
    "type": "object"
  },
  "GaugeSide": {
    "properties": {
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Gesture": {
    "properties": {
      "action": {
        "type": "string"
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "name"
    ],
    "type": "object"
  },
  "Ghost": {
    "properties": {
      "opacity": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "src"
    ],
    "type": "object"
  },
  "Glance": {
    "additionalProperties": true,
    "properties": {
      "expanded": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceBody"
          },
          {
            "type": "null"
          }
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "leading": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "medium": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceBody"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "small": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceBody"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "trailing": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "GlanceBody": {
    "properties": {
      "acts": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "foot": {
        "type": [
          "string",
          "null"
        ]
      },
      "line": {
        "type": [
          "string",
          "null"
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/GlanceRow"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "GlanceRow": {
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "GlanceSide": {
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "GroupHead": {
    "properties": {
      "label": {
        "type": "string"
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Haptic": {
    "anyOf": [
      {
        "enum": [
          "light",
          "success",
          "warning",
          "heavy"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HeaderLook": {
    "anyOf": [
      {
        "enum": [
          "bar",
          "floating"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Heat": {
    "additionalProperties": true,
    "properties": {
      "columns": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "edges": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatEdges"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "grid": {
        "items": {
          "$ref": "#/$defs/HeatRow"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "lang": {
        "type": [
          "string",
          "null"
        ]
      },
      "scale": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatScale"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatPick"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatTone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title",
      "columns",
      "grid"
    ],
    "type": "object"
  },
  "HeatCell": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "number",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "HeatEdges": {
    "anyOf": [
      {
        "enum": [
          "steps",
          "ends"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HeatPick": {
    "properties": {
      "column": {
        "type": "string"
      },
      "row": {
        "type": "string"
      }
    },
    "required": [
      "row",
      "column"
    ],
    "type": "object"
  },
  "HeatRow": {
    "properties": {
      "cells": {
        "items": {
          "$ref": "#/$defs/HeatCell"
        },
        "type": "array"
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "cells"
    ],
    "type": "object"
  },
  "HeatScale": {
    "properties": {
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "min": {
        "type": [
          "number",
          "null"
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "HeatTone": {
    "anyOf": [
      {
        "enum": [
          "info",
          "ok",
          "warn",
          "bad",
          "accent",
          "mute"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Hero": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "backdrop": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropLayer"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "layout": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeroLayout"
          },
          {
            "type": "null"
          }
        ]
      },
      "logo": {
        "type": [
          "string",
          "null"
        ]
      },
      "media": {
        "anyOf": [
          {
            "$ref": "#/$defs/Media"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      },
      "wordmark": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "HeroLayout": {
    "anyOf": [
      {
        "enum": [
          "start",
          "center"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HoverCard": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "dismiss": {
        "anyOf": [
          {
            "$ref": "#/$defs/HoverDismiss"
          },
          {
            "type": "null"
          }
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "open": {
        "anyOf": [
          {
            "$ref": "#/$defs/HoverOpen"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "side": {
        "anyOf": [
          {
            "$ref": "#/$defs/HoverSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "trigger": {
        "$ref": "#/$defs/Block"
      }
    },
    "required": [
      "trigger",
      "blocks"
    ],
    "type": "object"
  },
  "HoverDismiss": {
    "properties": {
      "after_ms": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "tap_outside": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "HoverOpen": {
    "anyOf": [
      {
        "enum": [
          "hover",
          "tap"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HoverSide": {
    "anyOf": [
      {
        "enum": [
          "auto",
          "top",
          "bottom",
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Hunk": {
    "properties": {
      "at": {
        "type": "string"
      },
      "lines": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "new": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "old": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "at",
      "lines"
    ],
    "type": "object"
  },
  "Image": {
    "properties": {
      "alt": {
        "type": [
          "string",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "caption": {
        "type": [
          "string",
          "null"
        ]
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "src"
    ],
    "type": "object"
  },
  "ImageSize": {
    "anyOf": [
      {
        "enum": [
          "small",
          "large"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Images": {
    "additionalProperties": true,
    "properties": {
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/Image"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImageSize"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "items"
    ],
    "type": "object"
  },
  "Import": {
    "additionalProperties": true,
    "properties": {
      "accept": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "columns": {
        "items": {
          "$ref": "#/$defs/ImportColumn"
        },
        "type": "array"
      },
      "done": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImportDone"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "into": {
        "type": [
          "string",
          "null"
        ]
      },
      "mb": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "read": {
        "type": [
          "string",
          "null"
        ]
      },
      "refused": {
        "items": {
          "$ref": "#/$defs/ImportRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "sheet": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImportSheet"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "template": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileLink"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "columns"
    ],
    "type": "object"
  },
  "ImportColumn": {
    "properties": {
      "key": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "required": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "type": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImportType"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "key",
      "label"
    ],
    "type": "object"
  },
  "ImportDone": {
    "properties": {
      "count": {
        "minimum": 0,
        "type": "integer"
      },
      "file": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileLink"
          },
          {
            "type": "null"
          }
        ]
      },
      "left": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "count"
    ],
    "type": "object"
  },
  "ImportFile": {
    "properties": {
      "id": {
        "type": "string"
      },
      "name": {
        "type": "string"
      },
      "rows": {
        "minimum": 0,
        "type": "integer"
      },
      "sheet": {
        "type": [
          "string",
          "null"
        ]
      },
      "sheets": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "size": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "name",
      "rows"
    ],
    "type": "object"
  },
  "ImportRow": {
    "properties": {
      "bad": {
        "additionalProperties": {
          "type": "string"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "cells": {
        "additionalProperties": {
          "type": "string"
        },
        "type": "object"
      },
      "n": {
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "n",
      "cells"
    ],
    "type": "object"
  },
  "ImportSheet": {
    "properties": {
      "bad": {
        "items": {
          "$ref": "#/$defs/ImportRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "file": {
        "$ref": "#/$defs/ImportFile"
      },
      "headers": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "map": {
        "additionalProperties": {
          "type": "string"
        },
        "type": "object"
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/ImportRow"
        },
        "type": "array"
      }
    },
    "required": [
      "file",
      "headers",
      "map",
      "rows"
    ],
    "type": "object"
  },
  "ImportType": {
    "anyOf": [
      {
        "enum": [
          "text",
          "number",
          "money",
          "date",
          "choice"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Island": {
    "additionalProperties": true,
    "properties": {
      "events": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fallback": {
        "$ref": "#/$defs/Fallback"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "props": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "anyOf": [
          {
            "$ref": "#/$defs/IslandSize"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name",
      "fallback"
    ],
    "type": "object"
  },
  "IslandSize": {
    "properties": {
      "aspect": {
        "type": [
          "string",
          "null"
        ]
      },
      "height": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "width": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Keyboard": {
    "anyOf": [
      {
        "enum": [
          "default",
          "url",
          "number"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Keyrow": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "Label": {
    "properties": {
      "glyph": {
        "type": [
          "string",
          "null"
        ]
      },
      "hits": {
        "items": {
          "items": {
            "minimum": 0,
            "type": "integer"
          },
          "maxItems": 2,
          "minItems": 2,
          "type": "array"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "mono": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "popover": {
        "anyOf": [
          {
            "$ref": "#/$defs/Popover"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "$ref": "#/$defs/Shown"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Lane": {
    "properties": {
      "id": {
        "type": "string"
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "stage": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "$ref": "#/$defs/LaneState"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tool": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "title",
      "state"
    ],
    "type": "object"
  },
  "LaneState": {
    "anyOf": [
      {
        "enum": [
          "working",
          "needs",
          "done",
          "idle",
          "fail",
          "merged"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Lang": {
    "anyOf": [
      {
        "enum": [
          "en",
          "th"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "LineError": {
    "properties": {
      "line": {
        "type": "integer"
      },
      "message": {
        "type": "string"
      }
    },
    "required": [
      "line",
      "message"
    ],
    "type": "object"
  },
  "LineItem": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "anyOf": [
          {
            "$ref": "#/$defs/LineKind"
          },
          {
            "type": "null"
          }
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "parent": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": "object"
      }
    },
    "required": [
      "id",
      "values"
    ],
    "type": "object"
  },
  "LineKind": {
    "anyOf": [
      {
        "enum": [
          "item",
          "note"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Lines": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "add": {
        "type": [
          "string",
          "null"
        ]
      },
      "autosave": {
        "anyOf": [
          {
            "$ref": "#/$defs/Autosave"
          },
          {
            "type": "null"
          }
        ]
      },
      "balance": {
        "items": {
          "type": "string"
        },
        "maxItems": 2,
        "minItems": 2,
        "type": [
          "array",
          "null"
        ]
      },
      "calc": {
        "additionalProperties": {
          "$ref": "#/$defs/Expr"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "columns": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": "array"
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "errors": {
        "items": {
          "$ref": "#/$defs/RowError"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/LineItem"
        },
        "type": "array"
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "min": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "scale": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "submit": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      },
      "sum": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "columns",
      "items"
    ],
    "type": "object"
  },
  "Link": {
    "properties": {
      "label": {
        "type": "string"
      },
      "tap": {
        "$ref": "#/$defs/Tap"
      }
    },
    "required": [
      "label",
      "tap"
    ],
    "type": "object"
  },
  "List": {
    "additionalProperties": true,
    "properties": {
      "across": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "columns": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "density": {
        "anyOf": [
          {
            "$ref": "#/$defs/Density"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "anyOf": [
          {
            "$ref": "#/$defs/EmptyState"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "more": {
        "anyOf": [
          {
            "$ref": "#/$defs/More"
          },
          {
            "type": "null"
          }
        ]
      },
      "reorder": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ListStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "virtualize": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "rows"
    ],
    "type": "object"
  },
  "ListStyle": {
    "anyOf": [
      {
        "enum": [
          "feed",
          "pairs",
          "sources"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Lit": {
    "anyOf": [
      {
        "type": "null"
      },
      {
        "type": "boolean"
      },
      {
        "type": "number"
      },
      {
        "type": "string"
      }
    ]
  },
  "Load": {
    "anyOf": [
      {
        "enum": [
          "calm",
          "busy",
          "held"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Locale": {
    "properties": {
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "lang": {
        "anyOf": [
          {
            "$ref": "#/$defs/Lang"
          },
          {
            "type": "null"
          }
        ]
      },
      "today": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Mark": {
    "properties": {
      "at": {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "group": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "$ref": "#/$defs/MarkKind"
      },
      "path": {
        "items": {
          "items": {
            "type": "number"
          },
          "type": "array"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      },
      "to": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "kind",
      "at"
    ],
    "type": "object"
  },
  "MarkKind": {
    "anyOf": [
      {
        "enum": [
          "arrow",
          "box",
          "ellipse",
          "text",
          "pin",
          "highlight",
          "line"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "MarkTool": {
    "anyOf": [
      {
        "$ref": "#/$defs/MarkKind"
      },
      {
        "$ref": "#/$defs/NamedTool"
      }
    ]
  },
  "Match": {
    "properties": {
      "pattern": {
        "$ref": "#/$defs/Pattern"
      },
      "value": {
        "$ref": "#/$defs/Expr"
      }
    },
    "required": [
      "value",
      "pattern"
    ],
    "type": "object"
  },
  "Media": {
    "additionalProperties": true,
    "properties": {
      "alt": {
        "type": "string"
      },
      "caption": {
        "type": [
          "string",
          "null"
        ]
      },
      "draw": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "height": {
        "minimum": 0,
        "type": "integer"
      },
      "hint": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "marks": {
        "items": {
          "$ref": "#/$defs/Mark"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "poster": {
        "type": [
          "string",
          "null"
        ]
      },
      "remove": {
        "anyOf": [
          {
            "$ref": "#/$defs/Removal"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "src": {
        "type": "string"
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "tools": {
        "items": {
          "$ref": "#/$defs/MarkTool"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "video": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "width": {
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "src",
      "alt",
      "width",
      "height"
    ],
    "type": "object"
  },
  "Message": {
    "additionalProperties": true,
    "properties": {
      "activity": {
        "anyOf": [
          {
            "$ref": "#/$defs/Activity"
          },
          {
            "type": "null"
          }
        ]
      },
      "arriving": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "color": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "files": {
        "items": {
          "$ref": "#/$defs/Attachment"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/MessageLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "mood": {
        "anyOf": [
          {
            "$ref": "#/$defs/Mood"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      },
      "react": {
        "type": [
          "string",
          "null"
        ]
      },
      "reactions": {
        "items": {
          "$ref": "#/$defs/Reaction"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "role": {
        "$ref": "#/$defs/Role"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "time": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "role",
      "name"
    ],
    "type": "object"
  },
  "MessageLook": {
    "anyOf": [
      {
        "enum": [
          "default",
          "group"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Modal": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "busy": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cancel": {
        "type": [
          "string",
          "null"
        ]
      },
      "close": {
        "type": [
          "string",
          "null"
        ]
      },
      "destructive": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "done": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      },
      "drag": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "locale": {
        "anyOf": [
          {
            "$ref": "#/$defs/Locale"
          },
          {
            "type": "null"
          }
        ]
      },
      "message": {
        "type": [
          "string",
          "null"
        ]
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      },
      "ok": {
        "type": [
          "string",
          "null"
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalPhone"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalSize"
          },
          {
            "type": "null"
          }
        ]
      },
      "status": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "tab": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalTab"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "unsaved": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "variant": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalVariant"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title",
      "blocks"
    ],
    "type": "object"
  },
  "ModalBox": {
    "properties": {
      "at": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalEdge"
          },
          {
            "type": "null"
          }
        ]
      },
      "h": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "tall": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "w": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "ModalEdge": {
    "anyOf": [
      {
        "enum": [
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ModalPhone": {
    "anyOf": [
      {
        "enum": [
          "full",
          "sheet"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ModalScale": {
    "anyOf": [
      {
        "enum": [
          "standard",
          "wide",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ModalSize": {
    "anyOf": [
      {
        "$ref": "#/$defs/ModalScale"
      },
      {
        "$ref": "#/$defs/ModalBox"
      }
    ]
  },
  "ModalTab": {
    "properties": {
      "flag": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ModalVariant": {
    "anyOf": [
      {
        "enum": [
          "dialog",
          "alert",
          "tool",
          "side",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Mood": {
    "anyOf": [
      {
        "enum": [
          "idle",
          "curious",
          "busy",
          "happy",
          "needs-you"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "More": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/Page"
      }
    ]
  },
  "Muted": {
    "properties": {
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "Named": {
    "additionalProperties": true,
    "properties": {
      "chart": {
        "$ref": "#/$defs/ChartKind"
      },
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "format": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChartFormat"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "lang": {
        "type": [
          "string",
          "null"
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "type": [
          "string",
          "null"
        ]
      },
      "series": {
        "items": {
          "$ref": "#/$defs/Series"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "x": {
        "items": {
          "type": "string"
        },
        "type": "array"
      }
    },
    "required": [
      "title",
      "chart",
      "x",
      "series"
    ],
    "type": "object"
  },
  "NamedDefault": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "$ref": "#/$defs/FieldValue"
      }
    },
    "required": [
      "value"
    ],
    "type": "object"
  },
  "NamedTool": {
    "properties": {
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "kind": {
        "$ref": "#/$defs/MarkKind"
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "kind"
    ],
    "type": "object"
  },
  "Nav": {
    "additionalProperties": true,
    "properties": {
      "brand": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavLink"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "footer": {
        "items": {
          "$ref": "#/$defs/NavFooter"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "groups": {
        "items": {
          "$ref": "#/$defs/NavGroup"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/NavCrumb"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "max_visible": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavPhone"
          },
          {
            "type": "null"
          }
        ]
      },
      "pinned": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "variant": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavVariant"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label",
      "groups"
    ],
    "type": "object"
  },
  "NavBadge": {
    "properties": {
      "count": {
        "minimum": 0,
        "type": "integer"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "count"
    ],
    "type": "object"
  },
  "NavCrumb": {
    "properties": {
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "NavFooter": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "href": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "NavGroup": {
    "properties": {
      "links": {
        "items": {
          "$ref": "#/$defs/NavItem"
        },
        "type": "array"
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "wide": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "links"
    ],
    "type": "object"
  },
  "NavItem": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "children": {
        "items": {
          "$ref": "#/$defs/NavLink"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "href": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "NavLink": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "href": {
        "type": "string"
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label",
      "href"
    ],
    "type": "object"
  },
  "NavPhone": {
    "anyOf": [
      {
        "enum": [
          "tabs",
          "labelled",
          "drawer"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "NavVariant": {
    "anyOf": [
      {
        "enum": [
          "side",
          "bar",
          "trail"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Node": {
    "properties": {
      "chips": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "coat": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "limit": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/NodeLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "NodeLook": {
    "anyOf": [
      {
        "enum": [
          "ghost",
          "dim"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Nodes": {
    "anyOf": [
      {
        "items": {
          "$ref": "#/$defs/Node"
        },
        "type": "array"
      },
      {
        "additionalProperties": {
          "$ref": "#/$defs/Node"
        },
        "type": "object"
      }
    ]
  },
  "NumberField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "min": {
        "type": [
          "number",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "precision": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "prefix": {
        "type": [
          "string",
          "null"
        ]
      },
      "read_only": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "required": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "step": {
        "type": [
          "number",
          "null"
        ]
      },
      "suffix": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "number",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Other": {
    "properties": {
      "for": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "OtherField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "type": {
        "type": "string"
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "type"
    ],
    "type": "object"
  },
  "Page": {
    "properties": {
      "action": {
        "type": "string"
      },
      "cursor": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "cursor"
    ],
    "type": "object"
  },
  "PageImage": {
    "properties": {
      "alt": {
        "type": "string"
      },
      "height": {
        "minimum": 0,
        "type": "integer"
      },
      "src": {
        "type": "string"
      },
      "width": {
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "src",
      "alt",
      "width",
      "height"
    ],
    "type": "object"
  },
  "Pages": {
    "additionalProperties": true,
    "properties": {
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "file": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "note": {
        "type": [
          "string",
          "null"
        ]
      },
      "pages": {
        "items": {
          "$ref": "#/$defs/PageImage"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "pages"
    ],
    "type": "object"
  },
  "Pagination": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "page": {
        "minimum": 0,
        "type": "integer"
      },
      "pages": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "per_page": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sizes": {
        "items": {
          "minimum": 0,
          "type": "integer"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "total": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "page"
    ],
    "type": "object"
  },
  "Part": {
    "oneOf": [
      {
        "properties": {
          "level": {
            "maximum": 255,
            "minimum": 0,
            "type": "integer"
          },
          "part": {
            "const": "heading",
            "type": "string"
          },
          "spans": {
            "items": {
              "$ref": "#/$defs/Span"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "level",
          "spans"
        ],
        "type": "object"
      },
      {
        "properties": {
          "part": {
            "const": "para",
            "type": "string"
          },
          "spans": {
            "items": {
              "$ref": "#/$defs/Span"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "spans"
        ],
        "type": "object"
      },
      {
        "properties": {
          "depth": {
            "maximum": 255,
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "items": {
            "items": {
              "items": {
                "$ref": "#/$defs/Span"
              },
              "type": "array"
            },
            "type": "array"
          },
          "ordered": {
            "type": "boolean"
          },
          "part": {
            "const": "list",
            "type": "string"
          },
          "start": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          }
        },
        "required": [
          "part",
          "ordered",
          "items"
        ],
        "type": "object"
      },
      {
        "properties": {
          "part": {
            "const": "quote",
            "type": "string"
          },
          "spans": {
            "items": {
              "$ref": "#/$defs/Span"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "spans"
        ],
        "type": "object"
      },
      {
        "properties": {
          "first": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "fold": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "highlight": {
            "items": {
              "minimum": 0,
              "type": "integer"
            },
            "type": [
              "array",
              "null"
            ]
          },
          "lang": {
            "type": [
              "string",
              "null"
            ]
          },
          "line": {
            "type": [
              "string",
              "null"
            ]
          },
          "mark": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "part": {
            "const": "code",
            "type": "string"
          },
          "text": {
            "type": "string"
          }
        },
        "required": [
          "part",
          "text"
        ],
        "type": "object"
      },
      {
        "properties": {
          "part": {
            "const": "rule",
            "type": "string"
          }
        },
        "required": [
          "part"
        ],
        "type": "object"
      },
      {
        "properties": {
          "align": {
            "items": {
              "$ref": "#/$defs/CellAlign"
            },
            "type": "array"
          },
          "head": {
            "items": {
              "items": {
                "$ref": "#/$defs/Span"
              },
              "type": "array"
            },
            "type": "array"
          },
          "part": {
            "const": "table",
            "type": "string"
          },
          "rows": {
            "items": {
              "items": {
                "items": {
                  "$ref": "#/$defs/Span"
                },
                "type": "array"
              },
              "type": "array"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "head",
          "rows"
        ],
        "type": "object"
      }
    ]
  },
  "Pattern": {
    "anyOf": [
      {
        "enum": [
          "filled",
          "email",
          "url",
          "number"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Peak": {
    "properties": {
      "label": {
        "type": "string"
      },
      "y": {
        "type": "number"
      }
    },
    "required": [
      "y",
      "label"
    ],
    "type": "object"
  },
  "Pending": {
    "properties": {
      "count": {
        "type": "string"
      },
      "discard": {
        "$ref": "#/$defs/Tap"
      },
      "review": {
        "$ref": "#/$defs/Tap"
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "count",
      "text",
      "discard",
      "review"
    ],
    "type": "object"
  },
  "Person": {
    "properties": {
      "arriving": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "mood": {
        "anyOf": [
          {
            "$ref": "#/$defs/Mood"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "PhonePart": {
    "anyOf": [
      {
        "enum": [
          "title",
          "tag",
          "value",
          "meta",
          "hide"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "PickOption": {
    "properties": {
      "label": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "value",
      "label"
    ],
    "type": "object"
  },
  "Picked": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "items": {
          "type": "string"
        },
        "type": "array"
      }
    ]
  },
  "PickerField": {
    "additionalProperties": true,
    "properties": {
      "as": {
        "anyOf": [
          {
            "$ref": "#/$defs/PickerLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "clear": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "create": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "multi": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "options": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "search": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "PickerLook": {
    "anyOf": [
      {
        "enum": [
          "dropdown",
          "segmented"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Plot": {
    "additionalProperties": true,
    "properties": {
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "peak": {
        "anyOf": [
          {
            "$ref": "#/$defs/Peak"
          },
          {
            "type": "null"
          }
        ]
      },
      "series": {
        "items": {
          "$ref": "#/$defs/Trace"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "target": {
        "anyOf": [
          {
            "$ref": "#/$defs/Target"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "window": {
        "type": [
          "number",
          "null"
        ]
      },
      "x": {
        "anyOf": [
          {
            "$ref": "#/$defs/PlotAxis"
          },
          {
            "type": "null"
          }
        ]
      },
      "y": {
        "anyOf": [
          {
            "$ref": "#/$defs/PlotAxis"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title",
      "series"
    ],
    "type": "object"
  },
  "PlotAxis": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "min": {
        "type": [
          "number",
          "null"
        ]
      },
      "scale": {
        "anyOf": [
          {
            "$ref": "#/$defs/AxisScale"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "PlotBox": {
    "properties": {
      "max": {
        "type": "number"
      },
      "median": {
        "type": "number"
      },
      "min": {
        "type": "number"
      },
      "name": {
        "type": "string"
      },
      "outliers": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "q1": {
        "type": "number"
      },
      "q3": {
        "type": "number"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name",
      "min",
      "q1",
      "median",
      "q3",
      "max"
    ],
    "type": "object"
  },
  "Popover": {
    "properties": {
      "items": {
        "items": {
          "$ref": "#/$defs/Label"
        },
        "type": "array"
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "items"
    ],
    "type": "object"
  },
  "ProseKnobs": {
    "properties": {
      "flow": {
        "type": [
          "number",
          "null"
        ]
      },
      "leading": {
        "type": [
          "number",
          "null"
        ]
      },
      "preset": {
        "anyOf": [
          {
            "$ref": "#/$defs/ProsePreset"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "type": [
          "number",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "ProsePreset": {
    "anyOf": [
      {
        "enum": [
          "compact",
          "body",
          "doc"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ProseRhythm": {
    "anyOf": [
      {
        "$ref": "#/$defs/ProsePreset"
      },
      {
        "$ref": "#/$defs/ProseKnobs"
      }
    ]
  },
  "Queued": {
    "properties": {
      "q": {
        "minimum": 0,
        "type": "integer"
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "q",
      "text"
    ],
    "type": "object"
  },
  "Reaction": {
    "properties": {
      "count": {
        "minimum": 0,
        "type": "integer"
      },
      "emoji": {
        "type": "string"
      },
      "mine": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "emoji",
      "count"
    ],
    "type": "object"
  },
  "Removal": {
    "properties": {
      "action": {
        "type": "string"
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "kinds": {
        "items": {
          "$ref": "#/$defs/MarkKind"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "name"
    ],
    "type": "object"
  },
  "RichEmpty": {
    "properties": {
      "action": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "detail": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "Role": {
    "anyOf": [
      {
        "enum": [
          "agent",
          "owner",
          "system"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Round": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "lane": {
        "anyOf": [
          {
            "$ref": "#/$defs/RoundLane"
          },
          {
            "type": "null"
          }
        ]
      },
      "links": {
        "items": {
          "$ref": "#/$defs/Link"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "$ref": "#/$defs/LaneState"
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "name",
      "state"
    ],
    "type": "object"
  },
  "RoundLane": {
    "properties": {
      "harness": {
        "type": [
          "string",
          "null"
        ]
      },
      "host": {
        "type": [
          "string",
          "null"
        ]
      },
      "lines": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "model": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Row": {
    "additionalProperties": true,
    "properties": {
      "accessory": {
        "anyOf": [
          {
            "$ref": "#/$defs/Accessory"
          },
          {
            "type": "null"
          }
        ]
      },
      "actor": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowActor"
          },
          {
            "type": "null"
          }
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "badges": {
        "items": {
          "$ref": "#/$defs/Chip"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "bar": {
        "anyOf": [
          {
            "$ref": "#/$defs/Bar"
          },
          {
            "type": "null"
          }
        ]
      },
      "body": {
        "type": [
          "string",
          "null"
        ]
      },
      "button": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "buttons": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "buttons_joined": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cells": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "detail_label": {
        "type": [
          "string",
          "null"
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "handle": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "indent": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "key": {
        "type": [
          "string",
          "null"
        ]
      },
      "lifted": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "meta": {
        "items": {
          "$ref": "#/$defs/Toned"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "peek": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "rail": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowRail"
          },
          {
            "type": "null"
          }
        ]
      },
      "rounds": {
        "items": {
          "$ref": "#/$defs/Round"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sticky": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "swipe": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tick": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowTick"
          },
          {
            "type": "null"
          }
        ]
      },
      "time": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "unread": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "RowActor": {
    "properties": {
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "RowDetail": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "column": {
        "type": [
          "string",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "blocks"
    ],
    "type": "object"
  },
  "RowError": {
    "properties": {
      "message": {
        "type": "string"
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "row": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowTone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "RowRail": {
    "properties": {
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "RowStyle": {
    "anyOf": [
      {
        "enum": [
          "link",
          "destructive"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "RowTick": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "checked": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "RowTone": {
    "anyOf": [
      {
        "enum": [
          "bad",
          "warn"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Run": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "command": {
        "type": "string"
      },
      "dir": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "sha": {
        "type": "string"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "touches": {
        "type": [
          "string",
          "null"
        ]
      },
      "until": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "action",
      "command",
      "sha"
    ],
    "type": "object"
  },
  "SaveState": {
    "anyOf": [
      {
        "enum": [
          "saved",
          "dirty",
          "saving",
          "conflict"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ScanField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "file": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileRef"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Scene": {
    "additionalProperties": true,
    "properties": {
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "lanes": {
        "items": {
          "$ref": "#/$defs/Lane"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "load": {
        "anyOf": [
          {
            "$ref": "#/$defs/Load"
          },
          {
            "type": "null"
          }
        ]
      },
      "repos": {
        "items": {
          "$ref": "#/$defs/SceneRepo"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "weather": {
        "anyOf": [
          {
            "$ref": "#/$defs/Weather"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "SceneRepo": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Band"
        },
        "type": "array"
      },
      "color": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "title",
      "blocks"
    ],
    "type": "object"
  },
  "SceneRow": {
    "properties": {
      "blocked_by": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "host": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "needs": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "title"
    ],
    "type": "object"
  },
  "Screen": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "aside": {
        "type": [
          "string",
          "null"
        ]
      },
      "at": {
        "type": [
          "string",
          "null"
        ]
      },
      "back": {
        "type": [
          "string",
          "null"
        ]
      },
      "badge": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "bar": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "call": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenCall"
          },
          {
            "type": "null"
          }
        ]
      },
      "chrome": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenChrome"
          },
          {
            "type": "null"
          }
        ]
      },
      "done": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "focus": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "follow": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "footer": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenFooter"
          },
          {
            "type": "null"
          }
        ]
      },
      "header": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenHeader"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "large": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "locale": {
        "anyOf": [
          {
            "$ref": "#/$defs/Locale"
          },
          {
            "type": "null"
          }
        ]
      },
      "main_tab": {
        "type": [
          "string",
          "null"
        ]
      },
      "mark": {
        "type": [
          "string",
          "null"
        ]
      },
      "narrow": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "pending": {
        "anyOf": [
          {
            "$ref": "#/$defs/Pending"
          },
          {
            "type": "null"
          }
        ]
      },
      "personas": {
        "items": {
          "additionalProperties": true,
          "type": "object"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pill": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenPill"
          },
          {
            "type": "null"
          }
        ]
      },
      "refresh": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "search": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenSearch"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "side_stack": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "sites": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "source": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "additionalProperties": {
          "$ref": "#/$defs/Lit"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "status": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "stream": {
        "type": [
          "string",
          "null"
        ]
      },
      "threads": {
        "items": {
          "additionalProperties": true,
          "type": "object"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "toggle": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenToggle"
          },
          {
            "type": "null"
          }
        ]
      },
      "trail": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "url": {
        "type": [
          "string",
          "null"
        ]
      },
      "width": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenWidth"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "ScreenCall": {
    "properties": {
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "end": {
        "$ref": "#/$defs/Act"
      },
      "since": {
        "minimum": 0,
        "type": "integer"
      },
      "tap": {
        "$ref": "#/$defs/Act"
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "since",
      "tap",
      "end"
    ],
    "type": "object"
  },
  "ScreenChrome": {
    "properties": {
      "corner": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "search": {
        "anyOf": [
          {
            "$ref": "#/$defs/SearchField"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "ScreenFooter": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "primary": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "ScreenHeader": {
    "properties": {
      "figures": {
        "items": {
          "$ref": "#/$defs/Figure"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeaderLook"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "ScreenPill": {
    "properties": {
      "avatars": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "ScreenSearch": {
    "properties": {
      "action": {
        "type": "string"
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "results": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "ScreenToggle": {
    "properties": {
      "action": {
        "type": "string"
      },
      "off": {
        "type": "string"
      },
      "on": {
        "type": "string"
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "on",
      "off",
      "action"
    ],
    "type": "object"
  },
  "ScreenWidth": {
    "anyOf": [
      {
        "enum": [
          "narrow",
          "medium",
          "wide"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SearchField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "filters": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "prefix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "suffix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Secret": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "set": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "action"
    ],
    "type": "object"
  },
  "SecretField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "prefix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "reveal": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "set": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "suffix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Section": {
    "additionalProperties": true,
    "properties": {
      "anchor": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionAnchor"
          },
          {
            "type": "null"
          }
        ]
      },
      "backdrop": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropLayer"
          },
          {
            "type": "null"
          }
        ]
      },
      "bar": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "column": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionColumn"
          },
          {
            "type": "null"
          }
        ]
      },
      "columns": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionColumns"
          },
          {
            "type": "null"
          }
        ]
      },
      "drawer": {
        "type": [
          "string",
          "null"
        ]
      },
      "first": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "foot": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFoot"
          },
          {
            "type": "null"
          }
        ]
      },
      "footer": {
        "type": [
          "string",
          "null"
        ]
      },
      "frame": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFrame"
          },
          {
            "type": "null"
          }
        ]
      },
      "header": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "pane": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "side": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "tab": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "blocks"
    ],
    "type": "object"
  },
  "SectionAnchor": {
    "anyOf": [
      {
        "enum": [
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionColumn": {
    "properties": {
      "fill": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "min": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "width": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "SectionColumns": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/SectionPhone"
      }
    ]
  },
  "SectionEdge": {
    "anyOf": [
      {
        "enum": [
          "end",
          "start"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionFold": {
    "properties": {
      "open": {
        "type": "boolean"
      }
    },
    "required": [
      "open"
    ],
    "type": "object"
  },
  "SectionFoot": {
    "properties": {
      "profile": {
        "$ref": "#/$defs/Act"
      },
      "quick": {
        "$ref": "#/$defs/Act"
      }
    },
    "required": [
      "profile",
      "quick"
    ],
    "type": "object"
  },
  "SectionFrame": {
    "anyOf": [
      {
        "enum": [
          "inset",
          "window",
          "phone"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionLook": {
    "anyOf": [
      {
        "enum": [
          "default",
          "trace"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionPhone": {
    "anyOf": [
      {
        "enum": [
          "stack",
          "tabs"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionSide": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/SectionEdge"
      }
    ]
  },
  "Series": {
    "properties": {
      "as": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesMark"
          },
          {
            "type": "null"
          }
        ]
      },
      "dash": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "step": {
        "type": [
          "number",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "items": {
          "type": "number"
        },
        "type": "array"
      }
    },
    "required": [
      "name",
      "values"
    ],
    "type": "object"
  },
  "SeriesColour": {
    "anyOf": [
      {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      {
        "$ref": "#/$defs/SeriesHue"
      }
    ]
  },
  "SeriesHue": {
    "anyOf": [
      {
        "enum": [
          "blue",
          "teal",
          "green",
          "olive",
          "amber",
          "orange",
          "red",
          "rose",
          "purple",
          "indigo",
          "brown",
          "slate"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SeriesMark": {
    "anyOf": [
      {
        "enum": [
          "bar",
          "line"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SetState": {
    "properties": {
      "key": {
        "type": "string"
      },
      "to": {
        "$ref": "#/$defs/Expr"
      }
    },
    "required": [
      "key",
      "to"
    ],
    "type": "object"
  },
  "Settled": {
    "properties": {
      "reopen": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Shown": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "$ref": "#/$defs/Bound"
      },
      {
        "$ref": "#/$defs/Time"
      }
    ]
  },
  "SignatureField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "file": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileRef"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "typed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Skeleton": {
    "additionalProperties": true,
    "properties": {
      "columns": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "height": {
        "anyOf": [
          {
            "$ref": "#/$defs/SkeletonHeight"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "lines": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "rows": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "variant": {
        "anyOf": [
          {
            "$ref": "#/$defs/SkeletonVariant"
          },
          {
            "type": "null"
          }
        ]
      },
      "width": {
        "anyOf": [
          {
            "$ref": "#/$defs/SkeletonWidth"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "SkeletonHeight": {
    "anyOf": [
      {
        "enum": [
          "xs",
          "sm",
          "md",
          "lg",
          "xl"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SkeletonVariant": {
    "anyOf": [
      {
        "enum": [
          "line",
          "text",
          "rect",
          "circle",
          "card",
          "list",
          "table"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SkeletonWidth": {
    "anyOf": [
      {
        "enum": [
          "xs",
          "sm",
          "md",
          "lg",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Sky": {
    "anyOf": [
      {
        "enum": [
          "clear",
          "windy",
          "fog",
          "storm"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SliderField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": "number"
      },
      "min": {
        "type": "number"
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "step": {
        "type": [
          "number",
          "null"
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "number",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "min",
      "max"
    ],
    "type": "object"
  },
  "SortDir": {
    "anyOf": [
      {
        "enum": [
          "asc",
          "desc"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Span": {
    "properties": {
      "bold": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "check": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cite": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "code": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "italic": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "link": {
        "type": [
          "string",
          "null"
        ]
      },
      "strike": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Stage": {
    "properties": {
      "id": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "label"
    ],
    "type": "object"
  },
  "Stat": {
    "additionalProperties": true,
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/Tile"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "pick": {
        "anyOf": [
          {
            "$ref": "#/$defs/StatPick"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "spark": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "StatPick": {
    "properties": {
      "default": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Steps": {
    "additionalProperties": true,
    "properties": {
      "bars": {
        "items": {
          "$ref": "#/$defs/Bar"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "captions": {
        "items": {
          "$ref": "#/$defs/StoryCaption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "compact": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "current": {
        "type": [
          "string",
          "null"
        ]
      },
      "done": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "from": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/StepsTick"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "repeat": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "steps": {
        "items": {
          "$ref": "#/$defs/Stage"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "stories": {
        "items": {
          "$ref": "#/$defs/Storyline"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/StepsStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "to": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "StepsStyle": {
    "anyOf": [
      {
        "enum": [
          "stepper",
          "dots",
          "ticks",
          "play"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "StepsTick": {
    "properties": {
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "StoryCaption": {
    "properties": {
      "step": {
        "minimum": 0,
        "type": "integer"
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "step"
    ],
    "type": "object"
  },
  "StorySet": {
    "properties": {
      "mood": {
        "$ref": "#/$defs/Mood"
      },
      "target": {
        "type": "string"
      }
    },
    "required": [
      "target",
      "mood"
    ],
    "type": "object"
  },
  "StoryStep": {
    "properties": {
      "hide": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "hold": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "set": {
        "items": {
          "$ref": "#/$defs/StorySet"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Storyline": {
    "properties": {
      "id": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "steps": {
        "items": {
          "$ref": "#/$defs/StoryStep"
        },
        "type": "array"
      }
    },
    "required": [
      "id",
      "label",
      "steps"
    ],
    "type": "object"
  },
  "Submit": {
    "properties": {
      "action": {
        "type": "string"
      },
      "empty": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "off": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label",
      "action"
    ],
    "type": "object"
  },
  "Swatch": {
    "properties": {
      "colour": {
        "type": "string"
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "colour"
    ],
    "type": "object"
  },
  "Table": {
    "additionalProperties": true,
    "properties": {
      "bands": {
        "items": {
          "$ref": "#/$defs/ColumnBand"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "calc": {
        "additionalProperties": {
          "$ref": "#/$defs/Expr"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "columns": {
        "items": {
          "$ref": "#/$defs/Column"
        },
        "type": "array"
      },
      "density": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableDensity"
          },
          {
            "type": "null"
          }
        ]
      },
      "edit": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "anyOf": [
          {
            "$ref": "#/$defs/EmptyState"
          },
          {
            "type": "null"
          }
        ]
      },
      "export": {
        "items": {
          "$ref": "#/$defs/ExportFormat"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "filter": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "filters": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableFilters"
          },
          {
            "type": "null"
          }
        ]
      },
      "hide": {
        "items": {
          "$ref": "#/$defs/TablePart"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "more": {
        "anyOf": [
          {
            "$ref": "#/$defs/Page"
          },
          {
            "type": "null"
          }
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/TablePhone"
          },
          {
            "type": "null"
          }
        ]
      },
      "reorder": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/TableRow"
        },
        "type": "array"
      },
      "select": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableSelect"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sort": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableSort"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "virtualize": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "columns",
      "rows"
    ],
    "type": "object"
  },
  "TableDensity": {
    "anyOf": [
      {
        "enum": [
          "default",
          "compact",
          "comfortable"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TableFilters": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "active": {
        "items": {
          "$ref": "#/$defs/FilterClause"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fields": {
        "items": {
          "$ref": "#/$defs/FilterField"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "TablePart": {
    "anyOf": [
      {
        "enum": [
          "count",
          "columns",
          "density"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TablePhone": {
    "anyOf": [
      {
        "enum": [
          "cards",
          "grid"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TableRow": {
    "properties": {
      "cells": {
        "additionalProperties": {
          "$ref": "#/$defs/Cell"
        },
        "type": "object"
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/RowDetail"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "estimated": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "group": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "head": {
        "anyOf": [
          {
            "$ref": "#/$defs/GroupHead"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "cells"
    ],
    "type": "object"
  },
  "TableSelect": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/BulkAction"
        },
        "type": "array"
      }
    },
    "required": [
      "actions"
    ],
    "type": "object"
  },
  "TableSort": {
    "properties": {
      "by": {
        "type": "string"
      },
      "dir": {
        "$ref": "#/$defs/SortDir"
      }
    },
    "required": [
      "by",
      "dir"
    ],
    "type": "object"
  },
  "Tap": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "copy": {
        "type": [
          "string",
          "null"
        ]
      },
      "focus": {
        "type": [
          "string",
          "null"
        ]
      },
      "keep": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "open": {
        "type": [
          "string",
          "null"
        ]
      },
      "set": {
        "items": {
          "$ref": "#/$defs/SetState"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "sheet": {
        "type": [
          "string",
          "null"
        ]
      },
      "thread": {
        "type": [
          "string",
          "null"
        ]
      },
      "url": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Target": {
    "properties": {
      "max": {
        "type": "number"
      },
      "min": {
        "type": "number"
      }
    },
    "required": [
      "min",
      "max"
    ],
    "type": "object"
  },
  "TermColour": {
    "anyOf": [
      {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      {
        "items": {
          "maximum": 255,
          "minimum": 0,
          "type": "integer"
        },
        "maxItems": 3,
        "minItems": 3,
        "type": "array"
      }
    ]
  },
  "TermCursor": {
    "properties": {
      "col": {
        "maximum": 65535,
        "minimum": 0,
        "type": "integer"
      },
      "hidden": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "row": {
        "maximum": 65535,
        "minimum": 0,
        "type": "integer"
      },
      "shape": {
        "anyOf": [
          {
            "$ref": "#/$defs/CursorShape"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "row",
      "col"
    ],
    "type": "object"
  },
  "TermRow": {
    "properties": {
      "runs": {
        "items": {
          "$ref": "#/$defs/TermRun"
        },
        "type": "array"
      }
    },
    "required": [
      "runs"
    ],
    "type": "object"
  },
  "TermRun": {
    "properties": {
      "bg": {
        "anyOf": [
          {
            "$ref": "#/$defs/TermColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "bold": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cells": {
        "maximum": 65535,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "fg": {
        "anyOf": [
          {
            "$ref": "#/$defs/TermColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "inverse": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "italic": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "link": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": "string"
      },
      "underline": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Terminal": {
    "additionalProperties": true,
    "properties": {
      "cols": {
        "maximum": 65535,
        "minimum": 0,
        "type": "integer"
      },
      "cursor": {
        "$ref": "#/$defs/TermCursor"
      },
      "earlier": {
        "anyOf": [
          {
            "$ref": "#/$defs/Page"
          },
          {
            "type": "null"
          }
        ]
      },
      "history": {
        "items": {
          "$ref": "#/$defs/TermRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "input": {
        "type": [
          "string",
          "null"
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/TermRow"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "cols",
      "rows",
      "cursor"
    ],
    "type": "object"
  },
  "Text": {
    "additionalProperties": true,
    "properties": {
      "center": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "font": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "markdown": {
        "type": [
          "string",
          "null"
        ]
      },
      "parts": {
        "items": {
          "$ref": "#/$defs/Part"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "rhythm": {
        "anyOf": [
          {
            "$ref": "#/$defs/ProseRhythm"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "type": [
          "number",
          "null"
        ]
      },
      "sources": {
        "type": [
          "string",
          "null"
        ]
      },
      "streaming": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/TextStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "top": {
        "type": [
          "number",
          "null"
        ]
      },
      "until": {
        "type": [
          "string",
          "null"
        ]
      },
      "weight": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "TextField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "code": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "keyboard": {
        "anyOf": [
          {
            "$ref": "#/$defs/Keyboard"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "lines": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "prefix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "preview": {
        "anyOf": [
          {
            "$ref": "#/$defs/TextPreview"
          },
          {
            "type": "null"
          }
        ]
      },
      "rich": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "suffix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "under": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "TextPreview": {
    "anyOf": [
      {
        "enum": [
          "markdown"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TextStyle": {
    "anyOf": [
      {
        "enum": [
          "body",
          "footnote"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TickField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "keyboard": {
        "anyOf": [
          {
            "$ref": "#/$defs/Keyboard"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "on": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Tile": {
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "spark": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "$ref": "#/$defs/Shown"
      }
    },
    "required": [
      "label",
      "value"
    ],
    "type": "object"
  },
  "Time": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "until": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "TimeAside": {
    "properties": {
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "TimeBar": {
    "properties": {
      "end": {
        "type": "string"
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "progress": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "series": {
        "anyOf": [
          {
            "$ref": "#/$defs/BarSeries"
          },
          {
            "type": "null"
          }
        ]
      },
      "start": {
        "type": "string"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "start",
      "end"
    ],
    "type": "object"
  },
  "TimeField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "string",
          "null"
        ]
      },
      "min": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "step": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "TimeRow": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "aside": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "bars": {
        "items": {
          "$ref": "#/$defs/TimeBar"
        },
        "type": "array"
      },
      "children": {
        "items": {
          "$ref": "#/$defs/TimeRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "draw": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "flags": {
        "items": {
          "$ref": "#/$defs/Label"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "title",
      "bars"
    ],
    "type": "object"
  },
  "Timeline": {
    "additionalProperties": true,
    "properties": {
      "aside": {
        "anyOf": [
          {
            "$ref": "#/$defs/TimeAside"
          },
          {
            "type": "null"
          }
        ]
      },
      "draw": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/TimelineFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "from": {
        "type": "string"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "off": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "to": {
        "type": "string"
      },
      "today": {
        "type": [
          "string",
          "null"
        ]
      },
      "tracks": {
        "items": {
          "$ref": "#/$defs/TimeRow"
        },
        "type": "array"
      }
    },
    "required": [
      "from",
      "to",
      "tracks"
    ],
    "type": "object"
  },
  "TimelineFold": {
    "anyOf": [
      {
        "enum": [
          "one",
          "many"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toast": {
    "additionalProperties": true,
    "properties": {
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "haptic": {
        "anyOf": [
          {
            "$ref": "#/$defs/Haptic"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "undo": {
        "anyOf": [
          {
            "$ref": "#/$defs/Undo"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "ToggleField": {
    "additionalProperties": true,
    "properties": {
      "as": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToggleLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "ToggleLook": {
    "anyOf": [
      {
        "enum": [
          "switch",
          "check"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Tokens": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "filter": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tokens": {
        "items": {
          "$ref": "#/$defs/BarToken"
        },
        "type": "array"
      }
    },
    "required": [
      "label",
      "action",
      "tokens",
      "rows"
    ],
    "type": "object"
  },
  "Tone": {
    "anyOf": [
      {
        "enum": [
          "ok",
          "warn",
          "bad",
          "info",
          "mute",
          "accent",
          "working",
          "needs",
          "done",
          "fail",
          "idle"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toned": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/Label"
      }
    ]
  },
  "Tool": {
    "additionalProperties": true,
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "body": {
        "type": [
          "string",
          "null"
        ]
      },
      "duration_ms": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "highlight": {
        "items": {
          "minimum": 0,
          "type": "integer"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/TraceItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "kind": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToolKind"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "$ref": "#/$defs/ToolState"
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name",
      "state"
    ],
    "type": "object"
  },
  "ToolKind": {
    "anyOf": [
      {
        "enum": [
          "tool",
          "thought",
          "source",
          "plan"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ToolState": {
    "anyOf": [
      {
        "enum": [
          "running",
          "done",
          "failed"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toolbar": {
    "additionalProperties": true,
    "properties": {
      "center": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "end": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "overflow": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "start": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToolbarStyle"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ToolbarItem": {
    "properties": {
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "group": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "priority": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToolbarPriority"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ToolbarPriority": {
    "anyOf": [
      {
        "enum": [
          "normal",
          "low"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ToolbarStyle": {
    "anyOf": [
      {
        "enum": [
          "actions",
          "status"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Total": {
    "anyOf": [
      {
        "enum": [
          "sum",
          "avg",
          "count"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toward": {
    "anyOf": [
      {
        "enum": [
          "front",
          "left",
          "right",
          "up",
          "down",
          "up-left",
          "up-right",
          "down-left",
          "down-right"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Trace": {
    "properties": {
      "name": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "x": {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      "y": {
        "items": {
          "type": "number"
        },
        "type": "array"
      }
    },
    "required": [
      "name",
      "x",
      "y"
    ],
    "type": "object"
  },
  "TraceItem": {
    "properties": {
      "label": {
        "type": "string"
      },
      "state": {
        "$ref": "#/$defs/TraceItemState"
      }
    },
    "required": [
      "label",
      "state"
    ],
    "type": "object"
  },
  "TraceItemState": {
    "anyOf": [
      {
        "enum": [
          "todo",
          "running",
          "done",
          "failed"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Tree": {
    "additionalProperties": true,
    "properties": {
      "density": {
        "anyOf": [
          {
            "$ref": "#/$defs/Density"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "nodes": {
        "items": {
          "$ref": "#/$defs/TreeItem"
        },
        "type": "array"
      },
      "search": {
        "anyOf": [
          {
            "$ref": "#/$defs/TreeSearch"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "toggle": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "nodes"
    ],
    "type": "object"
  },
  "TreeItem": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "children": {
        "items": {
          "$ref": "#/$defs/TreeItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "expanded": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "more": {
        "anyOf": [
          {
            "$ref": "#/$defs/More"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "label"
    ],
    "type": "object"
  },
  "TreeSearch": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Undo": {
    "properties": {
      "action": {
        "type": "string"
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "UploadField": {
    "additionalProperties": true,
    "properties": {
      "accept": {
        "items": {
          "$ref": "#/$defs/Accept"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "capture": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "files": {
        "items": {
          "$ref": "#/$defs/FileRef"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "ghost": {
        "anyOf": [
          {
            "$ref": "#/$defs/Ghost"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "many": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "mb": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/UploadStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "UploadStyle": {
    "anyOf": [
      {
        "enum": [
          "files",
          "photo"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Weather": {
    "properties": {
      "fog": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "line": {
        "type": [
          "string",
          "null"
        ]
      },
      "sky": {
        "$ref": "#/$defs/Sky"
      },
      "storm": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "wind": {
        "type": [
          "number",
          "null"
        ]
      }
    },
    "required": [
      "sky"
    ],
    "type": "object"
  },
  "Web": {
    "additionalProperties": true,
    "properties": {
      "height": {
        "minimum": 0,
        "type": "integer"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "src",
      "height"
    ],
    "type": "object"
  },
  "Working": {
    "properties": {
      "since": {
        "type": "string"
      }
    },
    "required": [
      "since"
    ],
    "type": "object"
  }
};
