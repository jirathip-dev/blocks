---
description: canonical full-page composition recipes for ops dashboards, master-detail splits, settings, filterable tables, and agent chat consoles
---

# Composition Recipes

Build every screen from Blocks' shallow hierarchy: `screen` -> `section` -> content (`list`, `table`, `form`, `card`, `stat`, `chart`, `message`), at most one overlay (`modal`) deep. Start from one of the five canonical recipes below instead of inventing ad-hoc nesting.

## Composition invariants

- Keep every block that streams or updates live (`message`, `tool`, `row`, `stat`, `table`) tagged with a stable `id`.
- Put at most 3 actions in `screen.actions` or `row.buttons`, and at most one `button` with `style: "primary"` per container.
- Never nest `section` inside `section` (except kanban `section` with `move` whose children are lane sections) or `card` inside `card`.
- Keep sidebar `nav` screens free of page content; put page sections in the main screen.

---

## 1. Ops dashboard (KPI `stat` + sparklines + hairlined `list` / `table`)

Lead with a compact KPI strip (`stat` with `items`, `spark`, and optional `pick` to filter the list below), followed by scannable hairlined `list` or `table` sections.

```json
{
  "type": "screen",
  "id": "ops-home",
  "title": "Operations",
  "status": { "text": "Healthy", "tone": "ok" },
  "actions": [
    { "label": "Refresh", "action": "refresh" },
    { "label": "New run", "action": "new-run" }
  ],
  "blocks": [
    {
      "type": "stat",
      "id": "kpis",
      "pick": { "name": "filter", "default": "all" },
      "items": [
        { "id": "all", "label": "Active lanes", "value": 12, "spark": [6, 8, 9, 11, 12] },
        { "id": "blocked", "label": "Needs human", "value": 2, "tone": "warn", "spark": [0, 1, 1, 3, 2] },
        { "id": "merged", "label": "Merged 24h", "value": 19, "tone": "ok", "spark": [11, 14, 15, 17, 19] }
      ]
    },
    {
      "type": "section",
      "id": "active-sec",
      "header": "Active lanes",
      "blocks": [
        {
          "type": "list",
          "id": "lanes",
          "empty": "No lanes running.",
          "rows": [
            {
              "type": "row",
              "id": "lane-1133",
              "key": "#1133",
              "title": "Add skill composition guides",
              "subtitle": { "text": "impl · staging", "tone": "ok" },
              "value": "4m",
              "tap": { "action": "open", "values": { "id": "1133" } }
            }
          ]
        }
      ]
    }
  ]
}
```

Use `table` instead of `list` when operators need multi-column sorting, totals, or CSV export.

---

## 2. Master-detail split

For an index beside a detail view, use either:
- A `screen` with a start or end `section` (`side: "start"` or `side: "end"`, plus `drawer: "Queue"` so phones collapse it into an explicit drawer button), marking the active item with `row.current: true`, or
- An app-level `layout.json` `nav` split with `side`, `main`, and `detail` slots routed by `#<node>[/<rest>][?<query>][~<detail>]`.

For transient inspection over a list or table, open a trailing `modal` (`variant: "side"`, `phone: "sheet"`) rather than mutating the main layout.

```json
{
  "type": "screen",
  "id": "inbox-detail",
  "title": "Review #412",
  "trail": ["Inbox"],
  "blocks": [
    {
      "type": "section",
      "id": "inbox-rail",
      "header": "Queue",
      "side": "start",
      "drawer": "Queue",
      "blocks": [
        {
          "type": "list",
          "id": "queue-list",
          "empty": "Queue is empty.",
          "rows": [
            {
              "type": "row",
              "id": "q-412",
              "key": "#412",
              "title": "Pin theme checksum",
              "current": true,
              "tap": { "action": "open", "values": { "id": "412" } }
            },
            {
              "type": "row",
              "id": "q-413",
              "key": "#413",
              "title": "Fix phone tap targets",
              "unread": true,
              "tap": { "action": "open", "values": { "id": "413" } }
            }
          ]
        }
      ]
    },
    {
      "type": "section",
      "id": "summary",
      "header": "Summary",
      "blocks": [
        { "type": "text", "id": "summary-body", "markdown": "Checks theme pin hashes before writing tokens." }
      ]
    }
  ]
}
```

---

## 3. Settings screen (grouped sections)

