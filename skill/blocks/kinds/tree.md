# `tree`

Nested nodes drawn with indent guide lines and chevrons that expand and collapse at once on the client, sending `toggle` with `{ id, open }` when it is set; arrow keys move, open and close, Home and End jump, Enter and Space run a node's tap; a branch's `more` loads its next children with `{ cursor, parent }`; `search` filters in place, and `empty` shows when no node is left.

The Rust type `Tree`; in TS, `tree_(fields: Tree)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `density` | `Density` | optional |
| `empty` | `string` | optional |
| `id` | `string` | optional |
| `nodes` | `TreeItem[]` | required |
| `search` | `TreeSearch` | optional |
| `show` | `Expr` | optional |
| `title` | `string` | optional |
| `toggle` | `string` | optional |

## A sample

```json
{
  "type": "tree",
  "id": "files",
  "title": "Repository",
  "nodes": [
    {
      "id": "crates",
      "label": "crates",
      "icon": "folder",
      "children": [
        {
          "id": "blocks",
          "label": "blocks",
          "icon": "folder",
          "children": [
            {
              "id": "src",
              "label": "src",
              "icon": "folder",
              "children": [
                {
                  "id": "kind",
                  "label": "kind",
                  "icon": "folder",
                  "children": [
                    {
                      "id": "tree-rs",
                      "label": "tree.rs",
                      "subtitle": "Hierarchical explorer",
                      "badge": {
                        "text": "new",
                        "tone": "info"
                      },
                      "selected": true,
                      "tap": {
                        "action": "open"
                      },
                      "actions": [
                        {
                          "label": "Inspect",
                          "action": "inspect"
                        },
                        {
                          "label": "More",
                          "icon": "more",
                          "menu": [
                            {
                              "label": "Rename",
                              "action": "rename"
                            },
                            {
                              "label": "Delete",
                              "action": "delete",
                              "tone": "bad"
                            }
                          ]
                        }
                      ]
                    },
                    {
                      "id": "feed-rs",
                      "label": "feed.rs",
                      "subtitle": "Activity feed"
                    },
                    {
                      "id": "list-rs",
                      "label": "list.rs"
                    }
                  ],
                  "expanded": true,
                  "more": {
                    "action": "load",
                    "cursor": "kind-2"
                  }
                },
                {
                  "id": "lib-rs",
                  "label": "lib.rs"
                }
              ],
              "expanded": true
            }
          ],
          "expanded": true
        },
        {
          "id": "desktop",
          "label": "blocks-desktop",
          "icon": "folder",
          "children": [
            {
              "id": "desk-lib",
              "label": "lib.rs"
            }
          ]
        }
      ],
      "expanded": true
    },
    {
      "id": "workflows",
      "label": "workflows",
      "icon": "folder",
      "children": [
        {
          "id": "ci",
          "label": "ci.yml",
          "subtitle": {
            "text": "2 failing",
            "tone": "bad"
          },
          "tone": "bad"
        },
        {
          "id": "release",
          "label": "release.yml"
        }
      ],
      "expanded": true
    },
    {
      "id": "readme",
      "label": "README.md",
      "subtitle": "Start here"
    }
  ],
  "search": {
    "placeholder": "Filter files"
  },
  "toggle": "toggle",
  "empty": "No file matches"
}
```

## The tree it draws

```json
{
  "kind": "tree",
  "id": "files",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Repository",
  "children": []
}
```
