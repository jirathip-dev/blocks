# `toolbar`

A slim bar named `label`: items in `start`, `center` and `end` slots and `overflow` acts behind one ⋯ menu, with no box of its own; `style: "status"` draws it as a quiet strip of live values (`10/10 lanes · staging · synced 4s ago`), one line on a wide screen, wrapping on a phone with its `low` items hidden.

The Rust type `Toolbar`; in TS, `toolbar(fields: Toolbar)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `center` | `ToolbarItem[]` | optional |
| `end` | `ToolbarItem[]` | optional |
| `id` | `string` | optional |
| `label` | `string` | required |
| `overflow` | `Act[]` | optional |
| `show` | `Expr` | optional |
| `start` | `ToolbarItem[]` | optional |
| `style` | `ToolbarStyle` | optional |

## A sample

```json
{
  "type": "toolbar",
  "id": "lanes-bar",
  "label": "Lanes",
  "start": [
    {
      "id": "search",
      "label": "Search lanes",
      "icon": "search",
      "tap": {
        "action": "search"
      }
    },
    {
      "id": "filter",
      "label": "Filter",
      "value": 2,
      "icon": "filter",
      "tap": {
        "action": "filter"
      },
      "menu": [
        {
          "label": "Running",
          "action": "filter-running"
        },
        {
          "label": "Failed",
          "action": "filter-failed"
        }
      ]
    }
  ],
  "center": [
    {
      "id": "view",
      "label": "View",
      "group": [
        {
          "id": "view-list",
          "label": "List",
          "tap": {
            "action": "view-list"
          },
          "pressed": true
        },
        {
          "id": "view-board",
          "label": "Board",
          "tap": {
            "action": "view-board"
          }
        }
      ]
    }
  ],
  "end": [
    {
      "id": "pause",
      "label": "Pause all",
      "tap": {
        "action": "pause"
      },
      "confirm": {
        "title": "Pause every lane?",
        "ok": "Pause"
      },
      "priority": "low"
    },
    {
      "id": "spawn",
      "label": "Spawn",
      "icon": "plus",
      "style": "primary",
      "tap": {
        "action": "spawn"
      }
    }
  ],
  "overflow": [
    {
      "label": "Export",
      "action": "export"
    },
    {
      "label": "Settings",
      "action": "settings"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "toolbar",
  "id": "lanes-bar",
  "variant": null,
  "drawn": "native",
  "role": "toolbar",
  "name": "Lanes",
  "children": []
}
```
