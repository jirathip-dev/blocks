# `face`

An ASCII face as an avatar: `face` picks one of eight (else `name` does), and `state` plays its loop.

The Rust type `Face`; in TS, `face(fields: Face)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `face` | `FaceName` | optional |
| `id` | `string` | optional |
| `name` | `string` | required |
| `show` | `Expr` | optional |
| `state` | `LaneState` | optional |

## A sample

```json
{
  "type": "face",
  "id": "caret",
  "name": "caret",
  "face": "kook"
}
```

## The tree it draws

```json
{
  "kind": "face",
  "id": "caret",
  "variant": null,
  "drawn": "native",
  "role": "img",
  "name": "caret",
  "children": []
}
```
