## Summary

Decision: chat screens gain a transparent floating header over a top fade mask where the avatar (or a stacked group cluster) stays pinned while the title pill hides during scroll and returns when scrolling stops, alongside round Liquid Glass back and trailing action buttons. Screens with search hide the search field above the scroll top at rest on a phone, reveal it on pull-down directly above the pinned avatars strip so focusing causes zero layout jump, and open the same top slot on wide screens from a round search button or Command-K / Command-F; typing swaps the list for Chats name hits above Messages snippet hits.
Screens: the transcript scrolled under the floating Liquid Glass header, the same floating header at rest, and pull-down search on the chat list above the pinned avatars strip, each in Clean light and dark at 390 and 1440 with no stand-in cards.
Open questions: (1) Grouping the new fields under optional header and search objects on screen (recommended) rather than adding several flat top-level fields — OK? (2) On wide screens that already have a layout command bar on Command-K, should Command-F open chat search while Command-K stays with the command bar (recommended)?

## Images

| Image | What it shows |
|---|---|
| `chat-scrolled-light-390.png`, `chat-scrolled-dark-390.png`, `chat-scrolled-light-1440.png`, `chat-scrolled-dark-1440.png` | `#920` transcript scrolled underneath the transparent floating header on `#924` Liquid Glass: earlier lines dissolve cleanly through the 72 px (phone) / 64 px (wide) top fade mask with no opaque bar, while the round glass back button, pinned Pip avatar, frosted glass `Pip` title pill (shown settled after a 240 ms pause; hides via transform + opacity while actively scrolling), and round glass Call button float over the transcript above the floating glass composer pill |
| `chat-rest-light-390.png`, `chat-rest-dark-390.png`, `chat-rest-light-1440.png`, `chat-rest-dark-1440.png` | `#920` the exact same floating `#924` Liquid Glass header at rest over clean background: round glass back button (44 px at 390, 36 px at 1440), pinned centre Pip avatar (40 px at 390, 36 px at 1440), glass `Pip` title pill, and round glass Call button, with the transcript starting calmly below (`Today / 14:16`) and the floating glass composer pill pinned at the foot |
| `search-pulldown-light-390.png`, `search-pulldown-dark-390.png`, `search-pulldown-light-1440.png`, `search-pulldown-dark-1440.png` | `#955` pull-down search revealed carrying the 2026-12-10 owner amendment: the frosted `#924` Liquid Glass search pill (`Search chats and messages`) and `Cancel` sit at the very top of the scroll view, directly above the Telegram-style pinned avatars strip (including the 3-avatar `Crew` group cluster) and flat hairline-divided `Chats` list, so focusing causes zero layout jump on both phone and desktop |

## Reuse

- **No new block kind:** both `#920` and `#955` extend the existing `screen` kind (`crates/blocks/src/kind/core/screen.rs`). Existing `title`, `back`, `actions`, `narrow`, `focus`, and `blocks` keep their meanings.
- **Avatar & group stack (`#911`):** header avatars reuse `Figure` (`crates/blocks/src/kind/parts.rs`). On SwiftUI, each header `Figure` passes through the existing `AppBlocks.figure` slot (`swift/Sources/BlocksUI/AppBlocks.swift`, alongside `AppBlocks.avatar` for message rows) first so apps like Cooee can mount a live Metal view with no new extension protocol, falling back to standard `Figure` drawing.
- **Glass & surfaces (`#924`):** the floating back circle, trailing action circle, title pill, composer pill, and top-of-scroll search pill wear the theme's `surface: glass` material (`backdrop-filter: blur(20px) saturate(160%)`, 78 % `--card` tint / 92 % no-blur fallback, 1 px light rim, 1 px top specular bevel, soft floating shadow), while chat list rows stay flat hairline-divided under `frames: fill`.
- **Search & results:** pull-down search reuses `SearchField`'s debounce (`typing()` in `web/src/core/field/match.ts`), `search` built-in line icon (`web/src/gen/schemes.ts`), and standard `Section` + `List` + `Row` blocks for `Chats` and `Messages` results, plus `List.empty` for zero hits.
- **Tokens & motion:** uses existing `--bg`, `--card`, `--paper`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--g`, `--cat-*`, `--hit`, `--ctl`, `--r-pill`, `--s1`–`--s4`, `--rise`, `--enter`, `--motion`, and `--ease`. No new colour tokens or raw sizes.

## Rules impl follows

### Schema (additive, on `Screen`)

- **`screen.header: Option<ScreenHeader>`** with `look: Option<HeaderLook>` (`bar` default, `floating`) and `figures: Option<Vec<Figure>>` (1 figure = single avatar; 2+ = overlapping group cluster).
- **`screen.search: Option<ScreenSearch>`** with `action: String`, `placeholder: Option<String>` (default `"Search"`), `value: Option<String>`, and `results: Option<Vec<Block>>`.

### `#920` Floating scroll-fade chat header

