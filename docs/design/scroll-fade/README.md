## Summary

Decision: overflowing horizontal strips (avatar rows, single-line chip strips, attachment strips, and wide or pinned tables) and scrollable chat or log viewports gain subtle 24 px edge fades that appear only on edges with hidden content and clear once scrolled to that edge, using alpha masks and theme surface tokens with zero hard-coded colours. Chat and log screens with streaming replies automatically stay anchored at the bottom while within 48 px of the end, pause cleanly when the reader scrolls up without jumping as earlier blocks settle, and show a compact floating Liquid Glass Jump to latest pill above the composer that returns smoothly to the bottom and resumes following.
Screens: an ops dashboard showing horizontal strips and a wide pinned table, a live streaming chat screen anchored at the bottom, and the same chat screen paused above the fold with the Jump to latest pill, each in Clean light and dark at 390 and 1440.
Open questions: (1) Adding an optional single-line horizontal scroll flag (across) on choice strips to mirror horizontal lists, plus an optional follow flag on screens (auto-enabled on focus, floating-header, and streaming screens when unset) — are those the field names you want? (2) Should the Jump to latest pill show a quiet accent dot when new streamed text arrives while paused, without announcing every token to screen readers (recommended)?

## Images

| Image | What it shows |
|---|---|
| `ops-strips-light-390.png`, `ops-strips-dark-390.png`, `ops-strips-light-1440.png`, `ops-strips-dark-1440.png` | Ops dashboard (`Harbour ops`) covering the three horizontal overflow containers: an overflowing `list.across` avatar strip (22 tiles, overflowing at both 390 and 1440), a `choice` filter chip strip showing today's multi-line wrap alongside the `⚠ STAND-IN` spec for additive single-line `choice.across: true` with 24 px start/end alpha masks, and a 13-column `table` (`phone: "grid"`, `Run` pinned start, `State` pinned end) with the `⚠ STAND-IN` spec for 24 px `--card` inner-seam fades that start cleanly after pinned columns and vertical fades when scrolled |
| `chat-stream-follow-light-390.png`, `chat-stream-follow-dark-390.png`, `chat-stream-follow-light-1440.png`, `chat-stream-follow-dark-1440.png` | Chat/agent screen (`Pip`, floating Liquid Glass header + `composer` pill) in the **Following** state: earlier turns dissolve under the `#982` top fade mask, an active agent message streams text after a completed `Read` tool block, and the `⚠ STAND-IN` callout specifies bottom-anchored follow (within 48 px of bottom), automatic clearing of the 24 px bottom fade flush at the end, and keeping the Jump to latest pill hidden while following |
| `chat-stream-paused-light-390.png`, `chat-stream-paused-dark-390.png`, `chat-stream-paused-light-1440.png`, `chat-stream-paused-dark-1440.png` | Same chat/agent screen in the **Paused** state (> 48 px above bottom while reading an earlier `Check` cold-chain tool call): both top and bottom 24 px vertical fades are active because content exists on both sides, settling blocks above hold the reader's scroll position jump-free, and the `⚠ STAND-IN` card shows the compact floating Liquid Glass `↓ Jump to latest` pill centred 12 px above the composer |

## Reuse

