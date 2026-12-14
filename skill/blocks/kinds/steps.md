# `steps`

A stepper of named steps with its current one; `style` "dots" draws a compact track of dots (the desktop renderer draws the normal stepper); `style` "ticks" draws `items` as a strip of status ticks, oldest first (an uptime bar, a run history or a compact stage strip) under `title`, `summary` and `tone`, between `from` and `to`: with no tap on any tick the strip is one group read by arrow keys and scrub, else each tick is a button.

The Rust type `Steps`; in TS, `steps(fields: Steps)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `bars` | `Bar[]` | optional |
| `compact` | `boolean` | optional |
| `current` | `string` | optional |
| `done` | `boolean` | optional |
| `empty` | `string` | optional |
| `fallback` | `Fallback` | optional |
| `from` | `string` | optional |
| `id` | `string` | optional |
| `items` | `StepsTick[]` | optional |
| `show` | `Expr` | optional |
| `steps` | `Stage[]` | optional |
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
