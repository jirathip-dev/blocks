# `screen`

A whole screen; on the web (HTML and React) its `title`, a Back control for `back` (it sends the action `back`) and its `actions` draw as one top bar that stays at the top while the blocks scroll, and no bar when all three are unset; `narrow` keeps the bar and blocks in one centred column of a capped width on wide screens (web); the Swift views and the desktop draw the title and actions and leave Back to the host app.

The Rust type `Screen`; in TS, `screen(fields: Screen)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `actions` | `Act[]` | optional |
| `back` | `string` | optional |
| `badge` | `number` | optional |
| `blocks` | `Block[]` | optional |
| `done` | `Submit` | optional |
| `focus` | `boolean` | optional |
| `id` | `string` | optional |
| `large` | `boolean` | optional |
| `locale` | `Locale` | optional |
| `narrow` | `boolean` | optional |
| `pending` | `Pending` | optional |
| `personas` | `Record<string, unknown>[]` | optional |
| `refresh` | `boolean` | optional |
| `show` | `Expr` | optional |
| `sites` | `number` | optional |
| `source` | `string` | optional |
| `state` | `Record<string, Lit>` | optional |
| `stream` | `string` | optional |
| `threads` | `Record<string, unknown>[]` | optional |
| `title` | `string` | optional |
| `url` | `string` | optional |

## A sample

```json
{
  "type": "screen",
  "id": "home",
  "title": "Home",
  "state": {
    "ready": true
  },
  "blocks": [
    {
      "type": "text",
      "id": "hint",
      "markdown": "Ready",
      "show": {
        "get": "ready"
      }
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "screen",
  "id": "home",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Home",
  "children": [
    {
      "kind": "text",
      "id": "hint",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "hint",
      "children": []
    }
  ]
}
```
