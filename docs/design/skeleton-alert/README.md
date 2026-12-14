## Summary

Decision: add two additive v3 core kinds, a persistent inline Alert callout banner (info, ok, warn, bad tones with icon, rich inline body, optional dismiss, and up to three inline actions) and a composable Skeleton loading placeholder (seven presets: line, text, rect, circle, card, list, table) whose soft shimmer stops cleanly under Reduce Motion or zero-motion looks. Loading and error screens compose Skeleton and Alert directly inside a screen's blocks (with optional Rust builder helpers) instead of adding duplicate screen-level wire fields, keeping partial-page loading and stale-data banners on one path for Desk and state fixtures.
Screens: the Alert tones and compact banner gallery with its tone-to-token contrast contract, the Skeleton seven-preset and Reduce Motion sheet, and a Desk state-framing screen pairing a live warn banner, side-by-side live versus loading skeletons, and a recoverable error alert with Retry. Clean light and dark, at 1440 and 390.
Open questions: (1) Allow Alert dismiss to take either a boolean for local hide or an action name string to notify the host (recommended), or always require an action object? (2) Keep Screen wire fields unchanged and compose Skeleton and Alert in blocks with optional Rust builder helpers (recommended), or add explicit loading and error fields on Screen? (3) Keep Skeleton width and height as typed scale steps matching theme tokens (recommended), or allow raw numeric dimensions?

## Images

| Image | What it shows | Decision |
|---|---|---|
| `alerts-gallery-light-1440.png`, `alerts-gallery-dark-1440.png` | All four `Alert` tones (`info` default, `ok`, `warn`, `bad`) with leading icon badge, title, rich markdown body (inline code, bold, validation bullet list), dismiss control, and inline actions (`Retry dispatch` primary + secondary plain buttons), followed by the compact single-line banner (no body, trailing actions on desktop) and the tone-to-token contrast table. | `Alert` anatomy, 4 semantic tones, `8%` tone wash over `--card`, `>= 4.5:1` contrast in light & dark |
| `alerts-gallery-light-390.png`, `alerts-gallery-dark-390.png` | The same `Alert` gallery at 390 px phone width in light and dark: multi-line titles wrap cleanly, actions wrap below the body with `>= 44 px` tap targets, and the token contract table switches to stacked cards with zero horizontal overflow. | Phone wrapping, `>= 44 × 44 px` tap targets, zero overflow |
| `skeleton-variants-light-1440.png`, `skeleton-variants-dark-1440.png` | All seven `Skeleton` presets: atomic `line`, `text` (ragged 100/92/70% lines), `circle` (40 px avatar), and `rect` (120 px media/chart slot); composite `card` (2 lines), `list` (4 rows at 44 px rhythm), and `table` (3 rows × 4 columns); plus the Default shimmer versus Reduce Motion still-state contract. | Seven `Skeleton` presets, scale tokens, GPU `translateX` shimmer & Reduce Motion still state |
| `skeleton-variants-light-390.png`, `skeleton-variants-dark-390.png` | The same `Skeleton` preset sheet at 390 px phone width in light and dark, showing single-column stacking of atomic and composite presets and card-mode table placeholders with zero clipping or overflow. | Mobile responsiveness and zero-CLS parity at 390 px |
| `desk-states-light-1440.png`, `desk-states-dark-1440.png` | Real `/desk` state-framing composition (`drover#2959` & `guard/state-fixtures`): persistent `warn` `Alert` (`Runner mini-2 offline · showing snapshot from 3m ago` with `Reconnect` + `Dismiss`) over side-by-side live KPIs/lanes (`desk.json`) and matching `Skeleton` KPI/list silhouettes (`desk-loading.json`), plus the recoverable `bad` `Alert` (`desk-error.json`) with primary `Retry` and `Daemon logs`. | `Screen` composition pattern pairing `Skeleton` (loading) and `Alert` (error + stale-data banner) |
| `desk-states-light-390.png`, `desk-states-dark-390.png` | The same `/desk` state-framing screen at 390 px phone width in light and dark, confirming clean vertical stacking of banner, KPIs, lane rows, loading skeletons, and `Retry` error recovery with `>= 44 px` controls. | Phone ergonomics for `/desk` loading, error, and live-warning states |

