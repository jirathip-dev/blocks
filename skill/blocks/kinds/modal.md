# `modal`

A box over a screen: a dialog (dragged by its header with `drag: true`; `size` `standard`, `wide` about 860 px, or `full` the viewport less a margin, full screen on a phone for `wide` and `full`), a fixed confirm or alert, a tool window that resizes and folds to a pill, a `side` drawer at the trailing edge (full screen on a phone, a bottom sheet with `phone: "sheet"`) or a `full` near-full-screen modal. The header draws `meta` and `actions`, the footer a `status` line before its buttons; omit `cancel` on read-only dismissible modals and sheets (only non-alert modals with `done`/`ok`, or `alert` modals, render a footer `cancel` button because the header close button, Escape, backdrop tap, and phone swipe already dismiss). A `side` section before the other blocks is a start column, one after them an end column (a `full` modal folds them, and its end column resizes); `tab` draws an edge tab that opens it, and the app keeps it open or closed. Every dismiss (Escape, a tap outside, the close or cancel button, a swipe) sends `close`; nothing dismisses it while `busy`, and `unsaved` is asked first once a field inside it changed.

The Rust type `Modal`; in TS, `modal(fields: Modal)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `actions` | `Act[]` | optional |
| `blocks` | `Block[]` | required |
| `busy` | `boolean` | optional |
| `cancel` | `string` | optional |
| `close` | `string` | optional |
| `destructive` | `boolean` | optional |
| `done` | `Submit` | optional |
| `drag` | `boolean` | optional |
| `id` | `string` | optional |
| `locale` | `Locale` | optional |
| `message` | `string` | optional |
| `meta` | `string` | optional |
| `ok` | `string` | optional |
| `phone` | `ModalPhone` | optional |
| `show` | `Expr` | optional |
| `size` | `ModalSize` | optional |
| `status` | `Label` | optional |
| `tab` | `ModalTab` | optional |
| `title` | `string` | required |
| `unsaved` | `Confirm` | optional |
| `variant` | `ModalVariant` | optional |

## A sample

```json
{
  "type": "modal",
  "id": "edit-item",
  "title": "Edit item",
  "cancel": "cancel",
  "done": {
    "label": "save",
    "action": "save-item"
  },
  "blocks": [
    {
      "type": "text",
      "id": "modal-note",
      "markdown": "Pick a name"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "modal",
  "id": "edit-item",
  "variant": null,
  "drawn": "native",
  "role": "dialog",
  "name": "Edit item",
  "children": [
    {
      "kind": "text",
      "id": "modal-note",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "modal-note",
      "children": []
    }
  ]
}
```
