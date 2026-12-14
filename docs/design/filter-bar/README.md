## Summary

Decision: every existing table whose columns declare a facet automatically upgrades on a blocks version bump to a structured Filter Bar directly under the table header, showing segmented filter chips (field, operator, value, remove), an Add filter button, and a Clear all control whenever one or more filters are active. Clicking a chip's operator flips or switches the operator; clicking its value or Add filter opens a two-step facet picker (field list, then operator and values) as a floating popover on wide screens and a bottom sheet over a scrim on phones, with a horizontally scrollable chip rail and always-visible Add filter and Clear all controls at 390 px. A single additive standalone filter block brings the exact same structured bar to lists, dashboard sections, and agent chat cards with server-driven actions or client expressions across all four renderers.
Screens: an invoices table automatically upgraded from column facets with active pick, number, and Buddhist-Era date chips; the same table with the facet picker open as a popover at 1440 px and a bottom sheet at 390 px; and an operations screen pairing a standalone server-driven filter bar above an incidents list with a compact filter bar embedded inside an agent triage message. Each is drawn in Clean light with Liquid Glass at 1440 and 390.
Open questions: (1) Use one standalone filter block above lists, dashboard sections, and chat messages (recommended — avoids duplicating props across list and section) alongside the automatic upgrade and optional server filters on table, or also add a shorthand filters property directly on list? (2) When a table has zero active filters, keep Add filter inline in the top table header bar so unfiltered tables gain zero extra vertical height (recommended), or always show a dedicated empty filter row beneath the header?

## Images

| Image | What it shows | Decision |
|---|---|---|
| `table-filters-light-1440.png` | Existing `Invoices` table whose `Department`, `Status`, `Due`, and `Amount` columns declare `facet: true`, automatically upgraded with zero consumer changes (q6302). The old per-column dropdown buttons are replaced by a single compact Filter Bar row beneath the table header showing three multi-type chips (`Status is overdue, disputed ×`, `Amount > ฿20,000 ×`, `Due between 1 Oct – 30 Nov 2569 ×`), `+ Add filter`, and right-aligned `Clear all`, while the live count (`3 of 6 rows`) and totals (`121,400.00`) track only the filtered rows | Auto-upgrade of `Column.facet: true`, multi-type operators (`is`, `>`, `between`), segmented pill anatomy |
| `table-filters-light-390.png` | The same upgraded table on a 390 px phone: sticky table header, search box, sort selector, a horizontally scrollable 44 px active-chip rail with the next chip peeking cleanly at the trailing edge, and an always-visible `+ Add filter` / `Clear all` action row directly below so users never scroll horizontally to add or clear filters | Phone responsive rail, ≥ 44 px tap targets, zero horizontal page overflow |
| `filter-picker-light-1440.png` | The facet picker open on the `Invoices` table at 1440 px: the `Status` chip is ringed in `--l` and anchors a 312 px floating popover directly beneath it (`‹ Fields` back step, `Status` title, `×` close, `Operator` segmented toggle `is` / `is not`, checkable options with tone dots and live matching row counts, and a `Remove` / `Apply` footer) | Two-step popover (`Field → Operator → Value`), anchored editing state, operator switching |
| `filter-picker-light-390.png` | The exact same facet picker at 390 px: opens as a bottom sheet over `--scrim` with a centred grabber pill, full-width 44 px tap targets on `‹ Fields`, `×`, operator pills, every option row, `Remove`, and `Apply` | Phone bottom sheet pattern, ≥ 44 px touch targets |
| `list-and-chat-light-1440.png` | Opt-in standalone `filter` block in both priority surfaces at 1440 px: (1) a single-row server-driven filter bar above the `Open Incidents` list (`Search incidents…`, `Severity is P1, P2 ×`, `Service is not sandbox ×`, `Owner contains mira ×`, `+ Add filter`, `4 of 27`, `Clear all`); (2) a compact inline `filter` bar inside Scout's agent `Message` above a two-row pending purchase-order list (`Status is pending ×`, `Total > ฿50,000 ×`, `+ Add filter`, `2 of 38`, `Clear all`) | Standalone `filter` kind above `List`, server-driven filter actions, chat/agent surface parity |
| `list-and-chat-light-390.png` | The same operations and agent triage screen at 390 px: full-width search input, horizontally scrollable 44 px chip rail, always-visible `+ Add filter` / count / `Clear all` row, non-truncated incident rows, and the compact agent message filter bar below | Responsive standalone and chat-embedded filter bars at 390 px |

