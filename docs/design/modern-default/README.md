## Summary

Decision: modernize the unthemed default look so every bare screen opens with a plain canvas, soft nested corners, filled unbracketed buttons with as-is labels, tabular numbers, and readable desktop and phone sizing, while keeping its neutral grey colours and bordered cards distinct from Clean. Expose every style axis in brand and variant overrides, default omitted figures, corners, and sizes to tabular, nested, and readable for every pinned theme, and upgrade the pinned Clean theme to carry Clean's glass, soft-fill selection, frameless surfaces, and quiet headers while preserving its brand blue. Keep Terminal explicitly opted out so it stays bracketed, square, monospace, and dot-gridded.
Screens: Release Overview in the modernized bare default look, Rollouts in the upgraded pinned Clean theme, and Daemon Monitor in the preserved Terminal look, each in light and dark at 1440 and 390.
Open questions: Should Paper stay on compact fit sizing like Terminal, or inherit readable sizing and tabular figures while explicitly opting out only to square corners and plain buttons?

## Images

| Image | What it shows |
|---|---|
| `default-fallback-light-1440.png`, `default-fallback-dark-1440.png` | Modernized bare Default fallback at desktop width in light and dark. Keeps the neutral grey default palette and crisp bordered surfaces, while switching to a plain canvas (no dot grid), 12 px card corners with 8 px nested rows/buttons/inputs and pill chips, filled primary (`Start Rollout`) beside ghost (`Dry Run`) and destructive (`Rollback Last`) buttons with no brackets and as-is casing, tabular figures in stats and telemetry columns, and 14 px / 12 px / 30 px readable desktop sizing. |
| `default-fallback-light-390.png`, `default-fallback-dark-390.png` | The same modernized bare Default screen at phone width in light and dark. Shows readable 16 px body / 13 px meta text, 28 px semibold title, 2 × 2 stat tiles, >= 44 px tap targets on actions, chips, inputs, and row controls, and zero text overlap or clipping. |
| `pinned-clean-light-1440.png`, `pinned-clean-dark-1440.png` | Upgraded pinned `themes/clean/theme.json` at desktop width in light and dark. Preserves `themes/clean`'s own brand blue (`#1d4ed8` light / `#8ab4f8` dark) and `#f6f6f6`/`#ffffff` light (`#161616`/`#1f1f1f` dark) surfaces while gaining every exposed axis from `site/looks.json#clean`: Inter typography, `surface: glass` floating title and action pills, `current: fill` soft-grey pinned sidebar selection with muted group headers and red alert dot, `frames: fill` frameless stat tiles and inset-divider rows with circular status glyphs, `sections: quiet`, plus automatic `figures: tabular`, `corners: nested`, and `sizes: readable`. |
| `pinned-clean-light-390.png`, `pinned-clean-dark-390.png` | The same upgraded pinned Clean screen at phone width in light and dark. Shows the floating glass bottom tab bar with soft-fill active pill and inline counts (`12`, red dot `3`), glass header pills, 2 × 2 frameless stat tiles, and two-line rows with zero truncation. |
| `terminal-preserved-light-1440.png`, `terminal-preserved-dark-1440.png` | Preserved `site/looks.json#terminal` at desktop width in light and dark with explicit opt-outs (`page: dots`, `buttons: plain`, `radius: 0`, `corners: one`, `sizes: fit`, `figures: default`, `current: bar`, `frames: line`, `type: mono`). Confirms square 0 px corners, dot-grid backdrop, outline chips, `// lower` section headers, and unfilled bracketed lowercase buttons stay distinct from Default and Clean. Includes a marked `⚠ STAND-IN` callout for two pre-#1097 base-CSS artifacts (double brackets and serif fallback) that #1097 itself resolves. |
| `terminal-preserved-light-390.png`, `terminal-preserved-dark-390.png` | The same preserved Terminal screen at phone width in light and dark, showing compact `sizes: fit` stat tiles, square outline chips, dot-grid background, and bracketed controls. |

## Reuse

