## Summary

Decision: grounded answers pair inline numbered citation pills inside prose with a collapsible Sources footer strip that mirrors the trace rail's visual language, while a generic Carousel block adds horizontal snap-scrolling for mixed child blocks (cards, stats, charts, media) with token-based item widths, edge fades, desktop previous/next header buttons, touch swipe, and optional dots or counter indicators without touching Images. Citations stay strictly within one line height so streaming answers never jitter, clicking a pill expands and highlights its matching source entry, and all schema additions stay strictly additive on schema version 3.
Screens: a grounded chat reply showing inline citations, collapsed and expanded Sources strips, and streaming safety; a generic Carousel preview across comparison cards and mixed chart and inspection slides; and the additive schema contract with unmatched, empty, and long-path edge states. Each drawn in Clean light and dark at 1440 and 390.
Open questions: (1) Should the expanded Sources block stay a clean vertical hairlined list matching the trace rail (recommended), or also accept an optional horizontal strip layout for compact snippet-free source cards? (2) Should inline citation pills show a lightweight hover preview popover on desktop pointers when settled (recommended, suppressed while streaming), or navigate directly to the Sources strip on click only?

## Images

| Image | What it shows |
|---|---|
| `grounded-answer-light-1440.png`, `grounded-answer-dark-1440.png`, `grounded-answer-light-390.png`, `grounded-answer-dark-390.png` | Grounded agent answer coordinating with `#1093`'s collapsed trace rail above the prose and `#1090`'s layout-stable streaming prose. Left column shows inline `[1]`, `[2]`, `[3]` pills inside paragraphs and bullets paired with the collapsed `Sources` footer strip (`3 cited · prose.rs`, single `--hit` row mirroring `.tr-rail`). Right column shows the expanded `Sources` list with row 2 marked as the cited target after clicking `[2]`, plus a live `streaming: true` message proving inline citations stay line-box-neutral (`<= 1lh`). |
| `carousel-cards-light-1440.png`, `carousel-cards-dark-1440.png`, `carousel-cards-light-390.png`, `carousel-cards-dark-390.png` | Generic `Carousel` block across heterogeneous child blocks. Top band previews three equal-height regional deployment slides (`item_width: "medium"`, `peek: true`, `indicators: "dots"`), showing desktop `‹` / `›` header controls, `#1089` `--fade-d` trailing edge fade, and phone 82% width + 18% peek swipe affordance. Bottom band pairs a `chart` slide beside an inspection `list` slide (`item_width: "wide"`, `indicators: "counter"` `1 / 4`), confirming `Carousel` holds arbitrary blocks while `Images` stays untouched. |
| `wire-and-states-light-1440.png`, `wire-and-states-dark-1440.png`, `wire-and-states-light-390.png`, `wire-and-states-dark-390.png` | Strictly additive v3 wire table for `Span.cite`, `Text.sources`, `Sources`, and `Carousel` alongside validation rules (`Fit::UNFIT`) and shared tokens (`#1089`, `#1090`, `#1093`), followed by three edge-state panels: unmatched mid-stream `[4]` pill + empty `Sources`, empty/single-item `Carousel` auto-hiding redundant chrome (and `> 8` items auto-switching `dots` to `counter`), and long source-path wrapping + reduced-motion instant scrolling. |

## Reuse

