# `hero`

A page's opening: a title, a line, a picture and its actions, the first of them primary; with `layout` "center" it fills the first screen with its content centred, `logo` an image URL drawn above the title and `wordmark` an image URL (a one-colour SVG) drawn as the title in the text colour, the title text kept for screen readers; `backdrop` puts images behind it that face the pointer, drift on scroll and may land on another block.

The Rust type `Hero`; in TS, `hero(fields: Hero)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `actions` | `Act[]` | optional |
| `backdrop` | `BackdropLayer` | optional |
| `id` | `string` | optional |
| `layout` | `HeroLayout` | optional |
| `logo` | `string` | optional |
| `media` | `Media` | optional |
| `show` | `Expr` | optional |
| `subtitle` | `string` | optional |
| `title` | `string` | required |
| `wordmark` | `string` | optional |

## A sample

```json
{
  "type": "hero",
  "id": "hero",
  "title": "Blocks",
  "subtitle": "One shape, three renderers",
  "media": {
    "src": "/media/chart.png",
    "alt": "a bar chart",
    "width": 640,
    "height": 360,
    "caption": "This week"
  },
  "actions": [
    {
      "label": "Start",
      "action": "start",
      "haptic": "light"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "hero",
  "id": "hero",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Blocks",
  "children": []
}
```
