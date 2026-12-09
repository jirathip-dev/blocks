# `chips`

The choice kind's chips under their older name: write `choice` with its `name`.

The Rust type `Choice`; in TS, `chips(fields: Choice)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | optional |
| `default` | `ChoiceDefault` | optional |
| `id` | `string` | optional |
| `multi` | `boolean` | optional |
| `name` | `string` | optional |
| `options` | `ChoiceOption[]` | required |
| `other` | `Other` | optional |
| `question` | `string` | optional |
| `recommended` | `string` | optional |
| `selected` | `Picked` | optional |
| `show` | `Expr` | optional |
| `values` | `Record<string, unknown>` | optional |

## A sample

```json
{
  "type": "chips",
  "id": "effort",
  "name": "effort",
  "selected": [
    "high"
  ],
  "options": [
    {
      "value": "low",
      "label": "low"
    },
    {
      "value": "high",
      "label": "high"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "chips",
  "id": "effort",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "effort",
  "children": []
}
```
