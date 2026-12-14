## Summary

Decision: every table gains a compact density menu button in its toolbar by default (starting at default density, opt-out via table hide, with compact, default, and comfortable row stops), interactive pointer and keyboard column resize handles on wide pointer viewports (clamped 72 to 640 pixels with double-click auto-fit and live sync across pinned columns, header bands, and totals), and automatic crisp hairline dividers with soft scroll shadows on the inner edge of any pinned column only while content is scrolled underneath it.
Screens: service fleet density states, project mark-up column resize with header bands and totals, and an annual ledger with start and end pinned columns; each drawn in Clean light at 1440 and 390 wide.
Open questions: (1) Keeping the toolbar density control as a single density menu button (matching columns and export so existing chat and narrow tables never crowd) rather than an inline three-button segmented strip on wide screens — OK? (2) Automatically clamping or releasing secondary pinned columns when combined pinned widths exceed half the scroll viewport on narrow grids so scrolling columns stay visible — OK?

## Images

| Image | What it shows |
|---|---|
| `density-light-1440.png`, `density-light-390.png` | `Service fleet · density`: a live six-column table (`text`, `facet`, `tone`, `bar`, `spark`, `money` with sum total and export) rendered at unchanged `default` density, paired with stand-in cards detailing the automatic toolbar `density` menu button (`density` at default, `density · compact` / `density · comfortable` when changed, opt-out via `hide: ["density"]`) and the three token-driven density stops (`compact` 26 px, `default` 34 px, `comfortable` 44 px, preserving 44 px minimum phone card tap height). |
| `resize-light-1440.png`, `resize-light-390.png` | `Project mark-up · column resize`: a live editable, grouped table with `pin: "start"` (`Item`), two header bands (`Inputs`, `Totals`), group subtotals, and a footer `Total` row, paired with stand-in specs for column header drag handles (`8 px` hit strip, `1 px --line` rest hairline, `2 px --l` hover/focus/drag bar with full-height alignment guide, `72–640 px` clamp, double-click auto-fit, keyboard `separator` shortcuts, and live `stick()` + `colspan` sync). |
| `pinned-dividers-light-1440.png`, `pinned-dividers-light-390.png` | `Annual ledger · pinned dividers`: a live 15-column wide quarterly budget grid (`pin: "start"` on `Line`, four `Q1–Q4` header bands, twelve monthly sum columns, `pin: "end"` on `Year`, `phone: "grid"`), visibly showing the abrupt clipping boundary between scrolling months and pinned `Year` today, paired with stand-in specs for the automatic `1 px --edge` inner hairline, `12 px --s3` `--scrim` scroll fade, innermost-pin-only rule, and all four horizontal scroll states. |

## Reuse

- **No new block kind:** all three features extend the existing `table` kind (`crates/blocks/src/kind/core/table.rs`). Existing `Column.width`, `Column.pin`, `ColumnBand`, `Table.hide`, `Table.phone`, `Table.select`, `Table.export`, `Table.edit`, and `Table.reorder` keep their exact wire shapes and meanings.
- **Additive v3 schema (`SCHEMA_VERSION = 3`):**
  - New `words!(TableDensity { Compact, Default, Comfortable });` (`"compact"`, `"default"`, `"comfortable"`).
  - Optional `density: Option<TableDensity>` on `Table` (omitted or `None` renders as `"default"` — zero visual change on initial load).
  - Extend `words!(TablePart { Count, Columns, Density });` so consumers can suppress the toolbar density switcher via `Table.hide: ["density"]` while still honouring an explicit `Table.density`.
- **Toolbar & popover pattern:** the density control reuses `.tbh` and `.tbm` (web/React), `Menu` (SwiftUI), and `st.menu` popover (desktop egui), matching `columns`, `facet`, and `export`.
- **Per-table local layout persistence:** user-selected density and resized column widths extend the existing per-table `ColumnLayout` store (`b:table:<screen>:<id>` in web/React, `AppStorage("table:<id>")` in SwiftUI, `egui::Id` temp store in desktop egui).
- **Tokens only:** spacing uses `--s1`, `--s2`, `--s3`, `--s4`, `--ctl`, `--hit`, `--ring`; borders and shadows use `--line`, `--edge`, `--l`, `--scrim`, `--card`; motion uses `--enter`, `--motion`, `--ease`. No new colour tokens or raw sizes.