## Reuse

- **Existing `Table` & `Column.facet`:** `crates/blocks/src/kind/core/table.rs` already defines `Column.facet: Option<bool>`, `ColumnKind`, `PickOption`, `Era`, `Table.filter`, `Table::facets`, `Table::faceted`, and `Table::sorted`. Existing schemas need zero changes to upgrade automatically.
- **Existing `PickOption` & formatting:** `FilterField.options` reuses `PickOption { value, label }`; number, money (`THB` → `฿`, en-US grouping), and date (`18 Oct 2026` / BE `18 Oct 2569`) formatting reuse `Column::number`, `Column::unit`, and `table::date` so all four renderers format chips identically.
- **Existing `List`, `Row`, `Section`, `Message`:** the standalone `filter` block composes cleanly above any `List`, inside any `Section`, or inside a `Message`'s `blocks` with zero changes to `List` or `Row`.
- **Existing overlays & menus:** the 1440 px popover follows `web/src/css/base/menu.css` (`.mnu` top-layer popover positioning + `web/src/menu.ts` keyboard navigation), and the 390 px bottom sheet follows `web/src/css/shell/sheet.css` (`.b-sheet__card` over `--scrim`).
- **Existing tokens only:** `--bg`, `--card`, `--edge`, `--line`, `--scrim`, `--fg`, `--mute`, `--l`, `--g`, `--a`, `--r`, `--glass-tint`, `--glass-rim`, `--glass-shine`, `--glass-lift`, `--glass-blur`, `--s1`–`--s4`, `--ctl`, `--hit`, `--fs`, `--fs-meta`, `--fs-input`, `--radius`, `--r-pill`, `--ring`, `--enter`, `--motion`, `--ease`. Zero new colour tokens or raw sizes.

## Rules impl follows

### 1. Wire schema (strictly additive v3, `SCHEMA_VERSION = 3`)

- **Shared filter types (`crates/blocks/src/kind/parts.rs` or `kind/core/filter.rs`):**
  - `FilterKind`: `Pick`, `Text`, `Number`, `Date`, `Bool`.
  - `FilterOp`: `Is` (`"is"`), `IsNot` (`"is_not"`, label `"is not"`), `Contains` (`"contains"`), `Gt` (`"gt"`, label `">"`), `Lt` (`"lt"`, label `"<"`), `Between` (`"between"`).
  - `FilterField`: `{ id: String, label: String, kind: FilterKind, options?: Vec<PickOption>, ops?: Vec<FilterOp>, unit?: String, currency?: String, era?: Era, placeholder?: String }`.
  - `FilterClause`: `{ field: String, op: FilterOp, values: Vec<String> }`.
    - `is` / `is_not`: 1+ values (`values.len() >= 1`).
    - `contains` / `gt` / `lt`: exactly 1 non-empty value.
    - `between`: exactly 2 values `[min, max]` (formatted as `"<min> – <max>"`).
- **Automatic default on `Table` (`crates/blocks/src/kind/core/table.rs`):**
  - Any `Table` with one or more columns having `Column.facet == Some(true)` automatically derives its `FilterField` list from those columns in column order and renders the structured Filter Bar instead of the old per-column dropdown buttons — zero consumer schema changes.
  - Column-to-`FilterKind` mapping: `Tone | Pick → Pick`; `Text → Text` (with distinct cell values from `Table::facets` offered as checkboxes for `is`/`is_not`, defaulting to `is` so existing `Column.facet: true` text columns preserve exact multi-select semantics while gaining `is_not` and `contains`); `Number | Money | Bar → Number`; `Date → Date` (respecting `Column.era`); `Check → Bool` (`yes`/`no`). `Spark` columns are ignored for facets.
  - **Additive opt-in on `Table`:** optional `filters: Option<TableFilters>` where `TableFilters { action?: String, active?: Vec<FilterClause>, fields?: Vec<FilterField>, query?: String }`.
    - When `filters.action` is absent: filtering runs deterministically client-side (`Table::matches`), updating visible rows, row count (`"N of M rows"`), and totals row in real time, and persisting local filter clauses per block id alongside sort and hidden columns.
    - When `filters.action` is set: adding, editing, toggling an operator, removing a chip, clearing all, or debounced search (`250 ms`, immediate on Enter/Clear) emits `Action { block: table.id, action, values: { query, filters } }` where `filters` is the array of `FilterClause` objects.
  - **Export compatibility:** `Table`'s `export` action payload keeps existing `q` and legacy `facets` (populated for active `is` clauses) and additively includes `filters: FilterClause[]`.
  - **Bulk select interaction:** while 1+ rows are ticked, the bulk bar replaces `.tbh` as today and the filter bar row hides until selection clears (consistent with existing `Table` behaviour).