- **No new block kind:** extends existing `screen` (`crates/blocks/src/kind/core/screen.rs`) and `choice` (`crates/blocks/src/kind/core/choice.rs`), and builds directly on `list.across`, `table` (`pin: "start" | "end"`, `.tbw`), `composer` attachment strip (`.cmp .th`), `message`, and `text.streaming`.
- **Floating header fade (`#982`):** reuses `screen.header.look = "floating"` (`72 px` phone / `64 px` wide top mask), gating it by actual scroll offset so it clears cleanly when scrolled to `scrollTop <= 2 px`.
- **Scroll-follow precedent:** aligns with `terminal`'s existing `following` + `scrollHeight - end` scroll preservation (`web/src/render/kind/terminal.ts`) and `screen.at` landing (`web/src/opened.ts`).
- **Surface & glass (`#924`):** the Jump to latest pill reuses the theme's `surface` axis (`--glass-tint`, `--glass-rim`, `--glass-shine`, `--glass-lift`, `--glass-blur` under `surface: glass`, with opaque `--card` + `1 px --edge` under reduced transparency; matching `solid`/`dashed` on other looks).
- **Tokens & motion:** uses existing `--bg`, `--card`, `--edge`, `--fg`, `--l`, `--s1`–`--s4`, `--hit`, `--ctl`, `--r-pill`, `--ring`, `--rise`, `--enter`, `--motion`, and `--ease`. Adds one built-in line icon `arrow-down` (SF Symbol `arrow.down`) in `crates/blocks/src/theme/icon.rs`, matching `send` (`arrow.up`) and `chevron-left` (`#982`).

## Rules impl follows

### Additive v3 schema (`SCHEMA_VERSION = 3`)

- Existing screens gain scroll-edge fades and chat/streaming scroll anchoring **automatically with zero schema changes**.
- **`choice.across: Option<bool>`** (default `false`, mirroring `list.across`): when `true` on chip/choice strips (`name` set, non-tiled), lays options in a single horizontal scrolling row (`flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none`) with automatic scroll-edge fades. When omitted or `false`, existing wrapping layout is unchanged.
- **`screen.follow: Option<bool>`** (optional): controls bottom-anchored streaming scroll follow. When omitted, auto-enables on screens with `focus: true`, `header.look == "floating"`, or containing `message` or `text.streaming == true` blocks. `true` explicitly enables follow + Jump to latest pill on any scrollable log/ops feed; `false` disables auto-follow.

### General scroll-edge fades (`scroll-fade`)

- **Covered containers:**
  1. `list` with `across: true` (horizontal).
  2. `choice` with `across: true` (horizontal).
  3. `composer` attachment thumbnail strip `.cmp .th` (horizontal).
  4. `table` viewport `.tbw` (horizontal between pinned columns, vertical between sticky `thead` and `tfoot`/bottom when overflowing `max-height: 70vh`).
  5. `screen` scrollable transcript `.scr > .msgs` and `follow: true` vertical viewports (vertical top + bottom).
- **Fade depth (token-driven, no raw sizes):**
  - Standard horizontal and vertical edge fade: `24 px` (`calc(var(--s4) + var(--s2))`).
  - Floating chat header top edge (`header.look == "floating"`): preserves `#982`'s `72 px` (`calc(var(--hit) + 2 * var(--s3))`) at `≤ 599 px` and `64 px` (`calc(var(--hit) + var(--s4))`) at `≥ 600 px`.
- **Conditional edge states (`2 px` epsilon for sub-pixel rounding):**
  - No overflow (`scrollSize <= clientSize + 2`): neither edge fades.
  - At start (`offset <= 2` and overflows): only trailing / bottom edge fades.
  - Mid-scroll (`offset > 2` and `remaining > 2`): both start/top and end/bottom edges fade.
  - At end (`remaining <= 2` and overflows): only leading / top edge fades.
  - Horizontal edges are logical (`inline-start` / `inline-end`), flipping automatically in RTL.
- **Theme-safe rendering (zero hard-coded colours):**
  - Horizontal strips (`list.across`, `choice.across`, `.cmp .th`) and `.msgs` transcript viewports use **alpha masking** (`mask-image: linear-gradient(...)` on web; `.mask { LinearGradient(...) }` on SwiftUI) so content dissolves cleanly over any surface token (`--bg`, `--card`, light or dark).
  - Wide/pinned `table` viewports draw pointer-events-none `24 px` inner-seam gradients from `--card` to `transparent` positioned immediately **after** pinned start columns (`left: <pinned-start-width>`) and immediately **before** pinned end columns (`right: <pinned-end-width>`), so pinned columns remain crisp and never fade. Vertical table fades sit directly below sticky `<thead>` and above sticky `<tfoot>` (or viewport bottom).
  - Desktop egui paints pointer-events-none vertex-alpha `Mesh` strips from `cx.look.bg(ui)` (or `cx.look.card(ui)` inside tables/cards) to `Color32::TRANSPARENT`, extending `crates/blocks-desktop/src/draw/screen/float.rs`.