## Rules impl follows

### 1. Table density control (`Table.density`, `TablePart::Density`)

- **Automatic default & opt-out (q6302):** every `Table` with at least one item row (`n > 0`) shows the `density` menu button in `.tbh` whenever not in bulk-selection mode (`!d.sel`) and `"density"` is not in `Table.hide`. Initial density is `table.density ?? "default"` (overridden by a user's stored choice for that `table.id`).
- **Button label & panel:** reads `density` when at `default`, `density · compact` when compact, `density · comfortable` when comfortable (matching `columns · N hidden`). Toggling opens `.tbm` (`role="radiogroup"`, `aria-label="Row density"`) with three radio choices: `Compact`, `Default`, `Comfortable`. Picking a choice updates the table immediately and closes the panel (or stays keyboard-navigable with `Escape` returning focus to the button).
- **Exact token geometry per stop:**
  - `compact` (`data-density="compact"`): grid `tbody td` and `tfoot :is(th, td)` use `padding: var(--s1) var(--s2)` (~26 px row); `thead th` keeps `height: var(--ctl)` with `padding-inline: var(--s2)`; editable `.tbl.ed` cells drop from `var(--hit)` to `var(--ctl)` on wide pointer viewports (`>= 600 px`) while keeping `min-height: var(--hit)` on phone; phone cards (`< 600 px`, `not([data-phone=grid])`) use `padding: var(--s1) var(--s3)` while preserving `min-height: var(--hit)` (44 px tap target invariant).
  - `default` (`data-density="default"` or omitted): `padding: var(--s2) var(--s3)` (~34 px row), `thead th` `height: var(--ctl)`, editable cells `height: var(--hit)` — byte-for-byte identical to existing default geometry.
  - `comfortable` (`data-density="comfortable"`): grid `tbody td` and `tfoot :is(th, td)` use `padding: var(--s3) var(--s4)` (~44 px row); `thead th` grows to `height: calc(var(--ctl) + var(--s2))` (36 px) with `padding-inline: var(--s4)`, and the second header row under `.tbbd` shifts `top` to `calc(var(--ctl) + var(--s2))`; phone cards use `padding: var(--s3) var(--s3)`, `gap: var(--s1) var(--s2)`, `min-height: calc(var(--hit) + var(--s3))`.
- **Phone toolbar tap-target rule:** in `web/src/css/kind/table.css`, ensure the density button and phone sort `<select class="tbs">` keep `min-height: var(--hit)` (44 px) at `@media (max-width: 599px)` (fixing `.tbs` currently overriding `control.css`'s 44 px height to 32 px so `blocks check --render` passes at 390 px on phone-card tables).

### 2. Column resize handles (pointer & keyboard, desktop/wide default)

- **Activation & placement:** enabled automatically on wide/pointer viewports (`@container (width >= 600px)` and `@media (pointer: fine)` / desktop). Attached to the inline-end edge of every data column header `th[scope="col"]` in the bottom header row (never on utility `.tbg` grip or `.tbc` select columns, and never on `.tbbd` band cells). Omitted in static HTML (`site`), phone card layouts (`< 600 px`), and coarse-pointer narrow grids (`@media (pointer: coarse)` under 600 px), which honour static configured `Column.width` cleanly.
- **Visual anatomy:**
  - Hit zone: `8 px` (`var(--s2)`) wide, centered on the inline-end border of `th`, `cursor: col-resize`, `touch-action: none`, `z-index: 4`. Sort buttons `.tsh` reserve `padding-inline-end: var(--s2)` so sort arrows never sit under the handle.
  - At rest: a quiet `1 px` hairline in `var(--line)` inset vertically by `var(--s2)`.
  - Hover or `:focus-visible`: widens to `2 px` (`var(--ring)`) in `var(--l)`, spanning full header height.
  - Dragging (`data-resizing="true"`): `2 px` vertical guide line in `var(--l)` spanning the visible table height so alignment with numeric cells and totals is unmistakable.
- **Pointer interaction & clamps:**
  - `pointerdown` calls `setPointerCapture`, stops propagation (never triggers column sort), and drags width live on `pointermove`, clamped to `[72 px, 640 px]` (`min = calc(var(--hit) + var(--ctl))`, capped further if needed so pinned columns remain within the container). `Escape` during drag cancels and restores the pre-drag width.
  - Double-click on the handle measures the widest rendered content across header label (+ unit + sort arrow), visible body cells, and footer total for that column, adds `2 × inline cell padding`, and clamps to `[72 px, 640 px]`. Double-clicking an already auto-fitted column resets it to its schema `Column.width` (or auto).
- **Keyboard accessibility:**
  - Each handle is focusable with `role="separator"`, `aria-orientation="vertical"`, `tabindex="0"`, `aria-label="Resize <Column label> column"`, `aria-valuemin="72"`, `aria-valuemax="640"`, `aria-valuenow="<px>"`, `aria-valuetext="<px> px"`.
  - `ArrowLeft` / `ArrowRight` (mirrored in RTL): adjust width by `±16 px` (`var(--s4)`).
  - `Shift+ArrowLeft` / `Shift+ArrowRight`: adjust by `±48 px`.
  - `Enter`: auto-fit to widest visible content; `Home`: reset to default/schema width.
- **Sync with pinned columns, totals, bands & reset:**
  - Widths apply uniformly across `thead`, `tbody`, and `tfoot` (via `<colgroup>` / shared `--w` pixel variable) so totals and `colspan` header bands stay locked to their columns during every drag frame.
  - Every resize frame and commit re-runs `stick(table)` to recompute `--at` on all `.pin-s` / `.pin-e` cells and refreshes horizontal scroll-edge state.
  - Resized widths persist in `ColumnLayout.widths` (`Record<string, number>`). When any column has a custom width, the `columns` panel appends a `reset widths` button to clear overrides in one click.

### 3. Crisp pinned-column inner dividers & scroll shadows (automatic on `Column.pin`)

- **Innermost boundary only:** when multiple columns share `pin: "start"` (or `pin: "end"`), only the innermost pinned column on each side receives `.pin-s-edge` (last `pin: "start"` column) or `.pin-e-edge` (first `pin: "end"` column). Outer pinned columns stay flat with no extra vertical rule.
- **Scroll-reactive activation:**
  - `.tbw` tracks horizontal scroll offset (passive `scroll` listener + `ResizeObserver` + post-`stick()` refresh) and toggles `data-scroll-start="true"` when scrolled past the start edge (`scrollOffset > 1 px`, RTL-aware) and `data-scroll-end="true"` when content remains past the end edge (`maxScroll - scrollOffset > 1 px`).
  - When flush to the start edge (`scrollOffset <= 1 px`), start pin divider and shadow clear cleanly (`opacity: 0`).
  - When flush to the end edge (`maxScroll - scrollOffset <= 1 px`), end pin divider and shadow clear cleanly (`opacity: 0`).
  - When the table fits without horizontal overflow (`scrollWidth <= clientWidth + 1 px`), neither side draws a divider or shadow.
- **Seam drawing (token-only, collision-free):**
  - Drawn via a non-interactive edge pseudo-element (`pointer-events: none`) positioned immediately outside the inner boundary of `.pin-s-edge` / `.pin-e-edge` across `thead` (including pinned `.tbbd` bands), `tbody`, and `tfoot`, so it never overwrites `thead`/`tfoot`/`.chg`/`.tn` `box-shadow` declarations.
  - Seam consists of a crisp `1 px` hairline in `var(--edge)` plus a `12 px` (`var(--s3)`) gradient fading from `color-mix(in oklab, var(--scrim) 36%, transparent)` to `transparent` cast over the scrolling columns.
  - Visibility transitions on `opacity` only over `calc(var(--enter) * var(--motion, 1)) var(--ease)` (instant under `prefers-reduced-motion: reduce`).
- **Narrow viewport pin budget:** matching desktop egui's existing guard (`pins[0] + pins[1] < available_width / 2`), if combined pinned widths exceed 50% of the scroll container (e.g. multi-pinned `phone: "grid"` at 390 px), secondary pins yield to static scroll so middle columns never collapse to zero width.

### 4. Renderer parity & fixtures

- **Web DOM (`web/src`) & React (`web/react`):** full density menu + `data-density`, shared pointer/keyboard column resizer + `ColumnLayout.widths`, `stick()` + `ResizeObserver` scroll-edge attributes (`data-scroll-start`, `data-scroll-end`) and `.pin-s-edge` / `.pin-e-edge` seam pseudo-elements.
- **Static HTML (`crates/blocks/src/site`):** writes `data-density="compact"` or `data-density="comfortable"` on `.tbl` when set (omits toolbar density button and resize handles; honours `Column.width`); marks `.pin-s-edge` / `.pin-e-edge` on innermost pinned cells with CSS scroll-driven animation (`animation-timeline: scroll(x)` where supported) and a clean `1 px --edge` static fallback without JS.
- **SwiftUI (`swift/Sources/BlocksUI`):** `TableBar` adds a `Menu` density `Picker` (`Compact`, `Default`, `Comfortable`, suppressed by `hide.contains(.density)`); cell padding maps `Token.s1`/`s2` (compact), current default, and `Token.s3`/`s4` (comfortable); wide macOS/iPad pointer headers add `8 pt` `DragGesture` resize strips (`72–640 pt`, double-tap auto-fit, `.accessibilityAdjustableAction`); `PinScroll` uses its existing `Pinning(x, over)` state (`x > 1` and `over - x > 1`) to draw `1 pt` `look.palette.edge` + `12 pt` `LinearGradient` (`look.palette.scrim.opacity(0.36)` -> `.clear`) on innermost pinned edges (including wide `TableGrid` when horizontally overflowing).
- **Desktop egui (`crates/blocks-desktop`):** toolbar adds `density` menu button (`st.menu == "density"`, respecting `TablePart::Density`); `part()` adjusts `min_row_height` and cell padding per density; column headers allocate `8 pt` `Sense::drag()` handles (`CursorIcon::ResizeHorizontal`, double-click auto-fit measured via `bidi`/`words`, Left/Right arrow keyboard steps); `ScrollArea::horizontal()` output (`state.offset.x`, `content_size.x`, `inner_rect.width()`) drives `1 px` `look.edge` + `12 px` `look.scrim` alpha fade painted on the inner seam of `start` and `end` grids.
- **Fixtures & gates:** add/extend table fixtures covering `density` (`compact` / `default` / `comfortable` + `hide: ["density"]`), resized widths with header bands/totals/pinned columns, and pinned-column scroll states, passing `blocks check --render` at 390 px and 1440 px across all 4 renderers.

## Stand-ins

Each missing piece is visibly marked `⚠ STAND-IN` in the rendered images. Every missing piece is built by this issue ([blocks#1095](https://github.com/jirathip-dev/blocks/issues/1095)), so no separate issues were filed:

- **Toolbar `density` switcher & compact/comfortable row geometry (`density-light-1440.png`, `density-light-390.png`):** Blocks does not yet render the `density` toolbar menu or compact/comfortable cell padding; drawn as a labelled card and list beneath the live default-density table. Built by [blocks#1095](https://github.com/jirathip-dev/blocks/issues/1095).
- **Column header resize handles, drag guide & keyboard separator (`resize-light-1440.png`, `resize-light-390.png`):** Blocks does not yet draw interactive header drag strips or resize separators; drawn as a labelled card and list beneath the live banded, grouped, editable table. Built by [blocks#1095](https://github.com/jirathip-dev/blocks/issues/1095).
- **Pinned-column scroll-edge dividers & shadows (`pinned-dividers-light-1440.png`, `pinned-dividers-light-390.png`):** Blocks currently draws no start-pin divider, an always-on `--line` on end pins, and no scroll shadows; drawn as a labelled card and scroll-state list beneath the live pinned wide ledger. Built by [blocks#1095](https://github.com/jirathip-dev/blocks/issues/1095).

## blocks check

Ran `blocks check --all --render` from `docs/design/table-polish/` against `screens/` using `web/shot/cli.ts`:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS
```

The single warning is `guard/handlers-unlisted` on the temporary `.blocks/guard.json` (removed before commit so no local paths land).

## Files

- **Screens:** `screens/density.json`, `screens/resize.json`, and `screens/pinned-dividers.json`.
- **Look:** `clean.css`, generated from `site/looks.json` (`clean`, which wears `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. No hand-written CSS.
- **How they were drawn:** Playwright WebKit via `web/shot/cli.ts` (`npm --prefix web run -s shot`) against `web/dist`, light scheme, at `1440 × 900` and `390 × 844`, producing 6 PNGs (`{density,resize,pinned-dividers}-light-{1440,390}.png`). No clip (per `.drover/design.md`, scroll/drag states and opacity transitions are shown as states and specified in text).

## Renders

`1095-table-polish/` at d78d314
