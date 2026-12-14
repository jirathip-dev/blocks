# Theme: the built-in default

blocks holds the theme rules (the 19 colour tokens, the gate, `css`) and one neutral default of its own. A server
or app with a theme hands its schemes and style to the renderers; the default is what paints when none is supplied:
blocks' own tests and fixtures, the headless PNGs, the showcase site and an app's first paint before its server
answers. Apps with their own style are unaffected.

## The pair

`theme::default()` is a `PerMode<Scheme>`: `Default light` and `Default dark`, plain greys made for blocks, with ink
as the only accent (links are ink, underlined). The five state and tone colours are muted together (brick red, moss
green, ochre, dusty purple, slate teal) and are used small, as markers and text only: no tinted headers or cards,
no coloured fill or edge on a control. Both schemes pass `gate`, and none of their 38 values is taken from a named
scheme. The values are the approved design's, in `docs/design/neutral-default/` (`default-light.json`,
`default-dark.json`); a test holds the built pair to those files.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#f6f6f6` | `#161616` |
| `--card` | `#ffffff` | `#1f1f1f` |
| `--edge` | `#d0d0d0` | `#3a3a3a` |
| `--line` | `#e4e4e4` | `#2a2a2a` |
| `--scrim` | `#0000004d` | `#00000099` |
| `--fg` | `#1c1c1c` | `#ececec` |
| `--mute` | `#5e5e5e` | `#a3a3a3` |
| `--l`, `--link`, `--fk-l` | `#3d3d3d` | `#d6d6d6` |
| `--g` | `#547850` | `#769672` |
| `--a` | `#927236` | `#c5a370` |
| `--r` | `#a75953` | `#bb776e` |
| `--p` | `#74678e` | `#a295bb` |
| `--c` | `#3c797d` | `#6da1a5` |
| `--fk-p` | `#64597c` | `#b8abce` |
| `--fk-c` | `#31666a` | `#8ab9bc` |
| `--fk-g` | `#456642` | `#9bb996` |
| `--fk-a` | `#775d2c` | `#d1b184` |

## The tile style

`theme::DEFAULT_STYLE` holds the default's style values as CSS variables, the same in both modes: square corners
(`--radius: 0px`), a `--seam` of `2px` between tiles where the page shows through, a faint dot grid on the page
(`--dot-size: 2px`, `--dot-gap: 16px`, `--dot: var(--edge)`), and the motion: a screen's first-load build-up where
its tiles settle in one by one (`--settle: 160ms`, `--rise: 8px`, `--stagger: 40ms`, `--build: 200ms`, so it is
over by 360 ms, once, move and fade only, still under reduced motion) and a block that arrives later fading in
where it lands with no rise while the blocks below step down at once (`--enter: 160ms`), all on
`--ease: cubic-bezier(0.2, 0, 0, 1)`. style.json's optional `easing` picks that curve: `standard` (the default, the
curve above), `calm` (`cubic-bezier(0.4, 0, 0.2, 1)`), `bouncy` (`cubic-bezier(0.34, 1.3, 0.64, 1)`, at most 3%
past its end, so a rise of 8px overshoots by under a pixel) or `spring`, a damped spring of bounce 0.2 (damping 0.8,
about 1.5% past its end, so a rise of 8px overshoots by about 0.1px): CSS `linear()` sampled from that spring at 21
points and played over the same duration tokens on the web, `.spring(duration:bounce: 0.2)` in SwiftUI; format 1 and
2 files without it read as `standard`. Any look may pick it; toasts move on the look's easing too. In a look code
`spring` is a new top digit, so every code made before it reads the same.