- **Transparent overlay & fade mask:** when `header.look == "floating"`, `screen` draws no opaque bar or bottom border. The floating chrome overlays the top of the scrolling transcript (`pointer-events: none` on the wrapper, `pointer-events: auto` on controls). The transcript applies a top fade mask (`72 px` tall at ≤ 599 px, `64 px` at ≥ 600 px) dissolving scrolled content smoothly to transparent under the top edge (`mask-image: linear-gradient(to bottom, transparent 0, black <h>)` on web; `.mask` top `LinearGradient` on SwiftUI; top `--bg` alpha gradient in desktop egui), plus a matching bottom fade so transcript lines dissolve cleanly before the floating composer pill.
- **Pinned centre stack:**
  - Single avatar: `40 px` circle at ≤ 599 px, `36 px` at ≥ 600 px, centred between leading and trailing controls.
  - Group stack (2+ figures): up to 3 overlapping `32 px` circles (`-10 px` horizontal overlap, `2 px` `--bg` cutout ring), centred as one pinned cluster.
  - Avatar / cluster never hides on scroll.
- **Title pill:** `screen.title` renders inside a compact pill (`border-radius: var(--r-pill)`, `as-surface`, `padding: var(--s1) var(--s3)`, `--fs-meta` medium `--fg`, case preserved) centred directly beneath the avatar.
  - At rest (`scrollTop <= 8 px` or scroll idle): `opacity: 1`, `transform: translateY(0) scale(1)`.
  - While actively scrolling past `scrollTop > 16 px`: hides to `opacity: 0`, `transform: translateY(calc(-1 * var(--rise))) scale(0.92)` over `calc(var(--enter) * var(--motion, 1))` with `var(--ease)` (animating `transform` and `opacity` only).
  - Returns smoothly `240 ms` after scrolling stops (or immediately on returning to `scrollTop <= 8 px`).
  - **Reduced motion** (`prefers-reduced-motion: reduce` / SwiftUI `accessibilityReduceMotion`): swaps visibility via **plain `opacity` dissolve only — zero vertical slide and zero scale**.
  - **Reduced transparency** (`prefers-reduced-transparency: reduce` / SwiftUI `accessibilityReduceTransparency` / desktop `reduced_transparency`): follows `#924` opaque `--card` + `1 px --edge` fallback with zero blur.
  - **Accessibility:** title text stays in the accessibility tree (web DOM and SwiftUI VoiceOver heading) during transient scroll hide so landmarks and screen-reader navigation never flicker.
- **Leading & trailing controls:** `screen.back` draws a round floating back button (`chevron-left`, accessible name from `back`, posts `action: "back"`); `screen.actions` draw round floating action buttons (supporting `Act.action` and `Act.menu`). Every floating control is at least `44 × 44 px` (`--hit`) at 390 and `36 × 36 px` (`--ctl`) at 1440, with `data-action` and explicit accessible names.

### `#955` Pull-down hidden search (Telegram style)

- **Unified top-of-scroll placement (2026-12-10 amendment):** on both phone and desktop, the search field sits at the **very top of the scroll view, directly above the pinned avatars / header strip**, so focusing the field causes **zero layout jump**.
- **Phone (`≤ 599 px`):**
  - At rest: scroll view starts offset past the search slot height (`52 px`) so zero search bar is visible.
  - Reveal: a gentle pull-down (≥ `36 px` overscroll or pulling to `scrollTop == 0`) reveals and snaps the search field open above the pinned strip.
  - Dismiss: tapping `Cancel` or `Clear` (each ≥ `44 × 44 px` tap target), pressing `Escape`, or scrolling down past the field while empty clears the query, restores `screen.blocks`, and tucks the field back above the scroll fold.
- **Wide screens (`≥ 600 px`):**
  - At rest: a round `36 × 36 px` search button (`icon: "search"`, accessible name `"Search"`, tooltip `"Search (⌘K / ⌘F)"`) sits in the start column's top chrome.
  - Trigger: clicking the button or pressing `⌘K` / `⌘F` (`Ctrl+K` / `Ctrl+F` off macOS) opens and focuses the search field in the exact same top-of-scroll slot of the start column with zero jump. If a layout command bar already claims `⌘K`, `⌘F` still opens screen search while `⌘K` remains with the command bar.
