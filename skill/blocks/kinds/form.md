# `form`

A form of fields; also the `config` kind. `beside` draws a second button at the submit's leading side, the two at equal width (the desktop renderer stacks it under the submit). `columns` (2 or more) puts short fields side by side, that many to a line with each label above its value, fewer on a narrow screen (web, React and HTML; the Swift views and the desktop keep one field to a line). `autosave` sends its action once after the edits settle and shows unsaved, saving, saved or a conflict beside the fields. `groups` arranges fields under titled headers with optional `meta`, a tri-state tick-all header check for toggle rows, and optional `fold`. `numpad` draws an on-screen number pad under the fields that stays up between them, bound to its `number` fields and `keyboard: number` text fields in place of the phone's keyboard: digits, a decimal point, a minus that flips the sign, Undo (the last pad edit) and Next (the next empty number field); the web and React renderers only.

The Rust type `Form`; in TS, `form(fields: Form)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | optional |
| `autosave` | `Autosave` | optional |
| `beside` | `Act` | optional |
| `columns` | `number` | optional |
| `fields` | `Field[]` | optional |
| `groups` | `FieldGroup[]` | optional |
| `id` | `string` | optional |
| `inline` | `boolean` | optional |
| `live` | `boolean` | optional |
| `more` | `string` | optional |
| `numpad` | `boolean` | optional |
| `show` | `Expr` | optional |
| `submit` | `Submit` | optional |

## A sample

```json
{
  "type": "form",
  "id": "signup",
  "action": "sign-up",
  "fields": [
    {
      "type": "text",
      "name": "email",
      "label": "Email"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "form",
  "id": "signup",
  "variant": null,
  "drawn": "native",
  "role": "form",
  "name": "signup",
  "children": []
}
```