- **Kinds:** `screen`, `nav` (`pinned`, `phone: "tabs"`), `choice`, `stat`, `section`, `list`, `row` (`key`, `figure`, `badge`, `value`, `button`, `tap`), `table` (`text`, `tone`, `number`, `money`, `total: "sum"`), `card` (`buttons_at: "header"`), `button` (`primary`, default ghost, `destructive` with `confirm`), and `form` (`text`, `picker`, `toggle`). Zero new kinds or wire fields.
- **Colour tokens:** untouched 19-token palettes (`defaultPair` for Default, `themes/clean/theme.json` for pinned Clean, `site/looks.json#terminal` for Terminal). Zero new colour tokens.
- **Style axes:** all 12 existing axes (`type`, `figures`, `page`, `current`, `frames`, `corners`, `sizes`, `surface`, `fills`, `buttons`, `marks`, `sections`) plus `space`, `radius`, `motion`, `easing`, `accent`, and `labels`.

## Rules impl follows

- **`StyleOver` & `pinned.rs::merged()`:**
  - Add optional `current: Option<Current>`, `frames: Option<Frames>`, `corners: Option<Corners>`, `sizes: Option<Sizes>`, `motion: Option<Scale>`, and `easing: Option<Easing>` to `crates/blocks/src/theme/brand.rs::StyleOver` while keeping `#[serde(deny_unknown_fields, default)]` and format v1/v2 compatibility.
  - Resolve every axis in `crates/blocks/src/theme/pinned.rs::merged()` as variant over brand over default (`o.<axis>.or(b.<axis>).unwrap_or(...)`).
  - Default omitted `figures`, `corners`, and `sizes` to `Figures::Tabular`, `Corners::Nested`, and `Sizes::Readable` in both `Style` deserialization and `pinned.rs::merged()`. Explicit `"default"`, `"one"`, and `"fit"` remain valid opt-outs.
  - Keep existing consumer brand colours, fonts, spacing, radius, and explicitly declared axes untouched.
- **`themes/clean/theme.json` and variants:**
  - Keep `themes/clean/theme.json`'s existing brand colours (`--l: #1d4ed8` light / `#8ab4f8` dark), `fonts.type: "inter"`, `radius: 1`, and `space: 1`.
  - Add `"surface": "glass"`, `"current": "fill"`, `"frames": "fill"`, `"sections": "quiet"`, and `"labels.chip": { "case": "as-is" }` alongside its existing `"buttons": "filled"`, `"page": "plain"`, and `button`/`screen`/`title` as-is labels. Leave `figures`, `corners`, and `sizes` omitted so they resolve automatically to `tabular`, `nested`, and `readable`.
  - Keep `themes/clean/variants/neutral.json` and `neutral-pill.json` inheriting those axes automatically without duplicating them, and regenerate golden files in `fixtures/theme-repo/gen/`.
- **Modernized bare `Default` fallback & axis opt-out symmetry (Web DOM + React + `site` HTML):**
  - Update `DEFAULT_STYLE` (`crates/blocks/src/theme/scheme.rs`, regenerated to `web/src/gen/schemes.ts` via `just gen`) so `--radius` defaults to `12px` and `--dot` defaults to `transparent`, and update `web/src/core/look.ts` so omitted `style.radius` defaults to `1`.
  - Update `web/src/css/base/root.css`, `web/src/css/base/control.css`, and `web/src/css/kind/screen.css` so an unthemed page ships plain `--bg` (no dot grid), unbracketed filled `.primary` / ghost secondary buttons with `text-transform: none` (as-is casing on button, screen, title, and chip), `font-variant-numeric: tabular-nums` on stat/table/lines/chart, nested corner radii (`--r-row: calc(var(--radius) * 2 / 3)`, `--r-pill: 999px`), and readable desktop/phone sizes (`14px`/`12px`/`30px`/`36px` desktop; `16px`/`13px`/`44px`/`52px` phone).
  - Invert the opt-out axis rules so explicit opt-outs override the new bare defaults cleanly:
    - `Backdrop::Dots` actively emits `--dot: var(--edge)` and the `conic-gradient` dot-grid background on `html`.
    - `Buttons::Plain` actively resets `.primary` back to ghost (`background: none; color: var(--l); font-weight: inherit`); removing base `[` / `]` from `base/control.css` also eliminates the pre-existing `[[ button ]]` double-bracket bug when `Terminal` applies `labels.button` affixes.
    - `Corners::One` actively resets `--r-row: var(--radius); --r-pill: var(--radius)` so explicit `corners: "one"` works even when `radius > 0`.
    - `Sizes::Fit` actively emits compact `--fs: 13px; --fs-meta: 11px; --ctl: 28px` overrides.
    - `Figures::Default` actively resets `font-variant-numeric: normal` on `.b-stat,.b-table,.b-lines,.b-chart`.
    - `TypeDesign::Mono` actively emits `:root{font-family:var(--font-code,ui-monospace,SFMono-Regular,Menlo,monospace)}` so standalone `Terminal` screens never fall back to browser-default serif.
