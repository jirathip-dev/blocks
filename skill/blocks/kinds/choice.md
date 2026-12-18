# `choice`

Options to pick from: buttons that send an answer, a grid of pictures, cards, chips kept under a name (`layout: chips` keeps them chips, each led by its option's `image` or `icon`), or `style: follow_up` prompts that `send` or `fill`; with `across: true`, a chip or prompt row stays on one horizontally scrolling line with edge fades on overflow.

The Rust type `Choice`; in TS, `choice(fields: Choice)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `across` | `boolean` | optional |
| `action` | `string` | optional |
| `default` | `ChoiceDefault` | optional |
| `id` | `string` | optional |
| `layout` | `ChoiceLayout` | optional |
| `mode` | `ChoiceMode` | optional |
| `multi` | `boolean` | optional |
| `name` | `string` | optional |
| `options` | `ChoiceOption[]` | required |
| `other` | `Other` | optional |
| `question` | `string` | optional |
| `recommended` | `string` | optional |
| `selected` | `Picked` | optional |
| `settled` | `Settled` | optional |
| `show` | `Expr` | optional |
| `style` | `ChoiceStyle` | optional |
| `values` | `Record<string, unknown>` | optional |

## A sample

```json
{
  "type": "choice",
  "id": "ask",
  "action": "answer",
  "question": "Merge it?",
  "options": [
    {
      "value": "yes",
      "label": "Yes"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "choice",
  "id": "ask",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Merge it?",
  "children": []
}
```
