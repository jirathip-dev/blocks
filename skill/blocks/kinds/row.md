# `row`

One row of a list; `key` (an issue ID) leads its title in muted text, `meta` adds up to two more muted lines under the subtitle, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`; `current` marks the row whose page is in view, drawn highlighted; `unread` draws one accent dot at its trailing edge; `tick` draws a checkbox before its title; `badges` wrap in a line of chips under its subtitle, each tap running its own `tap`, not the row's; `buttons` draws up to three acts as buttons, at the row's end on a wide screen and under its subtitle on a phone, folding into its ⋯ menu when they do not fit; `peek` is the preview a long press or right-click lifts above its `menu`, a tap on it running `tap`; `rail` adds a leading label (such as a day number and weekday) `cells` lays one or two child rows side by side at wide widths and stacked on a phone; `muted` lists a row that cannot be picked, drawn in the muted tone with its own tap; in a list styled `feed` the row is one entry on its rail: a `tone` dot (or a ringed `icon`), its `actor`, `time`, `body` text and `detail` blocks behind a disclosure named `detail_label`, shown at first with `open`.

The Rust type `Row`; in TS, `row(fields: Row)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `accessory` | `Accessory` | optional |
| `actor` | `RowActor` | optional |
| `badge` | `Label` | optional |
| `badges` | `Chip[]` | optional |
| `bar` | `Bar` | optional |
| `body` | `string` | optional |
| `button` | `Act` | optional |
| `buttons` | `Act[]` | optional |
| `buttons_joined` | `boolean` | optional |
| `cells` | `Block[]` | optional |
| `changed` | `boolean` | optional |
| `current` | `boolean` | optional |
| `detail` | `Block[]` | optional |
| `detail_label` | `string` | optional |
| `figure` | `Figure` | optional |
| `handle` | `boolean` | optional |
| `icon` | `string` | optional |
| `id` | `string` | optional |
| `indent` | `number` | optional |
| `key` | `string` | optional |
| `lifted` | `boolean` | optional |
| `menu` | `Act[]` | optional |
| `meta` | `Toned[]` | optional |
| `muted` | `Muted` | optional |
| `open` | `boolean` | optional |
| `peek` | `Block[]` | optional |
| `rail` | `RowRail` | optional |
| `rounds` | `Round[]` | optional |
| `show` | `Expr` | optional |
| `sticky` | `boolean` | optional |
| `style` | `RowStyle` | optional |
| `subtitle` | `Toned` | optional |
| `swipe` | `Act[]` | optional |
| `tap` | `Tap` | optional |
| `tick` | `RowTick` | optional |
| `time` | `Shown` | optional |
| `title` | `string` | optional |
| `tone` | `Tone` | optional |
| `unread` | `boolean` | optional |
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
