## Summary

Decision: prose text derives its heading scale, paragraph rhythm, list indents, blockquote padding, and code or table gaps from three proportional knobs (size, leading, and flow) with container-aware defaults: compact inside chat bubbles, side inspectors, and tool bodies; balanced body inside cards, sections, and modals; and airy doc with a readable line measure on standalone reading surfaces. Streaming prose enforces a top-only spacing rule (zero bottom margin on every part), a line-height-neutral caret, and reserved single-line height on empty streams and code blocks so appending headings, nested lists, or code never shifts already-settled lines.
Screens: container-aware defaults across chat, ops dashboard, and standalone doc; the full three-knob scale matrix with explicit override rules; and the four-step layout-stable streaming progression, each in Clean light at 1440 and 390.
Open questions: (1) Should standalone top-level prose directly under a screen default to the airy doc preset (recommended) while cards and sections default to body and chat bubbles default to compact, or should every non-chat surface default to body unless doc is opted into? (2) Should themes be able to tune the three preset triples via an optional prose entry in style files (recommended), or stay fixed to the built-in presets with per-block overrides only?

## Images

| Image | What it shows |
|---|---|
| `surfaces-light-1440.png`, `surfaces-light-390.png` | Container-aware defaults with zero extra props across the three core surfaces: a chat `message` bubble (`compact`: `0.95 / 1.40 / 0.50`), an ops dashboard section and `card` (`body`: `1.00 / 1.55 / 0.75`), and a standalone reading surface (`doc`: `1.125 / 1.65 / 1.00`, `65ch` measure). At 1440 the three surfaces compare side by side above an ops card; at 390 they stack cleanly. |
| `knobs-light-1440.png`, `knobs-light-390.png` | The 3-knob derivation table showing exact computed wide (`--fs = 14 px`) and phone (`--fs = 16 px`) metrics for `compact`, `body`, `doc`, and a partial override (`{ preset: "doc", flow: 0.65 }`), paired with the additive v3 `Text.rhythm` wire contract and clamping bounds (`size`, `leading`, `flow`). |
| `streaming-light-1440.png`, `streaming-light-390.png` | Four layout-stable streaming states of an agent `message` with `streaming: true`: (1) empty `parts: []` reserving exact `1lh`, (2) `h2` settled while `p` streams with top-only `0.38 × F` gap (`0 px` delta on `h2`), (3) nested list + code fence appending with zero `:has(+[data-depth])` margin collapse and pre-reserved code chrome, and (4) stream settled (`streaming: false`) with `0 px` caret-removal drop and steady reduced-motion caret. |

## Reuse

- **No new block kind:** extends existing `Text` (`crates/blocks/src/kind/core/text.rs`) with one optional additive v3 field (`rhythm`); existing `parts`, `markdown`, `text`, `streaming`, `style` (`body` / `footnote`), `size`, `weight`, `font`, `tone`, `center`, and `top` keep their exact wire shapes and semantics.
- **Containers already in Blocks:** container-aware presets bind directly to existing `Message` (`.msg > .mb`, SwiftUI `@Environment(\.inBubble)` generalized to `@Environment(\.proseContext)`), side inspector (`.scr-side.insp`), opened `Tool` body (`.tob`), `Card` (`.card`), `Section` (`.sec`), `Modal` (`.md`), and top-level `Screen` (`.scr > .prose`).
- **Tokens & look axes:** derives from existing `--fs` (which already scales via `Sizes::Fit` at `13 px` and `Sizes::Readable` at `14 px` wide / `16 px` phone), `--fs-meta`, `--s1`–`--s4`, `--mark` (`3 px`), `--edge`, `--line`, `--card`, `--fg`, `--mute`, `--l`, `--radius`, `--ctl`, `--build`, and `--motion`. No new colour tokens or raw pixel sizes in renderers.

## Rules impl follows

### Schema (strictly additive v3, `SCHEMA_VERSION = 3`)

- **On `Text` (`crates/blocks/src/kind/core/text.rs`):**
  - Add `rhythm: Option<ProseRhythm>` (skipped when `None`, zero wire break).
  - `words!(ProsePreset { Compact, Body, Doc });`
  - `wire! { pub struct ProseKnobs { preset: Option<ProsePreset>, size: Option<Number>, leading: Option<Number>, flow: Option<Number> } }`
  - `#[serde(untagged)] pub enum ProseRhythm { Preset(ProsePreset), Knobs(ProseKnobs) }`
  - Validation in `Text::unfit`: reject non-finite or out-of-range knobs (`size` outside `0.75..=2.0`, `leading` outside `1.15..=2.2`, `flow` outside `0.25..=2.0`), and reject `rhythm` on plain single-line `Text.text` blocks that hold neither `parts` nor `markdown`. Renderers also clamp incoming values to those exact bounds at the edge.
- **On `Style` (`crates/blocks/src/theme/style.rs`, optional):**
  - Add optional `prose: Option<ProseTheme>` (`compact`, `body`, `doc` optional `{ size, leading, flow }` triples, defaulting to the canonical table below when omitted so all existing `style.json` / `looks.json` files stay valid).
