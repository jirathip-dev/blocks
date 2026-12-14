## Summary

Decision: add three strictly additive v3 operational kinds without bordered box soup or new colour tokens. DescriptionList draws structured key-value metadata in one to three hairlined columns on desktop and collapses to stacked or two-column compact rows on phones, with copyable values, badges, inline links or actions, and tabular numbers. Toolbar draws a single slim start, center, and end action and filter strip with joined button groups, compact search and filter triggers, and a view switch that folds secondary items into one overflow menu with full-sized phone touch targets. StatusBar draws a quiet inline or bottom-pinned live telemetry strip with status dots, tabular counters, live timestamps, and priority-based truncation on phones to replace bulky Snapshot chrome.
Screens: Drover Desk workbench combining all three blocks, Release detail metadata showcasing one-, two-, and three-column DescriptionList densities with an inline StatusBar, and Toolbar and StatusBar states with the additive v3 wire contract. All three screens are drawn in Clean light and dark at 1440 and 390.
Open questions: (1) Keep a single canonical wire name for DescriptionList matching StatusBar (recommended), or also register a short dl alias? (2) Allow StatusBar bottom placement as a standalone block so screens stay unchanged (recommended), or place it on screen? (3) Should copyable metadata values always pass the exact text to copy so abbreviated hashes copy the full string (recommended), or also accept a boolean shorthand?

## Images

| Image | What it shows |
|---|---|
| `desk-ops-light-1440.png`, `desk-ops-dark-1440.png` | Primary Drover `/desk` workbench at desktop width in light and dark. Shows the slim `Toolbar` stand-in (inline search, segmented view switch, filter count, joined actions, overflow menu) above the `Active lanes` list, a 3-column hairlined `DescriptionList` stand-in for the selected lane (`staging`, copyable `480b2eb`, `running` badge, `@jkmacmini` link, `14/14 passed` tabular check count, `Open PR` inline action), and a bottom-pinned `StatusBar` stand-in (`10/10 lanes · staging · synced 4s ago` with fleet breakdown popover) replacing bulky `Snapshot` chrome. |
| `desk-ops-light-390.png`, `desk-ops-dark-390.png` | The same `/desk` workbench at 390 px phone width in light and dark. Demonstrates >= 44 px tap targets on search, view chips, action buttons, and rows, clean stacking of the 3-column metadata block, and zero text clipping or horizontal overflow. |
| `detail-metadata-light-1440.png`, `detail-metadata-dark-1440.png` | Operational release detail page (`Release v2.14.0`) at desktop width in light and dark. Compares all three `DescriptionList` densities side by side without card box soup: 3-column dense grid (`main`, copyable `480b2eb`, `healthy` badge, `@ana.marlow`, tabular `01m 42s`, `ap-southeast-1`), 2-column grid with `tap.url` endpoint, copyable SHA-256 digest, approval popover, and confirmed `Rollback` micro-action, and 1-column full-span audit rows, finished by an inline `StatusBar` telemetry strip (`12/12 pods · p99 38 ms · synced 2s ago`). |
| `detail-metadata-light-390.png`, `detail-metadata-dark-390.png` | The same release detail page at 390 px phone width in light and dark, showing clean hairline-divided stacked metadata pairs, >= 44 px copy and rollback actions, and zero truncation. |
| `toolbar-statusbar-states-light-1440.png`, `toolbar-statusbar-states-dark-1440.png` | State and v3 contract reference screen at desktop width in light and dark. Covers default vs bulk-selection `Toolbar` states (including confirmed destructive action), healthy vs degraded `StatusBar` tones (`ok`, `bad`, `warn`) with clickable `Retry` action and `essential`/`normal`/`low` priority tiers, and the additive v3 wire/renderer summary table. |
| `toolbar-statusbar-states-light-390.png`, `toolbar-statusbar-states-dark-390.png` | The same state and contract screen at 390 px phone width in light and dark, confirming graceful wrapping, >= 44 px phone controls, and zero horizontal overflow on the contract table. |

