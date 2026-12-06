# `gauge`

One value from 0 to 100 on a face, with its number, named marks and small gauges beside it.

The Rust type `Gauge`; in TS, `gauge(fields: Gauge)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `empty` | `string` | optional |
| `id` | `string` | optional |
| `marks` | `GaugeMark[]` | optional |
| `show` | `Expr` | optional |
| `sides` | `GaugeSide[]` | optional |
| `title` | `string` | required |
| `value` | `number` | optional |

## A sample

```json
{
  "type": "gauge",
  "id": "ready",
  "title": "Send-o-meter",
  "value": 82,
  "marks": [
    {
      "label": "REST",
      "at": 0
    },
    {
      "label": "TRAIN",
      "at": 40
    },
    {
      "label": "SEND",
      "at": 75
    }
  ],
  "sides": [
    {
      "label": "HRV",
      "value": 72,
      "text": "64 ms",
      "sub": "+6"
    },
    {
      "label": "Sleep",
      "value": 86,
      "text": "7h 40",
      "sub": "92%"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "gauge",
  "id": "ready",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Send-o-meter",
  "children": []
}
```
