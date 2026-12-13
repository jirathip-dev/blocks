## Summary

Decision: Clean's default surface becomes real Liquid Glass built on the existing glass surface setting and surface finish, with no new axis, scheme or colour token. Glass blurs what scrolls behind it, lays a smoked translucent tint over the blur, catches light on a thin top edge and rim, and lifts with a soft shadow across floating round buttons, search and composer pills, the phone tab bar, sheets and popovers, while list rows stay flat. Reduced transparency draws the opaque card fallback on every renderer, text stays at least 4.5:1 on busy scrolled backdrops, apps on Clean can still pick solid for a flat look, and the default look is unchanged. Desktop egui has no backdrop blur and draws a named translucent, light-edged, shadowed parity look.
Screens: a colorful scrolled chat behind floating round glass buttons, search and composer pills and the phone tab bar, plus one open floating glass sheet, each rendered with real Liquid Glass in Clean dark and light at 1440 and 390 with no stand-in cards.
Open questions: (1) Resting cards and stat tiles wear the same glass material with a tighter shadow while floating pills, buttons, popovers and sheets wear a deeper lift, and list rows stay flat. Prefer resting cards to stay opaque solid and reserve glass for floating chrome only? I recommend keeping glass uniform on every surface finish so apps get one predictable rule. (2) Desktop egui has no backdrop blur, so its parity fill is slightly more opaque (84 percent instead of web's 78 percent) to keep sharp scrolled text underneath from breaking 4.5:1 contrast. OK?

## As built (#924)

The owner's 2026-12-11 amendment wins over the open questions below: glass is worn only by floating chrome (round header and modal buttons, the search and composer pills, the phone tab bar, sheets, dialogs, menus and toasts); resting cards and stat tiles stay solid, and the desktop uses the 84% fill.

| Renderer | What draws the glass | Differences |
|---|---|---|
| Live web, React, static site | `surface: glass`'s sheet in the theme crate: 78% `--card` tint (92% where `backdrop-filter` is unsupported), `blur(20px) saturate(160%)`, a 1 px rim, a 1 px top shine and a soft shadow; the sticky screen bar is a frosted 78% `--bg` strip | The bar stays frosted rather than fully clear so its title, crumbs and status keep their contrast over scrolled content. React's composer marks its `look: "pill"` row as the glass pill; the rest of the pill's controls stay #907's. The command palette's opener is left out: its class is no public part. With no script, the static site's open sheet floats over the page like live web's but draws no dim scrim behind it (the browser only dims a sheet a script opens), and its close and cancel shut it through the browser's own dialog form. |
| SwiftUI | `.glassEffect` on the composer pill, the phone tab bar and the sheet (still snapshots draw the still glass), past the tile finish | The package's floor is OS 26, so `.glassEffect` is always there and the `.ultraThinMaterial` branch is never reached; none is drawn. `Look.opaque` (or the OS's reduce transparency) draws the opaque card. |
| Desktop egui | The composer pill, modals and sheets, and egui's windows and menus: `card` at 84% alpha, a 1 px `fg` rim (16% dark, 12% light) and a shadow | **No backdrop blur**: egui cannot sample what is behind, hence the more opaque fill. No separate top shine line. No OS reduce-transparency signal: the app sets `Look.opaque`, which draws the opaque card with the `edge` stroke. |

Reduced transparency: web, React and site follow `prefers-reduced-transparency: reduce` (WebKit does not report it yet, so Safari users get glass); SwiftUI follows the OS setting. Desktop egui has no OS signal: egui reports no reduce-transparency setting and the renderer reads no OS settings itself, so the app reads its OS's setting and passes it as `Look { opaque: true, .. }`, which draws the opaque card with the `edge` stroke (as it passes `still` for reduced motion).

