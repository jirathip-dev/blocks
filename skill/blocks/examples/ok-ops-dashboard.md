# Example: `ok-ops-dashboard`

A screen with no guard finding: start a new screen from it.

```json
{
  "actions": [
    {
      "action": "refresh",
      "kbd": [
        "mod",
        "R"
      ],
      "label": "Refresh"
    },
    {
      "action": "add",
      "kbd": [
        "mod",
        "I"
      ],
      "label": "New incident",
      "style": "primary"
    }
  ],
  "blocks": [
    {
      "id": "ops-kpis",
      "items": [
        {
          "figure": {
            "icon": "grid",
            "tile": "ok"
          },
          "id": "kpi-up",
          "label": "Healthy services",
          "spark": [
            38,
            40,
            41,
            41,
            42
          ],
          "tone": "ok",
          "value": 42
        },
        {
          "figure": {
            "icon": "gear",
            "tile": "warn"
          },
          "id": "kpi-warn",
          "label": "Degraded",
          "spark": [
            0,
            1,
            3,
            2,
            2
          ],
          "tone": "warn",
          "value": 2
        },
        {
          "figure": {
            "icon": "send",
            "tile": "accent"
          },
          "id": "kpi-p99",
          "label": "p99 latency",
          "spark": [
            160,
            172,
            190,
            181,
            184
          ],
          "unit": "ms",
          "value": "184"
        },
        {
          "figure": {
            "icon": "list",
            "tile": true
          },
          "id": "kpi-spend",
          "label": "Daily spend",
          "value": "$1,555"
        }
      ],
      "type": "stat"
    },
    {
      "blocks": [
        {
          "action": "filter",
          "active": [
            {
              "field": "region",
              "op": "is_not",
              "values": [
                "us-east-1"
              ]
            }
          ],
          "count": "4 of 44",
          "fields": [
            {
              "id": "region",
              "kind": "pick",
              "label": "Region",
              "options": [
                {
                  "label": "ap-southeast-1",
                  "value": "ap-southeast-1"
                },
                {
                  "label": "eu-central-1",
                  "value": "eu-central-1"
                },
                {
                  "label": "us-east-1",
                  "value": "us-east-1"
                }
              ]
            },
            {
              "id": "status",
              "kind": "pick",
              "label": "Status",
              "options": [
                {
                  "label": "healthy",
                  "value": "healthy"
                },
                {
                  "label": "degraded",
                  "value": "degraded"
                }
              ]
            },
            {
              "id": "owner",
              "kind": "text",
              "label": "Owner",
              "placeholder": "Owner handle"
            }
          ],
          "id": "ops-filter",
          "placeholder": "Filter services…",
          "search": true,
          "type": "filter"
        },
        {
          "action": "filter",
          "group": "range",
          "id": "range-24h",
          "kbd": [
            "1"
          ],
          "label": "24h",
          "pressed": true,
          "type": "button",
          "values": {
            "range": "24h"
          }
        },
        {
          "action": "filter",
          "group": "range",
          "id": "range-7d",
          "kbd": [
            "2"
          ],
          "label": "7d",
          "type": "button",
          "values": {
            "range": "7d"
          }
        },
        {
          "action": "filter",
          "group": "range",
          "id": "range-30d",
          "kbd": [
            "3"
          ],
          "label": "30d",
          "type": "button",
          "values": {
            "range": "30d"
          }
        },
        {
          "columns": [
            {
              "id": "svc",
              "kind": "text",
              "label": "Service",
              "phone": "title",
              "pin": "start",
              "width": 18
            },
            {
              "id": "region",
              "kind": "text",
              "label": "Region",
              "phone": "meta"
            },
            {
              "id": "status",
              "kind": "tone",
              "label": "Status"
            },
            {
              "id": "p99",
              "kind": "number",
              "label": "p99 ms"
            },
            {
              "currency": "USD",
              "id": "spend",
              "kind": "money",
              "label": "Daily spend",
              "total": "sum"
            }
          ],
          "density": "compact",
          "empty": "No services match these filters.",
          "export": [
            "csv"
          ],
          "filter": true,
          "id": "ops-services",
          "rows": [
            {
              "cells": {
                "p99": 142,
                "region": "ap-southeast-1",
                "spend": 420,
                "status": {
                  "text": "healthy",
                  "tone": "ok"
                },
                "svc": "API gateway"
              },
              "id": "svc-api"
            },
            {
              "cells": {
                "p99": 96,
                "region": "ap-southeast-1",
                "spend": 185,
                "status": {
                  "text": "healthy",
                  "tone": "ok"
                },
                "svc": "Auth service"
              },
              "id": "svc-auth"
            },
            {
              "cells": {
                "p99": 384,
                "region": "eu-central-1",
                "spend": 610,
                "status": {
                  "text": "degraded",
                  "tone": "warn"
                },
                "svc": "Queue worker"
              },
              "id": "svc-jobs"
            },
            {
              "cells": {
                "p99": 212,
                "region": "eu-central-1",
                "spend": 340,
                "status": {
                  "text": "degraded",
                  "tone": "warn"
                },
                "svc": "Log ingest"
              },
              "id": "svc-ingest"
            }
          ],
          "title": "Service fleet",
          "type": "table"
        },
        {
          "columns": [
            {
              "id": "inc",
              "kind": "text",
              "label": "Incident",
              "phone": "title",
              "pin": "start"
            },
            {
              "id": "sev",
              "kind": "tone",
              "label": "Severity"
            },
            {
              "id": "opened",
              "kind": "text",
              "label": "Opened",
              "phone": "meta"
            }
          ],
          "density": "compact",
          "empty": {
            "action": {
              "action": "open",
              "label": "View history",
              "values": {
                "id": "incident-history"
              }
            },
            "detail": "Every alert in this range was resolved.",
            "icon": "inbox",
            "title": "No open incidents",
            "tone": "ok"
          },
          "id": "ops-incidents",
          "rows": [],
          "title": "Open incidents",
          "type": "table"
        }
      ],
      "header": "Services",
      "id": "ops-fleet",
      "type": "section"
    },
    {
      "blocks": [
        {
          "id": "ops-detail",
          "rows": [
            {
              "figure": {
                "icon": "grid",
                "tile": true
              },
              "id": "od-region",
              "title": "Region",
              "type": "row",
              "value": "eu-central-1"
            },
            {
              "figure": {
                "icon": "send",
                "tile": "warn"
              },
              "id": "od-p99",
              "subtitle": {
                "text": "budget 250 ms",
                "tone": "warn"
              },
              "title": "p99 latency",
              "type": "row",
              "value": "384 ms"
            },
            {
              "figure": {
                "avatar": "MI"
              },
              "id": "od-owner",
              "subtitle": "Platform team",
              "title": "On-call",
              "type": "row",
              "value": "Mira"
            }
          ],
          "type": "list"
        },
        {
          "action": "pause",
          "id": "od-pause",
          "kbd": [
            "mod",
            "P"
          ],
          "label": "Pause worker",
          "style": "primary",
          "type": "button"
        },
        {
          "action": "open",
          "id": "od-runbook",
          "kbd": [
            "O"
          ],
          "label": "Open runbook",
          "type": "button",
          "values": {
            "id": "runbook-queue"
          }
        }
      ],
      "drawer": "Inspector",
      "frame": "inset",
      "header": "Queue worker",
      "id": "ops-inspector",
      "side": "end",
      "type": "section"
    }
  ],
  "id": "ops-dashboard",
  "search": {
    "action": "search-services",
    "placeholder": "Search services"
  },
  "status": {
    "text": "2 degraded",
    "tone": "warn"
  },
  "title": "Fleet operations",
  "type": "screen",
  "width": "wide"
}
```
