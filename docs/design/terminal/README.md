## Summary

Decision: Upgrade the Console look into Terminal (keeping Console as an alias) in both dark and light schemes, bringing in cooee's box-drawn headers, blinking amber cursor, phase-offset animated ASCII status glyphs, 8-face ASCII avatar block, 4 terminal app icons, and 11-key phone row with latching control key, with all animations pausing under Reduce Motion.
Screens: Home, the full core-kind gallery with frame-by-frame animation strips for faces, status glyphs, cursor, and key row, and a sample command-runner app shell (Caret), each rendered in dark and light at desktop (1440) and phone (390) widths.
Open questions: Should the upgraded link, purple, and cyan palette tokens stay coloured so all 8 ASCII faces and terminal output show distinct hues, or remain monochrome greyscale like the old Console scheme? Are the core kind names face and key_row what you want for the new avatar and key row blocks?

## Images

Each screen is rendered through blocks' own HTML/JS renderer (`render.sh`) in the proposed `terminal` look, dark and light, at 1440 (desktop) and 390 (phone) wide.

| Image | Decision it shows |
| --- | --- |
| `home-dark-1440.png` | Blocks home page in `terminal` dark at desktop width: look switcher showing `[ terminal ]` in place of Console, amber `>` prompt title, box-drawn `┌─ // look around ───┐` section header, blinking amber cursor in the hero CLI tree, and square monochrome chrome. |
| `home-light-1440.png` | Blocks home page in `terminal` light (`#fbfaf6` warm paper ground, `#111111` ink, `#a35f00` amber accent) verifying light-scheme legibility and contrast across the switcher, hero, stats, and box-drawn section header. |
| `home-dark-390.png` | Home page at phone width (390) in dark mode: zero horizontal overflow, clean wrapping of the bracketed look switcher, and readable CLI hero tree and section header. |
| `home-light-390.png` | Home page at phone width (390) in light mode: parity with dark mode and zero overflow. |
| `gallery-dark-1440.png` | Full 45-kind core gallery in `terminal` dark plus the `#807` additions panel at the top: all 8 coloured ASCII faces, all 5 face states, full frame-by-frame animation strips (with millisecond holds and dashed Reduce Motion still cells) for faces, per-state ASCII status glyphs, per-row phase offset diagram, blinking cursor strip, 4 terminal app icons, and the 11-key row unlatched and with `ctrl` latched. |
| `gallery-light-1440.png` | Full core gallery and `#807` additions panel in `terminal` light, verifying all 8 face colours, ANSI terminal output, heatmaps, and key row contrast on `#fbfaf6`. |
| `gallery-dark-390.png` | Phone-width (390) gallery in dark mode showing responsive wrapping of the 8-face grid (4x2), animation frame strips, 4 terminal icons, 11-key row, and core kinds. |
| `gallery-light-390.png` | Phone-width (390) gallery in light mode, matching dark-mode layout. |
| `app-dark-1440.png` | Sample command-runner app shell (Caret) mounted via real `blocks.js` `mount` with zero app CSS in `terminal` dark at 1440 wide: sidebar wearing the `prompt` terminal icon and `› $ λ #` nav glyphs, box-drawn `┌ > caret · mini ┘` screen header, bracketed filter chips, active-runs list with all 5 animated ASCII status glyphs (`~o=`, `(!)`, `\o/`, `x_x`, `-.-`), message feed using ASCII faces `(°-°)` and `/^-^\` as default avatars, ANSI scrollback terminal block with amber block cursor, `$` composer, and the key row hidden on desktop. |
| `app-light-1440.png` | Sample app shell in `terminal` light at 1440 wide: full light-mode parity across sidebar, box headers, status glyphs, faces, ANSI terminal output, and composer. |
| `app-dark-390.png` | Sample app shell at phone width (390) in dark mode: box header, active-runs list with status glyphs, face-avatar messages, zero-clipping 40-column ANSI scrollback with amber cursor, `$` composer, and the 11-key row (`ctrl` latched in inverse `--l`/`--bg`) pinned directly above the stand-in iOS keyboard. |
| `app-light-390.png` | Sample app shell at phone width (390) in light mode with the 11-key row (`ctrl` latched) sitting cleanly over the stand-in iOS keyboard. |

## Values (`proposal/looks.json`, key `terminal`)

`console` is upgraded in place to `terminal`, with `console` kept as an alias resolving to `terminal`. Default, Paper, Playful, and Clean remain byte-identical.

Both schemes pass `theme::gate` (verified during `blocks-site` build in `render.sh`, exit 0).

| Token | Dark (`#0d0d0c`) | Light (`#fbfaf6`) | Role |
| --- | --- | --- | --- |
| `--bg` | `#0d0d0c` | `#fbfaf6` | Ground (unchanged from Console) |
| `--card` | `#0d0d0c` | `#fbfaf6` | Flat terminal surface (no grey cards) |
| `--edge` | `#5c594f` | `#9a978c` | Box borders and key outlines |
| `--line` | `#2a2925` | `#dcd9cf` | Hairline row separators |
| `--scrim` | `#000000b3` | `#1111114d` | Modal scrim |
| `--fg` | `#e9e5d6` | `#111111` | Primary phosphor/ink text |
| `--mute` | `#a29d8d` | `#57544b` | Secondary metadata and idle glyph |
| `--l` | `#e9e5d6` | `#111111` | Inverse active fill (selected look, latched `ctrl`, active chip) |
| `--link` | `#7cc4f0` | `#1b5ea8` | Upgraded from grey to terminal blue (`bit` face, links, ANSI blue) |
| `--g` | `#86c26f` | `#2f7a34` | Working/done status (`moss` face, ANSI green) |
| `--a` | `#ffb000` | `#a35f00` | Terminal amber: cursor, prompt `>`, box corners, `//` headers, `needs` (`kook` face) |
| `--r` | `#ff6a57` | `#c4342c` | Failed status and danger accents |
| `--p` | `#c7a4ff` | `#6e44a8` | Upgraded from grey to terminal violet (`owo` face, ANSI magenta) |
| `--c` | `#5fd0c4` | `#146b6e` | Upgraded from grey to terminal cyan (`zap` face, ANSI cyan) |