The fixture is `fixtures/screens/glass.json` (this design's `screens/sheet.json`), drawn at 390 and 1440 on Clean dark by `web/test/glass.test.ts` (live web and React), `GlassTests.swift` and the desktop's `pixels.rs`.

## Images

Each screen renders real Liquid Glass (`glass.css` over `clean.css` and `blocks.css`) in Clean dark (the issue's primary target) and Clean light (since Clean's default surface becomes glass in both modes) at 1440 × 900 and 390 × 844 with zero stand-in cards. Because Playwright's headless macOS WebKit `page.screenshot()` skips CoreAnimation `CABackdropLayer` (`backdrop-filter`) compositing, the PNGs are captured in two WebKit passes (scrolled chat pixels first, then the exact same pixels blurred with WebKit's native `filter: blur(20px) saturate(160%)` clipped inside each glass surface), while `glass.css` carries the live standard `backdrop-filter` / `-webkit-backdrop-filter` rules.

| Image | What it shows |
|---|---|
| `chat-dark-1440.png` | Clean dark (`#161618` canvas) with a colorful busy chat scrolled mid-thread: stacked multi-hue chart bars glow softly behind floating round/pill header buttons (`Ask`, `New`, `More`) and the solo search pill; vibrant avatars, emerald/amber/crimson sparkline stat cards, a high-chroma palette card and a warm heat map sit in the thread; the `#907` composer pill floats over scrolled messages at the bottom while the left navigation rail stays flat. |
| `chat-dark-390.png` | Clean dark at phone width (`390 × 844`): colorful stacked bars blur behind the floating `Ask`, `New`, `More` buttons and search pill at the top; the vivid palette card blurs behind both the floating composer pill and the centered floating glass phone tab bar (with pill active indicator and alert badge) at the bottom. |
| `chat-light-1440.png` | The same scrolled chat in Clean light (`#ffffff` canvas, `#f7f7f8` card) at `1440 × 900`, confirming Clean light's smoked translucent glass, top specular bevel and soft lift stay crisp over vivid scrolled content. |
| `chat-light-390.png` | The same phone layout in Clean light (`390 × 844`) with blurred colorful bars behind the top buttons and search pill, and blurred pastel palette colors behind the composer pill and centered glass phone tab bar. |
| `sheet-dark-1440.png` | Clean dark at `1440 × 900` with one open floating `Appearance` glass sheet (`dialog.md[open]`) centered over the scrolled colorful chat, letting the emerald/amber/crimson stats and palette card bloom through the 20 px blur while keeping text crisp and well above 4.5:1. |
| `sheet-dark-390.png` | Clean dark at `390 × 844` with the open `Appearance` glass sheet docked as a bottom sheet (top drag grip, round close button, 1 px specular top rim) over the scrolled colorful chat and chart. |
| `sheet-light-1440.png` | The centered open `Appearance` glass sheet in Clean light (`1440 × 900`) over the scrolled colorful chat. |
| `sheet-light-390.png` | The bottom-docked open `Appearance` glass sheet in Clean light (`390 × 844`) with drag grip and diffused color bloom from the cards behind it. |

## Reuse

- **Existing axis value:** `surface: glass` (`Surface::Glass` in `crates/blocks/src/theme/axis/surface.rs`). No new axis.
- **Existing finish:** `Finish::Surface` (`.as-surface` on web/React/site, `.finishStyle(.surface, …)` and `.surface(look, …)` in SwiftUI, `Look::surface` in desktop egui). Because `surface::AXIS` already sits after `frames::AXIS` in `AXES`, `surface: glass` overrides `frames: fill`'s transparent border and `box-shadow: none` cleanly without touching `surface: solid` or `AXES` order.
- **Existing schemes and tokens only:** built on Clean's dark (`#161618` `--bg`, `#1f1f23` `--card`, `#ededf0` `--fg`, `#a1a1ab` `--mute`, `#8f97ff` `--l`) and light (`#ffffff` `--bg`, `#f7f7f8` `--card`, `#18181b` `--fg`, `#5d5d68` `--mute`, `#4b55c9` `--l`) schemes in `site/looks.json`, plus existing `--paper`, `--edge`, `--r-pill`, `--hit` and `--ctl`. No new scheme and no new token in `Tokens`.
- **Existing chrome:** `#907`'s composer pill (`.cpr.as-surface`), `#688`'s phone bottom tab bar (`.sdtb`), existing `modal`/`sheet` (`dialog.md`, `.b-sheet__card`, `.b-confirm`), menus (`.mnu.as-surface`), toasts (`.tst`), solo search field (`.fd.sr.solo .sb`) and screen header / modal buttons.

