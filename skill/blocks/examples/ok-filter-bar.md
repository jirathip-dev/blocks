# Example: `ok-filter-bar`

A screen with no guard finding: start a new screen from it.

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "action": "filter",
          "active": [
            {
              "field": "severity",
              "op": "is",
              "values": [
                "P1",
                "P2"
              ]
            },
            {
              "field": "service",
              "op": "is_not",
              "values": [
                "sandbox"
              ]
            }
          ],
          "count": "2 of 14",
          "fields": [
            {
              "id": "severity",
              "kind": "pick",
              "label": "Severity",
              "options": [
                {
                  "label": "P1",
                  "value": "P1"
                },
                {
                  "label": "P2",
                  "value": "P2"
                },
                {
                  "label": "P3",
                  "value": "P3"
                }
              ]
            },
            {
              "id": "service",
              "kind": "pick",
              "label": "Service",
              "options": [
                {
                  "label": "api",
                  "value": "api"
                },
                {
                  "label": "billing",
                  "value": "billing"
                },
                {
                  "label": "sandbox",
                  "value": "sandbox"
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
          "id": "incidents-filter",
          "placeholder": "Search incidents…",
          "search": true,
          "type": "filter"
        },
        {
          "id": "incidents-list",
          "rows": [
            {
              "id": "inc-1",
              "subtitle": "P1 · api · mira",
              "title": "API gateway latency spike",
              "type": "row",
              "value": "4m ago"
            },
            {
              "id": "inc-2",
              "subtitle": "P2 · billing · kai",
              "title": "Billing webhook retries elevated",
              "type": "row",
              "value": "19m ago"
            }
          ],
          "type": "list"
        }
      ],
      "header": "Incidents",
      "id": "incidents-sec",
      "type": "section"
    },
    {
      "columns": [
        {
          "id": "inv",
          "kind": "text",
          "label": "Invoice",
          "phone": "meta"
        },
        {
          "id": "client",
          "kind": "text",
          "label": "Client",
          "phone": "title",
          "width": 18
        },
        {
          "facet": true,
          "id": "dept",
          "kind": "text",
          "label": "Department"
        },
        {
          "facet": true,
          "id": "status",
          "kind": "tone",
          "label": "Status"
        },
        {
          "era": "be",
          "facet": true,
          "id": "due",
          "kind": "date",
          "label": "Due"
        },
        {
          "currency": "THB",
          "facet": true,
          "id": "amount",
          "kind": "money",
          "label": "Amount",
          "total": "sum"
        }
      ],
      "filter": true,
      "filters": {
        "active": [
          {
            "field": "status",
            "op": "is",
            "values": [
              "overdue",
              "disputed"
            ]
          },
          {
            "field": "amount",
            "op": "gt",
            "values": [
              "20000"
            ]
          }
        ]
      },
      "id": "facet-bar",
      "rows": [
        {
          "cells": {
            "amount": 48750,
            "client": "Orchard Supply",
            "dept": "Ops",
            "due": "2026-10-18",
            "inv": "INV-201",
            "status": {
              "text": "overdue",
              "tone": "warn"
            }
          },
          "id": "INV-201"
        },
        {
          "cells": {
            "amount": 36400,
            "client": "Bluepeak Freight",
            "dept": "Ops",
            "due": "2026-11-04",
            "inv": "INV-202",
            "status": {
              "text": "disputed",
              "tone": "bad"
            }
          },
          "id": "INV-202"
        },
        {
          "cells": {
            "amount": 36250,
            "client": "Siam Coldchain",
            "dept": "Sales",
            "due": "2026-11-22",
            "inv": "INV-203",
            "status": {
              "text": "overdue",
              "tone": "warn"
            }
          },
          "id": "INV-203"
        }
      ],
      "title": "Invoices",
      "type": "table"
    }
  ],
  "id": "filter-bar",
  "title": "Ops filters",
  "type": "screen"
}
```
