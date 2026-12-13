# `diff`

A file's diff; `trimmed` draws it as one row, and its header folds it (`folded: true` starts shut).

The Rust type `Diff`; in TS, `diff(fields: Diff)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `added` | `number` | optional |
| `file` | `string` | required |
| `folded` | `boolean` | optional |
| `from` | `string` | optional |
| `hunks` | `Hunk[]` | required |
| `id` | `string` | optional |
| `removed` | `number` | optional |
| `show` | `Expr` | optional |
| `status` | `DiffStatus` | optional |
| `summary` | `string` | optional |
| `trimmed` | `DiffTrim` | optional |

## A sample

```json
{
  "type": "diff",
  "id": "change",
  "file": "src/lib.rs",
  "hunks": [
    {
      "at": "@@ -1 +1 @@",
      "lines": [
        "-a",
        "+b"
      ]
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "diff",
  "id": "change",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "src/lib.rs",
  "children": []
}
```