Constrain width (`width: "narrow"` or `"medium"`) so labels and switches do not stretch across 1440 px. Group related fields inside `config` (or `form`) using `groups` (`label`, optional `meta`, optional `fold`), and use `autosave` or `live: true` instead of scattering Save buttons on every subsection. Keep secrets in `secret` fields or the `secret` kind.

```json
{
  "type": "screen",
  "id": "settings",
  "title": "Workspace settings",
  "width": "narrow",
  "blocks": [
    {
      "type": "config",
      "id": "workspace-cfg",
      "autosave": { "action": "save-settings", "state": "saved" },
      "groups": [
        {
          "label": "Notifications",
          "meta": "Delivery rules",
          "fields": [
            { "type": "toggle", "name": "ci_alerts", "label": "Alert on failed CI", "value": true },
            { "type": "toggle", "name": "daily_digest", "label": "Daily summary", "value": false }
          ]
        },
        {
          "label": "Defaults",
          "fields": [
            { "type": "picker", "name": "branch", "label": "Integration branch", "value": "staging", "options": ["staging", "main"] },
            { "type": "secret", "name": "webhook_token", "label": "Webhook token", "set": true }
          ]
        }
      ]
    }
  ]
}
```

---

## 4. Filterable data table

Keep controls compact above the table: a single inline `form` (`inline: true`) with `search` (`filters` pointing at the table `id`) and 1–2 `picker` dropdowns, or `stat` tiles with `pick`. Configure `table` columns with explicit types (`text`, `number`, `money`, `date`, `tone`), phone hints (`phone: "title" | "meta"` or `table.phone: "grid"`), and `empty` text.

```json
{
  "type": "screen",
  "id": "invoices-screen",
  "title": "Invoices",
  "width": "wide",
  "blocks": [
    {
      "type": "form",
      "id": "invoice-filters",
      "inline": true,
      "live": true,
      "action": "filter-invoices",
      "fields": [
        { "type": "search", "name": "q", "label": "Search", "placeholder": "Client or number", "filters": "invoices" },
        { "type": "picker", "name": "status", "label": "Status", "clear": true, "options": ["Draft", "Sent", "Paid"] }
      ]
    },
    {
      "type": "table",
      "id": "invoices",
      "title": "Invoices",
      "filter": true,
      "export": ["csv"],
      "empty": "No invoices match these filters.",
      "columns": [
        { "id": "inv", "label": "Invoice", "kind": "text", "phone": "meta" },
        { "id": "client", "label": "Client", "kind": "text", "phone": "title" },
        { "id": "status", "label": "Status", "kind": "tone" },
        { "id": "total", "label": "Total", "kind": "money", "currency": "USD" }
      ],
      "rows": [
        { "id": "inv-101", "cells": { "inv": "INV-101", "client": "Northwind", "status": { "text": "Paid", "tone": "ok" }, "total": 4200 } }
      ]
    }
  ]
}
```

---

## 5. Agent chat console (`message` + `tool` trace + `composer`)

Represent each turn as a `message` (`role: "owner" | "agent" | "system"`) with a stable `id`. Put structured reasoning or tool execution inside `tool` blocks (`name`, `state: "running" | "done" | "failed"`, concise one-line `summary`, expandable `body` or nested `blocks`) rather than raw text dumps. Close the screen with one `composer` carrying `action`, picker `chips` (`name`, `cur`, `all`), `queued` items, and `working` state while a turn is active.

```json
{
  "type": "screen",
  "id": "agent-thread",
  "title": "Fix theme contrast",
  "status": { "text": "Running", "tone": "info" },
  "blocks": [
    {
      "type": "message",
      "id": "m-1",
      "role": "owner",
      "name": "You",
      "time": "10:12",
      "blocks": [
        { "type": "text", "id": "m-1-t", "markdown": "Check contrast on the dark scheme and patch it." }
      ]
    },
    {
      "type": "message",
      "id": "m-2",
      "role": "agent",
      "name": "Scout",
      "time": "10:13",
      "blocks": [
        { "type": "tool", "id": "m-2-tool", "name": "Check", "state": "done", "summary": "blocks check --render (1 contrast finding)", "body": "dark scheme muted text 3.9:1 < 4.5:1" },
        { "type": "text", "id": "m-2-t", "markdown": "Raised `--mute` luminance on dark mode; all contrast checks now pass." }
      ]
    },
    {
      "type": "composer",
      "id": "say",
      "action": "send",
      "placeholder": "Reply or steer the agent",
      "chips": [{ "name": "model", "cur": "sonnet", "all": ["sonnet", "opus"] }]
    }
  ]
}
```