Both renderers draw them. HTML: `theme::css` writes the style values on `:root`, the shell and `blocks-shot` write them
under `:where(:root)` so any app rule wins, and `blocks.css` reads only the variables; the shell plays the build-up once
per screen (not on an update, a tab switch back, a resync or a site page's takeover), and `--motion: 0` or reduced
motion turns it off. SwiftUI: `Look.tiles` (default `Tiles.default`, parsed from `blocksDefaultStyle`) draws every
surface as a tile on the dot grid; `tiles: nil` gives the app's own `Style` back, and a still look, a `motion` of 0 or
reduced motion turns the build-up off. A style.json's `type` is `default`, `mono` or `serif`; `serif` sets labels in
the system serif (HTML: `theme::css` writes a `ui-serif` font stack on `:root`, no web font; SwiftUI: the `.serif`
design). `fixtures/look/kinds.json` is the kinds page both harnesses draw to one tree.

The style values land on finishes, never on a renderer's private names. The web tags each part with its finish's
class: `.as-surface`, `.as-tint`, `.as-mark`, the `button` and `a.btn` elements for `button`, and `.as-<role>-label`
for the label roles (`kind`, `header`, `group`, `section`, `title`, `button`, `chip`, `back`, `said`, `picked`,
`screen`). These classes are public hooks an app's CSS may style, listed in
`docs/architecture/blocks/renderers.md` section 2.

## Generated

`just gen` writes the pair and the style values: `defaultPair` and `defaultStyle` in
`web/src/gen/schemes.ts`, `blocksDefaultLight`, `blocksDefaultDark` and `blocksDefaultStyle` in
`swift/Sources/Blocks/Gen/Schemes.swift`, so a page and the Swift app can paint before a server answers. In
SwiftUI, `Palette.defaultLight` and `Palette.defaultDark` are the pair, and a `Look` starts on `defaultDark`.
The headless harness (`blocks-shot`) paints every run on the pair, light or dark by the page's appearance, under
any `--css` it is given.

## Named schemes and packs

The library holds no named scheme and no pack: `examples/` has sample schemes and packs (`examples/README.md`), held
to the gate and `check_pack` by `crates/blocks/tests/theme_pack.rs`. An app owns its look: it copies the files it
wants into its own repo, parses each scheme as `Scheme` and gates it, and checks each pack with `check_pack(files, schemes)`,
handing it the schemes the pack may name. The web shell's look sheet lists the schemes the app passes to `mount`
as `schemes`, and none when it passes none. Here `fixtures/packs/plain` (naming `default-dark` and `default-light`)
keeps `check_pack` and the `Theme` port tested.

## An app's pinned theme

An app gives Blocks its look by pinning one theme in `.blocks/guard.json`. Blocks writes the app's `tokens.css` from
it, and `check`, `--render` and `--shot` all draw in it, so the app's colours have one source (#452; the ADR is
`docs/architecture/theme-pin/`).

### The format

A theme repo is any git repo with a folder per brand: `themes/<brand>/theme.json`, and one file per variant in
`themes/<brand>/variants/<variant>.json`. Nothing else is read.

```json
{
  "format": 1,
  "label": "Acme",
  "colours": { "light": { "--bg": "#f3f0e8", "…": "all 19 tokens" }, "dark": { "--bg": "#121418", "…": "all 19" } },
  "fonts": { "type": "default", "text": "Inter", "code": "Fira Code" },
  "radius": 1,
  "space": 1,
  "style": { "buttons": "filled", "page": "plain", "labels": { "button": { "case": "as-is" } } }
}
```

- `colours`: the 19 tokens of the pair above, for each mode, by their CSS names.
- `fonts`: `type` is style.json's (`default`, `mono` or `serif`); `text` and `code` are optional family names set
  first in the label and code stacks. Fonts go by name only: each app ships its own font files.
- `radius` and `space`: style.json's scales, 0 to 4; radius 1 is 12px.
- `style` (optional): style.json's `motion`, `easing`, `buttons`, `page`, `current`, `frames`, `corners`, `sizes`,
  `figures`, `surface`, `fills`, `marks` and `sections` axes and its `labels`, each with style.json's values, plus
  `accent`: `brand` (the default) or `neutral`, which sets `--l` and `--fk-l` to each mode's `--fg` for a monochrome
  accent. `fills: solid` holds the theme to the solid gate.

