## Summary

Decision: extend the existing hero block with a centred first-screen layout that fills one viewport, an optional decorative logo drawn above the title, and an optional monochrome SVG wordmark tinted in the foreground colour so it adapts automatically between light and dark while keeping the plain title text in the heading accessibility tree. In the centred layout the buttons centre below the subtitle, and across all renderers only the first hero action renders as primary while subsequent actions render as secondary, matching SwiftUI today and letting Cooee build its landing hero with zero app CSS.
Screens: the target centred Cooee first screen with its light/dark mark anatomy, current hero comparison, and wire shape; layout variants covering default start alignment, logo with plain display title, narrow phone wrapping, and broken-wordmark fallback; and the token geometry, four-renderer parity, and gallery sample specification, each in Clean light and dark at 1440 and 390.
Open questions: (1) Should logo and wordmark stay plain image URL strings (recommended, keeping the wire shape compact and matching avatar and media URLs) or accept an object with explicit width and height? (2) Should only the first hero action render as primary across web, site, and desktop to match SwiftUI (recommended, removing a site CSS workaround) or keep every action primary by default? (3) Should desktop egui implement native hero drawing with raster logos and a display heading text fallback when a wordmark is SVG (recommended, avoiding a new SVG decoder dependency) or add an SVG rasteriser crate?

## Images

| Image | What it shows |
|---|---|
| `flock-hero-light-1440.png`, `flock-hero-light-390.png`, `flock-hero-dark-1440.png`, `flock-hero-dark-390.png` | Target Cooee first screen (`cooee#826`) built from one `hero` block with zero app CSS: vertical centred anatomy showing light/dark SVG flock logo and wordmark adaptation in `var(--fg)`, subtitle measure (`42ch`), and centred action hierarchy (first action filled primary, secondary plain/ghost), compared against today's pre-`#1032` `hero` block and the additive v3 JSON wire shape. |
| `variants-light-1440.png`, `variants-light-390.png`, `variants-dark-1440.png`, `variants-dark-390.png` | Layout and stress variants: unchanged default `start` layout (`Weekly report` with natural height), `center` layout with `logo` and plain display `<h1>` (no `wordmark`), 390 px phone wrapping with three actions (`>= 44 px` touch targets), and automatic plain-`<h1>` fallback when a wordmark fails to load or CSS `mask` is unsupported. |
| `gallery-spec-light-1440.png`, `gallery-spec-light-390.png`, `gallery-spec-dark-1440.png`, `gallery-spec-dark-390.png` | Token-derived geometry table at 1440 and 390 (zero raw colours or pixel sizes), four-renderer parity contract (Web DOM + React, static `site`, SwiftUI, and desktop egui), and the new centred hero gallery sample page alongside the kept `Weekly report` sample. |

## Reuse

- **No new block kind:** extends existing `Hero` (`crates/blocks/src/kind/core/hero.rs`) with three optional additive v3 fields (`layout`, `logo`, `wordmark`); existing `id`, `title`, `subtitle`, `media`, and `actions` keep their exact wire shapes and default `start` behaviour.
- **Existing patterns in the repo:**
  - `data-variant` plumbing via `crates/blocks/src/tree.rs::VARIANTS` (`("hero", "layout")`) and `just gen` (`web/src/gen/hooks.ts`), matching every other variant-driven kind.
  - Image URL validation via `image_url()` (Rust, `crates/blocks/src/kind/read.rs`) and `imageUrl()` (TS) plus `crates/blocks/src/guard/rules/catalog_media.rs`, matching `avatar` and `media` so relative paths, `http(s)`, and `data:image/` work while unsafe schemes are rejected.
  - Zero-JS light/dark monochrome SVG tinting via CSS `mask` over `background: currentColor` (already proven in `web/src/css/kind/field-signature.css` and `site/site.css:190-191`) paired with existing `.b-sr` screen-reader utility styling.
  - First-action-only primary button hierarchy already implemented in `swift/Sources/BlocksUI/Kind/Hero.swift`.
