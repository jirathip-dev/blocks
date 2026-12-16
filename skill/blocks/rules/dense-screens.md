---
description: "Keep 100% Data, Cut 60% Chrome" dense-screen packing playbook (8+ actions, 10+ fields, 6+ filters, 10+ table columns, rich row details) and `blocks scaffold` starter archetypes
---

# Dense-Screen Packing Playbook ("Keep 100% Data, Cut 60% Chrome")

Dense operational apps legitimately carry 10+ actions, 12+ table columns, 8+ filter facets, and 15+ metadata fields on a single screen. Never drop controls, data fields, or confirmations to satisfy restraint rules (`<= 4` primary visual groups, `<= 3` visible actions per bar/row, `<= 1` primary CTA, zero box soup, zero pill soup). Instead, keep **100% of capabilities and data** and pack secondary chrome into Blocks' progressive-disclosure primitives.

---

## Quick packing map

| Dense legacy surface | Blocks packing recipe | Zero-loss guarantee |
|---|---|---|
| 8+ screen or row actions | 1 primary CTA (or split button, `#1091`) + 1 secondary action + `...` overflow `menu` (and `Toolbar` overflow, `#1145`) | Every action stays 1–2 clicks away; destructive items keep `confirm` |
| 10+ metadata / detail fields | 4–6 primary attributes in a compact hairlined `list` or 2–3 column `DescriptionList` (`#1145`) + secondary attributes in `section.fold` or `modal` (`variant: "side"`) | 100% of fields remain readable without bordered card boxes |
| 6+ filter controls | Single compact `form` (`inline: true, live: true`) + `table` column `facet: true` (or `FilterBar` with `+ Add filter`, `#1094`) + folded/drawer overflow facets | Zero extra vertical height when unfiltered; every facet stays accessible |
| 10+ table columns | 5–6 high-signal default columns + remaining columns with `hide: true` (surfaced in built-in `columns` picker) + `pin` + `total` + `density: compact` (`#1095`) | All columns stay toggleable and exportable without horizontal scroll chaos |
| Rich per-row details | Crisp hairlined `list` + `row` (`key`, `title`, `subtitle`, `<= 2` `meta`, `value`, `badge`) + `row.peek` / `HoverCard` (`#1148`) + click-to-drawer `modal` (`variant: "side"`, `phone: "sheet"`) | Full row context without multi-row bordered card soup |

---

## 1. Packing 8+ screen or row actions

Cap visible bar/row actions at **at most 3**: 1 primary CTA (or connected split button once `#1091` lands), 1 secondary action, and 1 `...` overflow `menu` (`icon: "more"` on top-bar `screen.actions` / `Toolbar` `#1145`, or `row.menu` on list rows).

- Preserve `confirm: { title, message, ok, destructive: true }` on every destructive item inside the overflow menu (`lint/destructive-unconfirmed`).
- Keep menus strictly one level deep (`lint/menu-nested` forbids nested `menu` inside `menu`).
- For sticky submit / approve / discard bars, use `screen.footer` (at most 3 buttons, 1 `primary`).

