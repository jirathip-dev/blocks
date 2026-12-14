# `alert`

A persistent inline callout in a tone (`info` by default, `ok`, `warn`, `bad`): a badge with the tone's mark (or `icon`, a short mark), the `title`, an optional markdown `body`, a × for `dismiss` and up to three `actions`, the first drawn primary; a `bad` alert is announced at once.

The Rust type `Alert`; in TS, `alert(fields: Alert)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `actions` | `Act[]` | optional |
| `body` | `string` | optional |
| `dismiss` | `AlertDismiss` | optional |
| `icon` | `string` | optional |
| `id` | `string` | optional |
| `show` | `Expr` | optional |
| `title` | `string` | required |
| `tone` | `AlertTone` | optional |

## A sample

```json
{
  "type": "alert",
  "id": "failed",
  "tone": "bad",
  "title": "Dispatch failed",
  "body": "Runner **mini-2** stopped answering at `14:32`. The queued jobs are safe.",
  "dismiss": true,
  "actions": [
    {
      "label": "Retry dispatch",
      "action": "retry"
    },
    {
      "label": "Daemon logs",
      "action": "logs"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "alert",
  "id": "failed",
  "variant": null,
  "drawn": "native",
  "role": "alert",
  "name": "Dispatch failed",
  "children": []
}
```