- **Reduced motion:** edge fades themselves are stationary; state changes toggle without sliding or scaling (opacity-only or instant when `prefers-reduced-motion: reduce` / `--motion: 0` / `accessibilityReduceMotion`).

### Jump-free streaming scroll anchoring & "Jump to latest" pill

- **States:**
  - **`following` (default):** active on initial load (unless `screen.at` lands on a message > `48 px` above the bottom) and whenever `scrollHeight - clientHeight - scrollTop <= 48 px` (`calc(var(--hit) + var(--s1))`). While following, incoming streamed `text.parts`, appended `message` blocks, expanding `tool` blocks, and loaded attachments keep the bottom pinned immediately on the next frame (instant, no lagging smooth chase). The pill is hidden.
  - **`paused`:** entered only when **user scroll intent** (wheel, touch drag, scrollbar drag, PageUp/ArrowUp/Home) moves more than `48 px` above the bottom, or when `screen.at` opens higher up in history. Content growth alone never falsely pauses follow (measured via pre-mutation bottom distance + `ResizeObserver`). While paused:
    - Streamed updates below the viewport never move `scrollTop`.
    - Expanding blocks or settling images above the viewport preserve the visible reading offset (Web: `overflow-anchor: auto` on messages, `overflow-anchor: none` on the streaming tail, plus pre-patch scroll-height compensation when prepending or resizing above the first visible block; SwiftUI: stable block identity + scroll position preservation; desktop egui: first-visible-block Y-delta compensation).
    - The floating **"Jump to latest"** pill appears.
  - **`jumping`:** tapping the pill, activating it via keyboard, or sending a new message from the composer scrolls to the bottom (`smooth` normally; `instant` under `prefers-reduced-motion: reduce` / `--motion: 0`), hides the pill, and immediately resumes `following`. Manually scrolling back within `48 px` of the bottom also dismisses the pill and resumes `following`.
- **"Jump to latest" pill geometry, surface, motion & accessibility:**
  - **Placement:** centred (`justify-self: center`) floating overlay `12 px` (`var(--s3)`) above the composer pill / sticky footer / bottom safe area; wrapper `pointer-events: none`, pill `pointer-events: auto`, `z-index: 2` (above transcript + bottom fade, below popovers/modals).
  - **Size & shape:** `border-radius: var(--r-pill, 999px)`, `min-height: var(--hit)` (`44 px`) at `≤ 599 px` and `calc(var(--ctl) + var(--s2))` (`36 px`) at `≥ 600 px`, horizontal padding `var(--s3)`, internal gap `var(--s1)`.
  - **Content:** optional `6 px` (`calc(var(--s1) + var(--ring))`) `--l` unread dot when new streamed content arrived while paused (steady, no pulse under reduced motion) + `arrow-down` line icon (`16 × 16 px` / `var(--s4)`) + `"Jump to latest"` in `--fs-meta` medium `--fg` (case preserved).
  - **Surface:** theme `surface` axis (Liquid Glass under `surface: glass`; opaque `--card` + `1 px --edge` under reduced transparency).
  - **Motion:** enters/exits over `calc(var(--enter) * var(--motion, 1))` with `var(--ease)` using `opacity` + `translateY(var(--rise))` only; under reduced motion, opacity dissolve only with zero slide.
  - **Accessibility:** native `<button type="button">` with accessible name `"Jump to latest"` (or `"Jump to latest, new messages"` when unseen updates arrived while paused); removed from tab order (`hidden`) while `following`; never steals focus during streaming or announces every streamed token.