- **Standalone `filter` core kind (`crates/blocks/src/kind/core/filter.rs`, `type: "filter"`):**
  - `Filter { id?: String, name?: String, fields: Vec<FilterField>, active?: Vec<FilterClause>, search?: bool, query?: String, placeholder?: String, count?: String, action?: String }`.
  - When `action` is set: emits `Action { block: filter.id, action, values: { query, filters } }` on every clause add/edit/operator-toggle/remove/clear and debounced query edit.
  - When `name` is set: writes `{ query, filters }` (plus per-field values) into client-side screen state so sibling blocks' `Expr` (`show`, `enabled`, `get`) can react without a server round-trip.
  - **Validation (`Built::check`):** faults duplicate `FilterField.id`, a `FilterClause.field` naming no declared field/column, a `FilterClause.op` disallowed for that field's `kind` or `ops`, `between` without exactly 2 values, `contains`/`gt`/`lt` without 1 non-empty value, `is`/`is_not` with empty `values`, or a standalone `Filter` with neither `action` nor `name`.

### 2. Operator defaults & evaluation semantics (shared across Rust, TS, Swift, egui)

| `FilterKind` | Allowed ops | Default op | Value control | Client match rule |
|---|---|---|---|---|
| `Pick` | `is`, `is_not` | `is` | Multi-select checkboxes with row counts (search input when > 6 options) | `is`: cell equals any chosen value; `is_not`: cell equals none |
| `Text` | `is`, `is_not`, `contains` | `is` (on `Column.facet` with discrete options) / `contains` (free text) | Checkboxes for `is`/`is_not` when options/facets exist, else text input; text input for `contains` | Case-insensitive equality (`is`/`is_not`) or substring (`contains`) |
| `Number` | `gt`, `lt`, `between`, `is`, `is_not` | `gt` | Numeric input(s) with unit/currency adornment; `between` shows `Min` – `Max` | Numeric `>`, `<`, inclusive `min <= v <= max`, `==`, `!=` (blank cells excluded) |
| `Date` | `between`, `gt`, `lt`, `is` | `between` | ISO `YYYY-MM-DD` date input(s) (`From` – `To` for `between`), formatted via `table::date` (with `era: be` when set) | Lexicographic ISO date compare (`min <= d <= max`, `>`, `<`, `==`) |
| `Bool` | `is` | `is` | Segmented `Yes` / `No` | Exact boolean match |

- Multiple active clauses combine with logical **AND** (and multiple values inside one `is` / `is_not` clause combine with logical **OR** / **NOR**).
- Adding a second clause for the same `(field, op)` merges into the existing chip; adding a different `op` on the same field appends a separate chip.

### 3. Visual anatomy, layout & sizes

- **Table placement:**
  - When **0 filters are active** on a `Table` with `Column.facet: true`: `+ Add filter` sits inline in `.tbh` beside the search box so unfiltered tables add zero vertical height.
  - When **1+ filters are active**: a dedicated `.fb` strip sits directly under `.tbh` (`border-bottom: 1px solid var(--line)`, `background: var(--card)`), holding the active chips, `+ Add filter`, and right-aligned `Clear all`.
- **Chip pill anatomy (`.fbc`):**
  - Rounded pill (`--r-pill`), `1 px solid var(--edge)`, `background: var(--bg)`, tabular figures.
  - Four segments in order:
    1. Field label (`--mute`, weight 500, non-interactive text paired with the edit trigger).
    2. Operator button (`background: var(--card)`, `1 px solid var(--line)` inline borders, `--mute` weight 500). Clicking opens/cycles the operator directly.
    3. Value button (`--fg` weight 500, truncated at `24 ch` on desktop with `text-overflow: ellipsis` and full text in `title`; multi-select shows up to 2 short labels then `"+N"`). Clicking opens the facet picker directly at Step 2 for that clause.
    4. Remove button (`×`, `1 px solid var(--line)` inline-start border, `--mute`). Clicking removes the chip immediately.
  - Active-editing state: `border-color: var(--l); box-shadow: 0 0 0 1px var(--l)`.
