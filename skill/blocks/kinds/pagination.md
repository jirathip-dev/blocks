# `pagination`

A pager: the current `page` of `pages` (or of `total` items at `per_page`, default 20), prev and next, a seven-slot window of page numbers and an optional page-size picker; a pick sends `action` with `values.page` and `values.per_page`, writes `page` to the local state `name`, or fills `{page}` and `{per_page}` in `tap`.

The Rust type `Pagination`; in TS, `pagination(fields: Pagination)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | optional |
| `id` | `string` | optional |
| `label` | `string` | optional |
| `name` | `string` | optional |
| `page` | `number` | required |
| `pages` | `number` | optional |
| `per_page` | `number` | optional |
| `show` | `Expr` | optional |
| `sizes` | `number[]` | optional |
| `tap` | `Tap` | optional |
| `total` | `number` | optional |
| `values` | `Record<string, unknown>` | optional |

## A sample

```json
{
  "type": "pagination",
  "id": "issues",
  "page": 5,
  "total": 384,
  "per_page": 20,
  "sizes": [
    20,
    50,
    100
  ],
  "action": "page",
  "label": "Issue pages"
}
```

## The tree it draws

```json
{
  "kind": "pagination",
  "id": "issues",
  "variant": null,
  "drawn": "native",
  "role": "navigation",
  "name": "Issue pages",
  "children": []
}
```