## Rules impl follows

### Glass material (shared across web, React and static site)

All CSS lives in `crates/blocks/src/theme/axis/surface.rs` (`Surface::Glass` via `Rule::sheet`), emitted through `theme::css()`, `Pinned::css()`, and generated into `web/src/gen/schemes.ts` by `just gen`. Zero raw hex colours in renderers; derive every colour from existing tokens via `color-mix(in oklab, …)` and `light-dark(…)`.

- **Backdrop blur (when supported):** `@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` sets `backdrop-filter: blur(20px) saturate(160%)` and `-webkit-backdrop-filter: blur(20px) saturate(160%)`.
- **Translucent tint:** `background: color-mix(in oklab, var(--card) 78%, transparent)` when blur is supported; `color-mix(in oklab, var(--card) 92%, transparent)` fallback before `@supports` when `backdrop-filter` is unsupported. Do **not** add an interior white gradient wash across the text area — keeping the shine strictly on the 1 px bevel preserves Clean dark's near-black depth and keeps `--mute` and `--l` above 4.5:1.
- **Thin light edge (shine):**
  - Outer rim: `1px solid light-dark(color-mix(in oklab, var(--fg) 10%, transparent), color-mix(in oklab, var(--fg) 16%, transparent))`.
  - Top specular bevel: `inset 0 1px 0 light-dark(color-mix(in oklab, var(--paper) 75%, transparent), color-mix(in oklab, var(--paper) 20%, transparent))`.
- **Soft shadow:**
  - Resting `.as-surface` cards/tiles/forms: `0 4px 16px light-dark(rgb(0 0 0 / .06), rgb(0 0 0 / .24))`.
  - Floating chrome (pills, floating round buttons, sheets, modals, popovers, bottom tab bar, toasts): `0 12px 32px light-dark(rgb(0 0 0 / .10), rgb(0 0 0 / .42))`.
- **Toned glass (`.card.bad`, `.card.warn`):** mix 12 % of `var(--r)` or `var(--a)` into the 78 % `--card` tint and tint the 1 px rim with `var(--r)` or `var(--a)`.

### What wears glass vs what stays flat

- **Wears glass:**
  1. `.as-surface` (cards, stat tiles, forms, `.cpr` composer pill, `.mnu` menus/popovers, `.b-confirm` confirm dialog) — nested surfaces inside a surface stay cleared by `surface.css`.
  2. **Pills:** `.cmp .cpr` (composer pill, `--r-pill`), `.sdtb` (phone bottom tab bar, `--r-pill`, with `.sdtb .sdk` pill active indicator), and solo search `.sb` (when `.form:has(>.fd.sr.solo)`, drop the outer `.form` card box/padding/blur and style `.sb` itself as a full `--r-pill` glass pill). Note for impl: `web/src/css/base/field.css` sets `.fl { display: contents }`, which prevents `field-search.css`'s `.fd.sr.solo .fl` sr-only clip from hiding the label — set `display: block` on `.fd.sr.solo .fl` so `"Search"` stays screen-reader-only.
  3. **Floating round buttons:** standalone floating controls (`.tabh > :is(button, a.btn):not(.primary)`, `.b-cmd__open`, `.mdh .mdx`, `.mdh .mdn`, `.mdp > button`) wear `--r-pill` corners, at least `--ctl` on desktop and `--hit` (44 px) on phone, with the glass material. Primary buttons (`.primary`) keep `--l` filled accent (`buttons: filled`). Sticky `.tabh` drops its opaque `--bg` slab under `surface: glass` so scrolled content glides behind floating header buttons.
  4. **Sheets, modals and toasts:** `dialog.md`, `.b-sheet__card`, `.tst` wear the glass material (`dialog.md` drops opaque `--bg` and `--l` border; keeps `dialog.md::backdrop` `var(--scrim)` and bottom-sheet rounding on phone ≤ 600 px; `.tst` keeps its 3 px tone stripe).