- **Sizes & responsive rules:**
  - **≥ 600 px (1440 px):** single-row wrapping toolbar (`flex-wrap: wrap`, `gap: var(--s2)`), chips & `+ Add filter` & search input `32 px` tall (`calc(var(--ctl) + var(--s1))`), `Clear all` trailing via `margin-inline-start: auto`. Picker opens as a `312 px` floating popover anchored beneath the active chip or `+ Add filter` (`background: var(--bg)`, `1 px solid var(--edge)`, `box-shadow: var(--glass-lift)`, `--radius` corners).
  - **< 600 px (390 px):** stacked layout with `min-width: 0; max-width: 100%` (zero horizontal page overflow): optional full-width `44 px` search input, then a horizontally scrollable single-row active-chip rail (`overflow-x: auto; flex-wrap: nowrap`, hidden touch scrollbar), then an always-visible action row (`+ Add filter` leading, optional count + `Clear all` trailing). Every button (`op`, `value`, `×`, `+ Add filter`, `Clear all`, sheet buttons, option rows) is **≥ 44 × 44 px** (`var(--hit)`). Picker opens as a bottom sheet anchored to the viewport bottom over `--scrim` with a centred grabber pill (`36 × 4 px`, `--edge`).
  - **Table mobile sort fix:** in `web/src/css/kind/table.css`, inside `@container (width < 600px)`, set `.tbs { height: var(--hit); }` so the existing table phone sort `<select>` meets the 44 px tap-target check on default theme as well as Clean.

### 4. Keyboard, accessibility & motion

- **Accessible roles & names:** filter bar is `role="region" aria-label="Filters"`; each chip is `role="group" aria-label="Filter: <Field> <op> <value>"`; operator button is named `"Change operator for <Field>, currently <op>"`; value button is named `"Edit <Field> filter value <value>"`; remove button is named `"Remove <Field> filter"`; picker is `role="dialog" aria-label="Add filter"` or `"Edit <Field> filter"`.
- **Keyboard:** Tab moves through search → chip operator → chip value → chip remove → `+ Add filter` → `Clear all`. Pressing `Enter` or `Space` on `+ Add filter` opens Step 1 (field list) with arrow-key navigation and type-to-filter; `Enter` advances to Step 2 (operator + value); `Escape` closes the picker and returns focus to the triggering chip or `+ Add filter`; removing a chip moves focus to the next chip, previous chip, or `+ Add filter`.
- **Motion:** popover and sheet open/close animate `transform` and `opacity` only (`scale(0.96) translateY(-4px) → none` for popover; `translateY(100%) → 0` for phone sheet) over `calc(var(--enter) * var(--motion, 1))` on `var(--ease)`. Under `prefers-reduced-motion: reduce` / SwiftUI `accessibilityReduceMotion`, open/close dissolves via `opacity` only with zero translation or scale.

### 5. All 4 renderers & parity fixtures

- **Web (DOM + React):** shared pure core evaluator in `web/src/core/kind/filter.ts` (matching Rust `FilterClause` evaluation identically), rendered in `web/src/render/kind/table.ts` (auto-upgraded) and `web/src/render/kind/filter.ts` (standalone), mirrored in `web/react/src/kinds/`.
- **Static `site` HTML (`crates/blocks/src/site`):** renders active filter chips as plain read-only pills (with remove/clear GET/POST form links when `action` is set), filters table rows in `Table::matches` using `Table.filters.active`, and omits the interactive popover when JS is off.
- **SwiftUI (`BlocksUI`):** auto-upgrades `Table` with `Column.facet == true` and adds `FilterView` for standalone `filter` blocks; desktop/iPad uses wrapping `FlowLayout` + `.popover`, iPhone (< 600 pt) uses `ScrollView(.horizontal)` chip rail + always-visible `+ Add filter` / `Clear all` row + `.sheet` with `.presentationDetents([.medium, .large])` and `.presentationDragIndicator(.visible)`.
- **Desktop egui (`blocks-desktop`):** renders wrapping chip strip in `Table` and `Filter` blocks, floating anchored popup for the two-step picker, Escape/click-outside dismissal, AccessKit roles/names on every segment, and every label/value/operator routed through `bidi` and `words`.
- **Fixtures (390 px and 1440 px, all 4 renderers):**
  - `fixtures/blocks/table-facet-bar.json`: auto-upgraded `Column.facet: true` table (0 active filters, multi-type active filters, no-match empty state with `Clear all`, long facet value truncation, many chips wrapping/scrolling).
  - `fixtures/blocks/filter.json`: standalone `filter` block above `List` (server-driven action, client `Expr` state, empty/no-active state, long text, many clauses).
  - Cross-language evaluation test cases pinning `is`, `is_not`, `contains`, `gt`, `lt`, `between` across `pick`, `text`, `number`, `date` (CE and BE), and `bool` in Rust, TS, and Swift.

