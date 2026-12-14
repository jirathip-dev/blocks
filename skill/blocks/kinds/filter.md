# `filter`

A structured facet filter bar: active filter chips (`[Field] [op] [value ×]`), an `+ Add filter` two-step picker and `Clear all`; sends `action` with `values.query` and `values.filters`, or writes filter state under `name` for client `Expr`s.

The Rust type `Filter`; in TS, `filter(fields: Filter)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | optional |
| `active` | `FilterClause[]` | optional |
| `count` | `string` | optional |
| `fields` | `FilterField[]` | required |
| `id` | `string` | optional |
| `name` | `string` | optional |
| `placeholder` | `string` | optional |
| `query` | `string` | optional |
| `search` | `boolean` | optional |
| `show` | `Expr` | optional |

## A sample

```json
{
  "type": "filter",
  "id": "incidents-filter",
  "fields": [
    {
      "id": "severity",
      "label": "Severity",
      "kind": "pick",
      "options": [
        {
          "value": "P1",
          "label": "P1"
        },
        {
          "value": "P2",
          "label": "P2"
        },
        {
          "value": "P3",
          "label": "P3"
        }
      ]
    },
    {
      "id": "service",
      "label": "Service",
      "kind": "pick",
      "options": [
        {
          "value": "api",
          "label": "api"
        },
        {
          "value": "billing",
          "label": "billing"
        },
        {
          "value": "sandbox",
          "label": "sandbox"
        }
      ]
    },
    {
      "id": "owner",
      "label": "Owner",
      "kind": "text",
      "placeholder": "Owner handle"
    },
    {
      "id": "opened",
      "label": "Opened",
      "kind": "date"
    },
    {
      "id": "paged",
      "label": "Paged",
      "kind": "bool"
    }
  ],
  "active": [
    {
      "field": "severity",
      "op": "is",
      "values": [
        "P1",
        "P2"
      ]
    },
    {
      "field": "service",
      "op": "is_not",
      "values": [
        "sandbox"
      ]
    },
    {
      "field": "owner",
      "op": "contains",
      "values": [
        "mira"
      ]
    }
  ],
  "search": true,
  "placeholder": "Search incidents…",
  "count": "4 of 27",
  "action": "filter-incidents"
}
```

## The tree it draws

```json
{
  "kind": "filter",
  "id": "incidents-filter",
  "variant": null,
  "drawn": "native",
  "role": "region",
  "name": "Search incidents…",
  "children": []
}
```