- **`just gen` & PR note:** regenerate schema, TS types, Swift types, and shared prose constants via `just gen`, and include a `For apps:` line noting optional `text.rhythm` and `style.prose` (zero breaking change when omitted).

### Shared 3-knob math (single source of truth across all 4 renderers)

Define canonical presets and derivation constants once in Rust (e.g. `crates/blocks/src/theme/prose.rs`) and emit them via `just gen` to TypeScript (`web/src/gen/schemes.ts` or `web/src/gen/prose.ts`) and Swift (`swift/Sources/Blocks/Gen/Prose.swift`):

| Preset | `size` | `leading` | `flow` | Default containers |
|---|---:|---:|---:|---|
| `compact` | `0.95` | `1.40` | `0.50` | `message` bubble, side inspector (`.scr-side.insp`), opened `tool` body |
| `body` | `1.00` | `1.55` | `0.75` | `card`, `section`, `modal`, default fallback |
| `doc` | `1.125` | `1.65` | `1.00` | standalone `Text` with `parts` directly under `screen` (and `rhythm: "doc"`) |

Precedence: explicit `{ size, leading, flow }` knob > explicit `preset` > container default (overridden by `style.prose` if a theme defines custom preset triples).

From base font size `B` (`--fs` on web/site, readable base size on SwiftUI and desktop) and resolved `(size, leading, flow)`:

- **Base units:**
  - Body size: `S = B × size`
  - Line height: `L = S × leading`
  - Flow unit: `F = L × flow`
  - Heading scale factor: `k = 0.45 + 0.55 × clamp(flow, 0.25, 1.5)`
- **Heading sizes (`h1`–`h4`; `h5`–`h6` clamp to `h4`):**
  - `h1 = S × (1 + 0.68 × k)`, line-height `1 + (leading - 1) × 0.35`, weight `650`, tracking `-0.02em`
  - `h2 = S × (1 + 0.42 × k)`, line-height `1 + (leading - 1) × 0.35`, weight `650`, tracking `-0.02em`
  - `h3 = S × (1 + 0.22 × k)`, line-height `1 + (leading - 1) × 0.55`, weight `600`, tracking `-0.01em`
  - `h4`–`h6 = S × (1 + 0.08 × k)`, line-height `1 + (leading - 1) × 0.55`, weight `600`, tracking `0`
- **Top-only block gaps (strictly `margin-bottom: 0` on every child; `:first-child` has `margin-top: 0`):**
  - Standard sibling (`p`, `ul`/`ol`, `blockquote`): `0.65 × F`
  - Heading after any sibling: `h1 = 1.35 × F`, `h2 = 1.15 × F`, `h3`–`h6 = 0.90 × F`
  - Any sibling immediately after a heading (`h1`–`h6 + *`): `0.38 × F`
  - Before `.pcode` or `.ptable`, and non-heading sibling immediately after `.pcode` or `.ptable`: `0.85 × F`
  - Before `hr`, and non-heading sibling immediately after `hr`: `1.00 × F`
  - Nested sub-list (`[data-depth]`) after a list or sub-list: `0.22 × F` (no `:has(+[data-depth])` bottom-margin mutation)
- **Indents, quotes, code, tables, and measure:**
  - List indent per level: `I = S × (1.15 + 0.35 × clamp(flow, 0.25, 1.5))`; list item vertical gap `0.22 × F`; nested depth `d` indents by `d × I`
  - Blockquote: `padding-inline-start = 0.85 × I`, `padding-block = 0.15 × F`, leading border `var(--mark)` (`3 px`) solid `var(--edge)` across all 4 renderers
  - Code block: font size `0.88 × S`, `<pre>` padding `block = max(var(--s2), 0.45 × F)` and `inline = max(var(--s2), 0.65 × I)`
  - Prose table: font size `0.92 × S`, cell padding `block = max(var(--s1), 0.22 × F)` and `inline = max(var(--s2), 0.45 × I)`
  - Reading measure: `doc` preset caps line width at `65ch` (`~42 × S` on SwiftUI/desktop) when standalone; `compact` and `body` fill their container (`100%`)
  - Markdown `Text` (`Text.markdown` without `parts`): inherits `--pr-size`, `--pr-leading`, and `.pcode` gaps from the same container/explicit rhythm; `Text.style == "footnote"` retains `--fs-meta` muted styling unless `rhythm` is explicitly set.

### Layout-stable streaming (`streaming: true`)

1. **Top-only spacing invariant:** every child block has `margin-bottom: 0`; all inter-block spacing lives solely on the incoming sibling's top margin (or pre-part spacer in SwiftUI/egui). Delete the old `.prose :is(ul,ol):has(+[data-depth])` bottom-margin rule so appending a nested list, heading, quote, table, or code block causes `0 px` displacement on any settled block above it.
2. **Line-box-neutral caret:**
   - Web/site: inline caret `::after` uses `width: 0.45em; height: 0.92em; margin-inline-start: 0.18em; vertical-align: -0.08em; line-height: 0;` so it scales with the active block (`h1`, `p`, `code`, `td`) and stays strictly inside `1lh`, causing `0 px` line-height change when moving to a new block or disappearing on `streaming: false`.
   - SwiftUI: draw the caret with fixed line-box metrics (`0.45em × 0.92em`, no glyph fallback metric shift) and explicit line spacing `(L - S)`.
   - Desktop egui: size the caret from the active part's resolved font height (`0.92 × font_size`), never hardcoded `TextStyle::Body`.
