## Summary

Decision: add three additive v3 core kinds — StatusTracker for horizontal status-tick and stage-progress bars, Breadcrumb for inline navigational trails with overflow menu collapse, and Pagination for server- or state-driven page controls with fixed 7-slot windowing and an optional page-size picker. Dense non-tappable tracker bars use container scrub and arrow-key navigation so 30+ segments fit phone width cleanly without tiny buttons, while tappable segments enforce full tap targets; Breadcrumb collapses middle levels into an ellipsis menu on wide screens and a compact back-link bar at phone width; Pagination collapses to a compact "Page N of M" bar at phone width with tabular figures throughout.
Screens: an ops queue page showing all three kinds composed together, a StatusTracker specimen covering full-width history, interactive CI runs, compact inline stages, tone mapping and empty state, and a Breadcrumb plus Pagination states screen covering short, collapsed, phone, start, middle, page-size and end bounds. Each screen is rendered in Clean light and dark at 1440 and 390.
Open questions: (1) Should StatusTracker use the single canonical wire name "tracker" (recommended, matching one-word kinds like steps and gauge) or also accept "status_tracker" as an alias? (2) Is the split interaction model for StatusTracker — scrub and arrow-key readout for dense non-tappable history bars, full hit-target buttons with horizontal scroll for tappable strips — approved? (3) Should Pagination support local state binding via an optional name field alongside server action and tap templates (recommended)?

## Images

| Image | What it shows |
|---|---|
| `ops-overview-light-1440.png`, `ops-overview-dark-1440.png`, `ops-overview-light-390.png`, `ops-overview-dark-390.png` | Full `/desk`-style CI & Fleet Issues screen composing all three kinds: inline `Breadcrumb` above the page content (`Workspace › Blocks › CI & Gates › #1138`), full-width 30-day `StatusTracker` uptime bar (`99.94% uptime`, mixed `ok`/`warn`/`bad`/`working` segments, `30 days ago — Today` footer), an issue list carrying inline compact stage-progress `StatusTracker` strips, and a bottom `Pagination` bar (`81–100 of 384`, `Page 5 of 20`, `Per page: 20`). |
| `tracker-variants-light-1440.png`, `tracker-variants-dark-1440.png`, `tracker-variants-light-390.png`, `tracker-variants-dark-390.png` | `StatusTracker` modes and stress states: (1) full-width 30-day non-tappable scrub uptime bar with header summary and footer range, (2) interactive 8-run CI gate strip with tappable segments and current-run highlight, (3) `compact: true` frameless inline stage strip and full `Tone` semantic colour map, and (4) empty-history fallback (`No status history recorded yet`). |
| `nav-pager-states-light-1440.png`, `nav-pager-states-dark-1440.png`, `nav-pager-states-light-390.png`, `nav-pager-states-dark-390.png` | `Breadcrumb` and `Pagination` state matrix: short 3-level trail, deep 6-level trail collapsing middle levels into a `…` popover menu, compact phone back-link bar (`< 600 px`), plus `Pagination` at start bound (Prev disabled, `1 2 3 4 5 … 20`), middle window (`1 … 4 5 6 … 20`) with page-size picker, and end bound (Next disabled, `1 … 16 17 18 19 20` and compact phone `"Page 20 of 20"` layout). |

## Reuse

