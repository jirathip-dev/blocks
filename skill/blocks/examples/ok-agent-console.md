# Example: `ok-agent-console`

A screen with no guard finding: start a new screen from it.

```json
{
  "actions": [
    {
      "action": "stop",
      "kbd": [
        "esc"
      ],
      "label": "Stop"
    }
  ],
  "back": "Threads",
  "blocks": [
    {
      "blocks": [
        {
          "id": "ac-m1-t",
          "markdown": "The queue worker's p99 doubled after the last deploy. Find why and patch the retry backoff.",
          "type": "text"
        }
      ],
      "id": "ac-m1",
      "name": "You",
      "role": "owner",
      "time": "10:12",
      "type": "message"
    },
    {
      "blocks": [
        {
          "blocks": [
            {
              "body": "Retries fire with no ceiling on the shift, so attempt 12 waits for minutes and stalls the lane.",
              "duration_ms": 3100,
              "id": "ac-think",
              "kind": "thought",
              "name": "Thought",
              "state": "done",
              "type": "tool"
            },
            {
              "body": "src/retry.rs:14: fn backoff(attempt: u32) -> Duration",
              "duration_ms": 420,
              "id": "ac-grep",
              "name": "Search",
              "state": "done",
              "summary": "rg backoff src/",
              "type": "tool"
            },
            {
              "id": "ac-src",
              "kind": "source",
              "name": "Retry policy",
              "state": "done",
              "summary": "docs/retry.md",
              "tap": {
                "url": "https://blocks-ui.pages.dev/"
              },
              "type": "tool"
            },
            {
              "body": "fn backoff(attempt: u32) -> Duration {\n    Duration::from_millis(250_u64.saturating_mul(1_u64 << attempt.min(6)))\n}\n",
              "duration_ms": 810,
              "highlight": [
                2
              ],
              "id": "ac-edit",
              "name": "Edit",
              "state": "done",
              "summary": "src/retry.rs",
              "type": "tool"
            }
          ],
          "fold": {
            "open": false
          },
          "id": "ac-trace",
          "look": "trace",
          "type": "section"
        },
        {
          "file": "src/retry.rs",
          "hunks": [
            {
              "at": "@@ -14,3 +14,3 @@",
              "lines": [
                " fn backoff(attempt: u32) -> Duration {",
                "-    Duration::from_millis(250 << attempt)",
                "+    Duration::from_millis(250_u64.saturating_mul(1_u64 << attempt.min(6)))",
                " }"
              ]
            }
          ],
          "id": "ac-diff",
          "type": "diff"
        },
        {
          "id": "ac-m2-t",
          "parts": [
            {
              "part": "para",
              "spans": [
                {
                  "text": "The backoff shifted with no ceiling, so late retries waited minutes. It now caps at "
                },
                {
                  "code": true,
                  "text": "attempt.min(6)"
                },
                {
                  "text": ", about 16 s."
                }
              ]
            },
            {
              "items": [
                [
                  {
                    "text": "Unit tests pass"
                  }
                ],
                [
                  {
                    "text": "p99 back to 140 ms on staging"
                  }
                ]
              ],
              "ordered": false,
              "part": "list"
            }
          ],
          "rhythm": {
            "flow": 0.75,
            "leading": 1.5,
            "preset": "body",
            "size": 1
          },
          "type": "text"
        }
      ],
      "id": "ac-m2",
      "name": "Scout",
      "role": "agent",
      "time": "10:13",
      "type": "message"
    },
    {
      "blocks": [
        {
          "id": "ac-m3-t",
          "parts": [
            {
              "part": "para",
              "spans": [
                {
                  "text": "Opening the pull request and running the queue soak test against staging…"
                }
              ]
            }
          ],
          "rhythm": {
            "flow": 0.75,
            "leading": 1.5,
            "preset": "body",
            "size": 1
          },
          "streaming": true,
          "type": "text"
        }
      ],
      "id": "ac-m3",
      "name": "Scout",
      "role": "agent",
      "time": "10:16",
      "type": "message"
    },
    {
      "action": "send",
      "acts": {
        "mic": "dictate",
        "stop": "stop"
      },
      "add": {
        "label": "Attach",
        "menu": [
          {
            "action": "attach-file",
            "label": "File"
          },
          {
            "action": "attach-shot",
            "label": "Screenshot"
          }
        ]
      },
      "chips": [
        {
          "all": [
            "opus",
            "sonnet"
          ],
          "cur": "opus",
          "name": "model"
        }
      ],
      "id": "ac-say",
      "look": "pill",
      "placeholder": "Ask Scout",
      "type": "composer",
      "working": {
        "since": "2026-12-14T10:16:00Z"
      }
    }
  ],
  "follow": true,
  "header": {
    "figures": [
      {
        "avatar": "SC"
      }
    ],
    "look": "floating"
  },
  "id": "agent-console",
  "title": "Fix retry backoff",
  "type": "screen"
}
```
