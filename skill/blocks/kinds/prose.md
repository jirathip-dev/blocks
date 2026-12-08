# `prose`

The text kind's parts under their older name: write `text` with the same `parts`.

The Rust type `Text`; in TS, `prose(fields: Text)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `center` | `boolean` | optional |
| `font` | `string` | optional |
| `id` | `string` | optional |
| `markdown` | `string` | optional |
| `parts` | `Part[]` | optional |
| `show` | `Expr` | optional |
| `size` | `number` | optional |
| `streaming` | `boolean` | optional |
| `style` | `TextStyle` | optional |
| `text` | `string` | optional |
| `tone` | `Tone` | optional |
| `top` | `number` | optional |
| `until` | `string` | optional |
| `weight` | `string` | optional |

## A sample

```json
{
  "type": "prose",
  "id": "about",
  "parts": [
    {
      "part": "heading",
      "level": 2,
      "spans": [
        {
          "text": "Blocks"
        }
      ]
    },
    {
      "part": "para",
      "spans": [
        {
          "text": "Typed "
        },
        {
          "text": "screens",
          "bold": true
        }
      ]
    },
    {
      "part": "list",
      "ordered": false,
      "items": [
        [
          {
            "text": "one"
          }
        ],
        [
          {
            "text": "two"
          }
        ]
      ]
    },
    {
      "part": "quote",
      "spans": [
        {
          "text": "Built by type."
        }
      ]
    },
    {
      "part": "code",
      "lang": "rust",
      "text": "Row::new(\"a\")\n    .title(\"A\")\n    .subtitle(\"B\")\n    .badge(\"new\")\n    .chevron()",
      "fold": 3
    },
    {
      "part": "rule"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "prose",
  "id": "about",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "about",
  "children": []
}
```