- **Existing types (`crates/blocks/src/kind/parts.rs`):** reuses `Tone` (including `#1150` named extra tone roles via `--tc`), `Shown`, `Tap`, `Fields`, and `Fallback`. No new tone enum or tap type.
- **Built-in line icons (`web/src/gen/schemes.ts`):** `BreadcrumbItem.icon` reuses the existing line-icon set (`home`, `folder`, `grid`, `chevron-left`, etc.) or plain glyph fallback, identical to `Act.icon`.
- **Shell breadcrumb lineage (`web/src/css/shell/trail.css`, `web/src/shell/mount.ts`):** declarative `Breadcrumb` extracts and generalizes the existing `.b-trail` markup (`<nav>`, `<ol>`, `›` separator, `aria-current="page"`, `…` overflow menu, and `< 600 px` back-link bar) into a core block kind distinct from display-only `screen.trail` strings.
- **Popovers & tooltips (`web/src/css/base/menu.css`, `control.css`):** `Breadcrumb`'s `…` overflow menu reuses `.mnu` (`popover="auto"` + CSS anchor positioning); `StatusTracker`'s hover/focus segment tooltip reuses `.b-hint` styling (`--fg` background, `--bg` text, `--fs-meta`).
- **Surface, spacing, typography & motion tokens:** strictly existing tokens (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--link`, `--g`, `--a`, `--r`, `--p`, `--c`, `--fk-l`, `--fk-g`, `--fk-a`, `--fk-p`, `--fk-c`, `--tc`, `--fs`, `--fs-meta`, `--ctl`, `--hit`, `--s1`–`--s4`, `--ring`, `--radius`, `--r-row`, `--r-pill`, `--enter`, `--motion`, `--ease`). Zero raw colours or sizes.

## Rules impl follows

### Additive v3 schema (`SCHEMA_VERSION = 3`, `crates/blocks/src/kind/core/`)

Register all three kinds in `crates/blocks/src/kind/core/mod.rs` (`tracker.rs`, `breadcrumb.rs`, `pagination.rs`) with `just gen` updating JSON Schema, TS (`web/src/gen/`), Swift (`swift/Sources/Blocks/`), samples, `site` kind pages, and `skill/blocks/`.

1. **`StatusTracker` (`type: "tracker"`):**
   - Fields: `id: Option<String>`, `title: Option<String>`, `summary: Option<Shown>`, `tone: Option<Tone>`, `items: Vec<TrackerItem>`, `from: Option<String>`, `to: Option<String>`, `compact: Option<bool>`, `empty: Option<String>`, `fallback: Option<Fallback>`.
   - `TrackerItem`: `label: String`, `tone: Option<Tone>`, `meta: Option<String>`, `current: Option<bool>`, `tap: Option<Tap>`.
   - `Fit::UNFIT`: reject any `TrackerItem` with an empty/whitespace-only `label`.
2. **`Breadcrumb` (`type: "breadcrumb"`):**
   - Fields: `id: Option<String>`, `items: Vec<BreadcrumbItem>`, `label: Option<String>`, `max_visible: Option<u8>`, `fallback: Option<Fallback>`.
   - `BreadcrumbItem`: `label: String`, `icon: Option<String>`, `tap: Option<Tap>`.
   - `Fit::UNFIT`: reject any `BreadcrumbItem` with an empty/whitespace-only `label`, or `max_visible < 2`.
3. **`Pagination` (`type: "pagination"`):**
   - Fields: `id: Option<String>`, `page: u32`, `pages: Option<u32>`, `total: Option<u64>`, `per_page: Option<u32>`, `sizes: Option<Vec<u32>>`, `action: Option<String>`, `values: Option<Fields>`, `name: Option<String>`, `tap: Option<Tap>`, `label: Option<String>`, `fallback: Option<Fallback>`.
   - `Fit::UNFIT`: reject `page == 0`, `pages == Some(0)`, `per_page == Some(0)`, empty `sizes` or zero entry in `sizes`, missing both `pages` and `total`, or missing all of `action`, `name`, and `tap`.

### `StatusTracker` layout, accessibility & states

- **Container:** standalone (`compact != Some(true)`) wears `.as-surface` with `padding: var(--s2) var(--s3)` (collapses frame automatically when nested inside `.card` per `surface.css`). `compact: true` renders bare inline with zero outer card chrome or padding.
- **Header & footer:** header (omitted if neither `title` nor `summary`) lays `title` (`--fs`, medium `--fg`, optional leading `--s2` tone dot) opposite `summary` (`--fs-meta`, `tabular-nums`, tone text colour `--fk-*` / `--r` / `--mute`). Footer (omitted if neither `from` nor `to`) lays `from` and `to` in `--fs-meta` `--mute` (`tabular-nums`) under the strip.
- **Segment strip & tones:** equal-width flex row (`gap: 2px` when `items.len() > 12`, `var(--s1)` when `<= 12`). Segment height `24 px` standalone (`16 px` when `compact: true`), `min-width: 4 px`, `border-radius: max(2px, calc(var(--radius) / 2))`. Tone fill matches `Card`/`Row`: `ok`/`working` → `--g`, `done` → `--l`, `warn`/`needs` → `--a`, `bad`/`fail` → `--r`, `info` → `--c`, `accent` → `--p`, extra tones → `--tc`, `mute`/`idle`/none → hollow (`transparent` with `1px solid var(--edge)` border) so empty/unrun slots remain distinguishable without colour.
- **Current highlight:** `current: true` adds `outline: var(--ring) solid var(--fg); outline-offset: 1px` and `aria-current="step"`.
- **Two interaction modes (zero tiny-button violations):**
  - **Non-tappable bars (no item has `tap`):** the strip is a single focusable `role="group"` (accessible name from `title` or `"Status tracker"`) with roving keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`) and pointer hover / touch scrub that moves an anchored `.b-hint` tooltip (`label` + `meta`, clamped inside viewport horizontally) and updates a polite readout/caption. Dense 30–60 segment bars always fit 100 % width at both 1440 px and 390 px with zero horizontal overflow and zero `< 44 px` buttons.
  - **Tappable strips (any item has `tap`):** tappable segments render as `<button>`/`<a>` with minimum hit area `var(--ctl) × var(--ctl)` (30 px wide / 44 px phone) while centering the visual pill inside the hit box; if `items.len() * min-width` exceeds the container, the strip scrolls horizontally with `scroll-snap-type: x proximity` and zero page overflow.
