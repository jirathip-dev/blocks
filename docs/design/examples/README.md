## Summary

Decision: one Examples page, built from `examples/`. A grid of 26 scheme cards comes first. Each card is painted in its own scheme's colours and has its name, file, light or dark, a 10-colour strip and [wear it]. Then a section for each of the 4 packs: its 10 state sprites with their words, and links to the pack's files and its design folder. [wear it] repaints the whole page through the existing look switcher, the worn card gets a ring, and [take it off] appears to put back your look.
Screens: the Examples page, light and dark, at 1440 and 390, plus the page while wearing Nord.
Open questions: each scheme file is one side only (light or dark), so a card shows one strip, not "a light and a dark swatch". Is one card per file, with pairs side by side, OK? I recommend yes.

## Images

| Image | What it shows |
|---|---|
| `examples-light-1440.png` | The page in the site's Default look on a light device. Nav gains **examples**. The intro says what `examples/` is. Under **Schemes · 26** come 4 columns of cards, one per file in `examples/schemes/`, sorted by file name, so a pair (`bush-dark`, `bush-light`) sits side by side. Each card wears its own scheme: `--bg` ground, `--fg` title, `--l` file name and button, a strip of `--bg --card --edge --fg --mute --l --g --a --r --c`. **Packs · 4** follows: per pack, its label, the scheme pair it names, the state words from its `theme.json`, its 10 state sprites in a row, and two link rows: **pack files** → `examples/packs/<pack>`, **design script** → `examples/design/<folder>` (farm's is `farm-v2`) |
| `examples-dark-1440.png` | The same on a dark device. The page goes dark. The cards keep their own colours, because a card is a sample, not the page |
| `examples-light-390.png`, `examples-dark-390.png` | On a phone: 2 columns of cards (a long file name wraps), and sprites 5 to a row |
| `examples-worn-1440.png`, `examples-worn-390.png` | After [wear it] on Nord. The whole page wears Nord, whatever the device's light or dark setting. No nav look button is marked, the Nord card has a `--fg` ring, and [take it off] shows under the intro. This was taken in the real build, with the real `wearer` (`b:look` set to `nord`) |

## Rules impl follows

- **Built, never listed by hand:** `examples.rs` reads `examples/schemes/*.json` as `theme::Scheme` and `examples/packs/*/` (`theme.json`, `sprites.svg`) at site build. The page's card and section count comes from the folder. The test builds the site and checks every file there has a `sc-<name>` card and every pack a `pk-<pack>` section.
- **Sprites:** the build cuts each state `<symbol>` (not `scene-*` or `sign-*`) out of `sprites.svg` into `media/examples/<pack>/<state>.svg`, keeping the sheet's `<style>`. An `<img>` can't show a symbol from a sheet. The alt is "<pack>: <state>, <word>". The pack's own files are linked, never copied by hand.
- **Design folder:** the `examples/design/` folder named for the pack, or starting with `<pack>-` (`farm-v2`). There is no link when there is none.
- **Wear it:** the button's tap is `sheet: look:<file>`, the existing look switch. Only on this page, the page's `Live.looks` gains each scheme as a `Look` with that scheme on both sides and the default look's style. So the shipped `wearer` applies it with no new kind and no new wire field.
- **Take it off:** shown only while a sample scheme is worn (site CSS on `html[data-look=<file>]`). It puts back the look worn before [wear it], which needs one small change in `web/src/shell/adopt.ts`: remember the look before a sample is worn. The mockup's `look:back` falls back to the page's own look. A sample scheme is not kept when you leave the page, and the 4 nav looks are unchanged.
- **Look:** site CSS only, in the existing `site.css` pattern (the Styles page's panels): each card's tokens are scoped to `[data-id=sc-<file>]`, the swatch is the existing `sw-` chips rule, and there is a grid of 4 (2 under 700 px). The whole file is in `proposal/examples.css`.
- **Not done:** no scene or icon (the issue asks for sprites), no "wear the pack's pair" button, no publish.

## Files

`proposal/examples.rs` is the page as a site module, preview-only. `render.sh` builds the real site from `origin/staging` with it patched in (`mod examples`, a nav link, the extra live looks, its CSS), then shoots the page with Playwright's headless Chromium. `screen/examples.json` is the built `Screen` that `blocks check` ran on.

## blocks check

`blocks check --all` on `screen/examples.json` (default theme): **2 errors, 2 warnings, none from this page.**
- `lint/buttons-many` and `lint/nesting` on `site-top/section#looks`: the site's shared nav look switcher (`ui::nav`), on every page today.
- `lint/level-blocks` (warn): 35 blocks at the screen's level, the 26 cards among them. Cards are top-level sections on purpose: putting them in a Schemes section is `lint/nesting`.
- `guard/handlers-unlisted` (warn): the check's scratch config lists no handlers.

An earlier draft had the cards in a section (31 `lint/nesting`) and a header over 60 characters (`lint/title-long`, the bush labels). Both are fixed: the cards are lifted to the screen's level, and the header is the label cut at its first " (".

Stand-ins: none. One finding: `Images` draws no `caption` (web and static), so each state's word goes in a text line above the sprites.

## Renders

`652-examples/` at 40bfefe
