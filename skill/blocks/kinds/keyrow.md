# `keyrow`

Terminal keys over the on-screen keyboard: esc, tab, ctrl, the arrows, / | ~ and -; `ctrl` latches for the next key, and each tap sends `action` with `values.key`, the key's name, and `values.ctrl`.

The Rust type `Keyrow`; in TS, `keyrow(fields: Keyrow)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | required |
| `id` | `string` | optional |
| `show` | `Expr` | optional |

## A sample

```json
{
  "type": "keyrow",
  "id": "keys",
  "action": "key"
}
```

## The tree it draws

```json
{
  "kind": "keyrow",
  "id": "keys",
  "variant": null,
  "drawn": "native",
  "role": "toolbar",
  "name": "keys",
  "children": []
}
```