## Reuse

- **Wire primitives (`crates/blocks/src/kind/parts.rs`):** reuses `Shown` (`Text`, `Number`, `Bound`, `Time`), `Tone`, `Label` (with `glyph`, `mono`, and `Popover`), `Tap` (`open`, `sheet`, `action`, `url`, `copy`, `focus`, `set`), `Act` (with `icon`, `action`, `tap`, `confirm`, `menu`, `enabled`, `haptic`), `ButtonStyle` (`primary`, `plain`, `destructive`), `Confirm`, and `Expr`. Zero duplicate action or value types.
- **Built-in icons:** reuses the existing line icons (`search`, `plus`, `gear`, `list`, `grid`, `chat`, `user`) and standard `⋯` overflow / `✓` copied glyphs. No new icon pack required; impl may add a `copy` and `filter` built-in line icon in `crates/blocks/src/theme/` if desired, falling back cleanly to `Copy` / `Filter` labels where unavailable.
- **Colour tokens & theme axes:** zero new colour tokens and zero new style axes. Every visual treatment reads strictly from the existing 19-token scheme (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--link`, `--g`, `--a`, `--r`) and existing style axes (`surface`, `frames`, `corners`, `sizes`, `figures`, `buttons`, `fills`, `marks`, `sections`, `--hit`, `--r-row`, `--r-pill`, `--fs`, `--fs-meta`, `--font-code`).
- **Existing screen/overlay layers:** `Toolbar` overflow and filter menus reuse `web/src/render/menu.ts` (`.mnu`), `DescriptionList` and `StatusBar` popovers reuse `Label.popover`, and `StatusBar` bottom placement follows `screen.footer`'s sticky safe-area height reservation.

## Rules impl follows

### 1. `DescriptionList` (`description_list`, listed index 48)

- **Wire (`crates/blocks/src/kind/core/description_list.rs`):**
  - `DescriptionPhone { Stack, Compact }`
  - `DescriptionItem { id?: String, label: String, value: Shown, mono?: bool, tabular?: bool, tone?: Tone, badge?: Label, copy?: String, tap?: Tap, action?: Act, span?: u8 }`
  - `DescriptionList { id?: String, title?: String, columns?: u8, dividers?: bool, phone?: DescriptionPhone, items: Vec<DescriptionItem> }`
  - `SCHEMA_VERSION` stays `3` (strictly additive new core kind).
- **Validation (`Fit::UNFIT`):**
  - `columns` defaults to `2`; `0` or `> 3` is unfit.
  - `items` empty is unfit (use `list.empty` or a `text` block for empty states).
  - Any item with a blank `label` is unfit.
  - Any item with `span == Some(0)` or `span > columns` is unfit.
  - Any item with `copy == Some("")` is unfit.
  - Duplicate item `id`s fail `Built::check` unique-id checks; `action` participates in `lint/destructive-unconfirmed` and `lint/label-long`.
- **Layout & theme axes:**
  - Desktop (`> 600 px`): CSS Grid with `columns` equal tracks (`repeat(N, minmax(0, 1fr))`), column gap `calc(var(--gap) * 1.5)`. Each item renders its muted `label` (`--mute`, `--fs-meta`, weight 500) directly above its `value` (`--fg`, `--fs`, weight 500) with zero per-item card borders.
  - Hairlines (`dividers != Some(false)`): 1 px `--line` hairline under each row across the grid. Under `frames: fill` (Clean) the block sits borderless directly on the canvas or softly tinted `--card` with zero outer box border; under `frames: line` (Default / Terminal) it takes a single 1 px `--edge` perimeter rule (`--radius`) and 1 px `--line` internal hairlines — never boxed per item.
  - Phone (`<= 600 px`): `phone: "stack"` (default) collapses to 1 column with hairline dividers and full-width wrapping values; `phone: "compact"` uses a 2-column grid for short scalar values (wrapping gracefully to 1 column for any item with `span > 1` or `action`).
  - Values: `mono: true` uses `--font-code`; `tabular: true` (or `Shown::Number`, `Shown::Time`, or theme `figures: tabular`) applies `font-variant-numeric: tabular-nums`. `tone` tints the value with its semantic token (pairing with a symbol/dot when `marks: symbols`). `badge` renders inline beside or in place of text using the standard `Label` badge + optional `popover`.
  - Interactions: `copy` adds an inline icon/label button named `"Copy <label>"` (28 px visual button inside a >= 44 × 44 px phone hit area) that copies `copy` to the clipboard, swaps briefly to `✓` (`"Copied"`) for 1.5 s, and announces `"Copied <label>"` via a polite status region. `tap` renders the value as `<a>` (`tap.url`) or `<button>` (`open`/`sheet`/`action`/`thread`). `action` renders a compact trailing link-style control (`--l`, >= 44 px phone hit height).
- **Accessibility:** semantic `<dl>` wrapped in a named region (`aria-label={title ?? "Details"}`), `<dt>` for `label` and `<dd>` for value + badge + copy/action controls.

### 2. `Toolbar` (`toolbar`, listed index 49)

- **Wire (`crates/blocks/src/kind/core/toolbar.rs`):**
  - `ToolbarPriority { Pin, Collapse }`
  - `ToolbarOption { value: String, label: String, icon?: String }`
  - `ToolbarItem` (internally tagged `kind` in snake_case):
    - `button`: `{ id?: String, label: String, icon?: String, style?: ButtonStyle, action?: String, values?: Fields, tap?: Tap, confirm?: Confirm, enabled?: Expr, pressed?: bool, priority?: ToolbarPriority }`
    - `group`: `{ id?: String, label: String, items: Vec<Act>, priority?: ToolbarPriority }` (2–4 tightly joined buttons)
    - `switch`: `{ id?: String, name?: String, label: String, action?: String, selected: String, options: Vec<ToolbarOption>, priority?: ToolbarPriority }` (2–4 segmented view options)
    - `search`: `{ id?: String, name: String, label: String, placeholder?: String, value?: String, filters?: String, action?: String }`
    - `filter`: `{ id?: String, label: String, icon?: String, count?: u32, active?: bool, action?: String, tap?: Tap, menu?: Vec<Act> }`
    - `divider`: `{}`
  - `Toolbar { id?: String, label: String, start?: Vec<ToolbarItem>, center?: Vec<ToolbarItem>, end?: Vec<ToolbarItem>, overflow?: Vec<Act>, sticky?: bool }`
- **Validation (`Fit::UNFIT`):**
  - Blank `label` is unfit.
  - All slots (`start`, `center`, `end`, `overflow`) empty is unfit.
  - More than one `style: "primary"` button across the toolbar is unfit.
  - `group` with `< 2` or `> 4` items is unfit.
  - `switch` with `< 2` or `> 4` options, or `selected` not matching an option `value`, is unfit.
- **Layout, chrome & 390 px overflow:**
  - Desktop (`> 600 px`): slim single-line horizontal strip (`min-height: 44 px` under `sizes: readable`, `36 px` under `sizes: fit`), 3-zone flex/grid layout (`start` aligned start, `center` centered when present, `end` aligned end).
  - Zero double-border clutter: under `frames: fill` (Clean) the strip uses a single 1 px `--line` bottom hairline (or translucent `surface: glass` when `sticky: true`), never wrapping a bordered box inside a bordered section. Joined `group` buttons share one outer `--r-row` border (`1 px --edge`) with `1 px --line` internal dividers. `switch` renders as a compact segmented pill/track (`--card` track, `--bg` or `--edge` active segment respecting `corners` and `current`).
  - Phone (`<= 600 px`): every interactive control meets >= 44 × 44 px hit targets (`--hit`). `search` collapses to a 44 × 44 icon button (`aria-label={label}`) that expands full-width across the bar when tapped (with Cancel / `Esc` to collapse). Items marked `priority: "collapse"` (default for secondary `button`/`group` items in `end`) fold automatically into a single `⋯` overflow menu (`"More: <label>"`) merged with explicit `overflow` acts so there is never more than one `⋯` trigger. `switch` wraps onto a second clean 44 px strip if it cannot fit alongside `start`/`end` without shrinking tap targets.
- **Accessibility & keyboard:** `role="toolbar"`, `aria-label={label}`, roving `tabindex` with Left/Right arrow navigation across controls, `Home`/`End` jump, `aria-pressed` on toggle buttons, `role="radiogroup"` / `aria-checked` on `switch`, `Esc` closes any open filter/overflow menu and restores focus.

### 3. `StatusBar` (`status_bar`, listed index 50)

- **Wire (`crates/blocks/src/kind/core/status_bar.rs`):**
  - `StatusBarPlacement { Inline, Bottom }`
  - `StatusPriority { Essential, Normal, Low }`
  - `StatusItem { id?: String, label?: String, value: Shown, tone?: Tone, dot?: bool, icon?: String, mono?: bool, tabular?: bool, priority?: StatusPriority, tap?: Tap, popover?: Popover }`
  - `StatusBar { id?: String, label: String, placement?: StatusBarPlacement, live?: bool, start: Vec<StatusItem>, end?: Vec<StatusItem> }`
- **Validation (`Fit::UNFIT`):**
  - Blank `label` is unfit.
  - Empty `start` (when `end` is also empty) is unfit.
  - Duplicate item `id`s fail `Built::check` unique-id checks.
- **Layout, telemetry & 390 px priority collapse:**
  - Desktop (`> 600 px`): quiet single-line strip (`min-height: 32 px` under `sizes: fit`, `36 px` under `sizes: readable`), `--fs-meta`, `--mute` baseline text with `--fg` primary counters, separated by quiet middle dots (`·`, `aria-hidden="true"`). `start` aligns left, `end` aligns right.
  - Placement: `inline` (default) sits quietly inside the page flow with a single subtle 1 px `--line` top rule (no heavy card border); `bottom` pins to the bottom of the main column (`surface: glass` translucent backdrop when `surface` is glass, `1 px --line` top rule), stays above the phone bottom tab bar, and reserves its own height so scrolling content is never obscured.
  - Dots & tones: when `tone` is set and `dot != Some(false)`, renders an 8 px semantic status dot (`--g`/`--a`/`--r`/`--l`); under `marks: text` (and always in screen-reader labels), includes the semantic state word so colour is never the sole cue. `Shown::Time` ticks live without forcing full-screen re-renders; `tabular` (and `Shown::Number`/`Shown::Time`/`figures: tabular`) applies `tabular-nums` so ticking counters never jitter horizontally.
  - Phone (`<= 600 px`): `low` priority items hide cleanly; `essential` items never hide; `normal` items wrap to at most a second tidy line and ellipsize with full `title` if a single token exceeds width. Any item with `tap` or `popover` renders as a `<button>` or `<a>` with a >= 44 px vertical tap area while keeping compact visual text rhythm.
- **Accessibility:** `role="region"` (`role="status"` when `live: true` with `aria-live="polite"`, omitting noisy announcements on ticking `Time` children), `aria-label={label}`.

### 4. Parity, stress fixtures, and skill docs

- **All 4 renderers:**
  - **Web DOM & React (`web/src`):** dedicated renderers (`description-list.ts`, `toolbar.ts`, `status-bar.ts`) + React wrapper parity + zero raw colours or raw sizes in CSS (`web/lint.mjs`).
  - **Static site (`crates/blocks/src/site/`):** semantic `<dl>`, `<div role="toolbar">` with form/link controls, and `<div role="region">` status strip with `Shown::Time` formatted cleanly.
  - **SwiftUI (`swift/Sources/BlocksUI/`):** `DescriptionListView` (`Grid` / `LazyVGrid` with `.monospacedDigit()`, copy button with `UIPasteboard`/`NSPasteboard` + haptic), `ToolbarView` (`.glassEffect` when `surface == .glass`, `Menu` overflow on compact width, `Picker(.segmented)` for `switch`), `StatusBarView` (`.safeAreaInset(edge: .bottom)` for `placement == .bottom`, priority truncation via `horizontalSizeClass == .compact`), VoiceOver labels and actions on every control.
  - **Desktop (`crates/blocks-desktop/`):** all text drawn through `bidi` and `words`, AccessKit roles (`DescriptionList`/`Group`, `Toolbar`, `Status`), keyboard navigation, RTL & Thai wrapping tests passing.
- **Stress fixtures:** add `fixtures/blocks/description-list.json`, `fixtures/blocks/toolbar.json`, and `fixtures/blocks/status-bar.json` covering long-text, empty/minimal, and many-item stress cases at 390 and 1440 across Web, SwiftUI, and Desktop.
- **Skill documentation (`docs/guard/` -> `just gen` -> `skill/blocks/rules/components.md`):**
  - Register `description_list`, `toolbar`, and `status_bar` in the core kinds table so `skill/stale` passes.
  - Add quick-decision guidance:
    - **`description_list` vs `list` / `table`**: use `description_list` for compact structured key-value metadata of one entity (branch, SHA, status, owner) without card box soup; use `list` + `row` for scannable collections of entities; use `table` for multi-column sortable/filterable datasets.
    - **`toolbar` / `status_bar` vs `section` headers & `screen.footer`**: use `toolbar` for horizontal search/filter/view-switch/action strips; use `status_bar` for quiet inline or bottom-pinned live operational telemetry replacing bulky `Snapshot` chrome; keep `section.header` for simple group headings and `screen.footer` for form/wizard submit bars.
- **`For apps` PR line:** `New v3 core kinds: description_list, toolbar, status_bar (strictly additive; no change to existing kinds).`

## Stand-ins

Every stand-in is visibly marked `⚠ STAND-IN` in the rendered images. All three are the new core kinds built by [blocks#1145](https://github.com/jirathip-dev/blocks/issues/1145) itself, so no separate issues were filed:

- **`DescriptionList` (`description_list`):** drawn as multi-column `section` (`columns: true`) hairlined `list`s of `row` pairs in `desk-ops` and `detail-metadata`. Built by [blocks#1145](https://github.com/jirathip-dev/blocks/issues/1145).
- **`Toolbar` (`toolbar`):** drawn as an inline `search` form, a `choice` chip strip, and a `row` with `buttons` + `menu` in `desk-ops` and `toolbar-statusbar-states`. Built by [blocks#1145](https://github.com/jirathip-dev/blocks/issues/1145).
- **`StatusBar` (`status_bar`):** drawn as a compact single-row `list` with status `badge`, `popover`, and `tap` in `desk-ops`, `detail-metadata`, and `toolbar-statusbar-states`. Built by [blocks#1145](https://github.com/jirathip-dev/blocks/issues/1145).

## blocks check

Ran from `docs/design/ops-blocks/` with the repo's `blocks` CLI (`blocks check --all --render`) against `screens/` using the repo's shot harness (`web/shot/cli.ts`):

```sh
blocks check --all --render
```

`3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`

## Files

- **Screens:** `screens/desk-ops.json`, `screens/detail-metadata.json`, `screens/toolbar-statusbar-states.json`.
- **Look:** `clean.css`, generated directly from `site/looks.json` (`clean`, with `surface: "glass"`) through `web/src/core/look.ts` `css()`. Zero hand-written CSS or ad-hoc tokens.
- **How they were drawn:** the repo's shot harness (`web/shot/cli.ts`, Playwright WebKit) from `web/dist`, in both `light` and `dark` schemes at `1440x900` and `390x844`, following `.drover/design.md`.

## Renders

`1145-ops-blocks/` at 5be3a34
