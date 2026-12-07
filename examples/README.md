# Examples: sample schemes and theme packs

blocks ships one look of its own, the default pair. Everything here is a sample: named colour schemes and theme packs
that show what an app can wear and how a pack is made. blocks reads none of it at run time.

An app owns its look. To use one of these, copy the built files you want (a scheme's JSON, a pack's folder) into the
app's own repo and load them from there; nothing here is a stable API, and a sample may change or go.

See them all on the site's [Examples page](https://blocks-ui.pages.dev/examples.html): wear a scheme on the page, see
each pack's sprites.

CI holds every file here to blocks' rules: `crates/blocks/tests/theme_pack.rs` parses each scheme as `Scheme` and
runs the contrast gate on it, and runs `check_pack` on each pack against these schemes
(`cargo test -p blocks --test theme_pack`).

## Schemes (`schemes/`)

One JSON file per scheme: a `label`, its `color-scheme` (light or dark) and the 19 tokens (`docs/theme.md`).

| Scheme files | What they are |
|---|---|
| `bush-light`, `bush-dark` | the bush pack's pair: sun-bleached ochre, gum-leaf sage and red earth by day; indigo sky by night |
| `farm-light`, `farm` | the farm pack's pair (`farm` is the dark one) |
| `garden-light`, `garden-dark` | the garden pack's pair: a houseplant shop |
| `kitchen-light`, `kitchen` | the kitchen pack's pair (`kitchen` is the dark one) |
| `house-light`, `house-dark` | a neutral grey pair with a cyan accent |
| `paper` | a light paper look |
| `catppuccin-latte`, `catppuccin-mocha` | Catppuccin, light and dark |
| `dracula` | Dracula (dark) |
| `github-light`, `github-dark` | GitHub's light and dark |
| `gruvbox-light`, `gruvbox-dark` | Gruvbox, light and dark |
| `nord` | Nord (dark) |
| `one-dark` | One Dark |
| `rose-pine-dawn`, `rose-pine` | Rosé Pine, light and dark |
| `solarized-light`, `solarized-dark` | Solarized, light and dark |
| `tokyonight-light`, `tokyonight` | Tokyo Night, light and dark |

The editor themes are adaptations: only the colours that miss blocks' contrast gate change, each to the nearest
passing shade of the theme's own colour.

## Packs (`packs/`)

A pack is a folder of four files that `check_pack` reads: `theme.json` (its label, the light and dark scheme it
names, its scene and the words a renderer shows for each state), `sprites.svg` (a sprite per state), `scene.svg` (the
backdrop) and `icon.png` (192 × 192). `SOURCE` says where a pack's files came from; `SHA256SUMS` pins its bytes.

| Pack | What it is |
|---|---|
| `bush` | the Australian bush: kangaroos, emus and koalas in a gum-tree clearing, with a fire danger sign for load |
| `farm` | a horse farm: horses act by role, a paddock per project, weather for load |
| `garden` | a houseplant shop: each item is a plant that grows leaf by leaf, tended by a shopkeeper |
| `kitchen` | a restaurant kitchen: chefs on the line, tickets on the rail, heat for load |

## Making a pack (`design/`)

Each folder holds the source art and scripts one pack was made with, and a README with the design's decisions. Every
pixel comes from one source file (`art.mjs`, or `make_sprites.py` for the farm), so the mockup pages and the built
pack cannot drift apart. They need only node 24 (python 3 for the farm) and, for screenshots, a headless Chrome.

`design/bush/` is the full worked example; the steps for a new pack are the same:

1. Draw the art in `art.mjs`: pixel maps (one character a pixel), the looks, the scene and the icon.
2. Pick a light and a dark scheme (`schemes/<name>-light.json`, `schemes/<name>-dark.json` in the design folder).
3. `node examples/design/bush/pack.mjs` writes the pack into `examples/packs/bush/` (`theme.json`, `sprites.svg`,
   `scene.svg`, the icon) and copies its two schemes into `examples/schemes/`. Run on this tree, it gives the
   committed files byte for byte.
4. `index.html` and `sheet.html` are the mockup and the sprite sheet: serve the repo root (`python3 -m http.server`)
   and open them; `shoot.mjs` takes their screenshots at 390 and 1440.
5. `cargo test -p blocks --test theme_pack` runs blocks' gate and `check_pack` over the result.

`design/garden/` and `design/kitchen/` (`build.mjs`) and `design/farm-v2/` (`make_sprites.py`) are the same idea from
an earlier design stage: they write the older board layout (`assets/themes/<name>/`), and their packs here were built
from that output. Their `check.mjs`, `contrast.mjs` and `shoot.*` scripts are kept as samples; the contrast gate that
counts is blocks' own (step 5).