- **Tokens & look axes:** every length and colour derives strictly from existing root and Clean scheme tokens (`--view`, `--s1`–`--s4`, `--fs`, `--fs-title`, `--ls-title`, `--fg`, `--mute`, `--l`, `--ctl`, `--hit`). No new colour tokens or raw pixel literals in renderers.

## Rules impl follows

### Schema (strictly additive v3, `SCHEMA_VERSION = 3`)

- **On `Hero` (`crates/blocks/src/kind/core/hero.rs`):**
  - Add `words!(HeroLayout { Start, Center });`
  - Add three optional fields (skipped on wire when `None`):
    - `layout: Option<HeroLayout>` — omitted defaults to `Start`.
    - `logo: Option<String>` — optional image URL drawn above the title.
    - `wordmark: Option<String>` — optional monochrome SVG image URL drawn as the title in the text colour.
  - Register `("hero", "layout")` in `crates/blocks/src/tree.rs::VARIANTS` so Web DOM, React, and static `site` emit `data-variant="center"` when `layout: "center"`.
  - Validate `logo` and `wordmark` with `image_url()` (Rust `Hero::unfit` / `Built::check`) and `imageUrl()` (TS) rather than `linkable()` so relative URLs, `http(s)`, and `data:image/` are accepted while unsafe schemes (`javascript:`, `vbscript:`, etc.) are rejected.
  - Add `"logo"` and `"wordmark"` to `crates/blocks/src/guard/rules/catalog_media.rs` so `blocks check` inspects broken hero art paths.
  - Regenerate schema, TS types, `web/src/gen/hooks.ts`, and Swift types with `just gen`.
  - Include a `For apps:` note in the PR body documenting optional `hero.layout`, `hero.logo`, and `hero.wordmark`, plus first-action-only primary styling (non-breaking).

### Token-derived geometry (`web/src/css/kind/hero.css`)

When `layout` is omitted or `"start"`, existing hero layout and natural height stay unchanged (adding only optional `.b-hero__logo` at `height: calc(3 * var(--s4))` / `48 px` with `margin-bottom: var(--s3)` and optional `.b-hero__wordmark` inside `<h1>`).

When `data-variant="center"`:

| Part | 1440 (wide, `> 599 px`) | 390 (phone, `<= 599 px`) | Token rule |
|---|---|---|---|
| Container (`.hero[data-variant=center]`) | `min-height: 900 px`; pad `64 px 16 px` | `min-height: 844 px`; pad `48 px 16 px` | `min-height: var(--view)` (`100dvh`); `box-sizing: border-box`; flex column centred (`align-items: center; justify-content: center; text-align: center`); `padding: calc(4 * var(--s4)) var(--s4)` wide / `calc(3 * var(--s4)) var(--s4)` phone |
| Logo (`.b-hero__logo`) | `height: 80 px`; gap `24 px` below | `height: 64 px`; gap `16 px` below | `height: calc(5 * var(--s4))` wide / `calc(4 * var(--s4))` phone; `width: auto; max-width: 100%; object-fit: contain`; `margin-bottom: calc(1.5 * var(--s4))` wide / `var(--s4)` phone; eager load (`loading="eager"`), decorative (`alt=""`, `aria-hidden="true"`) |
| Wordmark (`.b-hero__wordmark`) | `height: 56 px`; `max-width: 100%` | `height: 40 px`; `max-width: 100%` | `display: inline-grid; max-width: 100%; color: var(--fg); background: currentColor; -webkit-mask: var(--wm) center / contain no-repeat; mask: var(--wm) center / contain no-repeat;` sizing `<img>` inside has `display: block; height: calc(3.5 * var(--s4))` wide / `calc(2.5 * var(--s4))` phone; `width: auto; max-width: 100%; object-fit: contain; visibility: hidden` |
| Plain title (`h1` without wordmark) | `56 px` bold, `lh 1.05` | `39.2 px` bold, `lh 1.05` | `font-size: calc(2 * var(--fs-title))` wide / `calc(1.4 * var(--fs-title))` phone; `line-height: 1.05; letter-spacing: var(--ls-title); font-weight: 700; color: var(--fg); max-width: 18ch` |
| Subtitle (`.hero-sub`) | `17.5 px`, `max-width: 42ch`, `12 px` gap | `18 px`, `max-width: 42ch`, `12 px` gap | `font-size: calc(1.25 * var(--fs))` wide / `calc(1.125 * var(--fs))` phone; `line-height: 1.5; color: var(--mute); max-width: 42ch; margin: var(--s3) auto 0` |
| Actions (`.hero-act`) | centred row, `24 px` top gap | centred wrapping row, `>= 44 px` tap targets | `justify-content: center; margin: calc(1.5 * var(--s4)) 0 0; gap: var(--s2) var(--s3);` touch targets follow `--hit` (`>= 44 px` on phone) |
| Optional media (`.hero .media`) | centred inline | centred inline | `.hero[data-variant=center] .media :is(img, video, svg) { margin-inline: auto; }` and `figcaption { text-align: center; }` |

