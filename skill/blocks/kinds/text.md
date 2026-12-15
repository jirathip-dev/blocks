# `text`

Text: short markdown, a tree of parts, or a plain styled line.

The Rust type `Text`; in TS, `text(fields: Text)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `center` | `boolean` | optional |
| `font` | `string` | optional |
| `id` | `string` | optional |
| `markdown` | `string` | optional |
| `parts` | `Part[]` | optional |
| `rhythm` | `ProseRhythm` | optional |
| `show` | `Expr` | optional |
| `size` | `number` | optional |
| `sources` | `string` | optional |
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
  "type": "text",
  "id": "note",
  "markdown": "**Hello**"
}
```

## The tree it draws

```json
{
  "kind": "text",
  "id": "note",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "note",
  "children": []
}
```
