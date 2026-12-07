# `sidebar`

The nav kind's side nav under its older name: write `nav`.

The Rust type `Nav`; in TS, `sidebar(fields: Nav)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `brand` | `NavLink` | optional |
| `empty` | `string` | optional |
| `footer` | `NavLink[]` | optional |
| `groups` | `NavGroup[]` | required |
| `id` | `string` | optional |
| `label` | `string` | required |
| `pinned` | `boolean` | optional |
| `show` | `Expr` | optional |
| `variant` | `NavVariant` | optional |

## A sample

```json
{
  "type": "sidebar",
  "id": "side",
  "label": "main",
  "brand": {
    "label": "Workspace",
    "href": "#home",
    "icon": "◈"
  },
  "groups": [
    {
      "links": [
        {
          "label": "Home",
          "href": "#home",
          "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mOQz39NEmIY1TCqYfhqAACg0HkQHKvk/AAAAABJRU5ErkJggg=="
        },
        {
          "label": "Inbox",
          "href": "#inbox",
          "icon": "✉",
          "current": true,
          "badge": {
            "count": 12
          }
        }
      ]
    },
    {
      "title": "Work",
      "links": [
        {
          "label": "Projects",
          "icon": "◆",
          "open": true,
          "children": [
            {
              "label": "Spring launch",
              "href": "#spring"
            },
            {
              "label": "Archive",
              "href": "#archive"
            }
          ]
        },
        {
          "label": "Alerts",
          "href": "#alerts",
          "icon": "⚑",
          "badge": {
            "count": 3,
            "tone": "bad"
          }
        }
      ]
    }
  ],
  "footer": [
    {
      "label": "Settings",
      "href": "#settings",
      "icon": "⚙"
    }
  ],
  "empty": "No pages yet"
}
```

## The tree it draws

```json
{
  "kind": "sidebar",
  "id": "side",
  "variant": null,
  "drawn": "native",
  "role": "navigation",
  "name": "main",
  "children": []
}
```