3. **Reserved height on empty / rule-ending streams & opening code fences:**
   - `.prose[aria-busy=true]:empty` reserves exact `min-height: calc(var(--pr-size) * var(--pr-leading))` (`1lh`) so the first arriving character causes `0 px` vertical jump.
   - Streaming ending on `Part::Rule` reserves a `1lh` trailing caret slot at `margin-top: 1.0 × F`.
   - `Part::Code` paints its `.pcode-h` header bar at full height and sets `<pre>` `min-height: calc(0.88 * var(--pr-size) * var(--pr-leading))` on frame 1 so appending the first code line inside an empty fence never pops the box.
4. **In-place part identity & reduced motion:**
   - Web DOM (`grow()`), React (stable index keys + memoized settled parts), SwiftUI (`ForEach` by index with pure `gapBefore(prev, curr)`), and egui keep settled parts untouched.
   - Under `prefers-reduced-motion: reduce` / `accessibilityReduceMotion` / `look.still`, the caret stops blinking and stays steady solid `var(--l)` with identical geometry.

### Cross-renderer parity & tests

- **Web (DOM + React):** CSS custom properties (`--pr-size`, `--pr-leading`, `--pr-flow`) scoped on `.prose` / `.txt` via container selectors, `[data-rhythm="compact"|"body"|"doc"]`, and inline CSS variables only for explicit `{ size, leading, flow }` overrides. React adapter emits identical `data-rhythm` and custom-property style attributes.
- **Static `site` (`crates/blocks/src/site`):** emits identical `data-rhythm` and inline `--pr-*` custom properties in `site/kind/prose.rs` and `site/kind/text.rs`, sharing the exact same CSS rules with zero JS.
- **SwiftUI (`BlocksUI`):** `@Environment(\.proseContext)` (`compact` in `Message`/`Tool`/inspector, `body` in `Card`/`Section`/`Modal`, `doc` at root `Screen`) + `ProseMetrics.resolve(...)` reading generated Swift constants in `Prose.swift` and `Text.swift`.
- **Desktop egui (`crates/blocks-desktop`):** passes `ProseContext` through `Cx` and computes exact font sizes, line heights, indents, and top-only vertical gaps directly from `blocks::theme::ProseMetrics`; all text stays routed through `bidi` and `words`.
- **Fixtures & regression checks:** add fixtures at `390` and `1440` covering all 3 container presets, explicit `{ size, leading, flow }` overrides, and a scripted streaming sequence asserting `0 px` `y`-coordinate delta on every settled part across `append` frames; verify `blocks check --render` and measured look checks pass.

## Stand-ins

Each stand-in is visibly marked `⚠ STAND-IN` in the rendered images. All of them are built by [blocks#1090](https://github.com/jirathip-dev/blocks/issues/1090) itself, so no separate issue is filed:

- **Container-aware 3-knob scaling (`surfaces-light-{1440,390}.png`):** Blocks currently renders `.prose` with browser UA heading/list margins and flat spacing across `message`, `card`/`section`, and top-level `screen`. The stand-in notes mark where `#1090` applies the `compact`, `body`, and `doc` presets proportionally.
- **`Text.rhythm` field and theme `style.prose` (`knobs-light-{1440,390}.png`):** Blocks does not yet accept `rhythm` on `Text` or `prose` on `Style`; the screen shows the JSON wire contract and exact derived pixel table for `#1090`.
- **Top-only streaming spacing, `1lh` reservation, and `0.92em` caret (`streaming-light-{1440,390}.png`):** Blocks' current `prose.css` still hardcodes `1.5 * --fs` empty height, `var(--fs)` caret height, and `:has(+[data-depth])` bottom-margin resets; the four steps show the exact progression and invariants `#1090` implements.

## blocks check

Ran `blocks check --all --render` from `docs/design/prose-rhythm` against `screens/` using `blocks-cli` and `web/shot/cli.ts`:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/surfaces.json`, `screens/knobs.json`, and `screens/streaming.json`.
- **Look:** `clean.css` generated from `site/looks.json` (`clean` key, which carries `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. No hand-written CSS and no ad hoc tokens.
- **Renders:** 6 PNGs (`surfaces-light-1440.png`, `surfaces-light-390.png`, `knobs-light-1440.png`, `knobs-light-390.png`, `streaming-light-1440.png`, `streaming-light-390.png`) drawn by `web/shot/shot.ts` (Playwright WebKit on `web/dist`) in Clean light at `1440 × 900` and `390 × 844`. No clip (per `.drover/design.md`, streaming progression is drawn as 4 states and specified in text above).

## Renders

`1090-prose-rhythm/` at b6e8d41