- **`site/looks.json`:**
  - Update `default` to `radius: 1`, `page: "plain"`, `buttons: "filled"`, `figures: "tabular"`, `corners: "nested"`, `sizes: "readable"`, `surface: "solid"`, `fills: "tint"`, `marks: "symbols"`, `sections: "title"`, `current: "bar"`, `frames: "line"`, and `as-is` casing on `button`, `screen`, `title`, and `chip`.
  - Update `terminal` to explicitly declare `page: "dots"`, `buttons: "plain"`, `radius: 0`, `corners: "one"`, `sizes: "fit"`, `figures: "default"`, `current: "bar"`, `frames: "line"`, and `type: "mono"` alongside its existing `// ` and `[ ]` lowercase labels.
  - Explicitly declare `paper`'s intentional opt-outs (`page: "plain"`, `buttons: "plain"`, `radius: 0`, `corners: "one"`, and `sizes` per the owner's call above).
- **Desktop (`blocks-desktop/src/look.rs`) and SwiftUI (`swift/Sources/BlocksUI/`):**
  - `blocks-desktop` `Look::default()` (when `style` is `None`) defaults `radius` scale to `1.0` (12 px with nested 8 px controls/rows and pill chips/badges when `corners != One`), plain page backdrop, filled primary / ghost secondary buttons with as-is labels, and `14.0` / `12.0` readable typography (`13.0` / `11.0` when `Sizes::Fit`).
  - SwiftUI `Style.bundled` / `Look()` aligns with the modernized bare Default (`radius: 1`, `page: .plain`, `buttons: .filled`, `figures: .tabular`, `corners: .nested`, `sizes: .readable`, as-is button/screen/title/chip casing), and `Look+Style.swift` / `Look+Pinned.swift` honour `figures`, `corners`, `sizes`, `buttons`, `page`, `current`, `frames`, `motion`, and `easing`.
- **Contrast & render gates:**
  - Switching bare Default to `sizes: readable` fixes the 32 px phone table sort `<select>` tap-target failure (#835) and lifts stat values to 22.4 px bold; coordinate with #840 on `DEFAULT_LIGHT`'s `--a` (`#927236` on `#ffffff` = `4.48:1`) so small `warn` badges also pass `render/contrast` under `blocks check --render`.
  - Run all theme unit tests (`theme_brand`, `theme_css`, `theme_style`, `theme_pack`, `theme_scheme`, `theme_finish`), `theme::gate`, measured look checks, and `blocks check --render` at 390 and 1440 in light and dark modes.

## Stand-ins

Marked `⚠ STAND-IN` in `terminal-preserved-{light,dark}-{1440,390}.png`. Both are artifacts of the pre-#1097 base CSS at HEAD and are resolved by #1097 itself; no separate issues were filed.

- **Double button brackets `[[ ... ]]` on Terminal:** pre-#1097 `web/src/css/base/control.css` injects `[` / `]` on every button at the same time `site/looks.json#terminal` applies `labels.button` `[ ` / ` ]` affixes. #1097 removes base brackets from `control.css`, leaving single `[ button ]` brackets on Terminal.
- **Serif fallback on Terminal:** pre-#1097 `TypeDesign::Mono` emits an empty rule, so standalone screens without `site.css` fall back to browser serif. #1097 emits the monospace font stack from `TypeDesign::Mono`.

## blocks check

Ran from `docs/design/modern-default/` with the repo's `blocks` CLI (`blocks check --all --render`) against `.blocks/guard.json` wearing the generated `default.css`:

`3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`

## Files

- **Screens:** `screens/default-fallback.json`, `screens/pinned-clean.json`, and `screens/terminal-preserved.json`.
- **Looks:** `default.css`, `pinned-clean.css`, and `terminal.css`, all generated directly by `web/src/core/look.ts` `css()` from `defaultPair`, `themes/clean/theme.json`, and `site/looks.json#terminal` with zero hand-written CSS.
- **Guard config:** `.blocks/guard.json`.
- **How they were drawn:** the repo's shot harness (`web/shot/cli.ts`, Playwright WebKit) from `web/dist`, in both `light` and `dark` schemes at `1440x900` and `390x844`, following `.drover/design.md`.

## Renders

`1097-modern-default/` at 5e4f3c3