Style settings (unchanged from Console): `type: "mono"`, `radius: 0`, `space: 0.5`, `surface: "solid"`, `frames: "line"`, `fills: "outline"`, `buttons: "plain"`, `sections: "title"`, `current: "bar"`, `marks: "text"`, `labels.button: { case: "lower", prefix: "[ ", suffix: " ]" }`, `labels.header: { case: "lower", prefix: "// ", suffix: "" }`.

Implementation notes discovered during design:
- `TypeAxis::Mono` currently emits an empty CSS rule (relying on `site/site.css` setting `:where(:root){font-family:ui-monospace,...}`). Standalone apps wearing `terminal` with only `blocks.css` + `blocks.js` and zero app CSS fall back to browser-default serif unless `TypeAxis::Mono` emits `:root{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}` (fixed in the `proposal/terminal.css` stand-in here).
- `web/src/css/kind/sidebar.css` hides `.b-tabs` only under `@media (max-width:599px)` (`:root:has(.sdtb) .b-tabs{display:none}`), so on desktop a pinned `.sd` sidebar leaves `mount()`'s bottom `menu` bar stranded underneath it with its leading `[ ` bracket clipped. `proposal/terminal.css` hides `.b-tabs` whenever `.sd` is present (`:has(.sd) .b-tabs { display: none; }`).

## Terminal additions

All Terminal-look rules are scoped to `html:is([data-look=terminal],[data-look=console])` (and the SwiftUI / React renderer equivalents) so Default, Paper, Playful, and Clean render unchanged.

1. **Box-drawn headers:**
   - Screen title bar (`.scr > .tabh`): 1px `--edge` border, square corners, amber `┌` top-left and `┘` bottom-right box-drawing corner caps knocked out over `--bg`, amber `> ` prefix before the screen title.
   - Section headers (`.b-section > .sh`): amber `┌─ // <title>` followed by a horizontal `--edge` rule ending with a downward right-hand tick (`┐` corner).
2. **Blinking cursor:**
   - Amber block cursor (`var(--a)`, `1.06s steps(1) infinite`, 530ms on / 530ms off) in `.term .txc` and prompt cursors; composer prefixes with amber `$`.
3. **Animated ASCII status glyphs (with per-row phase offset):**
   - Replaces the plain dot inside `.rsg` in Terminal look with a 3-column fixed-width monospace glyph that alternates on a per-state cadence:
     - `idle` (`--mute`): `-.-` (2000ms) / `-_-` (400ms)
     - `working` (`--g`): `~o=` (350ms) / `=o~` (350ms)
     - `done` / `merged` (`--g`): `\o/` (600ms) / `|o|` (600ms)
     - `needs` (`--a`): `(!)` (420ms) / `[!]` (420ms)
     - `fail` (`--r`): `x_x` (900ms) / `x.x` (900ms)
   - Each row derives a deterministic phase offset in `[0, 1)` from FNV-1a of its row id (applied as negative `animation-delay`) so sibling rows never blink in lockstep.
