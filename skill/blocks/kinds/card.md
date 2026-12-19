# `card`

A card: an ask, a run, a config or a proposal; `dot` leads its title, `avatars` sit at its end, `badges` wrap beneath it as chips, each tap running its own `tap`, not the card's, `tone: "bad"` washes its surface and border, `divider` separates header from blocks, `buttons_at: "header"` places `buttons` beside the title (wrapping under it on phones; default `"footer"`), and a `front` block (a `media` picture) makes it two-sided: the front drawn alone in the card's border at its own size with an Edit control that turns the card over to the rest of the card at that size, whose Done control turns it back (a cross-fade under reduced motion).

The Rust type `Card`; in TS, `card(fields: Card)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `avatars` | `string[]` | optional |
| `badge` | `Label` | optional |
| `badges` | `Chip[]` | optional |
| `blocks` | `Block[]` | optional |
| `buttons` | `Block[]` | optional |
| `buttons_at` | `ButtonsAt` | optional |
| `buttons_joined` | `boolean` | optional |
| `color` | `string` | optional |
| `divider` | `boolean` | optional |
| `dot` | `Tone` | optional |
| `fold` | `Fold` | optional |
| `front` | `Block` | optional |
| `id` | `string` | optional |
| `kind` | `CardKind` | optional |
| `menu` | `Act[]` | optional |
| `meta` | `Shown` | optional |
| `push` | `boolean` | optional |
| `show` | `Expr` | optional |
| `subtitle` | `Toned` | optional |
| `tap` | `Tap` | optional |
| `title` | `string` | optional |
| `tone` | `Tone` | optional |

## A sample

```json
{
  "type": "card",
  "id": "card",
  "kind": "ask",
  "dot": "info",
  "title": "q1",
  "subtitle": "waiting",
  "meta": {
    "since": "2026-11-09T09:35:00Z",
    "label": "as of {} ago"
  },
  "badge": {
    "text": {
      "until": "2026-11-09T09:53:00Z",
      "label": "lapses in {rel}"
    },
    "tone": "warn"
  },
  "badges": [
    {
      "text": "Quoted",
      "tone": "info"
    },
    {
      "text": "CR-2611-09",
      "mono": true
    },
    {
      "text": "SC",
      "tone": "ok",
      "glyph": "✓"
    },
    {
      "text": "bug",
      "color": "#d73a4a",
      "tap": {
        "action": "filter-label"
      }
    }
  ],
  "avatars": [
    "JK",
    "AL"
  ],
  "blocks": [
    {
      "type": "row",
      "id": "card-row",
      "title": "Review",
      "subtitle": {
        "text": {
          "until": "2026-11-09T09:53:00Z",
          "label": "decides in {rel}"
        }
      },
      "badge": {
        "text": "blocked",
        "tone": "bad"
      },
      "value": {
        "since": "2026-11-09T09:35:00Z",
        "label": "{} ago"
      }
    },
    {
      "type": "stat",
      "id": "card-up",
      "label": "up",
      "value": {
        "since": "2026-11-09T09:35:00Z",
        "label": "{}"
      }
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "card",
  "id": "card",
  "variant": "ask",
  "drawn": "native",
  "role": "group",
  "name": "q1",
  "children": [
    {
      "kind": "row",
      "id": "card-row",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "Review",
      "children": []
    },
    {
      "kind": "stat",
      "id": "card-up",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "up",
      "children": []
    }
  ]
}
```