- **Prose rhythm & streaming stability (`#1090`):** extends existing `Span` and `Text` (`crates/blocks/src/kind/core/prose.rs`, `text.rs`) without altering existing fields or retired `prose` alias. Citation pills derive from `#1090`'s `--pr-s`, `--pr-leading`, and `--pr-l` variables and obey top-only margins and `1lh` height invariants.
- **Trace rail `source` tokens (`#1093`):** `Sources` shares the exact container chrome (`1px solid var(--line)`, `--card`, `--radius`, `--hit` disclosure row, rotating `›`) and source row visual tokens (`.tr-src-idx` circular tabular index pill on `--edge`, `--link` title, `--mute` domain/path, trailing `↗`) so retrieval trace steps and cited answer sources read as one coherent system.
- **Scroll-fade tokens (`#1089`):** `Carousel` reuses `--fade-d` (`calc(var(--s4) + var(--s2))`), `--fade-dir` (RTL-aware), `data-fade-x="none" | "start" | "end" | "both"`, `observeScrollFade` (`web/src/pin.ts`), and static CSS `animation-timeline: scroll(self inline)` progressive enhancement.
- **Look & tokens:** uses `clean` (`site/looks.json`, `surface: "glass"`), existing semantic tokens only (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--fk-l`, `--link`, `--fs-meta`, `--font-code`, `--s1`–`--s4`, `--hit`, `--mark`, `--ring`, `--radius`, `--r-pill`, `--enter`, `--motion`, `--ease`). Zero new colour tokens or raw pixel sizes in renderers. `Images` stays 100% untouched and backward-compatible.

## Rules impl follows

### 1. Strictly additive v3 schema (`SCHEMA_VERSION = 3`)

- **`Span` (`crates/blocks/src/kind/core/prose.rs`):**
  - Add optional `cite: Option<u32>` (1-based index into a paired `Sources` block; omitted when `None`).
  - Older v3 clients ignore `cite` and render `Span.text` (apps may populate `text: "[1]"` as a graceful fallback; new renderers render the formatted citation number `cite` directly inside the pill so chrome stays uniform).
  - **Streaming safety (`Part::tail` & `Text::grow`):** `Part::tail()` MUST NOT return a `&mut String` inside a span with `cite.is_some()`. When `Text::grow` (Rust) or `grow()` (Web) appends `text` after a trailing citation span, it appends a fresh plain `Span { text, .. }` sibling instead of mutating the citation span.
- **`Text` (`crates/blocks/src/kind/core/text.rs`):**
  - Add optional `sources: Option<String>` naming an explicit target `Sources` block `id`. When omitted, inline citations automatically bind to the nearest sibling `Sources` block in the same container (`Message` / `Section` / `Card` / `Screen`), falling back to the first `Sources` block on the screen.
  - Validation in `Text::unfit`: reject any `Span` inside `parts` with `cite == Some(0)`.
- **`Sources` (`crates/blocks/src/kind/core/sources.rs`, `listed! { 47: Sources(Sources) = "sources" }`):**
  - `wire! { pub struct Source { index: u32, title: String, meta: Option<String>, snippet: Option<String>, tap: Option<Tap> } }`
  - `kind! { pub struct Sources { id: Option<String>, label: Option<String>, items: Vec<Source>, open: Option<bool> } }`
  - Validation in `Sources::unfit`: reject `index == 0`, duplicate `index` values within `items`, or blank `title` (`title.trim().is_empty()`). Empty `items: []` is valid (renders nothing / quiet empty state without crashing).
- **`Carousel` (`crates/blocks/src/kind/core/carousel.rs`, `listed! { 48: Carousel(Carousel) = "carousel" }`):**
  - `words!(CarouselWidth { Compact, Medium, Wide, Full });`
  - `words!(CarouselIndicator { None, Dots, Counter });`
  - `kind! { pub struct Carousel { id: Option<String>, label: Option<String>, items: Vec<Block>, item_width: Option<CarouselWidth>, peek: Option<bool>, indicators: Option<CarouselIndicator>, empty: Option<String> } }`
  - Validation in `Carousel::unfit`: reject nested `Block::Carousel`, `Block::Screen`, `Block::Modal`, and `Block::Nav` inside `items`.
  - **Container traversal:** include `Carousel.items` in `Block::children` / `Built::check` (unique block ids and unique action ids) and `patch` ops (`insert`, `remove`, `merge`, `replace`) so apps can stream or update individual slides in place.
- **Guard & skill updates:**
  - Update `lint/nesting` to allow `Card` inside `Carousel.items` and `Sources` inside `Message.blocks` and `Section.blocks`.
  - Update `web/shot/probe/tap-target.ts` inline-link exemption to cover `.prose a` (`p, li, td, blockquote, h1–h6`) so inline citation links never trigger false block-button tap-target failures.
  - Update `docs/guard/rules/components.md` (then `just gen` to regenerate `skill/blocks/rules/components.md`, schema, sample, TS types, and Swift types) documenting `sources` (vs `#1093` trace `source` steps) and `carousel` (vs `images`, `list` `across`, and `section` `columns`).
  - Include a `For apps:` line in the PR body noting strictly additive `Span.cite`, `Text.sources`, `sources`, and `carousel` with zero breaking changes.

### 2. Inline `Citation` pill geometry, interaction & streaming safety

- **Line-box-neutral pill (zero vertical jitter across `#1090` presets):**
  - Rendered as `<a class="pcite" href="#src-<sourcesId>-<index>" role="doc-noteref" aria-label="Citation <n>: <title>">` (or `<span class="pcite unmatched" role="doc-noteref" aria-label="Citation <n>">` when unmatched).
  - Exact proportions: `display: inline-flex; align-items: center; justify-content: center; font-size: 0.75em; line-height: 1; height: 1.35em; min-width: 1.35em; padding-inline: 0.35em; margin-inline-start: 0.15em; vertical-align: 0.12em; font-weight: 600; font-variant-numeric: tabular-nums; border-radius: var(--r-pill); background: var(--card); border: 1px solid var(--edge); color: var(--fk-l); text-decoration: none;`.
  - `0.75 × 1.35 = 1.0125em` stays strictly inside `1lh` even at minimum clamped `leading = 1.15`, guaranteeing `0 px` line-height shift when appended mid-stream or when `streaming` flips to `false`.
  - Hover/active: `background: var(--l); border-color: var(--l); color: var(--bg);`. Focus-visible: `outline: var(--ring) solid var(--l); outline-offset: 1px;`. Unmatched pill uses `color: var(--mute)` and upgrades live once its `Sources` block patches in.
- **Click / Enter / Hover behavior:**
  - Clicking or pressing Enter expands the paired `Sources` block if collapsed (persisting open state under `c.open` key `sources:<id>`), scrolls `#src-<sourcesId>-<index>` into view (`block: "nearest"`, `behavior: "instant"` under reduced motion), and sets `data-cited="true"` (`box-shadow: inset var(--mark) 0 0 var(--l)`, subtle `--line` wash for 1.2 s; static highlight under reduced motion).
  - Optional desktop pointer/focus preview popover (`.as-surface`, `max-inline-size: calc(var(--hit) * 7)`): shows index badge, title, `meta`, and 2-line `snippet`; dismissed on `Esc`/blur; **suppressed while `streaming: true`** so live tokens never trigger floating popovers.
  - Static `site` renderer emits plain `<a class="pcite" href="#src-<sourcesId>-<index>">` pointing at `<details>` source items with zero JS.

### 3. Collapsible `Sources` strip

- **Container:** `1px solid var(--line)`, `--card` fill, `--radius` corners; sits flush inside `Message.blocks` (`.mb > .srcs`) or standalone under `Text` / `Section`.
- **Collapsed header (`open: false`, default):**
  - Full-width disclosure `<button aria-expanded="false">` (static site: `<details><summary>`) with `min-height: var(--hit)`, `padding: 0 var(--s3)`, `gap: var(--s2)`.
  - Leading compact index badges (up to 3 circular tabular pills matching `.tr-src-idx`: `width: var(--s4); height: var(--s4); background: var(--bg); border: 1px solid var(--edge); border-radius: var(--r-pill); color: var(--fk-l)`), followed by label (`label ?? "<N> sources"` / `"1 source"` in `--fg`, `--fs-meta`, `font-weight: 500`, `tabular-nums`), optional truncated muted preview of first 2–3 domains/paths (`--mute`, hidden when expanded), and trailing `›` chevron rotating 90° on expand (`--enter`, `--motion`, `--ease`; instant under reduced motion).
- **Expanded entries (`open: true`):**
  - Hairlined vertical list (`border-top: 1px solid var(--line)` between entries) inside the `Sources` box; each entry carries `id="src-<sourcesId>-<index>"`, `min-height: var(--hit)`, `padding: var(--s2) var(--s3)`, `gap: var(--s2)`:
    - Leading circular tabular index pill (`--s4 × --s4`, `--bg` fill, `1px solid var(--edge)`, `--fk-l`).
    - Body (`flex: 1; min-width: 0`): `title` (`--link` when `tap` is set else `--fg`, `font-weight: 500`, `--fs-meta`), `meta` (`--mute`, `--fs-meta`, wraps cleanly onto a second line on 390 px without horizontal overflow), and optional `snippet` (`--mute`, `--fs-meta`, `line-height: 1.4`, 2-line clamp).
    - Trailing accessory (`width: var(--s4); color: var(--mute)`): `↗` for `tap.url`, `›` for `tap.action`, omitted when non-interactive.
    - Rendered as `<a>` (`tap.url`), `<button>` (`tap.action`), or non-interactive `<li>` (no `tap`).

### 4. Generic `Carousel` block (`carousel`)

- **Anatomy & roles:** outer `<section class="car" role="region" aria-roledescription="carousel" aria-label="<label ?? 'Carousel'>">`, optional header bar (`.car-h`), snap-scrolling track (`.car-track`), and optional pagination bar (`.car-ind`).
- **Token-derived slide widths & peek (zero raw pixels):**
  - Desktop (`>= 600px`, `--hit = 36px`): `compact = min(calc(var(--hit) * 6), 100%)` (216 px), `medium` (default) `= min(calc(var(--hit) * 8.5), 100%)` (306 px), `wide = min(calc(var(--hit) * 12), 100%)` (432 px), `full = 100%` (or `calc(100% - var(--s4) * 2)` when `peek: true`).
  - Phone (`< 600px`): `compact = 68%`, `medium = 82%` (~18% next-item peek), `wide = 88%`, `full = 100%` (or `92%` when `peek: true`).
  - Track: `display: flex; gap: var(--s3); align-items: stretch; overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none;`. Each slide wrapper `.car-item` sets `flex: none; scroll-snap-align: start;` and stretches its child block to equal height.
- **Edge fades (`#1089`):** track carries `data-fade-x="none" | "start" | "end" | "both"` driven by `#1089`'s `observeScrollFade` using `--fade-d` and `--fade-dir` (with CSS `animation-timeline: scroll(self inline)` fallback on static `site`).
- **Desktop arrows, keyboard & touch swipe:**
  - Header bar `.car-h` places optional quiet `label` at inline-start and two `--hit × --hit` round icon buttons (`‹` `"Previous item"`, `›` `"Next item"`, `--card`, `1px solid var(--edge)`, `--r-pill`) at inline-end — **never overlaid on top of slides** (zero `render/overlap` and zero obscured card content). Disabled cleanly at scroll start/end. Hidden at `< 600px` where touch swipe + peek lead.
  - Keyboard on focused track (`tabindex="0"`): `ArrowLeft` / `ArrowRight` step one slide (RTL-aware), `Home` / `End` jump to first/last slide.
  - Reduced motion (`prefers-reduced-motion: reduce`, `accessibilityReduceMotion`, `--motion: 0`): arrow and keyboard jumps use `behavior: "instant"`.
- **Pagination indicator (`indicators`, default `"dots"`):**
  - `dots` (when `items.len() <= 8`): centered non-interactive visual pills (`aria-hidden="true"`, active pill in `--l`, inactive in `--edge`) paired with `<span class="b-sr" aria-live="polite">Item <k> of <N></span>` — zero sub-44 px tap targets.
  - `counter` (explicit, or automatic fallback when `items.len() > 8`): compact tabular pill `<k> / <N>` (`--fs-meta`, `tabular-nums`, `--mute`, `--card`, `1px solid var(--edge)`).
  - `none`: indicator omitted.
  - **Auto-hide redundant chrome:** when `items.is_empty()` render the standard `.empty` box (`empty ?? "No items"`); when all slides fit (`scrollWidth <= clientWidth + 1`), hide prev/next buttons, edge fades (`data-fade-x="none"`), and pagination indicators.

### 5. Cross-renderer parity & tests

- **Web DOM & React (`web/`):** DOM renderer (`prose.ts`, `sources.ts`, `carousel.ts`) and React adapter (`web/react/src/kinds/`) emit identical classes, ARIA roles/names, `data-fade-x`, and `c.open` state keys; React keeps memoized settled prose parts stable across citation appends.
- **Static `site` (`crates/blocks/src/site/`):** emits `<a class="pcite" href="#src-...">`, `<details>`-based `Sources` (accessible and interactive with zero JS), and CSS scroll-snap `Carousel` with `#1089` scroll-driven inline fades.
- **SwiftUI (`swift/Sources/BlocksUI/`):**
  - `Prose.swift`: inline citation `AttributedString` link / badge attachment staying inside `ProseMetrics` line height; tap expands paired `Sources` and scrolls via `ScrollViewReader` (honoring `accessibilityReduceMotion`).
  - `Sources.swift`: `DisclosureGroup` / button header matching `Trace` source step tokens (`Font.monospacedDigit()`, circular index capsule, `Link`/action tap).
  - `Carousel.swift`: `ScrollView(.horizontal)` + `LazyHStack` + `.scrollTargetLayout()` + `.scrollTargetBehavior(.viewAligned)` + `#1089` `ScrollFade` modifier + macOS/iPadOS prev/next header buttons + keyboard arrow shortcuts + dots/counter indicator.
- **Desktop egui (`crates/blocks-desktop/`):** routes every label, citation pill, source row, and carousel label through `bidi` and `words`, with AccessKit roles/names and keyboard arrow stepping.
- **Fixtures & gates:** add core sample entries plus stress fixtures (empty, long-text, many-row) for `sources` and `carousel`, a scripted streaming citation test asserting `0 px` vertical delta across settled lines (`#1090`), and verify `just gen`, `skill/stale`, measured look checks, and `blocks check --render` pass cleanly in both light and dark modes at 1440 and 390.

## Stand-ins

Each stand-in is visibly marked `⚠ STAND-IN` in the rendered images. All of them are built by [blocks#1147](https://github.com/jirathip-dev/blocks/issues/1147) itself, so no separate issues are filed:

- **Inline `Span.cite` numbered pills (`grounded-answer-{light,dark}-{1440,390}.png`, `wire-and-states-{light,dark}-{1440,390}.png`):** Blocks does not yet have `Span.cite`; the fixtures use inline code spans `[1]`, `[2]`, `[3]`, `[4]` to show placement and reading rhythm while `#1147` implements the line-box-neutral `0.75em / 1.35em` rounded pill, hover preview, and click-to-source jump.
- **Collapsible `Sources` strip (`grounded-answer-{light,dark}-{1440,390}.png`):** Blocks does not yet have `type: "sources"`; the collapsed footer is drawn via a settled `tool` row (`3 cited · prose.rs`) and the expanded list via a hairlined `list` of `row`s with `badge: "cited"` marking the active target entry.
- **Generic `Carousel` track (`carousel-cards-{light,dark}-{1440,390}.png`):** Blocks does not yet have `type: "carousel"`; both bands use `section` (`columns: true`) with child lanes to preview equal-height multi-card and mixed chart/list slides while `#1147` implements horizontal snap-scrolling, `#1089` `--fade-d` edge fades, desktop `‹` / `›` header controls, phone peek, and `dots` / `counter` indicators.

## blocks check

Ran `blocks check --all --render` from `docs/design/citations-carousel` against `screens/` using the repo's `blocks-cli` and `web/shot/cli.ts`:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/grounded-answer.json`, `screens/carousel-cards.json`, and `screens/wire-and-states.json`.
- **Look:** `clean.css` generated from `site/looks.json` (`clean` key, `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. No hand-written CSS and no ad hoc tokens.
- **Renders:** 12 PNGs (`grounded-answer-{light,dark}-{1440,390}.png`, `carousel-cards-{light,dark}-{1440,390}.png`, `wire-and-states-{light,dark}-{1440,390}.png`) drawn by `web/shot/cli.ts` (Playwright WebKit on `web/dist`) in Clean light and dark at `1440 × 900` and `390 × 844`. No clip (per `.drover/design.md`, streaming, expand/highlight, and swipe/arrow transitions are specified as states and rules above).

## Renders

`1147-citations-carousel/` at e61bd1d
