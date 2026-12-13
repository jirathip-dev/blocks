# `tokens`

A To: bar: picked tokens with ×, then a field whose text filters `rows`, ordinary rows, in a pick list with ⌘1–⌘9; each pick or removal sends `action` with `values.tokens`, the ids left, and `values.picked` or `values.removed`, and with `filter` set the typed text is sent as `values.query`.

The Rust type `Tokens`; in TS, `tokens(fields: Tokens)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | required |
| `empty` | `string` | optional |
| `filter` | `string` | optional |
| `id` | `string` | optional |
| `label` | `string` | required |
| `placeholder` | `string` | optional |
| `query` | `string` | optional |
| `rows` | `Block[]` | required |
| `show` | `Expr` | optional |
| `tokens` | `BarToken[]` | required |

## A sample

```json
{
  "type": "tokens",
  "id": "to",
  "label": "To:",
  "action": "to",
  "tokens": [
    {
      "id": "mira",
      "name": "Mira"
    },
    {
      "id": "scout",
      "name": "Scout"
    }
  ],
  "query": "ki",
  "rows": [
    {
      "type": "row",
      "id": "kit",
      "title": "Kit",
      "subtitle": "agent · builds and rebases",
      "tap": {
        "action": "pick"
      }
    },
    {
      "type": "row",
      "id": "kira",
      "title": "Kira",
      "subtitle": "agent · reviews designs",
      "tap": {
        "action": "pick"
      }
    },
    {
      "type": "row",
      "id": "kiko",
      "title": "Kiko",
      "subtitle": "owner · kiko@studio",
      "tap": {
        "action": "pick"
      }
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "tokens",
  "id": "to",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "To:",
  "children": [
    {
      "kind": "row",
      "id": "kit",
      "variant": null,
      "drawn": "native",
      "role": "button",
      "name": "Kit",
      "children": []
    },
    {
      "kind": "row",
      "id": "kira",
      "variant": null,
      "drawn": "native",
      "role": "button",
      "name": "Kira",
      "children": []
    },
    {
      "kind": "row",
      "id": "kiko",
      "variant": null,
      "drawn": "native",
      "role": "button",
      "name": "Kiko",
      "children": []
    }
  ]
}
```