```json
{
  "type": "screen",
  "id": "packed-actions",
  "title": "Orders",
  "status": { "text": "48 open", "tone": "info" },
  "actions": [
    { "label": "New order", "icon": "plus", "action": "create-order" },
    { "label": "Export CSV", "icon": "share", "action": "export-csv" },
    {
      "label": "More",
      "icon": "more",
      "menu": [
        { "label": "Import CSV", "action": "import-csv" },
        { "label": "Bulk assign", "action": "bulk-assign" },
        { "label": "Recalculate totals", "action": "recalc-totals" },
        { "label": "Sync ERP", "action": "sync-erp" },
        { "label": "Print batch", "action": "print-batch" },
        {
          "label": "Archive closed",
          "action": "archive-closed",
          "tone": "bad",
          "confirm": {
            "title": "Archive closed orders?",
            "message": "Archived orders leave the active queue and remain in audit search.",
            "ok": "Archive",
            "destructive": true
          }
        }
      ]
    }
  ],
  "blocks": [
    {
      "type": "section",
      "id": "orders-sec",
      "header": "Active queue",
      "blocks": [
        {
          "type": "list",
          "id": "orders-list",
          "empty": "No active orders.",
          "rows": [
            {
              "type": "row",
              "id": "ord-401",
              "key": "ORD-401",
              "title": "Northwind Steel",
              "subtitle": "Due 18 Dec · $14,800",
              "badge": { "text": "Pending", "tone": "warn" },
              "buttons": [
                { "label": "Approve", "action": "approve-order", "tone": "ok" },
                { "label": "Edit", "action": "edit-order" }
              ],
              "menu": [
                { "label": "Duplicate", "action": "duplicate-order" },
                { "label": "Reassign", "action": "reassign-order" },
                { "label": "Download PDF", "action": "download-order" },
                { "label": "Audit log", "action": "audit-order" },
                {
                  "label": "Cancel order",
                  "action": "cancel-order",
                  "tone": "bad",
                  "confirm": {
                    "title": "Cancel ORD-401?",
                    "message": "Cancelling releases reserved inventory.",
                    "ok": "Cancel order",
                    "destructive": true
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

---

## 2. Packing 10+ metadata or detail fields

Never render 15 key-value attributes as stacked bordered cards or a sprawling wall of text.

- Surface the **4–6 decision-critical attributes** at the top in a compact hairlined `list` of key-value `row`s (or a 2–3 column `DescriptionList` once `#1145` lands).
- Move **secondary / compliance / audit attributes** into a collapsed `section` (`fold: { open: false }`) or a trailing detail drawer (`modal` with `variant: "side"`, `phone: "sheet"`).
- Keep tabular figures (`figures: tabular` theme axis) so amounts, dates, and IDs align vertically.

```json
{
  "type": "screen",
  "id": "packed-metadata",
  "title": "Purchase order #418",
  "trail": ["Procurement", "Orders"],
  "status": { "text": "Pending approval", "tone": "warn" },
  "width": "medium",
  "blocks": [
    {
      "type": "section",
      "id": "primary-attrs",
      "header": "Key attributes",
      "blocks": [
        {
          "type": "list",
          "id": "primary-list",
          "empty": "No attributes.",
          "rows": [
            { "type": "row", "id": "m-vendor", "title": "Vendor", "value": "Northwind Steel Co." },
            { "type": "row", "id": "m-amount", "title": "Total amount", "value": "$14,800.00" },
            { "type": "row", "id": "m-owner", "title": "Requester", "value": "A. Somchai" },
            { "type": "row", "id": "m-dept", "title": "Cost center", "value": "OPS-204" },
            { "type": "row", "id": "m-due", "title": "Effective date", "value": "2026-12-18" },
            { "type": "row", "id": "m-risk", "title": "Risk tier", "badge": { "text": "Standard", "tone": "ok" } }
          ]
        }
      ]
    },
    {
      "type": "section",
      "id": "secondary-attrs",
      "header": "Compliance & billing details (6 fields)",
      "fold": { "open": false },
      "blocks": [
        {
          "type": "list",
          "id": "secondary-list",
          "empty": "No secondary attributes.",
          "rows": [
            { "type": "row", "id": "m-tax", "title": "Tax ID", "value": "TH-0105549012345" },
            { "type": "row", "id": "m-terms", "title": "Payment terms", "value": "Net 30" },
            { "type": "row", "id": "m-contract", "title": "Master contract", "value": "MSA-2025-19" },
            { "type": "row", "id": "m-region", "title": "Delivery zone", "value": "Bang Na Warehouse" },
            { "type": "row", "id": "m-created", "title": "Created at", "value": "2026-12-10 09:14" },
            { "type": "row", "id": "m-rev", "title": "Revision", "value": "v3" }
          ]
        }
      ]
    }
  ]
}
```

---

## 3. Packing 6+ filter facets

Avoid stacking 2–3 rows of dropdowns, date pickers, and checkboxes above a table — that pushes actual data below the fold on both desktop and mobile.

- Put the primary search (`search` with `filters: "<table-id>"`) and the **2–3 highest-frequency facets** in a single inline `form` (`inline: true, live: true`) using `picker` (`clear: true`, `search: true` for long option lists).
- Enable `facet: true` on `table` columns for inline column filtering, and tuck **advanced / infrequent facets** into a collapsed `section` (`fold: { open: false }`) or a trailing filter `modal` (`variant: "side"`, `phone: "sheet"`) so zero extra height is spent when unfiltered.
- Once `FilterBar` (`#1094`) is available, consolidate all facets into its single `+ Add filter` strip with popover / bottom-sheet facet picker.