### Wordmark light/dark adaptation, accessibility, and fallback

- **Exact DOM (shared by Web DOM, React, and static `site`):**
  ```html
  <img class="b-hero__logo" src="..." alt="" aria-hidden="true">
  <h1 class="b-hero__title has-wordmark">
    <span class="b-sr">{title}</span>
    <span class="b-hero__wordmark" aria-hidden="true" style="--wm:url(&quot;...&quot;)">
      <img src="..." alt="" aria-hidden="true">
    </span>
  </h1>
  ```
- **Why this structure:**
  - Zero JS required for light/dark adaptation: `background: currentColor` reads `var(--fg)` directly from the active Clean/theme colour scheme.
  - Zero vertical CLS and natural aspect ratio: the `visibility: hidden` sizing `<img>` gives `.b-hero__wordmark` the SVG's exact intrinsic aspect ratio at the token height (`56 px` wide / `40 px` phone) without guessing dimensions or hardcoding aspect ratios.
  - Accessibility invariant: `<h1>` always keeps the plain `hero.title` text inside `.b-sr`, so screen readers and `blocks-shot --check` see a single heading named `{title}`; both `.b-hero__logo` and `.b-hero__wordmark` (plus its sizing `<img>`) carry `alt=""` and `aria-hidden="true"`.
  - Graceful fallback:
    - `@supports not ((mask: url(#)) or (-webkit-mask: url(#)))` hides `.b-hero__wordmark` and un-clips `.has-wordmark > .b-sr` so plain `<h1>{title}</h1>` is visible.
    - On live web and React, an `onerror` handler on the sizing `<img>` removes `.has-wordmark` and `.b-hero__wordmark`, revealing the visible `<h1>{title}</h1>` without altering the accessibility tree.

### Action hierarchy & cross-renderer parity

- **Action hierarchy (all renderers):** `actions[0]` renders as primary (`"primary"` class/style); `actions[1..]` render as secondary/plain. This aligns Web DOM, React, static `site`, and desktop egui with existing `swift/Sources/BlocksUI/Kind/Hero.swift`, allowing deletion of the multi-button override in `site/site.css` (line 78).
- **Web DOM (`web/src/render/kind/hero.ts`) & React (`web/react/src/kinds/hero.ts`):** emit `data-variant="center"`, optional `.b-hero__logo`, masked `.b-hero__wordmark` with `onerror` fallback, `.b-sr` title inside `<h1>`, and index-0 primary styling.
- **Static `site` (`crates/blocks/src/site/kind/hero.rs`):** emits identical HTML with CSS-escaped `--wm` URL and shares `hero.css` with zero client JS.
- **SwiftUI (`swift/Sources/BlocksUI/Kind/Hero.swift`):** when `layout == .center`, lays out a centred `VStack(alignment: .center)` in a viewport-height frame (`minHeight`), renders decorative `logo` above a `.renderingMode(.template)` wordmark tinted with `palette.fg` (falling back to bold display `Text(title)` if unavailable), preserves `.accessibilityLabel(title)` + `.accessibilityAddTraits(.isHeader)`, and centres the action buttons.
- **Desktop egui (`crates/blocks-desktop/src/draw/hero.rs`):** implement native `DRAW: Some(...)` replacing the current `None` fallback for both `Start` and `Center` layouts:
  - When `Center`, fills `ui.available_height()` and centres content vertically and horizontally.
  - Loads raster `logo` via `cx.picture`; for `wordmark`, tints decoded raster images with the theme foreground colour or falls back cleanly to a display-sized `bidi::label` heading for SVG wordmarks (since `picture/decode.rs` is raster-only; all text stays routed through `bidi` and `words`).
  - Exposes `hero.title` with `AccessKit` `Role::Heading`, and draws centred action buttons with `actions[0]` primary.

