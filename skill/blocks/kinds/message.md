# `message`

One message of a conversation: who said it, what was said as blocks, its attachments, what its speaker is doing now and its reactions; a tap or a chip sends `react` with `values.emoji` and `values.on`, and `menu` holds its long-press acts. A `system` message is a centred labelled divider that `tap` opens. `look: "group"` draws a group chat: the sender's name in `color` (else a colour from the name) above the bubble and a small face once per run; `arriving` fades its avatar in once, and `mood` moves it to show how the speaker feels.

The Rust type `Message`; in TS, `message(fields: Message)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `activity` | `Activity` | optional |
| `arriving` | `boolean` | optional |
| `avatar` | `string` | optional |
| `blocks` | `Block[]` | optional |
| `color` | `SeriesColour` | optional |
| `files` | `Attachment[]` | optional |
| `id` | `string` | optional |
| `look` | `MessageLook` | optional |
| `menu` | `Act[]` | optional |
| `mood` | `Mood` | optional |
| `name` | `string` | required |
| `react` | `string` | optional |
| `reactions` | `Reaction[]` | optional |
| `role` | `Role` | required |
| `show` | `Expr` | optional |
| `tap` | `Tap` | optional |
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
