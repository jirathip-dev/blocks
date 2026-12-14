# `nav`

Navigation: a side nav (an icon rail that opens on hover or pin, whose footer items can link or open a `menu` popover above them; on a phone a bottom tab bar of icons, with `phone` "labelled" each icon over its label, or with `phone` "drawer" a ☰ in the screen's top bar that opens its groups and footer in a left drawer; `pinned` starts it pinned on wide screens until the user's own pin), or with `variant` "bar" one row of links, or with `variant` "trail" a breadcrumb of `items`, root first, the last the current page (`groups` empty): past `max_visible` (default 4) the middle levels fold into a … menu, and a phone shows a back link to the parent.

The Rust type `Nav`; in TS, `nav(fields: Nav)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `brand` | `NavLink` | optional |
| `empty` | `string` | optional |
| `footer` | `NavFooter[]` | optional |
| `groups` | `NavGroup[]` | required |
| `id` | `string` | optional |
| `items` | `NavCrumb[]` | optional |
| `label` | `string` | required |
| `max_visible` | `number` | optional |
| `phone` | `NavPhone` | optional |
| `pinned` | `boolean` | optional |
| `show` | `Expr` | optional |
| `variant` | `NavVariant` | optional |

## A sample

```json
{
  "type": "nav",
  "id": "nav",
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
  "kind": "nav",
  "id": "nav",
  "variant": null,
  "drawn": "native",
  "role": "navigation",
  "name": "main",
  "children": []
}
```
