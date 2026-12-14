# `tool`

One tool call or trace step (`thought`, `tool`, `source`, `plan`): its name, a one-line summary, its state, optional timing/tap/plan items/highlighted lines, and a body and blocks shown when it is opened.

The Rust type `Tool`; in TS, `tool(fields: Tool)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `blocks` | `Block[]` | optional |
| `body` | `string` | optional |
| `duration_ms` | `number` | optional |
| `highlight` | `number[]` | optional |
| `id` | `string` | optional |
| `items` | `TraceItem[]` | optional |
| `kind` | `ToolKind` | optional |
| `name` | `string` | required |
| `settled` | `Settled` | optional |
| `show` | `Expr` | optional |
| `since` | `string` | optional |
| `state` | `ToolState` | required |
| `summary` | `string` | optional |
| `tap` | `Tap` | optional |

## A sample

```json
{
  "type": "tool",
  "id": "tool",
  "name": "Test",
  "state": "running",
  "summary": "cargo test -p blocks"
}
```

## The tree it draws

```json
{
  "kind": "tool",
  "id": "tool",
  "variant": "running",
  "drawn": "native",
  "role": "group",
  "name": "Test",
  "children": []
}
```
