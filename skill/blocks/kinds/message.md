# `message`

One message of a conversation: who said it, what was said as blocks, its attachments and what its speaker is doing now.

The Rust type `Message`; in TS, `message(fields: Message)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `activity` | `Activity` | optional |
| `avatar` | `string` | optional |
| `blocks` | `Block[]` | optional |
| `files` | `Attachment[]` | optional |
| `id` | `string` | optional |
| `name` | `string` | required |
| `role` | `Role` | required |
| `show` | `Expr` | optional |
| `time` | `string` | optional |

## A sample

```json
{
  "type": "message",
  "id": "chat",
  "role": "agent",
  "name": "Scout",
  "avatar": "media/sample.svg",
  "time": "14:32",
  "blocks": [
    {
      "type": "text",
      "id": "chat-a",
      "parts": [
        {
          "part": "para",
          "spans": [
            {
              "text": "Reading both files."
            }
          ]
        }
      ]
    },
    {
      "type": "tool",
      "id": "chat-read",
      "name": "Read",
      "state": "done",
      "summary": "patch.rs, 238 lines",
      "body": "use std::fmt;"
    },
    {
      "type": "text",
      "id": "chat-b",
      "parts": [],
      "streaming": true
    }
  ],
  "files": [
    {
      "name": "page.svg",
      "tap": {
        "url": "media/page.svg"
      }
    },
    {
      "name": "sample.svg",
      "tap": {
        "url": "media/sample.svg"
      },
      "src": "media/sample.svg"
    }
  ]
}
```

## The tree it draws

```json
{
  "kind": "message",
  "id": "chat",
  "variant": "agent",
  "drawn": "native",
  "role": "article",
  "name": "Scout",
  "children": [
    {
      "kind": "text",
      "id": "chat-a",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "chat-a",
      "children": []
    },
    {
      "kind": "tool",
      "id": "chat-read",
      "variant": "done",
      "drawn": "native",
      "role": "group",
      "name": "Read",
      "children": []
    },
    {
      "kind": "text",
      "id": "chat-b",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "chat-b",
      "children": []
    }
  ]
}
```