### Gallery sample & stress fixtures

- **Gallery (`site/src/kinds.rs` and gallery shots):** keep the existing `Weekly report` default `hero` sample and add a centred product hero sample page (Cooee-style flock logo + monochrome SVG wordmark + subtitle + primary/secondary actions) along with its `1440` and `390` light and dark shots (acceptance criterion 3).
- **Stress fixtures:** cover centred hero with long subtitle (`42ch` wrap), 3+ actions wrapping at `390`, `logo` without `wordmark`, and broken/unreadable `wordmark` fallback, verified by `blocks-shot --check` at 390 and 1440 and `site.test`.

## Stand-ins

Each stand-in is visibly marked `⚠ STAND-IN` in the rendered images. All of them are built by [blocks#1032](https://github.com/jirathip-dev/blocks/issues/1032) itself, so no separate issue is filed:

- **Centred first-screen layout (`min-height: var(--view)`), `logo`, and CSS-masked `wordmark` (`flock-hero-{light,dark}-{1440,390}.png`):** Blocks' `hero` kind does not yet accept `layout: "center"`, `logo`, or `wordmark`. The top list rows stand in for the vertical centred anatomy with inline light/dark SVG avatars, above the current pre-`#1032` `hero` block and the exact additive v3 JSON contract.
- **First-action-only primary hierarchy (`flock-hero-{light,dark}-{1440,390}.png`, `variants-{light,dark}-{1440,390}.png`):** Today `web/src/render/kind/hero.ts` and `crates/blocks/src/site/kind/hero.rs` render every action as `primary`; standalone `button` blocks (`primary` + `plain`) stand in for the target `#1032` hierarchy.
- **Centred layout with plain display title, 390 action wrap, and broken-wordmark fallback (`variants-{light,dark}-{1440,390}.png`):** Shown using current `hero` blocks plus a flock logo row and stand-in footnotes detailing the exact `#1032` centred sizing and `@supports`/`onerror` fallback behaviour.
- **Centred hero gallery sample page (`gallery-spec-{light,dark}-{1440,390}.png`):** Listed alongside the existing `Weekly report` sample as the new page and 1440/390 shots `#1032` adds to `site/src/kinds.rs`.

## blocks check

Ran `blocks check --all --render` from `docs/design/hero` against `screens/` using `blocks-cli` and `web/shot/cli.ts`:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/flock-hero.json`, `screens/variants.json`, and `screens/gallery-spec.json`.
- **Look:** `clean.css` generated from `site/looks.json` (`clean` key, which carries `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. No hand-written CSS and no ad hoc tokens.
- **Renders:** 12 PNGs (`flock-hero-light-1440.png`, `flock-hero-light-390.png`, `flock-hero-dark-1440.png`, `flock-hero-dark-390.png`, `variants-light-1440.png`, `variants-light-390.png`, `variants-dark-1440.png`, `variants-dark-390.png`, `gallery-spec-light-1440.png`, `gallery-spec-light-390.png`, `gallery-spec-dark-1440.png`, `gallery-spec-dark-390.png`) drawn by `web/shot/cli.ts` (Playwright WebKit on `web/dist`) in Clean light and dark at `1440 × 900` and `390 × 844`. No clip (`clip: none` per `.drover/design.md`).

## Renders

`1032-hero/` at 16f16b6