## Reuse

- **Wire primitives (`crates/blocks/src/kind/parts.rs`):** `Alert` reuses `Act` (for `actions`, with `label`, `icon`, `action`, `values`, `tap`, `confirm`, `enabled`, `haptic`), `Fallback`, and the untagged `Flag(bool) | ...` enum idiom already used by `SectionSide` and `ColumnFill` (for `AlertDismiss`). `Alert.body` reuses `Text::read` / the existing inline markdown renderer (`crates/blocks/src/kind/read.rs`) so bold, italic, inline code, links, and short validation lists work with zero new parser code.
- **Colour tokens & theme axes:** zero new colour tokens and zero new style axes. Every fill, border, wash, and bone reads strictly from the existing 19 scheme tokens (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--link`, `--g`, `--a`, `--r`, `--fk-l`, `--fk-g`, `--fk-a`) and existing spacing/corner/motion tokens (`--s1`–`--s4`, `--radius`, `--r-row`, `--r-pill`, `--hit`, `--ctl`, `--fs`, `--fs-meta`, `--enter`, `--ease`, `--motion`).
- **Built-in line icons (`crates/blocks/src/theme/icon.rs`):** extends the existing 16 × 16 stroke-icon set (`ICON_GRID = 16.0`, `ICON_STROKE = 1.5`) with five small semantic icons (`info`, `check-circle`, `alert-triangle`, `alert-circle`, `x`) and their SwiftUI SF Symbol mappings (`info.circle`, `checkmark.circle`, `exclamationmark.triangle`, `exclamationmark.octagon`, `xmark`). Respects `marks: text` (Paper / Terminal) by drawing text marks instead of symbols.
- **Motion & shimmer precedent:** follows `web/src/css/kind/message.css`'s `.msw` shimmer and `web/src/css/look/motion.css`: compositor-only `transform` and `opacity` animation, gated off cleanly under `prefers-reduced-motion: reduce`, `look.still`, and `look.motion == 0`.
- **State-fixture rule (`crates/blocks/src/guard/states.rs`):** directly serves `guard/state-fixtures` (`<screen>-loading.json` and `<screen>-error.json`) with zero duplicate `Screen` rendering paths.

## Rules impl follows

### 1. `Alert` (`type: "alert"`, `crates/blocks/src/kind/core/alert.rs`)

- **Wire (`SCHEMA_VERSION = 3`, additive):**
  - `words!(AlertTone { Info, Ok, Warn, Bad })` (default `Info` when omitted).
  - `AlertDismiss` (`#[serde(untagged)]`): `Flag(bool)` (`true` = local client-side dismiss; `false` = non-dismissible) or `Action(String)` (posts action name with `{ id }` and lets app/optimistic hide dismiss it).
  - `Alert { id?: String, tone?: AlertTone, title: String, body?: String, icon?: String, dismiss?: AlertDismiss, actions?: Vec<Act>, fallback?: Fallback }`.
- **Validation (`Fit::UNFIT`):**
  - Blank `title` (empty or whitespace-only) is unfit.
  - `actions` with more than 3 items is unfit.
  - `dismiss: Action("")` (empty action name) is unfit.
  - Duplicate action ids or unconfirmed destructive acts are checked by existing `Built::check` and `lint/destructive-unconfirmed`.
- **Tone tokens, icons & curated looks (no raw colours):**
  - `info`: accent `--l`, icon/mark `--fk-l`, default icon `info` (text mark `i` / `[info]`).
  - `ok`: accent `--g`, icon/mark `--fk-g`, default icon `check-circle` (text mark `✓` / `[ok]`).
  - `warn`: accent `--a`, icon/mark `--fk-a`, default icon `alert-triangle` (text mark `!` / `[warn]`).
  - `bad`: accent `--r`, icon/mark `--r`, default icon `alert-circle` (text mark `×` / `[bad]`).
  - **Surface wash & contrast (`render/contrast >= 4.5:1` across `clean`, `default`, `paper`, `terminal`, `playful`, light + dark):**
    - `fills: tint` (Clean, Default, Paper): background `color-mix(in oklab, var(--al-c) 8%, var(--card))` (10% in dark via `light-dark` or 8% uniform), border `1 px solid color-mix(in oklab, var(--al-c) 28%, var(--edge))`, `border-radius: var(--radius)`, icon sits inside a `28 × 28 px` tinted pill (`color-mix(in oklab, var(--al-c) 14%, transparent)`, colour `var(--al-fg)`).
    - `fills: outline` (Terminal): `--card` background, `1 px solid var(--al-c)` perimeter, `3 px` logical-start accent bar (`border-inline-start`), text mark prefix (`[info]`/`[ok]`/`[warn]`/`[bad]`).
    - `fills: solid` (Playful): `12%` tone wash, rounded `--radius`, tinted icon pill.
    - **Typography contrast:** `title` ALWAYS renders in `var(--fg)` (`--fs`, weight `600`); `body` renders in `var(--fg)` (`--fs`, weight `400`, inline code `--l`, links `--link`, bullet list indented `var(--s4)`). Never reduce text opacity or paint body text in low-contrast yellow/amber/green hues on tinted surfaces.
- **Layout, spacing & tap targets (`render/tap-target >= 44 × 44 px`):**
  - Persistent in-flow block (never floating glass like `Toast`), full width of its column, `padding: var(--s3) var(--s4)`, `margin: var(--seam) 0`.
  - Desktop (`>= 600 px`): grid `[28px icon] [minmax(0, 1fr) content] [auto trailing]`. When `body` is absent (compact single-line banner), `actions` sit inline on the trailing edge before `×`; when `body` is present, `actions` render in a wrapping row (`gap: var(--s2)`) below `body` aligned with `title` start, while `×` stays pinned top-end.
  - Phone (`<= 599 px`): `actions` always wrap cleanly below `body` (or below `title` when compact), never overflowing horizontally.
  - Every `actions` button and the `×` dismiss button MUST measure `>= 44 px` tall (and `>= 44 × 44 px` for icon-only `×`) at both 390 px and 1440 px so `render/tap-target` passes everywhere.
- **Accessibility:**
  - `tone == bad` → `role="alert"`; `info` / `ok` / `warn` → `role="status"`.
  - Outer element carries accessible name referencing `title` (`aria-labelledby`). Leading icon is `aria-hidden="true"`. Dismiss button is a `<button>` named `"Dismiss <title>"` (localized via theme words).

### 2. `Skeleton` (`type: "skeleton"`, `crates/blocks/src/kind/core/skeleton.rs`)

- **Wire (`SCHEMA_VERSION = 3`, additive):**
  - `words!(SkeletonVariant { Line, Text, Rect, Circle, Card, List, Table })`.
  - `words!(SkeletonWidth { Xs, Sm, Md, Lg, Full })` (scale hints: `xs` = 25%, `sm` = 40%, `md` = 65%, `lg` = 85%, `full` = 100%; for `circle`, diameter tokens `24 / 32 / 40 / 56 / 72 px`).
  - `words!(SkeletonHeight { Xs, Sm, Md, Lg, Xl })` (height tokens `--sk-h-xs: 12px`, `--sk-h-sm: 16px`, `--sk-h-md: 44px`, `--sk-h-lg: 120px`, `--sk-h-xl: 200px`).
  - `Skeleton { id?: String, variant?: SkeletonVariant, lines?: u8, rows?: u8, columns?: u8, width?: SkeletonWidth, height?: SkeletonHeight, label?: String, fallback?: Fallback }`.
  - Defaults: `variant` = `Line`; `lines` = `3` for `text`, `2` for `card`; `rows` = `4` for `list`, `5` for `table`; `columns` = `4` for `table`.
- **Validation (`Fit::UNFIT`):**
  - `lines == Some(0)` or `lines > Some(12)` is unfit.
  - `rows == Some(0)` or `rows > Some(20)` is unfit.
  - `columns == Some(0)` or `columns > Some(8)` is unfit.
  - `label == Some("")` (empty string when explicitly set) is unfit.
- **Preset geometries (layout-stable, zero CLS):**
  - `line`: single bone (`height: var(--sk-h-sm)` or `height` hint, width from `width` hint defaulting to `full`, `border-radius: var(--r-row)`).
  - `text`: vertical stack of `lines` bones (`gap: var(--s2)`), deterministic ragged widths cycling `100%`, `92%`, `86%`, with the final line `68%` (when `lines > 1`).
  - `rect`: block bone (`width` default `full`, `height` default `lg` = 120 px, `border-radius: var(--radius)`).
  - `circle`: circular bone (`width` default `md` = 40 px, `border-radius: var(--r-pill)`).
  - `card`: `--card` container (`padding: var(--s3)`, `border-radius: var(--radius)`, respecting `frames: line` 1 px `--edge` vs `frames: fill` borderless): header row (small circle + `48%` title bone + `18%` trailing meta pill) + `lines` ragged body bones.
  - `list`: `rows` hairlined rows (`1 px --line` dividers, each `min-height: var(--hit)`): `32 px` leading circle + two stacked text bones (primary cycling `68% / 82% / 54% / 74%`, secondary `42% / 46% / 36% / 40%`) + trailing `14%` value bone.
  - `table`: header band (`columns` muted bones over `1 px --edge`) + `rows` hairlined rows of `columns` aligned bones. At `<= 599 px`, collapses cleanly to 2 visible columns (or stacked card-row bones) with zero horizontal overflow.
- **Shimmer & Reduce Motion (strictly token-only):**
  - Base bone fill: `var(--line)` on `--bg`, and `color-mix(in oklab, var(--edge) 65%, var(--card))` inside `--card` so bones stay legible in both light and dark schemes across all 5 looks.
  - Shimmer band: `::after` overlay sweeping `transform: translateX(-100%)` to `translateX(100%)` over `calc(var(--enter) * 10 * var(--motion, 1))` (~1.6 s) `linear infinite` using `linear-gradient(90deg, transparent, color-mix(in oklab, var(--fg) 7%, transparent), transparent)`. Compositor-only `transform` (zero `background-position` repaint).
  - **Reduce Motion (all 3 triggers disable shimmer completely):**
    1. `@media (prefers-reduced-motion: reduce)` → `::after { display: none }`, `animation: none`.
    2. `look.still` / `look.motion == 0` (e.g. `terminal` look) → renderer sets `data-still` / `motion == 0` guard hiding `::after` so zero flicker or snap occurs.
    3. SwiftUI `accessibilityReduceMotion` and desktop `reduced_motion` paint static rounded bones with zero animation timer.
- **Accessibility:**
  - Outer container has `role="status"`, `aria-busy="true"`, and `aria-label={label ?? localized("Loading…")}` (`"กำลังโหลด…"` in `th`). Every inner bone element is `aria-hidden="true"` and non-focusable.

### 3. `Screen` Loading / Error Pattern (`guard/state-fixtures`)

- Compose directly in `Screen.blocks` (no duplicate wire fields on `Screen`), with optional additive Rust builder helpers `Screen::loading(title, blocks)` and `Screen::error(title, alert)` in `crates/blocks/src/kind/core/screen.rs`:
  - `<screen>-loading.json`: matches the live screen's header/width/columns using `Skeleton` presets (`card`, `list`, `table`).
  - `<screen>-error.json`: places a persistent `Alert` (`tone: "bad"`, descriptive `body`, primary `Retry` + optional secondary action) inside `Screen.blocks`.
  - Live degraded state (`<screen>.json`): places a dismissible `Alert` (`tone: "warn"`, `actions`, `dismiss`) directly above live `Stat` / `List` blocks.

### 4. Four-Renderer Parity, Fixtures, Codegen & Skill

- **Web DOM (`web/src/render/kind/{alert,skeleton}.ts` + `web/src/css/kind/{alert,skeleton}.css`) & React (`web/react/src/kinds/{alert,skeleton}.ts`):** identical DOM structure, tokens, ARIA roles/names, local + action dismiss state, and Reduce Motion CSS.
- **Static `site` (`crates/blocks/src/site/kind/{alert,skeleton}.rs`):** renders `Alert` (with `<form>` / `<a>` for actions and action-based dismiss; omits local-only JS dismiss button when no JS) and static `Skeleton` bones (`aria-busy="true"`, zero JS), plus `site` kind documentation pages for `alert` and `skeleton`.
- **SwiftUI (`swift/Sources/BlocksUI/Kind/{Alert,Skeleton}.swift`):** native `Alert` banner using SF Symbols (`info.circle`, `checkmark.circle`, `exclamationmark.triangle`, `exclamationmark.octagon`, `xmark`), `Markdown`/attributed inline body, `>= 44 pt` tap targets, and VoiceOver announcement on `bad`; `Skeleton` using `GeometryReader`-free `LinearGradient` shimmer offset masked to rounded shapes, disabled when `@Environment(\.accessibilityReduceMotion)` or `look.motion == 0`.
- **Desktop egui (`crates/blocks-desktop/src/draw/{alert,skeleton}.rs`):** draws tinted rounded callouts, vector icons from `theme/icon.rs`, and `Skeleton` bones (`ctx.animate_value_with_time` sweep gated off when `reduced_motion` or `motion == 0`), routing every text/label strictly through `bidi` and `words` with AccessKit roles (`Alert`/`Status`) and names.
- **Samples, stress fixtures, codegen & skill:**
  - Add canonical `sample()` functions in `alert.rs` and `skeleton.rs`.
  - Add `fixtures/blocks/alert.json` and `fixtures/blocks/skeleton.json` plus stress fixtures (`empty`, `long-text`, `many-row` per the Kind table), tested at 390 px and 1440 px in light + dark across curated looks with `blocks check --render` (zero `render/contrast`, `render/tap-target`, `render/overflow`, `render/overlap` findings) plus a Reduce Motion test pinning static `Skeleton`.
  - Run `just gen` to update JSON schema, TypeScript/Swift bindings, and `skill/blocks/` (registering `alert` and `skeleton` in `docs/guard/` with guidance: `Alert` vs `Toast` for persistent in-flow vs ephemeral action feedback; `Skeleton` for loading state fixtures).
  - **`For apps` PR line:** `New v3 core kinds: alert (persistent inline callout banner) and skeleton (composable loading placeholders); strictly additive, no change to existing kinds.`

## Stand-ins

Every stand-in is visibly marked `⚠ STAND-IN` in the rendered images. Both are the new core kinds built by [blocks#1136](https://github.com/jirathip-dev/blocks/issues/1136) itself, so no separate issues were filed:

- **`Alert` inline callout banner (`alerts-gallery`, `desk-states`):** Blocks does not yet have `type: "alert"` (per-tone tinted wash for `info`/`ok`/`warn`, semantic leading icon badge, top-end `×` dismiss control, and `role="alert"`/`"status"`). Drawn with `card` (`dot`, `tone`, `badge`, rich `text` markdown body, and `buttons`) to show tone hierarchy, compact vs multi-line wrapping, and light/dark contrast. Built by [blocks#1136](https://github.com/jirathip-dev/blocks/issues/1136).
- **`Skeleton` loading placeholders (`skeleton-variants`, `desk-states`):** Blocks does not yet have `type: "skeleton"` (rounded placeholder bones, 7 presets, `aria-busy="true"`, and Reduce-Motion-aware `translateX` shimmer). Drawn with muted `list` rows, `card`, `stat`, and `table` silhouettes to show preset layout, zero-CLS alignment against live `/desk`, and 1440 → 390 responsiveness. Built by [blocks#1136](https://github.com/jirathip-dev/blocks/issues/1136).

## blocks check

Ran `blocks check --all --render` from `docs/design/skeleton-alert/` against `screens/` using the repo's `blocks` CLI and `web/shot/cli.ts`:

```sh
blocks check --all --render
```

`3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`

## Files

- **Screens:** `screens/alerts-gallery.json`, `screens/skeleton-variants.json`, and `screens/desk-states.json`.
- **Look:** `clean.css`, generated directly from `site/looks.json` (`clean` key, which includes `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. Zero hand-written CSS and zero ad-hoc tokens.
- **Renders:** 12 PNGs (`{alerts-gallery,skeleton-variants,desk-states}-{light,dark}-{1440,390}.png`) drawn by `web/shot/cli.ts` (Playwright WebKit on `web/dist`) at `1440 × 900` and `390 × 844` in Clean light and Clean dark. No clip (per `.drover/design.md`, shimmer and Reduce Motion are specified as states and rules above).

## Renders

`1136-skeleton-alert/` at 255947d
