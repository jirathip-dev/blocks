## Summary

Decision: Each of the five looks gets a single-play hero entrance in its own motion voice that ends on today's exact static frame and derives every duration and curve from its look's motion and easing tokens, with Reduce Motion rendering the final frame immediately. Default settles its headline, actions, and nine mosaic tiles in reading order; Clean quietly unveils its Inter typography and buttons one by one; Terminal types the command character by character, sweeps in its amber wireframe as the screen tree prints line by line, then blinks its amber cursor and a kook face beside the title; Paper settles its red drop cap and inks its hand-drawn wireframe stroke by stroke on calm easing; Playful drops its six tilted stickers one by one with a bouncy settle.
Screens: The home hero across all five looks (Default, Clean, Terminal, Paper, Playful) in light and dark at 1440 and 390 wide, each showing start, middle, and final (Reduce Motion) frames at full native width, plus one animated clip per look.
Open questions: (1) Terminal's look currently sets motion to 0 (meaning nothing moves): bump Terminal's motion to 0.5 (recommended, matching its 0.5 spacing scale and keeping motion 0 as an instant-final-frame override across every look), or keep Terminal's motion at 0 for general UI transitions and give Terminal's hero a look-only speed? (2) Should switching looks in the site's look switcher replay the newly picked look's hero entrance once (recommended), or play only on initial page load?

## Images

Each PNG stacks three full-width captures of the mounted home screen (`Start`, `Middle`, and `Final · Reduce Motion`) at native 1440 px or 390 px width so timing progression and zero layout shift are directly comparable at 1:1 scale.

| File | What it shows and the decision it carries |
|---|---|
| `hero-default-light-1440.png`, `hero-default-dark-1440.png`, `hero-default-light-390.png`, `hero-default-dark-390.png` | **Default (Quiet Blueprint Settle, `motion: 1`, `standard`):** `t = 60 ms` (title and top-left tile emerging), `t = 300 ms` (copy settling, top 5 of 9 mosaic tiles in place, bottom 4 rising), and `t = 650 ms` / Reduce Motion (exact final frame with caption). Calm architectural grid settle using only `transform` and `opacity`. |
| `hero-clean-light-1440.png`, `hero-clean-dark-1440.png`, `hero-clean-light-390.png`, `hero-clean-dark-390.png` | **Clean (Quiet Typographic Unveil, `motion: 1`, `standard`):** `t = 55 ms` (Inter semibold `blocks` lifting into view), `t = 260 ms` (title and subtitle settled, action buttons unveiling in tight stagger), and `t = 560 ms` / Reduce Motion (final frame). Pure typography with zero added art. |
| `hero-terminal-light-1440.png`, `hero-terminal-dark-1440.png`, `hero-terminal-light-390.png`, `hero-terminal-dark-390.png` | **Terminal (CLI Boot & Tree Print, `motion: 0.5` proposed, `standard`):** `t = 160 ms` (`> blocks` with amber `kook` face `(°v°)` up immediately while `$ block█` types across), `t = 760 ms` (command finished with `# this page is one too`, amber wireframe halfway swept down, first 4 tree lines printed, face caught mid-blink `(-v-)`), and `t = 1120 ms` / Reduce Motion (complete wireframe, full 7-line tree, `$ █` steady under Reduce Motion and blinking live, steady `(°v°)` under Reduce Motion). |
| `hero-paper-light-1440.png`, `hero-paper-dark-1440.png`, `hero-paper-light-390.png`, `hero-paper-dark-390.png` | **Paper (Fountain-Pen Ink Draw & Drop-Cap Settle, `motion: 1.75`, `calm`):** `t = 280 ms` (red drop-cap **b** descending into place, outer ink frame beginning its top edge), `t = 1120 ms` (title, subtitle, and plain buttons settled; outer border, nav, hero copy sketch, and picture frame inked while stat boxes, list rows, and cross-hatching are yet to draw), and `t = 2400 ms` / Reduce Motion (all 44 ink strokes and italic caption complete in `--fg`). |
| `hero-playful-light-1440.png`, `hero-playful-dark-1440.png`, `hero-playful-light-390.png`, `hero-playful-dark-390.png` | **Playful (Bouncy Sticker Drop, `motion: 1.25`, `bouncy`):** `t = 110 ms` (copy popping in, Purple Star sticker mid-drop above its slot with extra spin), `t = 550 ms` (top 3 stickers settled at `-8°`, `+6°`, `-4°`, Orange Bolt landing, Pink Heart dropping, Yellow Smile queued), and `t = 1160 ms` / Reduce Motion (all 6 stickers settled at their approved coordinates and tilts). |
| `clip-default.gif` | 20 fps animated clip of Default light (1440 → 720 wide): 600 ms blueprint settle + 1.2 s final hold. |
| `clip-clean.gif` | 20 fps animated clip of Clean light (1440 → 720 wide): 520 ms typographic unveil + 1.2 s final hold. |
| `clip-terminal.gif` | 20 fps animated clip of Terminal dark (1440 → 720 wide): 2.8 s sequence showing `$ blocks new screen` typing, amber wireframe sweep, line-by-line screen tree print, amber cursor blink, and `(°v°)` / `(-v-)` face blink. |
| `clip-paper.gif` | 20 fps animated clip of Paper light (1440 → 720 wide): 2.4 s drop-cap settle and 44-stroke ink line drawing + 1.2 s final hold. |
| `clip-playful.gif` | 20 fps animated clip of Playful light (1440 → 720 wide): 1.1 s staggered bouncy sticker drop + 1.2 s final hold. |

