# `command`

A command palette: a search field over `groups` of commands that filters at once on the client (with `query`, the action read with `q` as you type, whose reply's groups replace these), ↑ ↓ Home End move a highlight that skips disabled commands, Enter runs it, `empty` shows when nothing matches and `footer` hints sit under it in a pop-up; inside a `modal` or the ⌘K bar it closes with Esc.

The Rust type `Command`; in TS, `command(fields: Command)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `empty` | `EmptyState` | optional |
| `footer` | `CommandHint[]` | optional |
| `groups` | `CommandGroup[]` | required |
| `id` | `string` | optional |
| `placeholder` | `string` | optional |
| `query` | `string` | optional |
| `show` | `Expr` | optional |

## A sample

```json
{
  "type": "command",
  "id": "cmd",
  "placeholder": "Type a command or search…",
  "query": "find",
  "groups": [
    {
      "heading": "Suggestions",
      "items": [
        {
          "id": "new-deploy",
          "label": "New deploy",
          "subtitle": "Ship a service to an environment",
          "icon": "send",
          "keywords": [
            "ship",
            "release"
          ],
          "shortcut": [
            "mod",
            "D"
          ],
          "tap": {
            "action": "new-deploy"
          }
        },
        {
          "id": "new-project",
          "label": "New project",
          "subtitle": "Start from a template",
          "icon": "plus",
          "shortcut": [
            "mod",
            "shift",
            "N"
          ],
          "tap": {
            "action": "new-project"
          }
        },
        {
          "id": "inbox",
          "label": "Open inbox",
          "icon": "inbox",
          "badge": {
            "text": "3 new",
            "tone": "info"
          },
          "tap": {
            "url": "https://blocks.dev/inbox"
          }
        }
      ]
    },
    {
      "heading": "Navigation",
      "items": [
        {
          "id": "home",
          "label": "Home",
          "icon": "home",
          "shortcut": [
            "alt",
            "H"
          ],
          "tap": {
            "url": "https://blocks.dev/"
          }
        },
        {
          "id": "billing",
          "label": "Billing settings",
          "subtitle": "Owner only",
          "icon": "gear",
          "disabled": true,
          "tap": {
            "url": "https://blocks.dev/billing"
          }
        },
        {
          "id": "settings",
          "label": "Settings",
          "icon": "gear",
          "shortcut": [
            "mod",
            ","
          ],
          "tap": {
            "url": "https://blocks.dev/settings"
          }
        }
      ]
    }
  ],
  "empty": {
    "icon": "search",
    "title": "No commands match",
    "detail": "Try a shorter word."
  },
  "footer": [
    {
      "kbd": [
        "↑",
        "↓"
      ],
      "label": "Navigate"
    },
    {
      "kbd": [
        "Enter"
      ],
      "label": "Open"
    },
    {
      "kbd": [
        "Esc"
      ],
      "label": "Close"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "command",
  "id": "cmd",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Type a command or search…",
  "children": []
}
```
