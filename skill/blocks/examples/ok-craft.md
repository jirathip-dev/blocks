# Example: `ok-craft`

A screen with no guard finding: start a new screen from it.

```json
{
  "actions": [
    {
      "action": "refresh",
      "label": "Refresh"
    }
  ],
  "blocks": [
    {
      "id": "kpis",
      "items": [
        {
          "figure": {
            "icon": "grid",
            "state": "ok"
          },
          "label": "Healthy nodes",
          "tone": "ok",
          "value": 12
        },
        {
          "figure": {
            "icon": "gear",
            "tile": "warn"
          },
          "label": "Warnings",
          "tone": "warn",
          "value": 2
        },
        {
          "figure": {
            "icon": "send",
            "tile": false
          },
          "label": "Throughput",
          "value": "4.2k/s"
        }
      ],
      "type": "stat"
    },
    {
      "blocks": [
        {
          "id": "summary-card",
          "subtitle": "us-east-1 · 99.98% uptime",
          "title": "Primary region",
          "type": "card"
        },
        {
          "id": "svc-list",
          "rows": [
            {
              "figure": {
                "icon": "grid",
                "state": "ok"
              },
              "id": "r-api",
              "subtitle": "p99 18 ms",
              "tap": {
                "action": "open"
              },
              "title": "API gateway",
              "type": "row"
            },
            {
              "figure": {
                "icon": "gear",
                "tile": "accent"
              },
              "id": "r-queue",
              "subtitle": "3 retries queued",
              "title": "Job runner",
              "type": "row"
            },
            {
              "figure": {
                "icon": "list",
                "tile": false
              },
              "id": "r-bare",
              "title": "Audit stream",
              "type": "row"
            },
            {
              "figure": {
                "avatar": "MI"
              },
              "id": "r-owner",
              "subtitle": "Mira",
              "title": "On-call lead",
              "type": "row"
            }
          ],
          "type": "list"
        }
      ],
      "frame": "inset",
      "header": "Core services",
      "id": "services",
      "type": "section"
    },
    {
      "blocks": [
        {
          "empty": {
            "action": {
              "action": "add",
              "label": "Add monitor",
              "style": "primary"
            },
            "detail": "All monitors are within threshold.",
            "icon": "inbox",
            "title": "No active alerts",
            "tone": "info"
          },
          "id": "alerts",
          "rows": [],
          "type": "list"
        }
      ],
      "header": "Active alerts",
      "id": "alerts-sec",
      "type": "section"
    },
    {
      "blocks": [
        {
          "empty": "No incidents recorded in the last 30 days.",
          "id": "plain-empty-list",
          "rows": [],
          "type": "list"
        },
        {
          "columns": [
            {
              "id": "check",
              "kind": "text",
              "label": "Check"
            },
            {
              "id": "status",
              "kind": "text",
              "label": "Status"
            }
          ],
          "empty": {
            "action": {
              "action": "refresh",
              "label": "Refresh"
            },
            "detail": "Last verification run passed cleanly.",
            "icon": "folder",
            "title": "No open findings",
            "tone": "ok"
          },
          "id": "findings-table",
          "rows": [],
          "type": "table"
        }
      ],
      "header": "Recent incidents",
      "id": "history-sec",
      "type": "section"
    }
  ],
  "id": "craft",
  "title": "Cluster health",
  "type": "screen"
}
```