## Reuse

- **Zero wire or schema changes:** `Hero` (`crates/blocks/src/kind/core/hero.rs`) keeps its exact existing fields (`id`, `title`, `subtitle`, `media`, `actions`).
- **Existing approved hero art:** all five looks keep their exact art from `docs/design/looks` and `docs/design/clean` — `site/media/tiles.svg` (9 grey mosaic rects), `site/media/hero-paper.svg` (44 ink paths), `site/media/hero-playful.svg` (6 tilted stickers), Terminal's amber box wireframe and `$ blocks new screen` screen tree, and Clean's art-free typography.
- **Existing ASCII face from `#807`:** Terminal's blinking face beside the title reuses `FaceName::Kook` (`(°v°)`, `(-v-)`, `(°v°)`, `(-v-)`, `(°v°)`, `(.v.)`) in `--a` on `--face-idle` (`5440 ms`).
- **Existing motion & style tokens:** every timing derives from `--motion` (look scale), `--ease` (look curve: `standard`, `calm`, `bouncy`, `spring`), `--enter` (`160 ms`), `--settle` (`160 ms`), `--stagger` (`40 ms`), `--rise` (`8 px`), `--term-blink` (`1060 ms`), and `--face-idle` (`5440 ms`). No new colour tokens or raw sizes.

## Rules impl follows

### 1. Look motion & easing values (no fixed durations)

Every entrance duration and delay MUST multiply by `var(--motion, 1)` (CSS) or `f64::from(style.motion)` (Rust/Swift) and run on the look's `var(--ease)` / `style.easing` curve:

| Look | `motion` | `easing` | Entrance total | Ambient loop (live only) |
|---|---:|---|---:|---|
| **Default** | `1` | `standard` `cubic-bezier(0.2, 0, 0, 1)` | `600 ms` | none |
| **Clean** | `1` | `standard` `cubic-bezier(0.2, 0, 0, 1)` | `520 ms` | none |
| **Terminal** | `0.5` *(proposed in `site/looks.json`, up from `0`)* | `standard` `cubic-bezier(0.2, 0, 0, 1)` | `1075 ms` | amber block cursor (`--term-blink: 1060 ms`) + `kook` face (`--face-idle: 5440 ms`) |
| **Paper** | `1.75` | `calm` `cubic-bezier(0.4, 0, 0.2, 1)` | `2320 ms` | none |
| **Playful** | `1.25` | `bouncy` `cubic-bezier(0.34, 1.3, 0.64, 1)` | `1105 ms` | none |

When `motion == 0` (on any look) or `prefers-reduced-motion: reduce` is active, every entrance completes in `0 ms` on its final frame and Terminal's cursor and face hold steady (cursor solid `opacity: 1`, face on frame 0 `(°v°)`).

### 2. Per-look choreography