A theme sets only these: a key outside them (a `shadow`, a top-level `motion` or `fills`) is refused with an error
naming it.
Every other style value is the default look's. `blocks theme gate [<dir>]`, run in a theme repo's CI, holds every
brand and variant to the format and the contrast gate in both modes and prints each one's checksum; it exits 0 when
all pass, 1 on a gate miss and 2 on a file that does not read.

### Variants

A variant names its brand and sets any part of it: `label`, any tokens of either mode, any of the three font keys,
`radius`, `space`, any `style` key (a label role replaces the brand's for that role). Every value it leaves out is the
brand's. It sits under its brand's folder and its `brand` must be
that folder's name; a variant of a variant, or one that sets nothing, is refused. The gate runs on the result.

```json
{ "format": 1, "brand": "acme", "label": "Acme night", "colours": { "dark": { "--l": "#9ad1ff" } } }
```

A brand or variant name is `[a-z0-9][a-z0-9-]{0,31}` and never `default`.

### Blocks' own brands

This repo is a theme repo too: its `themes/` holds `air`, `clean` (with the variants `neutral` and `neutral-pill`),
`compact`, `editorial`, `slate` and `terminal`. All but `clean` are the site look of the same name:
`crates/blocks/tests/craft.rs` fails when one's colours, labels or axes drift from `site/looks.json`. Terminal
is mono type, square corners, `[ bracketed ]` lower-case buttons and `// ` section headers on a plain page. An app
pins one with this repo as `repo`, a tagged commit as `commit` and its name as `brand`, e.g. `"brand": "terminal"`,
then runs `blocks theme bump <commit>`.

### Pinning

```json
"theme": {
  "repo": "https://github.com/acme/looks",
  "commit": "<40 hex>",
  "sha256": "<64 hex>",
  "brand": "acme",
  "variant": "night",
  "css": "web/src/tokens.css",
  "json": "apple/Resources/theme.json"
}
```

`repo` is what `git fetch` takes (`https://`, `ssh://`, `git@` or `file://`). `sha256` is the SHA-256 of the brand
file's bytes followed by the variant file's, as the commit holds them:
`git show <commit>:themes/<brand>/theme.json <commit>:themes/<brand>/variants/<variant>.json | shasum -a 256`.
`variant`, `css` and `json` are optional.

The command fetches that one commit with git (no prompts) into a cache keyed by commit: `$BLOCKS_CACHE`, else
`$XDG_CACHE_HOME/blocks`, else `~/.cache/blocks`. It hashes the files on every load; a mismatch, a failed fetch, a key
outside the format or a gate miss is exit 2 with one line naming the pin. A private theme repo needs a read
credential wherever `blocks check` runs.

`css` is the app's `tokens.css`: the 19 tokens of each mode, `--space`, `--radius`, the font stacks and the rules of
each `style` value that is not the default, following the device's mode unless `data-mode="light"` or `"dark"` on the root forces one. `json` is the resolved theme for code
that cannot read CSS: `theme::Pinned::read` in Rust, `Look(pinned:dark:)` in SwiftUI. Both are generated: `blocks
check` fails with `theme/stale` when a committed one is not what the pin writes, so never edit them.

With no `theme` key, Blocks draws its default look, `check` warns `theme/unpinned` ("no theme pinned") and every
rendered shot carries a strip across its top saying so. `"theme": "default"` keeps the default look on purpose, with
no warning and no banner.

### The bump flow

A theme change is a PR in the theme repo; adopting it is a PR in the app that moves the pin:

1. `blocks theme bump <commit>` fetches the new commit, reads and gates it, sets `commit` and `sha256` in
   `.blocks/guard.json` (no other byte changes) and writes `css` and `json`. Nothing is written when it fails.
2. Commit the three files together. The `tokens.css` diff is the review: each changed value on its own line.

A PR that moves `commit` alone fails `check` on the checksum. `blocks theme write` writes the outputs again with no
bump, for after a Blocks upgrade changes the writer. A first pin is written by hand with 64 zeros for `sha256`, then
bumped.