## Stand-ins

No `⚠ STAND-IN` placeholder cards appear in the images — every screen shows the real target Clean layout over real Blocks DOM (`Table`, `Stat`, `Section`, `List`, `Row`, `Message`). Because the structured Filter Bar, segmented chip pills, and two-step facet picker popover/sheet are what this issue builds, they are previewed onto the rendered screens via `proposal.css` and `preview.js` during mockup rendering:

- **Structured Filter Bar chip strip & auto-upgrade on `Table` (`table-filters`, `filter-picker`):** built by this issue ([blocks#1094](https://github.com/jirathip-dev/blocks/issues/1094)).
- **Two-step facet picker popover / bottom sheet (`filter-picker`):** built by this issue ([blocks#1094](https://github.com/jirathip-dev/blocks/issues/1094)).
- **Standalone `filter` block above `List` and inside `Message` (`list-and-chat`):** built by this issue ([blocks#1094](https://github.com/jirathip-dev/blocks/issues/1094)).

No other missing pieces exist; no new issues were needed.

## blocks check

1. **Current repo schema validation (`web/src/core/check.ts`, generated from this branch's Rust types):** all three screens (`table-filters.json`, `filter-picker.json`, `list-and-chat.json`) returned `[]` (0 faults).
2. **Shot harness render & CSS probes (`web/shot/cli.ts --plan` across all 6 renders with `clean.css`, `proposal.css`, and `preview.js`):**
   - `0` `css/raw-colour` and `0` `css/private-selector` findings on `proposal.css`.
   - `0` `render/tap-target` findings at 390 px, `0` `render/overflow`, `0` `render/contrast`, `0` `render/clipped-text`, `0` `render/truncated`, `0` `render/overlap`, `0` `render/no-name`, `0` `render/no-size`.
3. **Host `blocks check --all --render` note:** `cargo build -p blocks-cli` is blocked by the design lane hook, and the pre-installed host binary (`blocks` in PATH) predates `Row.key` (#844) and `Section.columns`, so it emitted 7 stale `Extra` field errors on those existing fields plus 2 `render/tap-target` findings (`the select is 127 by 32 px`) on Blocks' own existing `.tbs` phone sort `<select>` under the default theme (`web/src/css/kind/table.css`). Zero errors came from the Filter Bar preview (`proposal.css` / `preview.js`), and the `.tbs` 44 px fix on `< 600 px` is captured in `## Rules impl follows` above so `blocks check --render` passes cleanly during impl.

## Files

- **Screens:** `screens/table-filters.json`, `screens/filter-picker.json`, `screens/list-and-chat.json` (valid core Blocks screen JSON).
- **Look & preview:** `clean.css` generated from `site/looks.json` (`clean` key with `surface: "glass"`) via `web/src/core/look.ts`'s `css()`; token-only `proposal.css` and `preview.js` run through `render.sh`.
- **Renders:** 6 PNGs drawn via `web/shot/cli.ts --plan` (Playwright WebKit on `web/dist`), light scheme, at 1440 × 900 and 390 × 844: `table-filters-light-1440.png`, `table-filters-light-390.png`, `filter-picker-light-1440.png`, `filter-picker-light-390.png`, `list-and-chat-light-1440.png`, `list-and-chat-light-390.png`. No clip (per `.drover/design.md`, motion is specified in text above).

## Renders

`1094-filter-bar/` at 7fc5e93
