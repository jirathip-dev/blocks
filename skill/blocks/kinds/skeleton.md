# `skeleton`

A loading placeholder in the shape of what is coming: a `line`, ragged `text` of `lines`, a `rect`, a `circle`, a `card`, a `list` of `rows` or a `table` of `rows` by `columns`; `width` and `height` are scale steps, a soft shimmer sweeps it unless motion is reduced, and `label` names it for screen readers (default "Loading…").

The Rust type `Skeleton`; in TS, `skeleton(fields: Skeleton)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `columns` | `number` | optional |
| `height` | `SkeletonHeight` | optional |
| `id` | `string` | optional |
| `label` | `string` | optional |
| `lines` | `number` | optional |
| `rows` | `number` | optional |
| `show` | `Expr` | optional |
| `variant` | `SkeletonVariant` | optional |
| `width` | `SkeletonWidth` | optional |

## A sample

```json
{
  "type": "skeleton",
  "id": "summary",
  "variant": "text"
}
```

## The tree it draws

```json
{
  "kind": "skeleton",
  "id": "summary",
  "variant": null,
  "drawn": "native",
  "role": "status",
  "name": "Loading…",
  "children": []
}
```
