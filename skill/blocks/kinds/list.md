# `list`

A list of rows; `across` lays them side by side as a scrolling top row of avatar tiles, each its figure over its title; `style: "feed"` draws its rows in time order down one vertical rail as activity entries, `density: "compact"` tightening them for busy streams, and `more` ends the rail with a control that loads earlier entries; `style: "pairs"` draws its rows as one entity's label/value details (each row's title the label; its value, badge, button and tap the value) in `columns` (1 to 3, default 2) hairlined columns on a wide screen and compact label/value rows on a phone; `style: "sources"` draws its rows as a hairlined numbered list of cited sources (the row's place from 1 in a round pill, its `title`, its `subtitle` as the domain, path or line range, its `body` as a two-line snippet and its `tap` as the link) whose entry `n` a text's citation `cite: n` points at; `virtualize` draws only the rows in view (on by itself past 200 rows, never for `across`).

The Rust type `List`; in TS, `list(fields: List)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `across` | `boolean` | optional |
| `columns` | `number` | optional |
| `density` | `Density` | optional |
| `empty` | `EmptyState` | optional |
| `id` | `string` | optional |
| `more` | `More` | optional |
| `reorder` | `Gesture` | optional |
| `rows` | `Block[]` | required |
| `show` | `Expr` | optional |
| `style` | `ListStyle` | optional |
| `virtualize` | `boolean` | optional |

## A sample

```json
{
  "type": "list",
  "id": "rows",
  "rows": [
    {
      "type": "row",
      "id": "row",
      "title": "Build",
      "subtitle": "green",
      "value": "2m",
      "rounds": [
        {
          "id": "r1",
          "name": "impl",
          "state": "done",
          "summary": "pushed",
          "tap": {
            "url": "/runs/1"
          }
        },
        {
          "id": "r2",
          "name": "review 1",
          "state": "needs",
          "summary": "one finding",
          "lane": {
            "name": "rev-1",
            "lines": [
              "reading the diff"
            ]
          },
          "blocks": [
            {
              "type": "text",
              "id": "finding",
              "markdown": "Fix the test"
            }
          ],
          "links": [
            {
              "label": "verdict",
              "tap": {
                "url": "/verdict"
              }
            }
          ]
        }
      ]
    }
  ],
  "empty": "No rows yet."
}
```

## The tree it draws

```json
{
  "kind": "list",
  "id": "rows",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "rows",
  "children": [
    {
      "kind": "row",
      "id": "row",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "Build",
      "children": [
        {
          "kind": "text",
          "id": "finding",
          "variant": null,
          "drawn": "native",
          "role": "group",
          "name": "finding",
          "children": []
        }
      ]
    }
  ]
}
```
