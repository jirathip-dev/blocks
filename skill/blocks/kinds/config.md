# `config`

Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and Swift renderers send on change only.

The Rust type `Form`; in TS, `config(fields: Form)` from `web/src/gen/builders.ts`.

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
  "type": "config",
  "id": "settings",
  "action": "save",
  "fields": [
    {
      "type": "text",
      "name": "repo",
      "label": "Repo"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "config",
  "id": "settings",
  "variant": null,
  "drawn": "native",
  "role": "form",
  "name": "settings",
  "children": []
}
```