- **Stays flat:** `.list > :is(.row, .rw)` under `frames: fill` explicitly keeps `backdrop-filter: none; -webkit-backdrop-filter: none; border: 0; box-shadow: none` so scrolled lists stay hairline-divided and fast, and the fixed desktop navigation rail (`.sd`) stays solid framing.

### Clean default and opt-out

- `site/looks.json`: set `"clean".style.surface` to `"glass"`. Leave `"default"`, `"paper"`, `"terminal"` and `"playful"` on `"solid"` (no default shot churn).
- An app wearing Clean can still set `surface: "solid"` to get today's flat opaque look (`frames: fill` keeps its border transparent).

### Reduced transparency (every renderer)

- **Web / React / Static site:** `@media (prefers-reduced-transparency: reduce)` sets `backdrop-filter: none; -webkit-backdrop-filter: none; background: var(--card); border-color: var(--edge);` removes the top specular inset shine, and keeps only a light structural shadow on floating overlays (`dialog.md`, `.mnu`, `.sdtb`, `.cpr`, `.b-sheet__card`, `.b-confirm`, `.tst`).
- **SwiftUI:** read `@Environment(\.accessibilityReduceTransparency)`; when true, paint opaque `palette.card` + `1 pt` `palette.edge` stroke with no `.glassEffect` and no `.ultraThinMaterial`.
- **Desktop egui:** add `reduced_transparency: bool` on `Look` (default `false`, read from host OS setting where available and togglable in fixtures/tests); when true, paint opaque `card` (alpha 255) + `1 px` `edge` stroke with no top shine line.

### Per-renderer parity and differences

| Renderer | Backdrop | Tint, edge & shadow | Explicit differences |
|---|---|---|---|
| **Live web** (`web/src`) | `backdrop-filter: blur(20px) saturate(160%)` (`-webkit-` prefixed too) | 78 % `--card` (92 % when `backdrop-filter` unsupported), 1 px rim + top shine, soft shadow | Reference look. |
| **React wrapper** (`web/react`) | Same generated `surface: glass` CSS | Same classes and tokens | Impl adds `look: "pill"` (`cpr as-surface`) to `web/react/src/kinds/composer.ts` so React matches live web and site on the pill fixture. |
| **Static site** (`crates/blocks/src/site`) | Same `theme::css()` output | Same rules, `@supports` fallback and `prefers-reduced-transparency` query | Zero JS; static modals and closed menus render the exact same glass CSS. |
| **SwiftUI** (`BlocksUI`) | `.glassEffect` on OS 26+, else `.ultraThinMaterial` | Route `look.style.surface == .glass` past the `if let tiles = look.tiles` branch in `SurfaceFinish.swift` (leaving tiled `surface: solid` / `default` untouched for zero default shot churn); tint with `palette.card.opacity(0.55)`, 1 pt top-to-bottom light rim gradient (`Color.white` 0.22 dark / 0.75 light to 0.04) and soft shadow. Apply `.surface(look, …)` to composer pill (`Capsule`), phone tab bar (`Sidebar.swift`), search pill, floating round buttons (`RoundButton.swift`) and sheets (`.presentationBackground` / sheet card). Keep `.finishStyle(.surface, …)` override intact. | OS 26+ uses native Apple Liquid Glass refraction (`.glassEffect`); earlier OS versions fall back to `.ultraThinMaterial` + rim + shadow; `look.still` snapshot renders keep deterministic still glass. |
| **Desktop egui** (`crates/blocks-desktop`) | **None — egui has no backdrop blur** | **Named parity look:** translucent `card` fill at **84 % alpha** (`214/255`), `1 px` light edge stroke (`fg` at 16 % dark / 12 % light) + `1 px` top-edge specular highlight line (`white` at 20 % dark / 75 % light), and soft `egui::Shadow` (`[0, 6]` blur 20, black alpha 92 dark / 22 light on floating chrome; `[0, 3]` blur 10, alpha 56 / 14 on resting cards). Applied in `Look::surface`, `apply_style` window/menu visuals, composer pill, search pill, modal/sheet and floating round buttons. | **No backdrop blur.** Uses 84 % fill instead of web's 78 % so unblurred scrolled text behind floating chrome stays legible and ≥ 4.5:1. |

