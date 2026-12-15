## Summary

Decision: add a lightweight anchored preview block (`hover_card`) that opens after a 300 ms hover or keyboard focus intent delay, bridges pointer travel onto the card for 150 ms, flips cleanly at viewport edges in lockstep with Tip (#1025), and degrades to a tap-opened bottom sheet on phones without hijacking scroll; and add strictly additive windowed virtual scrolling (`virtualize` optional flag, automatic above 200 rows) to `List` and `Table` so 5,000–10,000+ rows keep bounded DOM nodes while preserving sticky headers, totals, selection, keyboard navigation, pinned columns (#1095), and follow anchoring (#1089), paired with native SwiftUI lazy stacks.
Screens: HoverCard entity preview and desktop/touch interaction states (`hover-card`), virtualized 5,420-row live event log List (`virtual-list`), and virtualized 10,000-row pinned Ledger Table (`virtual-table`), each in Clean light and dark at 1440 × 900 and 390 × 844.
Open questions: (1) Keep HoverCard timing fixed by the design system at 300 ms open intent and 150 ms close bridge (recommended, matching fixed timings in #932 and #946), rather than exposing delay fields on the wire? (2) On 390 px touch screens, when a HoverCard wraps a trigger that already has its own tap navigation, should normal tap keep navigating while a trailing 44 px preview button opens the bottom sheet (recommended, avoiding scroll and tap hijacking), rather than overloading long-press?

## Images

| Image | What it shows | Decision |
|---|---|---|
| `hover-card-light-1440.png`, `hover-card-dark-1440.png`, `hover-card-light-390.png`, `hover-card-dark-390.png` | Operational PR/issue/lane/invoice queue (including a live `badge.popover` for comparison), the `HoverCard` floating preview anatomy (`PR #1148` with avatars, status badge, diff stats, summary, and 2 quick actions), and the 5-step desktop/keyboard/touch/reduced-motion contract. | `hover_card` visual chrome, 300 ms intent + 150 ms bridge, Tip (`#1025`) clamping parity, and 390 px touch bottom sheet |
| `virtual-list-light-1440.png`, `virtual-list-dark-1440.png`, `virtual-list-light-390.png`, `virtual-list-dark-390.png` | 5,420-row live cluster event stream showing live window telemetry (31 mounted DOM rows, 8 + 8 overscan), active mounted slice (`#1,414–#1,419`), top/bottom spacer boundaries with `#1089` follow anchoring, and schema/focus/SwiftUI guarantees. | `List.virtualize: Option<bool>` (auto >200 rows), spacer padding, upward-scroll `Δh` anchor stability, and SwiftUI `LazyVStack` |
| `virtual-table-light-1440.png`, `virtual-table-dark-1440.png`, `virtual-table-light-390.png`, `virtual-table-dark-390.png` | 10,000-row general ledger `Table` (`phone: "grid"`, start/end pinned columns, facets, selection checkboxes, `CellBadge`, and sticky `Total` footer) paired with the native `<table>` `<tbody>` spacer windowing specification. | `Table.virtualize: Option<bool>` (auto >200 rows), native `<table>` spacer `<tr>`s preserving `<thead>`/`<tfoot>`/`#1095` pins, global selection/totals, and SwiftUI `LazyVStack(pinnedViews:)` |

## Reuse

- **Anchored overlay chrome & `#1025` `Tip` parity:** `HoverCard` extends the same `.as-surface` top-layer popover system (`popover="auto"`, `role="dialog"`, CSS Anchor Positioning `position-area` + `position-try-fallbacks`) already used by `Label.popover` / `Chip.popover` (`web/src/css/base/tag.css`, `web/src/render/menu.ts`, `swift/Sources/BlocksUI/Part/Pill.swift`) and coordinated with `#1025` (`Tip`). Reuses `--card`, `--edge`, `--line`, `--scrim`, `--fg`, `--mute`, `--l`, `--radius`, `--md-lift`, `--hit`, `--ctl`, `--s1`–`--s4`, `--fs`, `--fs-meta`, `--enter`, `--ease`, and `--motion` — zero new colour tokens or raw pixel sizes.
- **No new list or table kind:** virtual scrolling adds one strictly optional `virtualize: Option<bool>` field on existing `List` (`crates/blocks/src/kind/core/list.rs`) and `Table` (`crates/blocks/src/kind/core/table.rs`). Existing payloads omitting `virtualize` remain 100% wire-compatible and automatically gain windowing past 200 rows.
- **Composes with existing table & scroll features:** keeps native `<table>`, `<colgroup>`, sticky `<thead>`/`<tfoot>`, `.pin-s`/`.pin-e` pinned columns and inner-seam dividers (`#1095`), density controls (`#1095`), `Table.select` bulk actions, `Table.calc` totals, `List.more` / `Table.more` pagination, and `#1089` scroll-edge fades + streaming follow anchoring (`Jump to latest`).
- **Look:** drawn in `clean` (`site/looks.json`, key `clean`, which carries `surface: "glass"`).

## Rules impl follows

### 1. Schema (`SCHEMA_VERSION = 3`, strictly additive)

- **New core kind `HoverCard` (`crates/blocks/src/kind/core/hover_card.rs`, `type: "hover_card"`):**
  - `words!(HoverSide { Auto, Top, Bottom, Start, End });`
  - Fields on `HoverCard`:
    - `id: Option<String>`
    - `trigger: Box<Block>` (the inline/row/button/stat/text block anchored in flow)
    - `title: Option<String>` (optional card header title; also supplies default accessible name)
    - `subtitle: Option<Toned>` (optional muted subtitle line under title)
    - `figure: Option<Figure>` (optional leading 28 px avatar/stack in header)
    - `badge: Option<Label>` (optional trailing status pill in header)
    - `blocks: Vec<Block>` (preview body blocks; concise stats, text, rows, or trimmed diff)
    - `actions: Option<Vec<Act>>` (optional footer quick actions, max 2)
    - `side: Option<HoverSide>` (preferred edge, default `auto`)
  - **Validation (`Fit::UNFIT` & `Built::check`):**
    - Walk both `trigger` and `blocks` recursively for unique block IDs, unique action IDs, and linkable URLs.
    - Reject disallowed `trigger` kinds (`screen`, `modal`, `hover_card`, `nav`, `table`, `list`, `section`) and forbid nested `hover_card` or `modal` inside `blocks`.
    - Reject `actions.len() > 2` (keeps preview cards lightweight; heavier flows belong in `modal`).
    - Implement `Fit::FALLBACK` returning the trigger's fallback or `{ title, subtitle, tap }`.
- **Additive virtualization fields on `List` and `Table`:**
  - `List` (`crates/blocks/src/kind/core/list.rs`): add `virtualize: Option<bool>` (skipped when `None`).
  - `Table` (`crates/blocks/src/kind/core/table.rs`): add `virtualize: Option<bool>` (skipped when `None`).
  - Shared constant `VIRTUAL_THRESHOLD = 200` (auto-enabled when `virtualize` is `None` and visible vertical row count `> 200`; `Some(true)` forces windowing at any row count; `Some(false)` disables windowing). Horizontal `List { across: true }` never auto-virtualizes.
- **Codegen & docs:** rerun `just gen`, update `skill/blocks/rules/components.md` (add `hover_card` row to core kinds and document `virtualize` on `list`/`table`), ensure `skill/stale` passes, and include a `For apps:` line in the PR body.

### 2. `HoverCard` interaction, layout, clamping & motion

- **Desktop pointer & keyboard (`(hover: hover)` and `(pointer: fine)`):**
  - **Open intent delay:** `300 ms` after `pointerenter` (mouse/pen) or `:focus-visible` on the trigger. Leaving/blurring before `300 ms` cancels cleanly with zero flicker when scanning dense lists or tables.
  - **Warm sibling handoff:** when another `HoverCard` on the same screen was open within the last `400 ms`, the next `HoverCard` opens immediately (`0 ms` delay) and dismisses the previous one so only one `HoverCard` is open at a time.
  - **Pointer bridge & close grace:** moving the pointer from the trigger toward the open card starts a `150 ms` close timer (plus a transparent `8 px` pointer bridge across the gap); `pointerenter` on the card cancels the close timer so users can read, select text, or invoke footer actions.
  - **Dismiss triggers:** pointer leaves both trigger and card (`150 ms` grace), `Escape` key (returns focus to trigger), scroll of any ancestor scroll container (immediate close so cards never detach from virtualized rows), or clicking/activating the trigger's primary navigation.
  - **Keyboard traversal:** `Tab` from an open focused trigger enters focusable controls inside the card; leaving the card via `Tab` closes it cleanly.
- **Touch / phone (`(hover: none)` or `(pointer: coarse)`, e.g. 390 × 844):**
  - Pointer hover never fires during touch scroll (zero scroll hijacking).
  - When `trigger` has **no** conflicting primary `tap`/`action`/`url`, tapping the trigger opens the preview as a bottom sheet on `< 600 px` (`max-block-size: 55dvh`, top corners `var(--radius) var(--radius) 0 0`, `--scrim` backdrop, grab handle, explicit `44 × 44 px` Close button, outside-tap and `Esc` dismiss) or an anchored popover on `≥ 600 px`.
  - When `trigger` **does** have primary navigation (`tap`/`action`/`url`), tapping the trigger navigates as usual and a trailing `44 × 44 px` preview button (`aria-label="Preview <title>"`) opens the bottom sheet.
- **Chrome, clamping & reduced motion (shared with `#1025` `Tip`):**
  - Surface: `.hvc.as-surface` (Liquid Glass under `surface: glass`, opaque `--card` + `1 px solid var(--edge)` under `solid` or reduced transparency), `border-radius: var(--radius)`, shadow `var(--md-lift)`, no backdrop scrim on desktop.
  - Dimensions: `min-inline-size: calc(var(--hit) * 5)` (`180 px`), `max-inline-size: min(calc(var(--hit) * 10), calc(100vw - 2 * var(--s4)))` (`360 px` wide / `358 px` phone), `max-block-size: min(44dvh, 320px)` with `overflow-y: auto`.
  - Positioning: `var(--s2)` (`8 px`) offset from trigger; prefers `block-end span-inline-end` (or `side`), flips block/inline via CSS Anchor Positioning (`position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline`) with a JS `getBoundingClientRect()` fallback clamped `var(--s3)` (`12 px`) inside all four viewport edges; mirrors in RTL.
  - Motion: enters over `calc(var(--enter) * var(--motion, 1))` with `var(--ease)` using `opacity: 0 → 1`, `translateY(var(--s1)) → 0`, `scale(0.98 → 1)`; exits over `120 ms` opacity fade. Under `prefers-reduced-motion: reduce` / `--motion: 0` / `accessibilityReduceMotion`, plain `opacity` dissolve only with zero slide or scale.
  - Accessibility: trigger carries `aria-haspopup="dialog"` and live `aria-expanded`; popover carries `role="dialog"` and `aria-label` from `title` (or trigger's accessible name).

### 3. Windowed virtual scrolling (`List` and `Table`)

- **Activation & window math (Web DOM + React):**
  - Active when `b.virtualize === true || (b.virtualize !== false && logicalRows.length > 200)` (for vertical `List` and all `Table`s).
  - Overscan buffer: `OVERSCAN = 8` rows above and `8` rows below the visible viewport, keeping mounted DOM rows bounded (`~25–45` rows in a `70dvh` scrollport, strictly `≤ 60` rows even with 5,000–50,000 logical rows).
  - **Dynamic height cache & scroll stability:** unmeasured rows start with density-matched estimates (`44 px` default table row, `36 px` compact / `52 px` comfortable per `#1095`, `56 px` list row, `88 px` phone table card); `ResizeObserver` records actual rendered heights per row ID into a prefix-sum offset table. When a row *above* the visible top changes height during upward scroll, `scrollTop` adjusts by `Δh` so visible content never jumps (matching `#1089`).
- **Native `<table>` preservation (`Table`):**
  - Keep one native `<table>` with sticky `<thead>` (`top: 0`), `<colgroup>` widths (`#1095`), `.pin-s`/`.pin-e` sticky columns and inner-seam scroll shadows (`#1095`), header bands, and sticky `<tfoot>` totals.
  - Inside `<tbody>`, render at most one leading `<tr class="tbv-pad" aria-hidden="true"><td colspan="N" style="height: topPx"></td></tr>`, the mounted window of real `<tr>` rows (each with 1-based `aria-rowindex`), and one trailing spacer `<tr>`. Set `aria-rowcount` on `<table>` to total logical rows plus header rows.
  - **Phone (`< 600 px`):** window both `phone: "grid"` and default card-mode tables (`data-virtual="true"` caps `.tbw` at `70dvh` or windows against the enclosing `.scr` scrollport) so mobile DOM stays bounded.
  - **Logical operations stay global:** sort, text filter, facets, group fold/subtotals, `calc` expressions, `<tfoot>` grand totals, export, and `select` (`Set<rowId>` + Select-All) always compute over the full logical dataset before slicing the visible window.
- **`List` windowing & `#1089` coordination:**
  - Virtual track applies `padding-block-start: topPx` and `padding-block-end: bottomPx` (or `aria-hidden="true"` spacers) inside a bounded scrollport (`max-block-size: 70dvh; overflow-y: auto` when standalone, or filling its parent flex/split pane). Each mounted row carries `aria-setsize` and `aria-posinset`.
  - Emits `#1089` scroll-edge attributes (`data-scroll-top` / `data-scroll-bottom`) and composes with `#1089` streaming follow anchoring (`following` pins to bottom as rows append; scrolling up switches to `paused` without shifting visible index and shows `Jump to latest`).
  - `more` pagination sentinel triggers automatically when `endIndex >= logicalRows.length - OVERSCAN` and renders immediately after the bottom spacer.
- **Keyboard focus & drag retention:**
  - The focused row (or active editable table cell `st.cur`) and any actively dragged reorder row stay pinned in the mounted set; `ArrowUp` / `ArrowDown` / `PageUp` / `PageDown` / `Home` / `End` scroll the window to bring the target index into view and move focus cleanly without dropping focus to `document.body`.

### 4. Renderer parity & verification gates

- **Web DOM (`web/src`) & React (`web/react`):** shared `virtual.ts` window controller + shared `hoverCard.ts` intent/bridge/collision positioning helper used by both DOM and React renderers.
- **Static `site` HTML (`crates/blocks/src/site`):** `HoverCard` emits declarative `popovertarget` + `popover=""` HTML with `role="dialog"` (works on tap without JS; live adoption adds 300 ms hover/focus intent + 150 ms bridge). Virtual `List`/`Table` emit `data-virtual="true"` and apply CSS `content-visibility: auto; contain-intrinsic-size: auto 44px;` for zero-JS progressive speed, upgraded on live adoption.
- **SwiftUI (`swift/Sources/BlocksUI`):**
  - `HoverCardBlock`: macOS/iPadOS pointer `.onHover` with `300 ms` Task delay + `150 ms` close grace presenting `.popover(isPresented:arrowEdge:)` (`.presentationCompactAdaptation(.popover)`); compact iOS phone presents `.sheet(isPresented:)` with `.presentationDetents([.medium])` and `.presentationDragIndicator(.visible)` (via trigger tap when non-navigating, or trailing 44 pt preview button when trigger navigates); respects `accessibilityReduceMotion` and `accessibilityReduceTransparency`.
  - `ListBlock`: uses `LazyVStack(spacing:)` inside `ScrollView` when `virtualize == true || (virtualize != false && rows.count > 200)` (preserving hairlines, `MoreRow`, and row heights).
  - `TableBlock`: uses `LazyVStack(alignment: .leading, spacing: 0, pinnedViews: [.sectionHeaders, .sectionFooters])` inside `ScrollView` with `Section(header:footer:)` for both `TableGrid` and `TableCards`, keeping sticky headers, totals footer, and pinned columns locked smoothly at 120 Hz.
- **Automated tests & stress fixtures:**
  - Add `hover_card` core + stress fixtures (long text, empty body, collision flip near viewport edge, touch fallback, RTL) passing `blocks check --render` at 390 and 1440 (light + dark).
  - Add automated Vitest/Playwright DOM-node-count test mounting a 5,000-row `List` and 5,000-row pinned `Table`, asserting mounted row count `≤ 60` across initial, mid-scroll, and bottom-scroll positions, while verifying sticky headers, pinned columns, global Select-All, `<tfoot>` totals, and keyboard `ArrowDown`/`End`/`Home` focus retention.

## Stand-ins

Each missing piece is visibly marked `⚠ STAND-IN` in the rendered images. All of them are built by [blocks#1148](https://github.com/jirathip-dev/blocks/issues/1148) itself, so no separate issues were filed:

- **Floating `HoverCard` overlay & 390 px touch bottom sheet (`hover-card-{light,dark}-{1440,390}.png`):** Blocks does not yet have the `hover_card` kind, 300 ms hover/focus intent timer, 150 ms pointer bridge, or touch bottom-sheet fallback. Drawn using an existing `card` (`hover-card-standin`) and state list marked `⚠ STAND-IN (#1148)`.
- **Windowed `List` spacers & `#1089` follow coordination (`virtual-list-{light,dark}-{1440,390}.png`):** Blocks currently renders all `List` rows into the DOM at once without `virtualize` or top/bottom virtual padding spacers. Drawn as a live 6-row sample slice framed by `⚠ STAND-IN (#1148)` top/bottom spacer notes and telemetry stats.
- **Windowed `Table` `<tbody>` spacer rows (`virtual-table-{light,dark}-{1440,390}.png`):** Blocks currently renders all `Table` rows into `<tbody>` without `virtualize` or `<tr class="tbv-pad">` spacer rows. Drawn as a live pinned/totalled ledger table paired with a `⚠ STAND-IN (#1148)` architecture card.

## blocks check

Ran `blocks check --all --render` from `docs/design/hover-card-virtual` against `screens/` using `web/shot/cli.ts` (temporary `.blocks/guard.json` removed before commit so no local paths land):

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/hover-card.json`, `screens/virtual-list.json`, and `screens/virtual-table.json`.
- **Look:** `clean.css`, generated from `site/looks.json` (`clean` key, carrying `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. Zero hand-written CSS or ad hoc tokens.
- **Renders:** 12 PNGs (`{hover-card,virtual-list,virtual-table}-{light,dark}-{1440,390}.png`) drawn via Playwright WebKit (`web/shot/cli.ts` against `web/dist`) in Clean light and dark at `1440 × 900` and `390 × 844`. No clip (per `.drover/design.md`, hover/scroll motion states are shown as steps and specified above).

## Renders

`1148-hover-card-virtual/` at 25d5b87
