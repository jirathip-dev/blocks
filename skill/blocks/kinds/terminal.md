# `terminal`

A live terminal: a grid of styled rows its source keeps, a cursor, and what is typed sent as one action.

The Rust type `Terminal`; in TS, `terminal(fields: Terminal)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `cols` | `number` | required |
| `cursor` | `TermCursor` | required |
| `earlier` | `Page` | optional |
| `history` | `TermRow[]` | optional |
| `id` | `string` | optional |
| `input` | `string` | optional |
| `rows` | `TermRow[]` | required |
| `show` | `Expr` | optional |
| `title` | `string` | required |

## A sample

```json
{
  "type": "terminal",
  "id": "term",
  "title": "Shell",
  "cols": 60,
  "rows": [
    {
      "runs": [
        {
          "text": "~/blocks ",
          "fg": 4,
          "bold": true
        },
        {
          "text": "$ ls --color"
        }
      ]
    },
    {
      "runs": [
        {
          "text": "black ",
          "fg": 0
        },
        {
          "text": "red ",
          "fg": 1
        },
        {
          "text": "green ",
          "fg": 2
        },
        {
          "text": "yellow ",
          "fg": 3
        },
        {
          "text": "blue ",
          "fg": 4
        },
        {
          "text": "magenta ",
          "fg": 5
        },
        {
          "text": "cyan ",
          "fg": 6
        },
        {
          "text": "white ",
          "fg": 7
        }
      ]
    },
    {
      "runs": [
        {
          "text": "black ",
          "fg": 8
        },
        {
          "text": "red ",
          "fg": 9
        },
        {
          "text": "green ",
          "fg": 10
        },
        {
          "text": "yellow ",
          "fg": 11
        },
        {
          "text": "blue ",
          "fg": 12
        },
        {
          "text": "magenta ",
          "fg": 13
        },
        {
          "text": "cyan ",
          "fg": 14
        },
        {
          "text": "white ",
          "fg": 15
        }
      ]
    },
    {
      "runs": [
        {
          "text": "bold",
          "bold": true
        },
        {
          "text": " "
        },
        {
          "text": "italic",
          "italic": true
        },
        {
          "text": " "
        },
        {
          "text": "underline",
          "underline": true
        },
        {
          "text": " "
        },
        {
          "text": "inverse",
          "inverse": true
        }
      ]
    },
    {
      "runs": [
        {
          "text": " ",
          "bg": 16
        },
        {
          "text": " ",
          "bg": 20
        },
        {
          "text": " ",
          "bg": 24
        },
        {
          "text": " ",
          "bg": 28
        },
        {
          "text": " ",
          "bg": 32
        },
        {
          "text": " ",
          "bg": 36
        },
        {
          "text": " ",
          "bg": 40
        },
        {
          "text": " ",
          "bg": 44
        },
        {
          "text": " ",
          "bg": 48
        },
        {
          "text": " ",
          "bg": 52
        },
        {
          "text": " ",
          "bg": 56
        },
        {
          "text": " ",
          "bg": 60
        },
        {
          "text": " ",
          "bg": 64
        },
        {
          "text": " ",
          "bg": 68
        },
        {
          "text": " ",
          "bg": 72
        },
        {
          "text": " ",
          "bg": 76
        },
        {
          "text": " ",
          "bg": 80
        },
        {
          "text": " ",
          "bg": 84
        },
        {
          "text": " ",
          "bg": 88
        },
        {
          "text": " ",
          "bg": 92
        },
        {
          "text": " ",
          "bg": 96
        },
        {
          "text": " ",
          "bg": 100
        },
        {
          "text": " ",
          "bg": 104
        },
        {
          "text": " ",
          "bg": 108
        },
        {
          "text": " ",
          "bg": 112
        },
        {
          "text": " ",
          "bg": 116
        },
        {
          "text": " ",
          "bg": 120
        },
        {
          "text": " ",
          "bg": 124
        },
        {
          "text": " ",
          "bg": 128
        },
        {
          "text": " ",
          "bg": 132
        },
        {
          "text": " ",
          "bg": 136
        },
        {
          "text": " ",
          "bg": 140
        },
        {
          "text": " ",
          "bg": 144
        },
        {
          "text": " ",
          "bg": 148
        },
        {
          "text": " ",
          "bg": 152
        },
        {
          "text": " ",
          "bg": 156
        },
        {
          "text": " ",
          "bg": 160
        },
        {
          "text": " ",
          "bg": 164
        },
        {
          "text": " ",
          "bg": 168
        },
        {
          "text": " ",
          "bg": 172
        },
        {
          "text": " ",
          "bg": 176
        },
        {
          "text": " ",
          "bg": 180
        },
        {
          "text": " ",
          "bg": 184
        },
        {
          "text": " ",
          "bg": 188
        },
        {
          "text": " ",
          "bg": 192
        },
        {
          "text": " ",
          "bg": 196
        },
        {
          "text": " ",
          "bg": 200
        },
        {
          "text": " ",
          "bg": 204
        },
        {
          "text": " ",
          "bg": 208
        },
        {
          "text": " ",
          "bg": 212
        },
        {
          "text": " ",
          "bg": 216
        },
        {
          "text": " ",
          "bg": 220
        },
        {
          "text": " ",
          "bg": 224
        },
        {
          "text": " ",
          "bg": 228
        },
        {
          "text": " ",
          "bg": 232
        },
        {
          "text": " ",
          "bg": 236
        },
        {
          "text": " ",
          "bg": 240
        },
        {
          "text": " ",
          "bg": 244
        },
        {
          "text": " ",
          "bg": 248
        },
        {
          "text": " ",
          "bg": 252
        }
      ]
    },
    {
      "runs": [
        {
          "text": "  ",
          "bg": [
            0,
            128,
            255
          ]
        },
        {
          "text": "  ",
          "bg": [
            21,
            128,
            234
          ]
        },
        {
          "text": "  ",
          "bg": [
            42,
            128,
            213
          ]
        },
        {
          "text": "  ",
          "bg": [
            63,
            128,
            192
          ]
        },
        {
          "text": "  ",
          "bg": [
            84,
            128,
            171
          ]
        },
        {
          "text": "  ",
          "bg": [
            105,
            128,
            150
          ]
        },
        {
          "text": "  ",
          "bg": [
            126,
            128,
            129
          ]
        },
        {
          "text": "  ",
          "bg": [
            147,
            128,
            108
          ]
        },
        {
          "text": "  ",
          "bg": [
            168,
            128,
            87
          ]
        },
        {
          "text": "  ",
          "bg": [
            189,
            128,
            66
          ]
        },
        {
          "text": "  ",
          "bg": [
            210,
            128,
            45
          ]
        },
        {
          "text": "  ",
          "bg": [
            231,
            128,
            24
          ]
        }
      ]
    },
    {
      "runs": [
        {
          "text": "│"
        },
        {
          "text": "日本語",
          "cells": 6
        },
        {
          "text": " "
        },
        {
          "text": "한글",
          "cells": 4
        },
        {
          "text": "│"
        }
      ]
    },
    {
      "runs": [
        {
          "text": "docs: "
        },
        {
          "text": "github.com/jirathip-dev/blocks",
          "fg": 4,
          "underline": true,
          "link": "https://github.com/jirathip-dev/blocks"
        }
      ]
    },
    {
      "runs": [
        {
          "text": "~/blocks ",
          "fg": 4,
          "bold": true
        },
        {
          "text": "$ "
        }
      ]
    },
    {
      "runs": []
    },
    {
      "runs": []
    },
    {
      "runs": []
    },
    {
      "runs": []
    },
    {
      "runs": []
    },
    {
      "runs": []
    },
    {
      "runs": []
    }
  ],
  "cursor": {
    "row": 8,
    "col": 11
  },
  "input": "type",
  "history": [
    {
      "runs": [
        {
          "text": "Last login: Sat Dec  5 09:12 on ttys001"
        }
      ]
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "terminal",
  "id": "term",
  "variant": null,
  "drawn": "native",
  "role": "log",
  "name": "Shell",
  "children": []
}
```