- **Default:** disable the whole-hero `rise` rule on `main > .scr[data-id=home] > .b-hero`. Copy (`.b-hero__title`, `.b-hero__subtitle`, `.b-hero__actions`) lifts `translateY(var(--rise))` + `opacity: 0 → 1` over `calc(var(--enter) * 1.5 * var(--motion, 1))` on `var(--ease)` at delays `0`, `1.5`, `3 × var(--stagger) × var(--motion, 1)`. Inline `tiles.svg` wraps each of its 9 `<rect>` tiles in `<g style="--i: 0..8">` settling from `translateY(var(--rise)) scale(0.96)` + `opacity: 0 → 1` over `calc(var(--settle) * 1.75 * var(--motion, 1))` staggered by `calc(var(--stagger) * var(--i) * var(--motion, 1))`. Caption fades in over `calc(var(--enter) * var(--motion, 1))` at `8 × var(--stagger) × var(--motion, 1)`.
- **Clean:** `.media` stays hidden. Title (`0 ms`) and subtitle (`2 × --stagger × --motion`) lift `var(--rise)` + `opacity: 0 → 1` over `calc(var(--enter) * 2 * var(--motion, 1))` on `var(--ease)`. Each action button (`--i: 0..2`) lifts `0.75 × --rise` + `opacity: 0 → 1` over `calc(var(--enter) * 1.75 * var(--motion, 1))` at `(4 + --i) × --stagger × --motion`.
- **Terminal:** copy (`> blocks`, subtitle, bracketed actions) is visible immediately with zero fade. An `aria-hidden="true"` `kook` ASCII face `(°v°)` sits beside `h1` (`border: 1px solid var(--a); color: var(--a); margin-left: var(--s3)`), blinking on the 6-frame `--face-idle` loop (`(°v°) → (-v-) → (°v°) → (-v-) → (°v°) → (.v.)`). Command `blocks new screen` (17 chars) types via a `--bg` curtain animated strictly on `transform: translateX(0 → 100%)` in `steps(17, end)` over `calc(950ms * var(--motion, 1))` with a leading `8 × 15 px` amber cursor (`var(--a)`) that turns off at `1050ms × --motion`. At `1100ms × --motion`, `# this page is one too` snaps in, the 14-row amber box wireframe sweeps down via a `--bg` curtain on `transform: translateY(0 → 100%)` in `steps(14, end)` over `1000ms × --motion`, and the 7 screen-tree lines snap in one by one (`opacity: 0 → 1`, `steps(1, end)`, `1120ms + 130ms × i` scaled by `--motion`). At `2150ms × --motion`, the final `$ ` prompt snaps in and its amber block cursor blinks at `--term-blink` (`1060 ms step-end infinite`). Reserve full height of the wireframe and tree from `t = 0` so layout never shifts (`0 px` CLS).
- **Paper:** wrap the title's leading letter in `<span class="…">b</span><span>locks</span>` (preserving `h1`'s unbroken `"blocks"` accessible name). The red drop-cap **b** settles from `translateY(calc(var(--rise) * -1.25)) scale(1.12)` + `opacity: 0 → 1` over `calc(var(--settle) * 2.25 * var(--motion, 1))` on `var(--ease)` (`calm`); `locks`, subtitle, and actions fade up at `100 / 200 / 300 ms × --motion`. Render `hero-paper.svg` inline with `stroke="currentColor"` (`color: var(--fg)`) and `pathLength="1"`, animating `stroke-dashoffset: 1 → 0` on `var(--ease)` across its 6 natural pen groups (scaled by `var(--motion, 1)`):
  1. Path `0` (outer page frame): delay `100 ms`, duration `480 ms`.
  2. Paths `1..=6` (header divider, brand square, 4 nav strokes): delay `220 + 28(i-1) ms`, duration `220 ms`.
  3. Paths `7..=13` (headline, subtitle, 2 CTA boxes): delay `380 + 32(i-7) ms`, duration `200 ms`.
  4. Paths `14..=16` (picture frame, mountain ridge, sun): delay `560 + 80(i-14) ms`, duration `260 ms`.
  5. Paths `17..=28` (4 stat cards & lines): delay `700 + 22(i-17) ms`, duration `180 ms`.
  6. Paths `29..=34` (2 list rows): delay `920 + 24(i-29) ms`, duration `160 ms`.
  7. Paths `35..=43` (9 diagonal cross-hatch strokes): delay `1020 + 20(i-35) ms`, duration `90 ms`.
  Caption fades in at `1100 ms × --motion` over `calc(var(--enter) * 1.4 * var(--motion, 1))`.
- **Playful:** copy enters from `translateY(calc(var(--rise) * 1.5)) scale(0.96)` + `opacity: 0 → 1` over `calc(var(--settle) * 2 * var(--motion, 1))` on `var(--ease)` (`bouncy`) at `0`, `1.5`, `3 × --stagger × --motion`. Inline `hero-playful.svg` splits each tile's `translate(x y)` wrapper from an inner sticker `<g style="--i: 0..5; --tilt: deg">` animated from `translateY(-48px) scale(0.72) rotate(calc(var(--tilt) * 2.2))` + `opacity: 0` to `translateY(0) scale(1) rotate(var(--tilt))` + `opacity: 1` over `calc(var(--settle) * 2.4 * var(--motion, 1))` on `var(--ease)` (`bouncy`), staggered by `calc(var(--stagger) * 2.5 * var(--i) * var(--motion, 1))`. Because `bouncy` overshoots naturally (`cubic-bezier(0.34, 1.3, 0.64, 1)`), no extra overshoot keyframes are needed.

### 3. Guard, accessibility, and Reduce Motion

