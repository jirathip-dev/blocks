# `section`

A titled group of blocks; `frame` (`"inset"`) wraps its blocks in a subtle nested surface container, `"window"` draws them as a product's screen in a laptop window (a title bar with red, amber and green dots and the `header` centred, one line) and `"phone"` in a 340 × 680 px phone (bezel, notch, the `header` under it) whose screen scrolls inside, each a region named by its `header` (keep it under 60 characters) that holds its blocks as a screen of their own; in a `columns` section the window fills its lane while the phone keeps its width, a `first` one comes first when the columns stack, and `anchor: "end"` opens its scroll at the last block, as a chat does; with `fold`, its header folds it and the app keeps whether it is open; with `look: "trace"`, it draws a compact collapsible vertical trace rail whose summary is derived from its steps when `header` is omitted; with `columns`, its blocks sit side by side, and stack under 720 px unless it is `"tabs"`, which there shows one of its sections (each with an id and a header) under a chip row of their headers: `pane` names the shown one (else the first), and a tap sends `fold` with `tab` the picked id for the app to send back as `pane`; with `side` (`true` or "end", or "start") a screen's own section sits in a column beside the main one (web, React and HTML), which folds to a rail with its header drawn upright when every section there is shut, and with `drawer` leaves the page at phone widths for a drawer its labelled button opens, else it is a tab there named by `tab` (else its header); a side section's `bar` is a top row of round glass icon actions with no title and its `foot` a footer pinned to the column's bottom, and its current row is a soft pill; with `move` it is a board: its sections are lanes side by side, each with its header, its count and its cards (its lists' card rows), and a card drags to another lane or steps there by keys or named actions, sending a `CardMove`; with `backdrop` (not on a side section or a board), images fill its box behind its blocks, face the pointer, drift on scroll and may land on another block.

The Rust type `Section`; in TS, `section(fields: Section)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `anchor` | `SectionAnchor` | optional |
| `backdrop` | `BackdropLayer` | optional |
| `bar` | `Act[]` | optional |
| `blocks` | `Block[]` | required |
| `column` | `SectionColumn` | optional |
| `columns` | `SectionColumns` | optional |
| `drawer` | `string` | optional |
| `first` | `boolean` | optional |
| `fold` | `SectionFold` | optional |
| `foot` | `SectionFoot` | optional |
| `footer` | `string` | optional |
| `frame` | `SectionFrame` | optional |
| `header` | `string` | optional |
| `id` | `string` | optional |
| `look` | `SectionLook` | optional |
| `move` | `Gesture` | optional |
| `pane` | `string` | optional |
| `show` | `Expr` | optional |
| `side` | `SectionSide` | optional |
| `stretch` | `Gesture` | optional |
| `tab` | `string` | optional |

## A sample

```json
{
  "type": "section",
  "id": "today",
  "header": "Today",
  "blocks": [
    {
      "type": "text",
      "id": "today-note",
      "markdown": "Quiet"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "section",
  "id": "today",
  "variant": null,
  "drawn": "native",
  "role": "region",
  "name": "Today",
  "children": [
    {
      "kind": "text",
      "id": "today-note",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "today-note",
      "children": []
    }
  ]
}
```