4. **`face` avatar block (from cooee's `Face.swift`):**
   - Any look may use the `face` block; Terminal uses it by default wherever an avatar renders (e.g. `message` rows, seeded by sender id/name via FNV-1a).
   - 8 five-column ASCII faces and their scheme tokens:
     - `kook` `(°v°)` → `--a`
     - `owo` `|owo|` → `--p`
     - `zap` `<0_0>` → `--c`
     - `tin` `/o-o\` → `--fg`
     - `bit` `[o_o]` → `--link`
     - `dj` `d·_·b` → `--l`
     - `moss` `{•.•}` → `--g`
     - `cat` `=o.o=` → `color-mix(in srgb, var(--link) 50%, var(--p))`
   - 5 states with exact cooee frame loops:
     - `idle`: 6 frames (2200, 120, 900, 120, 1400, 700ms) blinking and glancing down.
     - `working`: 8-frame spinner loop (110ms each) cycling `\` `|` `/` `-` inside the face's ears/shell.
     - `done`: 5 frames (500, 260, 500, 260, 900ms) happy hop.
     - `needs`: 4 frames (420ms each) pulsing `!0o0` / `0o0!` / `0o0` with amber border.
     - `fail`: 2 frames (1800ms each) `xvx` / `x.x` (face-specific) with red border and dimmed foreground.
5. **Terminal app icons (from cooee):**
   - 4 monochrome-on-dark square icons included in `icons/`: `terminal-prompt.png` (`>_`), `terminal-dollar.png` (`$`), `terminal-chevron.png` (`›`), and `terminal-lambda.png` (`λ`).
6. **`key_row` block (from cooee's `Terminal.swift`):**
   - 11 terminal keys in a single full-width row: `esc`, `tab`, `ctrl`, `←`, `↑`, `↓`, `→`, `/`, `|`, `~`, `-`.
   - Tapping `ctrl` latches it (`aria-pressed="true"`, inverse `--l`/`--bg` fill); the next key tap dispatches `ctrl+<key>` (or sends the key with `ctrl` modifier) and unlatches `ctrl`. Tapping `ctrl` again cancels the latch.
   - Each key tap dispatches an action naming the key to the app.
   - Sits directly above the on-screen keyboard on phone (`< 700px` / software keyboard); hides automatically on desktop or when a hardware keyboard is attached.
7. **Labels:**
   - Console's `[ button ]` and `// header` affixes remain; `.b-keyrow` keys opt out of button brackets so all 11 keys stay compact at 390 wide.
8. **Reduce Motion (`prefers-reduced-motion: reduce` / SwiftUI `accessibilityReduceMotion`):**
   - Every animation stops cleanly: cursor stays steady on (`opacity: 1`), status glyphs hold frame 0 (`-.-`, `~o=`, `\o/`, `(!)`, `x_x`), and faces hold their state's key pose (frame 0).

## Stand-ins

Every piece below is visibly marked with a red dashed frame/badge in the rendered images. All of them are `#807`'s own acceptance criteria (plus the preview-only iOS keyboard chrome in the phone app shell); no additional missing pieces outside `#807` were needed.

- **Terminal look rules (`#807`):** box-drawn screen and section headers, blinking amber cursor, per-state animated ASCII status glyphs with per-row phase offset, and `TypeAxis::Mono` root font rule (`proposal/terminal.css`, `terminal-standin.js`).
- **`face` avatar block (`#807`):** 8 coloured ASCII faces, 5 state loops, and default Terminal message avatar replacement (`proposal/terminal.css`, `terminal-standin.js`, `gallery-augment.js`).
- **`key_row` block (`#807`):** 11-key terminal strip with `ctrl` latch and desktop hiding (`proposal/terminal.css`, `terminal-standin.js`, `gallery-augment.js`, `app.js`).
- **Terminal app icons (`#807`):** 4 icons copied from cooee history into `icons/`.
- **Phone iOS on-screen keyboard (preview-only OS chrome):** drawn beneath `key_row` in `app-dark-390.png` and `app-light-390.png` solely to show keyboard attachment; not a Blocks kind.

## blocks check

Checked `docs/design/terminal/screens/app.json` with the repo's `blocks-cli` against a guard config declaring the screen's three handlers (`add`, `filter`, `send`):

```text
cargo run --manifest-path Cargo.toml -q --locked -p blocks-cli --bin blocks -- check --all
1 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

Repo-wide `just guard`:

```text
36 screens checked: 0 new errors, 42 known, 23 ignored, 3 warnings. PASS
```

## Files

- `README.md` — this design specification.
- `proposal/looks.json` — proposed `site/looks.json` upgrading `console` to `terminal` (with `console` alias); passes `theme::gate`.
- `proposal/site.css` — `site/site.css` updated from `console` to `:is([data-look=terminal],[data-look=console])`.
- `proposal/terminal.css` — stand-in CSS for Terminal look rules, `face`, `key_row`, Reduce Motion, and gallery strips.
- `terminal-standin.js` — shared stand-in logic for `face`, status glyphs + FNV-1a phase offset, and `key_row` + `ctrl` latch.
- `gallery-augment.js` — injects the `#807` additions & animation frame strips into `gallery-terminal.html`.
- `screens/app.json` — valid Blocks `Screen` JSON for the Caret sample app shell.
- `app.html`, `app.js` — sample app shell harness mounting `screens/app.json` with real `blocks.js` and zero app CSS.
- `icons/terminal-{prompt,dollar,chevron,lambda}.png` — cooee's 4 terminal app icons.
- `probe.js` — layout overflow and font-size probe run during capture.
- `render.sh` — builds `blocks-site` with `proposal/` files (running `theme::gate`) and renders all 12 PNGs via `chrome-headless-shell`.
- `home-{dark,light}-{1440,390}.png`, `gallery-{dark,light}-{1440,390}.png`, `app-{dark,light}-{1440,390}.png` — the 12 rendered images.

## Renders

`807-terminal/` at da74b6e