- **Motion guard (`css/motion`):** all CSS `@keyframes` animate only `transform` and `opacity`. Paper's `stroke-dashoffset` runs via inline SVG / Web Animations API (paint-only, zero layout) so `css/motion` remains green.
- **Zero layout shift:** every look reserves its final hero bounding box from `t = 0`.
- **Accessible names:** Terminal's decorative face (`(°v°)`) and CLI box art carry `aria-hidden="true"`, keeping `h1`'s accessible name `"blocks"` and the figure's accessible alt text intact. Paper's drop-cap split keeps `h1`'s accessible name `"blocks"`.
- **Reduce Motion test (required by acceptance criteria):** add an automated test in both Web (`web/test/`) and Desktop (`crates/blocks-desktop/tests/`) asserting that under `prefers-reduced-motion: reduce` (and `look.still == true` / `motion == 0`) each look's hero renders its exact final frame immediately (`opacity: 1`, final transform / `strokeDashoffset: 0`, zero running entrance or blink animations).

### 4. Every renderer

- **Site (`site/site.css`, `site/looks.json`, `site/src/`, `web/src/shell/look.ts`):** plays the active look's hero animation once on load, and replays it once when switching looks in the switcher (open question 2). With JS off, static HTML stays readable and lands cleanly on the final frame (Default and Clean CSS entrances still run with JS off).
- **Live Web (`web/src/render/kind/hero.ts`, `web/src/css/kind/hero.css`) & React (`web/react/src/kinds/hero.ts`):** every generic `Hero` block gets the quiet look-aware entrance (`--enter` / `--settle` / `--stagger` × `--motion` on `--ease`, `transform` + `opacity` only), plus Terminal's blinking `kook` face beside `h1` and Paper's settling drop cap when wearing those looks.
- **Desktop (`crates/blocks-desktop/src/draw/hero.rs`):** replace `DRAW = None` (`// TODO(#45)`) with a real egui `Hero` draw using `bidi`/`words` (never raw `ui.label`/`ui.heading`) and `picture` for optional media. Record first-paint timestamp `t0` in egui memory keyed by block `Id`, evaluate elapsed time scaled by `style.motion` on the look's `Easing` curve (`Standard`, `Calm`, `Bouncy`, `Spring`), and animate title, subtitle, media, and actions once from `0.0 → 1.0` (requesting repaints only while animating, plus Terminal's blinking cursor/face when `!cx.look.still && motion > 0.0`). When `cx.look.still || motion == 0.0`, jump directly to `1.0` with zero repaint loop.
- **SwiftUI (`swift/Sources/BlocksUI/Kind/Hero.swift`):** apply the same look-aware `.opacity` + `.offset(y:)` entrance once on `.onAppear` scaled by `look.style.motion` and `look.style.easing`, skipped immediately when `@Environment(\.accessibilityReduceMotion)` is true or `motion == 0`.

## Stand-ins

None. Every render and animated clip is drawn by Blocks' own renderer (`web/dist/blocks.js`, `web/dist/blocks.css`, `site/site.css`, and look CSS emitted by `web/src/core/look.ts` from `site/looks.json`) using the repo's exact approved SVG assets. `proposal.css` and `preview.js` are preview-only implementations of `#815`'s own scope.

## blocks check

Ran the repo's `blocks-cli` from `docs/design/hero-motion/` with `.blocks/guard.json` pointing at `screens/home.json`:

```sh
cargo run -q --locked -p blocks-cli --bin blocks -- check --all --render
```

Last line:

`1 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`

Also verified `proposal.css` directly against the repo's CSS probes (`web/shot/probe/{motion,raw-colour,private-selector}.ts`): `0` findings on `css/motion`, `0` findings on `css/raw-colour`, and `0` findings on `css/private-selector`.

## Files

- `screens/home.json` — valid core Blocks `Screen` JSON for the site home hero (`nav`, `hero`, `stat`).
- `looks/{default,clean,terminal,paper,playful}.css` — all five looks emitted by `web/src/core/look.ts` from `site/looks.json` (with `terminal` at proposed `motion: 0.5`).
- `proposal.css` — preview-only hero animation CSS using scheme/style tokens and `transform`/`opacity` only.
- `preview.js` — preview-only hero DOM enhancer (inlines the approved SVGs, splits Terminal wireframe/CLI lines + `kook` face, wraps Paper's drop cap, and drives deterministic Web Animations API seeking).
- `render.mjs` — Playwright WebKit harness that renders all 20 full-width 3-stage PNGs (checking exact Reduce Motion parity) and encodes all 5 animated GIF clips.
- `hero-{default,clean,terminal,paper,playful}-{light,dark}-{1440,390}.png` — the 20 three-stage renders (Start, Middle, Final · Reduce Motion).
- `clip-{default,clean,terminal,paper,playful}.gif` — the 5 animated hero clips.

## Renders

`815-hero-motion/` at cd3cf73