```json
{
  "type": "screen",
  "id": "packed-filters",
  "title": "Shipments",
  "width": "wide",
  "blocks": [
    {
      "type": "form",
      "id": "primary-filters",
      "inline": true,
      "live": true,
      "action": "filter-shipments",
      "fields": [
        { "type": "search", "name": "q", "label": "Search", "placeholder": "Code or customer", "filters": "shipments-table" },
        { "type": "picker", "name": "status", "label": "Status", "clear": true, "options": ["Queued", "In transit", "Delivered", "Held"] },
        { "type": "picker", "name": "zone", "label": "Zone", "clear": true, "options": ["North", "Central", "East", "South"] },
        { "type": "picker", "name": "carrier", "label": "Carrier", "clear": true, "search": true, "options": ["Kerry", "Flash", "DHL", "SCG", "In-house"] }
      ]
    },
    {
      "type": "section",
      "id": "more-filters",
      "header": "More filters (priority, SLA, assignee)",
      "fold": { "open": false },
      "blocks": [
        {
          "type": "form",
          "id": "advanced-filters",
          "inline": true,
          "live": true,
          "action": "filter-shipments-more",
          "fields": [
            { "type": "picker", "name": "priority", "label": "Priority", "clear": true, "options": ["Urgent", "Standard", "Bulk"] },
            { "type": "picker", "name": "assignee", "label": "Owner", "clear": true, "search": true, "options": ["Ann", "Ben", "Chai", "Dao"] },
            { "type": "toggle", "name": "sla_risk", "label": "At SLA risk" }
          ]
        }
      ]
    },
    {
      "type": "table",
      "id": "shipments-table",
      "title": "Shipments",
      "filter": true,
      "empty": "No shipments match the active filters.",
      "columns": [
        { "id": "code", "label": "Code", "kind": "text", "pin": "start", "phone": "meta" },
        { "id": "customer", "label": "Customer", "kind": "text", "phone": "title" },
        { "id": "status", "label": "Status", "kind": "tone", "facet": true },
        { "id": "eta", "label": "ETA", "kind": "date" }
      ],
      "rows": [
        {
          "id": "shp-101",
          "cells": {
            "code": "SHP-101",
            "customer": "Harbour Rd Co.",
            "status": { "text": "In transit", "tone": "info" },
            "eta": "2026-12-16"
          }
        }
      ]
    }
  ]
}
```

---

## 4. Packing 10+ table columns

Do not force 12 cramped columns into a 1440 px viewport or silently delete secondary columns.

- Keep **5–6 high-signal columns visible by default** (`pin: "start"` on the key/identifier column, typed `money`/`number`/`date`/`tone` columns, `total: "sum"` where totals matter).
- Keep the **remaining columns in `table.columns` with `hide: true`** so they stay 1-click toggleable in the built-in `columns` picker and remain present in CSV/XLSX `export` (do not add `"columns"` to `table.hide`).
- Declare phone geometry (`phone: "title" | "meta" | "value" | "hide"` per column, or `table.phone: "grid"` for wide operational grids).
- Adopt `density: compact` (`#1095`) on dense operational grids when available.

```json
{
  "type": "screen",
  "id": "packed-table",
  "title": "Invoices",
  "width": "wide",
  "blocks": [
    {
      "type": "table",
      "id": "invoices-grid",
      "title": "Invoices",
      "filter": true,
      "export": ["csv"],
      "phone": "grid",
      "empty": "No invoices found.",
      "columns": [
        { "id": "code", "label": "Invoice", "kind": "text", "pin": "start", "phone": "meta" },
        { "id": "client", "label": "Client", "kind": "text", "phone": "title" },
        { "id": "status", "label": "Status", "kind": "tone", "facet": true },
        { "id": "due", "label": "Due", "kind": "date" },
        { "id": "total", "label": "Total", "kind": "money", "currency": "USD", "total": "sum", "phone": "value" },
        { "id": "region", "label": "Region", "kind": "text", "hide": true, "facet": true },
        { "id": "owner", "label": "Owner", "kind": "text", "hide": true },
        { "id": "po", "label": "PO ref", "kind": "text", "hide": true },
        { "id": "margin", "label": "Margin %", "kind": "number", "digits": 1, "hide": true },
        { "id": "updated", "label": "Updated", "kind": "date", "hide": true }
      ],
      "rows": [
        {
          "id": "inv-901",
          "cells": {
            "code": "INV-901",
            "client": "Northwind Steel",
            "status": { "text": "Sent", "tone": "info" },
            "due": "2026-12-22",
            "total": 14800,
            "region": "Central",
            "owner": "Ann",
            "po": "PO-418",
            "margin": 24.5,
            "updated": "2026-12-13"
          }
        }
      ]
    }
  ]
}
```