### Measured contrast budget (WCAG 2.1, ≥ 4.5:1)

Verified over busy scrolled content (dark blurred average `#686874`; light blurred average `#787882`) and extreme worst-case solid white/black:

- **Clean dark at 78 % `--card` (`#1f1f23`):** `--fg` (`#ededf0`) is **11.38:1** over busy content (**6.85:1** even over pure `#ffffff`); `--mute` (`#a1a1ab`) is **5.19:1**; `--l` / `--link` (`#8f97ff`) is **5.09:1**.
- **Clean light at 78 % `--card` (`#f7f7f8`):** `--fg` (`#18181b`) is **12.83:1** over busy content (**9.82:1** even over pure `#000000`); `--mute` (`#5d5d68`) is **4.71:1**.
- **Desktop egui at 84 % `--card` (unblurred):** `--fg` stays ≥ 8.5:1 and `--mute` stays ≥ 4.6:1 even over unblurred high-contrast text/accent badges.

### Fixtures, motion and tests

- Add fixtures at 390 and 1440 on Clean dark showing floating round buttons, a pill (search and composer) and a sheet over scrolled content on every renderer (web, React, static site, SwiftUI, desktop egui), plus a reduced-transparency verification pass on every renderer asserting opaque fill and ≥ 4.5:1 text contrast.
- Note for web/site tests: Playwright's macOS WebKit `page.screenshot()` skips CoreAnimation `CABackdropLayer` (`backdrop-filter`) even when `getComputedStyle` reports `blur(20px) saturate(1.6)`. Assert computed `backdrop-filter`, tint, border, shadow and `prefers-reduced-transparency` styles directly in web/site checks rather than relying solely on headless WebKit backdrop pixel diffs.
- No new motion beyond existing sheet, popover and `#907` pill transitions; `css/motion` stays green.
- Add a `For apps` line in the PR body noting Clean's default `surface` switch to `glass` and the `surface: solid` opt-out.

## Stand-ins

None. Real Liquid Glass (blur, translucent smoked tint, 1 px specular edge shine, soft shadow) is drawn directly in the mockup's `glass.css` across floating round buttons, the search and composer pills, the phone tab bar and the open floating sheet, with zero `STAND-IN` cards. `#924` moves those rules into `Surface::Glass` across all five renderers.

## blocks check

Command (run from `docs/design/liquid-glass` against the repo's `blocks` CLI and `web/shot/cli.ts`):

```sh
blocks check --all --render
```

Last line:

`2 screens checked: 0 new errors, 0 known, 13 ignored, 0 warnings. PASS`

The 13 ignored entries (`.blocks/ignore/chat.json` and `.blocks/ignore/sheet.json`) are exclusively `render/overlap` findings where the floating Liquid Glass chrome (`nav#side-nav` phone tab bar, `composer#ask-pill`, and open `modal#appearance-sheet`) intentionally floats over scrolled chat messages.

## Files

- `screens/chat.json`, `screens/sheet.json`: the two Blocks screen sources (scrolled colorful chat with floating glass chrome, and the same chat with the open floating `Appearance` glass sheet).
- `clean.css`: generated directly from `site/looks.json` (`clean` schemes with `{ ...l.style, surface: "glass" }`) by `web/src/core/look.ts`'s `css()`.
- `glass.css`: the mockup's own CSS drawing the real `surface: glass` material (blur, tint, 1 px specular rim, soft shadow, `prefers-reduced-transparency` fallback), floating layout over scrolled chat content, and vivid chat card accents from existing `--cat-*` tokens.
- `.blocks/guard.json`, `.blocks/ignore/chat.json`, `.blocks/ignore/sheet.json`: `blocks check` config and intentional floating-overlay overlap ignores.
- `{chat,sheet}-{dark,light}-{1440,390}.png`: 8 renders at `1440x900` and `390x844` in Clean dark and Clean light. Nothing moves beyond existing motion, so there is no clip.

## Renders

`924-liquid-glass/` at 5a4475d