### Renderer parity & fixtures

- **Web (DOM + React):** shared scroll-fade observer (`scroll` + `ResizeObserver`, `2 px` epsilon, logical start/end & top/bottom attributes) and streaming scroll anchor controller shared between `web/src/render/kind/` and `web/react/src/kinds/`.
- **Static `site` HTML/CSS:** zero-JS progressive enhancement via CSS `@supports (animation-timeline: scroll())` masks for overflowing strips and viewports, falling back cleanly to static trailing/top edge fades where unsupported; `#latest` anchor link fallback without JS.
- **SwiftUI (`BlocksUI`):** reusable `.scrollEdgeFade(axes:)` view modifier (`ScrollGeometry` / preference fallback + `.mask` `LinearGradient`), `ScrollViewReader` + `.defaultScrollAnchor(.bottom)` with `following`/`paused` state tracking, and floating `.surface(look, radius: 44, floating: true)` Jump to latest pill with `accessibilityReduceMotion` and `accessibilityReduceTransparency`.
- **Desktop egui (`blocks-desktop`):** shared `scroll_fade` `Mesh` painter using `cx.look.bg(ui)` / `cx.look.card(ui)` across `list.across`, `choice.across`, `table`, and `screen`, plus per-screen `ScrollAnchor` state with above-viewport delta compensation and glass-parity Jump to latest pill routed through `bidi` and `words` with AccessKit label.
- **Fixtures at 390 and 1440 (light + dark):** overflowing `list.across`, single-line `choice.across`, wide pinned `table` (`phone: "grid"`), streaming chat following at bottom, streaming chat paused with Jump to latest pill, reduced motion, and RTL horizontal strip.

## Stand-ins

Each stand-in is visibly marked `⚠ STAND-IN` in the rendered images. Every missing piece below is built by this issue ([blocks#1089](https://github.com/jirathip-dev/blocks/issues/1089)); no separate issues were filed:

- **Scroll-edge fade masks on `list.across`, `choice.across`, and `table` (`ops-strips`):** Blocks does not yet draw general conditional start/end/top/bottom edge fades or pinned-column inner-seam fades. Shown as `⚠ STAND-IN` callouts directly beneath the real `list.across`, `choice`, and `table` blocks (`blocks#1089`).
- **Single-line horizontal `choice.across: true` (`ops-strips`):** `choice` currently wraps chip rows across lines; the mockup renders the real wrapping `choice` block paired with a `⚠ STAND-IN` note specifying single-line horizontal scroll with 24 px edge fades (`blocks#1089`).
- **Auto-follow scroll anchoring, conditional bottom fade, and floating Liquid Glass "Jump to latest" pill (`chat-stream-follow`, `chat-stream-paused`):** Blocks does not yet have bottom-anchored streaming follow, above-viewport jump compensation, or the floating `↓ Jump to latest` pill (including the `arrow-down` built-in line icon). Shown as `⚠ STAND-IN` cards above the real `composer` pill (`blocks#1089`).

## blocks check

Ran `blocks check --all --render` from `docs/design/scroll-fade` using the repo's `blocks-cli` and `web/shot/cli.ts` with `.blocks/guard.json` pointing at `screens/`:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/ops-strips.json`, `screens/chat-stream-follow.json`, and `screens/chat-stream-paused.json`.
- **Look:** `clean.css` generated from `site/looks.json` (`clean` key, which carries `surface: "glass"`) via `web/src/core/look.ts`'s `css()`, with zero hand-written CSS or ad hoc tokens.
- **Renders:** 12 PNGs drawn via `web/shot/cli.ts` (Playwright WebKit on `web/dist`) across light and dark schemes at 1440×900 and 390×844 (`{ops-strips,chat-stream-follow,chat-stream-paused}-{light,dark}-{390,1440}.png`). No clip (per `.drover/design.md`, motion and scroll states are drawn as states and specified in text above).

## Renders

`1089-scroll-fade/` at c6694b6