---

## 5. Packing rich per-row details (no card box soup)

When each list item carries 6–10 attributes, wrapping every item in a multi-row bordered `card` creates visual noise and cuts scan density in half.

- Render the index as a crisp hairlined `list` of `row`s carrying only scannable summary fields (`key`, `title`, `subtitle`, at most 2 `meta` lines, `value`, `badge`).
- Attach a lightweight preview in `row.peek` (or `HoverCard` once `#1148` lands) for quick hover / long-press inspection without leaving the list.
- Wire `row.tap` (`sheet: "<inspector-id>"` or `action: "inspect-row"`) to open a trailing `modal` (`variant: "side"`, `phone: "sheet"`) containing the full detail fields, activity, and secondary actions.

```json
{
  "type": "screen",
  "id": "packed-rows",
  "title": "Deployments",
  "blocks": [
    {
      "type": "section",
      "id": "deploys-sec",
      "header": "Recent releases",
      "blocks": [
        {
          "type": "list",
          "id": "deploys-list",
          "empty": "No releases yet.",
          "rows": [
            {
              "type": "row",
              "id": "rel-340",
              "key": "v3.4.0",
              "title": "Production web & API",
              "subtitle": "staging -> prod · 4m 12s",
              "meta": ["SHA 84354c7 · by Ann"],
              "value": "10:18",
              "badge": { "text": "Healthy", "tone": "ok" },
              "tap": { "sheet": "release-inspector", "values": { "id": "rel-340" } },
              "peek": [
                { "type": "text", "id": "rel-340-peek", "markdown": "**v3.4.0** · 18 commits · 0 rollbacks · p99 42 ms" }
              ],
              "menu": [
                { "label": "View logs", "action": "view-logs" },
                { "label": "Compare diff", "action": "compare-diff" },
                {
                  "label": "Rollback",
                  "action": "rollback-release",
                  "tone": "bad",
                  "confirm": {
                    "title": "Rollback v3.4.0?",
                    "message": "Traffic will return to v3.3.9 immediately.",
                    "ok": "Rollback",
                    "destructive": true
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

---

## Start from verified skeletons (`blocks scaffold`)

Instead of assembling dense screens from scratch, generate a 0-finding, guard-verified starter `Screen` JSON with `blocks scaffold` (CLI) or `scaffold_screen` (`blocks mcp`):

```sh
blocks scaffold --list
blocks scaffold dense-table-crud --title "Customer orders" --out fixtures/screens/orders.json
```

| Archetype | Starter layout |
|---|---|
| `ops-dashboard` | KPI `stat` tiles with sparklines & `pick` filter + hairlined `list` with overflow actions & `peek` + status `screen.footer` |
| `dense-table-crud` | Top-bar primary/secondary/overflow actions + compact inline filters + folded advanced filters + pinned multi-column `table` (10 columns, 5 hidden in `columns` picker, totals, export) + modal trigger |
| `master-detail` | Filterable hairlined `section` (`side: "start"`, `drawer`) + detail view `choice` tabs + primary & folded secondary metadata lists |
| `settings-form` | Width-constrained `config` with grouped collapsible `FieldGroup`s + unified input/secret/slider fields + sticky save/discard `screen.footer` |
| `approval-detail` | Status header + primary & folded metadata lists + activity `timeline` + approve/reject CTA pair with destructive `confirm` in `screen.footer` |
| `agent-chat` | `message` stream + inline `tool` trace blocks + quick follow-up `choice` options + `composer` with model chips and `+` menu |
