# `steps`

A stepper of named steps with its current one; `style` "dots" draws a compact track of dots (the desktop renderer draws the normal stepper); `style` "ticks" draws `items` as a strip of status ticks, oldest first (an uptime bar, a run history or a compact stage strip) under `title`, `summary` and `tone`, between `from` and `to`: with no tap on any tick the strip is one group read by arrow keys and scrub, else each tick is a button; `style` "play" plays a scripted demo named `title`: chips pick one of its `stories`, each step shows and hides blocks by id anywhere on the screen (a device's too) and the blocks it adds rise in; `captions` jump to their step and the current one is lit; it plays once on screen (`repeat` goes round again), any tap or key stops that and a tap on its `blocks` steps on; with Reduce Motion or no script it shows the first story's last step; it needs an `id`, which holds its step in local state.

The Rust type `Steps`; in TS, `steps(fields: Steps)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `bars` | `Bar[]` | optional |
| `blocks` | `Block[]` | optional |
| `captions` | `StoryCaption[]` | optional |
| `compact` | `boolean` | optional |
| `current` | `string` | optional |
| `done` | `boolean` | optional |
| `empty` | `string` | optional |
| `fallback` | `Fallback` | optional |
| `from` | `string` | optional |
| `id` | `string` | optional |
| `items` | `StepsTick[]` | optional |
| `repeat` | `boolean` | optional |
| `show` | `Expr` | optional |
| `steps` | `Stage[]` | optional |
| `stories` | `Storyline[]` | optional |
| `style` | `StepsStyle` | optional |
| `summary` | `string` | optional |
| `title` | `string` | optional |
| `to` | `string` | optional |
| `tone` | `Tone` | optional |

## A sample

```json
{
  "type": "steps",
  "id": "stop",
  "title": "Stop 3 of 8",
  "steps": [
    {
      "id": "stop",
      "label": "Stop",
      "sub": "arrived 09:42",
      "tap": {
        "open": "stop"
      }
    },
    {
      "id": "lines",
      "label": "Lines",
      "sub": "6 checked",
      "tap": {
        "open": "lines"
      }
    }
  ],
  "done": true
}
```

## The tree it draws

```json
{
  "kind": "steps",
  "id": "stop",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Stop 3 of 8",
  "children": []
}
```
