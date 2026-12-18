# `button`

A button; `icon_only` with a known icon draws a round action with the label spoken and shown on hover; `hint` is a short tip shown on hover, keyboard focus or a long press, also while it is disabled (say why); `form` names a form on the screen whose values its action sends too, over its own `values`; `kbd` shows keycap hints, `group` joins consecutive buttons sharing a name, `pressed` marks toggle state, `icon` draws a leading symbol, and `menu` adds a dropdown (or split menu when paired with `action` or `tap`).

The Rust type `Button`; in TS, `button(fields: Button)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | optional |
| `confirm` | `Confirm` | optional |
| `enabled` | `Expr` | optional |
| `form` | `string` | optional |
| `group` | `string` | optional |
| `hint` | `string` | optional |
| `icon` | `string` | optional |
| `icon_only` | `boolean` | optional |
| `id` | `string` | optional |
| `kbd` | `string[]` | optional |
| `label` | `string` | required |
| `menu` | `Act[]` | optional |
| `pressed` | `boolean` | optional |
| `show` | `Expr` | optional |
| `style` | `ButtonStyle` | optional |
| `tap` | `Tap` | optional |
| `values` | `Record<string, unknown>` | optional |

## A sample

```json
{
  "type": "button",
  "id": "save",
  "label": "Save",
  "action": "save"
}
```

## The tree it draws

```json
{
  "kind": "button",
  "id": "save",
  "variant": null,
  "drawn": "native",
  "role": "button",
  "name": "Save",
  "children": []
}
```
