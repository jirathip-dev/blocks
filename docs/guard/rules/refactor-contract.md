---
description: 2-step Zero-Loss Refactor Contract Gate (`blocks inventory` → redesign → `blocks check --contract`), waivers, and MCP tools
---

# Zero-Loss Refactor Contract Gate

When refactoring dense legacy screens (React/HTML pages or existing Blocks fixtures) to adopt Blocks or apply anti-slop restraint, **reorganize freely, drop nothing silently**. The Refactor Contract Gate extracts every action, input/filter field, displayed datum, and reachable view *before* the refactor and mechanically proves 100% parity *after* the refactor.

---

## Two-Step Refactor Workflow

### Step 1: Capture the `before` inventory

Extract a deterministic, sorted JSON manifest (`actions`, `fields`, `data`, `views`) from the existing screen before touching layout or copy:

```sh
# From existing Blocks Screen JSON file(s) or a directory:
blocks inventory fixtures/screens/orders.json --out .blocks/before-orders.inventory.json

# From a live legacy React/HTML page URL or built HTML file (Playwright WebKit):
blocks inventory http://127.0.0.1:4173/orders --out .blocks/before-orders.inventory.json
blocks inventory dist/orders.html --out .blocks/before-orders.inventory.json
```

The extractor walks all Blocks AST containers (`screen`, `modal`, `sheet`, `section`, `table`, `form`, `config`, `row`, `card`, `stat`, `gauge`, `nav`, `choice`, `chips`, `composer`, `import`, `toolbar`, `filter-bar`, `description-list`, `tabs`, `hover-card`, `popover`) and, for live HTML/URL sources, crawls visible controls, inputs/selects/facets, table headers/totals, KPI metrics, key-value pairs, and 1-click reachable tabs, collapsible `<details>`, menus, and dialogs/drawers.

### Step 2: Redesign with progressive disclosure, then verify parity

Reorganize dense controls into clean Blocks progressive-disclosure containers rather than deleting them:

- Move secondary row or page actions into `Toolbar` overflow (`...`) menus or split `Button` menus (`act.menu`).
- Consolidate loose filter dropdowns into `FilterBar` facets or `Section.fold` / `Tabs`.
- Group dense metadata pairs into `DescriptionList`, `HoverCard`, or `Modal`/`Sheet` detail panels.
- Keep `confirm` on every destructive action.

Then run the contract gate:

```sh
blocks check --contract .blocks/before-orders.inventory.json fixtures/screens/orders.json
# Machine-readable JSON or SARIF output:
blocks check --contract .blocks/before-orders.inventory.json fixtures/screens/orders.json --json
blocks check --contract .blocks/before-orders.inventory.json fixtures/screens/orders.json --format sarif
```

- Preserved items in the same container count toward `preserved`.
- Items moved cleanly into a progressive-disclosure container **PASS** and are reported under `relocated` with their `from` and `to` containers.
- Missing capabilities or stripped confirmations fail with exit code `1`.

---

## Hard Error Rules

- **`contract/missing-action`**: an interactive action (button, menu entry, or link) from the `before` inventory is missing in the refactored screen. Restore it directly or relocate it into a `Toolbar` overflow menu, split `Button` menu, `Tabs`, or `Modal`/`Sheet`.
- **`contract/missing-field`**: an input, filter, or facet field from the `before` inventory is missing in the refactored screen. Restore it in a `form`, `config`, `FilterBar` facet, `Section.fold`, or `Modal`/`Sheet`.
- **`contract/missing-data`**: a table column, KPI/stat metric, description-list/row field key, or summary total from the `before` inventory is missing in the refactored screen. Restore it in a `table`, `stat`, `DescriptionList`, `HoverCard`, or `Section.fold`.
- **`contract/lost-confirm`**: a destructive or confirmed action from the `before` inventory lost its `confirm` confirmation gate after refactoring. Restore `confirm` on the action.

---

## Explicit Waivers (`--waivers <file>`)

If an action, field, or datum is **intentionally** retired during a refactor, record an explicit waiver in `<repo>/.blocks/contract-waivers.json` (or pass `--waivers <file>`):

```json
{
  "waivers": [
    {
      "rule": "contract/missing-action",
      "target": "export_legacy_xml",
      "reason": "Legacy XML export retired in favor of CSV export per owner decision #4795"
    }
  ]
}
```

Rules enforced on waivers:

- Every waiver **must** include a non-empty human `reason`. A missing or blank `reason` fails immediately (exit code `2` in CLI, error in MCP).
- Inline waivers in screen JSON attributes (such as `contractWaiver`, `blocksIgnore`) or comment directives (`blocks-ignore`, `contract-waive`) are strictly forbidden and fail with `guard/no-inline-waiver`.

---

## MCP Tools (`blocks mcp`)

Agents connected to `blocks mcp` can run the same deterministic engine directly:

- `inventory_screen`: extract a canonical `Inventory` manifest from one or more Blocks `Screen`/`Modal` JSON payloads.
- `check_contract`: compare refactored Blocks `Screen`/`Modal` JSON against a `before` inventory manifest (with optional `waivers`), returning structured `pass`, `preserved`, `relocated`, `waived`, and `findings` payloads.