- **Query & split results:**
  - Typing posts `search.action` with `{ q }` debounced at `250 ms` (immediate on Clear or Enter).
  - Non-empty query swaps the start column's (wide) or screen's (phone) normal `blocks` for `search.results` while keeping `screen.blocks` and its scroll offset preserved for instant restore on clear/cancel.
  - Results render `Chats` (`Section` of chat-name `Row` hits) first, followed by `Messages` (`Section` of message `Row` hits: avatar, chat name, snippet with matched substring marked per `#931`, timestamp; tapping opens that conversation anchored at that message per `#932`). Omit an empty section; if both are empty, show a single empty-state line (`No chats or messages match “<q>”.`).
- **Reduced motion:** revealing and dismissing the search field occurs in place (opacity fade or immediate snap) with **no vertical slide**.

### Every renderer & parity fixtures

- **Live web (`web/src`):** full scroll-velocity hide/idle-return, CSS `mask-image`, pull-down reveal, `⌘K`/`⌘F`, `transform`+`opacity`-only CSS transitions, reduced-motion and reduced-transparency media queries.
- **Static site (`crates/blocks/src/site`):** renders the resting floating header with top fade mask, links/forms for back & trailing actions, and search form collapsed when `value` is empty or open with `results` when `value` is set, with zero JS.
- **SwiftUI (`BlocksUI`):** floating overlay header with `.mask` top gradient, `AppBlocks.figure` app-supplied slot, `.glassEffect` / `.ultraThinMaterial` when `surface == .glass`, pull-down top-of-scroll search slot above pinned strip, `.keyboardShortcut("k" / "f", modifiers: .command)`, `accessibilityReduceMotion` and `accessibilityReduceTransparency` fallbacks.
- **Desktop (`crates/blocks-desktop`):** top `--bg` alpha-fade overlay, pinned avatar + scroll-hiding title pill, `#924` named 84 % alpha glass parity material, round start-column search button + `⌘K`/`⌘F` (`Ctrl+K`/`Ctrl+F`), all text routed through `bidi` and `words`.
- **Fixtures at 390 and 1440:** resting 1:1 floating header, scrolled mid-motion header (text faded under top edge, title pill hidden, avatar pinned), group chat stacked-avatar header, reduced-motion title pill dissolve, pull-down search at rest & revealed, wide search trigger, split `Chats` over `Messages` results, and no-match empty state.

## Stand-ins

Per owner direction, **no `⚠ STAND-IN` cards appear in the rendered images** — every render shows the real target screen layout and `#924` Liquid Glass finish. Because the following primitives have not yet landed on this branch, they are previewed over Blocks' real DOM via `proposal.css` and `preview.js` during mockup rendering:

- **Floating transparent header, top fade mask, and scroll-hiding title pill (`chat-scrolled`, `chat-rest`):** built by this wave ([blocks#982](https://github.com/jirathip-dev/blocks/issues/982) / [blocks#920](https://github.com/jirathip-dev/blocks/issues/920)).
- **Pull-down hidden search chrome & pinned avatars strip placement (`search-pulldown`):** built by this wave ([blocks#982](https://github.com/jirathip-dev/blocks/issues/982) / [blocks#955](https://github.com/jirathip-dev/blocks/issues/955)).
- **Liquid Glass surface material (`clean` + `surface: glass`):** tracked in [blocks#924](https://github.com/jirathip-dev/blocks/issues/924); previewed using `#924`'s exact token-only material rules.
- **Single & stacked `Figure` avatars:** tracked in [blocks#911](https://github.com/jirathip-dev/blocks/issues/911).
- **Chevron-left back icon:** tracked in [blocks#941](https://github.com/jirathip-dev/blocks/issues/941) (`phone` landed in [blocks#1000](https://github.com/jirathip-dev/blocks/pull/1000)).
- **Marked match substring in message snippets & jump-to-message anchor (specified in text above):** tracked in [blocks#931](https://github.com/jirathip-dev/blocks/issues/931) and [blocks#932](https://github.com/jirathip-dev/blocks/issues/932).

## blocks check

Ran `blocks check --all --render` from `docs/design/chat-nav` using `blocks-cli` and `web/shot/cli.ts` with `.blocks/guard.json` pointing at `screens/`:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/chat-scrolled.json`, `screens/chat-rest.json`, and `screens/search-pulldown.json`.
- **Look & preview:** `clean.css` generated from `site/looks.json` (`clean` key with `{ ...l.style, surface: "glass" }`) via `web/src/core/look.ts`'s `css()`, layered with token-only `proposal.css` (`#924` glass material + `#982` floating header and pull-down search) and `preview.js` through `render.sh`.
- **Renders:** drawn via `web/shot/cli.ts` (Playwright WebKit on `web/dist`), 12 PNGs total (`{chat-scrolled,chat-rest,search-pulldown}-{light,dark}-{390,1440}.png`). No clip (per `.drover/design.md`, motion is shown as states and specified in text).

## Renders

`982-chat-nav/` at ae2f626
