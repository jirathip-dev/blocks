# `hover_card`

A preview anchored to its `trigger`: a pointer resting 300 ms on it or keyboard focus opens a floating card (`title`, `subtitle`, `figure`, `badge`, the `blocks` and at most 2 `actions`) beside it on its `side`, flipped at the viewport's edges; it stays open while the pointer crosses onto it, closes 150 ms after the pointer leaves both, on Escape or on a scroll; on a touch screen a tap on a trigger that does nothing else opens it as a bottom sheet, and a trigger that taps through gets a trailing preview button instead; with `open: "tap"` it is a tip instead: a tap on the trigger (an avatar, an island) springs a small glass callout out under it (over it with no room), an arrow at the trigger, on every screen size, following its blocks as they change, folding away `dismiss.after_ms` after it opens, on a tap outside it (unless `dismiss.tap_outside` is false), on Escape or a second tap, and fading in under reduced motion.

The Rust type `HoverCard`; in TS, `hoverCard(fields: HoverCard)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `actions` | `Act[]` | optional |
| `badge` | `Label` | optional |
| `blocks` | `Block[]` | required |
| `dismiss` | `HoverDismiss` | optional |
| `figure` | `Figure` | optional |
| `id` | `string` | optional |
| `open` | `HoverOpen` | optional |
| `show` | `Expr` | optional |
| `side` | `HoverSide` | optional |
| `subtitle` | `Toned` | optional |
| `title` | `string` | optional |
| `trigger` | `Block` | required |

## A sample

```json
{
  "type": "hover_card",
  "id": "pr-1148-card",
  "trigger": {
    "type": "row",
    "id": "pr-1148",
    "title": "PR #1148",
    "subtitle": "HoverCard and virtual rows"
  },
  "title": "PR #1148",
  "subtitle": "Mira · 2 hours ago",
  "figure": {
    "avatars": [
      {
        "name": "Mira"
      },
      {
        "name": "Kit"
      }
    ]
  },
  "badge": {
    "text": "Open",
    "tone": "ok"
  },
  "blocks": [
    {
      "type": "text",
      "id": "pr-1148-summary",
      "markdown": "Adds `hover_card` and windowed `list` and `table` rows."
    }
  ],
  "actions": [
    {
      "label": "Review",
      "action": "review"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "hover_card",
  "id": "pr-1148-card",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "PR #1148",
  "children": [
    {
      "kind": "row",
      "id": "pr-1148",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "PR #1148",
      "children": []
    },
    {
      "kind": "text",
      "id": "pr-1148-summary",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "pr-1148-summary",
      "children": []
    }
  ]
}
```
