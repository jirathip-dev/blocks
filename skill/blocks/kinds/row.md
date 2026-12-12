# `row`

One row of a list; `key` (an issue ID) leads its title in muted text, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`; `current` marks the row whose page is in view, drawn highlighted; `tick` draws a checkbox before its title; `badges` wrap in a line of chips under its subtitle, each tap running its own `tap`, not the row's; `peek` is the preview a long press or right-click lifts above its `menu`, a tap on it running `tap`.

The Rust type `Row`; in TS, `row(fields: Row)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `accessory` | `Accessory` | optional |
| `badge` | `Label` | optional |
| `badges` | `Chip[]` | optional |
| `bar` | `Bar` | optional |
| `button` | `Act` | optional |
| `changed` | `boolean` | optional |
| `current` | `boolean` | optional |
| `figure` | `Figure` | optional |
| `handle` | `boolean` | optional |
| `id` | `string` | optional |
| `indent` | `number` | optional |
| `key` | `string` | optional |
| `lifted` | `boolean` | optional |
| `menu` | `Act[]` | optional |
| `peek` | `Block[]` | optional |
| `rounds` | `Round[]` | optional |
| `show` | `Expr` | optional |
| `sticky` | `boolean` | optional |
| `style` | `RowStyle` | optional |
| `subtitle` | `Toned` | optional |
| `swipe` | `Act[]` | optional |
| `tap` | `Tap` | optional |
| `tick` | `RowTick` | optional |
| `title` | `string` | optional |
| `value` | `Shown` | optional |

## A sample

```json
{
  "type": "row",
  "id": "build",
  "key": "#686",
  "title": "Build",
  "subtitle": "green",
  "badge": {
    "text": "passed",
    "tone": "ok"
  },
  "value": "2m"
}
```

## The tree it draws

```json
{
  "kind": "row",
  "id": "build",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Build",
  "children": []
}
```