- **Empty state:** `items.is_empty()` renders `.empty` with `empty` text (default `"No status history"`), or renders nothing when `compact: true`.

### `Breadcrumb` layout, collapse & states

- **Semantics:** `<nav class="b-crumb" aria-label="<label || 'Breadcrumb'>"><ol>...</ol></nav>`. Separators (`›`) are `aria-hidden="true"` in `--mute`. Final item renders as `<span aria-current="page">` in `--fg` (`font-weight: 600`, non-interactive). Tappable ancestors render as `<a>` (when `tap.url`) or `<button type="button">` in `--link` with underline on hover/focus-visible and `var(--ring) solid var(--l)` focus outline; non-tappable ancestors render as plain `--mute` text. Optional `icon` renders `14 × 14 px` before the label (`aria-hidden="true"`).
- **Overflow `…` collapse (`≥ 600 px`):** triggers whenever `items.len() > max_visible.unwrap_or(4)` OR a `ResizeObserver` detects inline overflow. Keeps `items[0]`, inserts a `…` button (`aria-haspopup="menu"`, `aria-expanded`, `aria-label="<N> more levels"`, min `var(--ctl)` wide/tall) opening a `.mnu` popover menu (`role="menu"`) containing each collapsed middle item (`role="menuitem"`, `min-height: var(--hit)`), followed by the last 2 items (parent + current) if they fit, else the last item (current). Escape or outside click closes the menu and restores focus to `…`. Individual labels truncate cleanly with `max-width: 24ch; text-overflow: ellipsis` and expose full text on hover/focus.
- **Compact phone fallback (`< 600 px`, e.g. 390 px):** renders a single non-wrapping row (`min-height: 44 px`): leading `‹ <parent>` button (triggers nearest preceding tappable ancestor, `min-height: 44 px; min-width: 44 px`), optional `…` ancestor menu button (`44 × 44 px`, shown when `items.len() >= 3` so root and intermediate ancestors remain reachable), and the current item (`aria-current="page"`, bold `--fg`, flex-truncated with ellipsis). Zero horizontal overflow; 1-item trail draws current label only with no back button.

### `Pagination` layout, windowing & states

- **Deterministic 7-slot windowing (shared pure helper across Rust, TS, Swift):**
  - `total_pages = pages.unwrap_or_else(|| total.div_ceil(per_page.unwrap_or(20))).max(1)`, `cur = page.clamp(1, total_pages)`.
  - If `total_pages <= 7`: render `1..=total_pages` (no ellipses).
  - If `total_pages > 7`: always render exactly 7 page/ellipsis slots so control width never jitters while paging:
    - `cur <= 4`: `1, 2, 3, 4, 5, …, N`
    - `cur >= N - 3`: `1, …, N-4, N-3, N-2, N-1, N`
    - otherwise: `1, …, cur-1, cur, cur+1, …, N`
- **Semantics & events:** `<nav class="b-pager" aria-label="<label || 'Pagination'>">` with `font-variant-numeric: tabular-nums`. Active page carries `aria-current="page"` and uses the look's `current` axis (`fill` → `--l` fill with `--bg` text, `bar` → `--l` bottom indicator). Prev (`aria-label="Previous page"`) is `disabled` when `cur == 1`; Next (`aria-label="Next page"`) is `disabled` when `cur == total_pages`. Ellipses are non-interactive `aria-hidden="true"` spans.
  - Server-driven (`action`): posts `{ action, block: id, values: { ...values, page, ...(per_page ? { per_page } : {}) } }`. Changing page size from `sizes` resets `page` to `1` and sends the new `per_page`.
  - Local state (`name`): writes selected `page` (and `per_page` when `sizes` present) to state.
  - Template (`tap`): substitutes `{page}` and `{per_page}` in `tap.url` / `tap.open` / `tap.values`.
- **Responsive layout:**
  - **Wide (`≥ 600 px`):** single row `justify-content: space-between; align-items: center; gap: var(--s3)`: left range readout (`"81–100 of 384"` when `total` + `per_page` known, else `"Page 5 of 20"`), centre Prev + 7-slot page buttons (`min-width: var(--ctl); height: var(--ctl)`) + Next, right optional `"Per page"` `<select>` (when `sizes` set).
  - **Phone (`< 600 px`, e.g. 390 px):** collapses page numbers into a compact single-row bar `[ ‹ Prev ]` (`≥ 44 × 44 px`) — **`Page 5 of 20`** (`tabular-nums`) — `[ Next › ]` (`≥ 44 × 44 px`), with an optional second row below holding `"81–100 of 384"` on the left and the `44 px`-tall `Per page` `<select>` on the right.

