# `screen`

A whole screen; on the web (HTML and React) its `title`, a Back control for `back` (it sends the action `back`) and its `actions` draw as one top bar that stays at the top while the blocks scroll, and no bar when all three are unset; `at` names a message to open at: on first draw it sits a quarter of the view below the bar and its row is lit for 2 s, and no `at` or an id that is no message opens as before; `narrow` keeps the bar and blocks in one centred column of a capped width on wide screens (web); `width` (narrow, medium or wide) centres the blocks in a column of that width on wide screens, full width below it, and leaves the bar and a side nav at full width; `bar: false` draws no top bar, the title still naming the screen for screen readers; the Swift views and the desktop draw the title and actions and leave Back to the host app. Around the title: `figure` is an avatar stack before it, `mark` is a short badge before it (a project's initials), `trail` the muted crumbs that lead to it, each followed by a `/`, `aside` muted words after it, `toggle` a chip after those (filled when pressed, reading its on or off word) that sends its action when tapped, and `status` a light at the bar's end (a dot in its tone, then its text). Floating glass over the blocks: `chrome` (a corner button and a bottom search pill), `pill` (a centred header pill toggling the end column) and `call` (a voice call pill under the header). `header` swaps the bar for a floating chat header, `search` adds a search field hidden at the top of the scroll, `footer` pins a sticky action bar (summary and up to three buttons, one primary) at the bottom of the main column, above the phone bottom nav, and `follow` toggles bottom-anchored streaming follow (auto-enabled on focus/floating screens or screens carrying messages or streaming text). Under the side-column width its end side sections (not a `drawer` one, nor under a `pill`) draw as a row of tabs over the screen, the main blocks first (named by `main_tab`, else the first main section's header, else the title) then each side section (its `tab`, else its header), showing one at a time; `side_stack: true` stacks them under the main blocks instead.

The Rust type `Screen`; in TS, `screen(fields: Screen)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `actions` | `Act[]` | optional |
| `aside` | `string` | optional |
| `at` | `string` | optional |
| `back` | `string` | optional |
| `badge` | `number` | optional |
| `bar` | `boolean` | optional |
| `blocks` | `Block[]` | optional |
| `call` | `ScreenCall` | optional |
| `chrome` | `ScreenChrome` | optional |
| `done` | `Submit` | optional |
| `figure` | `Figure` | optional |
| `focus` | `boolean` | optional |
| `follow` | `boolean` | optional |
| `footer` | `ScreenFooter` | optional |
| `header` | `ScreenHeader` | optional |
| `id` | `string` | optional |
| `large` | `boolean` | optional |
| `locale` | `Locale` | optional |
| `main_tab` | `string` | optional |
| `mark` | `string` | optional |
| `narrow` | `boolean` | optional |
| `pending` | `Pending` | optional |
| `personas` | `Record<string, unknown>[]` | optional |
| `pill` | `ScreenPill` | optional |
| `refresh` | `boolean` | optional |
| `search` | `ScreenSearch` | optional |
| `show` | `Expr` | optional |
| `side_stack` | `boolean` | optional |
| `sites` | `number` | optional |
| `source` | `string` | optional |
| `state` | `Record<string, Lit>` | optional |
| `status` | `Label` | optional |
| `stream` | `string` | optional |
| `threads` | `Record<string, unknown>[]` | optional |
| `title` | `string` | optional |
| `toggle` | `ScreenToggle` | optional |
| `trail` | `string[]` | optional |
| `url` | `string` | optional |
| `width` | `ScreenWidth` | optional |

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