### Motion & reduced motion

- Hover/active highlight transitions and popover open/close animate `opacity` and `transform` only over `calc(var(--enter) * var(--motion, 1))` with `var(--ease)`.
- Under `prefers-reduced-motion: reduce` (and SwiftUI `accessibilityReduceMotion`), tooltips, overflow menus, and current-segment transitions dissolve or swap immediately with zero translation or scale.

### 4-renderer parity, fixtures & `For apps`

- **Web (`web/src` DOM + React):** full interactive `tracker.ts`, `breadcrumb.ts`, `pagination.ts` + CSS under `web/src/css/kind/` using tokens only; React wrapper forwards all events identically.
- **Static `site` HTML (`crates/blocks/src/site`):** zero-JS semantic HTML — `StatusTracker` renders segments with `title` + `<figcaption>`/`aria-label` summary; `Breadcrumb` renders full `<nav><ol>` (collapsing middle items into native `<details>`/`<summary>…</summary>` dropdown when `items.len() > max_visible`); `Pagination` renders `<a href>` when `tap.url` is set or `<form method="post">` buttons when `action` is set.
- **SwiftUI (`BlocksUI`):** `Kind/Tracker.swift` (`HStack` of rounded bars with `.accessibilityElement` + drag/tap readout, or `ScrollView(.horizontal)` buttons when tappable), `Kind/Breadcrumb.swift` (`Menu("…")` for collapsed middle items, compact back button on compact horizontal size class), `Kind/Pagination.swift` (`monospacedDigit()`, `Picker` for `sizes`, compact `"Page N of M"` on compact width).
- **Desktop egui (`crates/blocks-desktop`):** draws all three kinds with theme tokens only, routing every label, tooltip, and page count through `bidi` and `words` (never raw `ui.label`).
- **Stress fixtures:** for each of the three kinds, add canonical, `long-text`, `empty`, and `many-row` (60-day tracker, 10-level deep breadcrumb, 200-page pager) fixtures passing `blocks check --render` at 390 and 1440 in light and dark, plus `just gen` and `site` docs/tests.
- **`For apps` line:** `New additive v3 core kinds: tracker (StatusTracker), breadcrumb (Breadcrumb), and pagination (Pagination); existing screens and wire v3 clients are unaffected.`

## Stand-ins

Every stand-in is marked `⚠ STAND-IN` in the rendered images. All three missing pieces are built by this issue itself ([blocks#1138](https://github.com/jirathip-dev/blocks/issues/1138)), so no separate issues were filed:

- **`StatusTracker` (`type: "tracker"`):** drawn using `card` + monospace toned `badges` (for the 30-day uptime strip), `choice` chips (for the interactive 8-run CI strip), and `row.badges` (for compact inline stage strips). Built by [blocks#1138](https://github.com/jirathip-dev/blocks/issues/1138).
- **Declarative `Breadcrumb` (`type: "breadcrumb"`):** drawn using `card` + `badges` (with `›` separators and `popover` on the `…` overflow chip). Built by [blocks#1138](https://github.com/jirathip-dev/blocks/issues/1138).
- **`Pagination` (`type: "pagination"`):** drawn using `card` + `choice` chips (for numbered page buttons and page-size selector) with range/state notes in `subtitle`. Built by [blocks#1138](https://github.com/jirathip-dev/blocks/issues/1138).

## blocks check

Ran from `docs/design/tracker-breadcrumb-pagination/` using the repo's `blocks-cli` and `web/shot/cli.ts`:

```sh
cargo run -q --locked -p blocks-cli --bin blocks -- check --all --render
```

Result:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS
```

The single warning is `guard/handlers-unlisted` because a design folder has no host action handler list.

## Files

- **Screens:** `screens/ops-overview.json`, `screens/tracker-variants.json`, and `screens/nav-pager-states.json`.
- **Look:** `clean.css`, generated from `site/looks.json` (`clean` key, which includes `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. Zero hand-written HTML or CSS.
- **How they were drawn:** Playwright WebKit via `npm --prefix web run -s shot` against `web/dist`, in both `light` and `dark` schemes at `1440x900` and `390x844` (12 PNGs total), following `.drover/design.md`. No clip (per `.drover/design.md`, motion is specified in text above).

## Renders

`1138-tracker-breadcrumb-pagination/` at 6ae35c9
