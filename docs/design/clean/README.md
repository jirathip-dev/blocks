## Summary

Decision: a 5th look, Clean, round 2 to match the Linear refs, keeping all of round 1 (white page, near-black grey in dark, one indigo accent, no 1 px frames, one corner scale, thin line sparklines, the big phone title and the floating tab bar). New: Inter, shipped inside blocks as one variable font file with its open licence; titles semibold with slightly tight tracking; list rows one line about 36 px on desktop (status circle, muted grey issue ID, medium title, small muted meta kept beside it), two lines only on a phone; status is a small coloured circle and its text stays grey; 28 px sidebar rows in 13 px with small muted group headers; thin 16 px line icons instead of text glyphs; a selected chip, tab or look is a soft grey pill; tab bar counts sit beside their icons, never over them.
Screens: home, the gallery (all kinds) and a sample app shell (a list screen and a stat-tile screen), each light and dark at 1440 and 390.
Open questions: (1) OK to add the proposed style settings listed below (Inter as a font choice, flat page, soft-fill selection, no frames, nested corners, readable sizes; each one off by default, so the other four looks stay as they are)? (2) Inter adds 344 KB to blocks, loaded only by apps wearing Clean: keep the whole file, or cut it to Latin letters only to make it much smaller? (3) No pinned swag pack exists here, so everything is drawn on this repo's renderer at HEAD.

## Images

| Image | What it shows |
|---|---|
| `app-list-{light,dark}-1440.png` | The sample app on blocks' own `mount`, wearing `clean` through the look mechanism with no page CSS, all in Inter. Sidebar: 28 px rows in 13 px medium, thin 16 px line icons, "Repos" as a small muted header, the selected row ("Queue") a soft grey fill with no bar, counts as muted numbers (shed's red only as a small dot). Chips: plain muted text, the selected one a soft grey pill. Rows are one line, about 36 px: a status circle (green half: working, amber dot: needs you, red: failed, indigo: merged, grey three quarters: done, grey dashed: queued or waiting), the issue ID in muted grey, the title in 14 px medium, then the status words and the time in small muted grey right beside it. No status text is coloured |
| `app-list-{light,dark}-390.png` | The same screen on a phone: one big 28 px semibold title with its action, rows on two lines (status circle, ID and 16 px title; then 13 px status words) with the time at the right. The floating pill tab bar holds the sidebar's 4 top links as line icons; the current one is a soft grey pill and the counts (12, 3) sit beside their icons (stand-in, dashed red outline). Measured: smallest text 13 px, smallest tap target 44 px |
| `app-tiles-{light,dark}-1440.png` | Four stat tiles as 12 px-corner cards on a soft fill, 22 px semibold tabular figures with the unit ("/ 8") beside the figure, thin 1.5 px line sparklines with no fill. A warning or failure shows as a small amber or red dot before the label; the figure stays in the text colour. Below, "Hosts" as a small muted header over one-line rows with status circles |
| `app-tiles-{light,dark}-390.png` | The tiles 2 × 2 on a phone under the big title, then the hosts on two lines, then the tab bar with "Overview" current. Measured: smallest text 13 px, smallest tap target 44 px |
| `home-{light,dark}-{1440,390}.png` | The site home in Clean and Inter: no hero art, no dot grid, the nav, stats and cards on the soft fill with no frames. "Clean" is the 5th look in the switcher, shown selected as a soft grey pill |
| `gallery-{light,dark}-{1440,390}.png` | Every core kind in Clean, so impl can see each kind wear the tokens and axes. The bar charts' bars and the box plots' boxes come out empty in these headless renders; the previous round's renders show the same, so it is the render path, not the look |

## Values (`proposal/looks.json`, key `clean`)

| Token | Light | Dark |
|---|---|---|
| `--bg` page | `#ffffff` | `#161618` |
| `--card` sidebar, cards, tiles | `#f7f7f8` | `#1f1f23` |
| `--edge` / `--line` | `#e4e4e7` / `#ededf0` | `#2c2c31` / `#242428` |
| `--fg` / `--mute` | `#18181b` / `#5d5d68` | `#ededf0` / `#a1a1ab` |
| `--l`, `--link` accent | `#4b55c9` | `#8f97ff` |
| `--g` / `--a` / `--r` status | `#1e7a43` / `#a15c00` / `#c8312b` | `#4cc38a` / `#e8a83a` / `#ff6b63` |
| `--p`, `--c` | neutral greys, so the accent is the page's only hue | |

Style: `type: default` in `proposal/looks.json` today (the crate has no `inter` value yet; the stand-in sets Inter), `type: inter` once impl adds it, `space: 0.75`, `radius: 1` (12 px, the card corner; rows and buttons take two thirds of it, 8 px), `motion: 1`, `figures: tabular`, `surface: solid`, `fills: tint`, `buttons: filled`, `marks: symbols`, `sections: quiet`, and labels kept as written (`case: as-is` on button, screen, title and chip).

The site build runs the real `theme::gate` on both schemes and stops on a miss. It passed, so the contrast and ΔE rules hold.

## Proposed axes (`proposal/axes.css`)

- `type: inter`. Inter, self-hosted: `proposal/fonts/InterVariable.woff2` (Inter 4.1, the official release, weights 100–900 in one file) and its licence `proposal/fonts/OFL.txt` (SIL Open Font License 1.1), loaded by `@font-face`, with the system sans after it. Titles 600 with −0.011 em tracking (−0.022 em on the 28 px phone title); list rows 500. Impl ships the file in the web bundle and the Swift package and adds the value to `TypeDesign`.

These are new Style axis values. Each one's default is today's look, so Default, Paper, Console and Playful don't change. Impl adds them to the crate's `AXES` (web) and the Swift look, and Clean's style turns them on. `proposal/axes.css` is the exact CSS they emit on the web.

- `page: dots | flat`. Flat hides the dot grid.
- `current: bar | fill`. Fill draws the selected sidebar row as a soft fill instead of the 3 px accent bar, and drops the sidebar's edge and group lines.
- `frames: line | fill`. Fill drops the 1 px border on every surface (cards, stat tiles, panels, the confirm sheet); surfaces stand apart by `--card` alone. A list's rows lose their own surface and are split by one faint `--line` divider inset by the row padding. Section and sidebar group headers become small muted text. Inputs and selects keep their border, since a field needs a visible edge.
- `corners: one | nested`. Nested keeps `--radius` (12 px) for cards and tiles, uses two thirds of it (8 px) for rows, buttons, inputs and the selected sidebar row, and a full pill for chips, tabs and badges.
- Rows (part of `frames: fill` and `sizes: readable`): one line on wide screens with the subtitle and value beside the title, two lines at 599 px or less. A row's `figure` state draws as a 13 px status circle; subtitles and values are always muted grey.
- Sidebar (part of `current: fill`): 28 px rows, 13 px medium labels, 16 px icons, 12 px muted group headers, counts as muted numbers, a bad count as a red dot beside its number.
- Selected chips, segments and the site's look switcher are a soft grey pill (`--edge`) with text in `--fg`; unselected ones are muted text with no fill.
- `sizes: fit | readable`. Readable on wide screens is 14 px text, 12 px secondary, 36 px rows and 30 px controls, with 22 px stat figures and 1.5 px line sparklines with no fill. At 599 px or less it is 16 px text, 13 px secondary, 52 px rows and 44 px controls (every button, link-button, select, input and summary), a 28 px screen title, and stat tiles 2 × 2.

## Stand-ins

- **The five proposed axis values above.** Blocks can't draw them yet, so `proposal/axes.css` stands in for them. Every image carries a red dashed "stand-in: proposed axes, Inter; tab bar #688; row key #689; icons #690" tag in its bottom-right corner. They are this issue's own implementation (its acceptance criteria 2–4), so they're tracked here in #686, not filed apart.
- **The row's issue ID**, filed as [#689 row: a muted key (an issue ID) before the title](https://github.com/jirathip-dev/blocks/issues/689). A row has no key field, so `app.js` puts the ID in the title and its `keyed` step wraps it in a muted span after blocks draws the row.
- **Line icons that take the text colour**, filed as [#690 icons: a built-in set of thin line icons that take the text colour](https://github.com/jirathip-dev/blocks/issues/690). The six icons in `icons/` are drawn through the sidebar's existing `image` field, so they are real blocks output, but an image keeps its fixed grey and can't darken on the selected row or current tab.
- **The phone bottom tab bar**, filed as [#688 sidebar: bottom tab bar on phone](https://github.com/jirathip-dev/blocks/issues/688). On a phone the sidebar's first group is drawn as a floating pill bar (icons only, names kept for screen readers, the current one a soft grey pill, counts beside the icon) by `proposal/axes.css`. It hides the sidebar's "≡ title" bar and the nav layout's "menu" tab. In the images the bar has a dashed red outline. The real bar is #688's to build.

## Phone check (measured by `probe.js` at 390 wide)

- App shell (list, tiles): smallest text 13 px, smallest tap target 44 px. **Pass.**
- Home and gallery still show real gaps. The gate the issue asks for should catch them, and impl fixes them:
  - The diff kind hard-codes `12px` (`.dff`, `.dfk`, `.dfl`, `.dfm`). That's a raw size in a renderer, and it should use `--fs-meta`.
  - Checkbox inputs are 16–20 px. Their label row should carry the 44 px.
  - The modal kind's `.mdk` is 26 px.
  - On the site only, the gallery's go-rows are 41 px (`site.css` sets `min-height:0`) and some inline links are 16–20 px. Inline links inside text are exempt from the target-size rule.

## blocks check

`blocks check --all` (the repo's own CLI at HEAD, with the repo's `handlers`) ran on `screens/list.json` and `screens/tiles.json`, the two app screens exported from `app.js`. Round 2 adds a status `figure` to each row and `image` icons to the sidebar. Result: `2 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`.

## Files

- `proposal/looks.json` replaces `site/looks.json` (the four existing looks unchanged, plus `clean`).
- `proposal/site.css` replaces `site/site.css`. It adds the site-only showcase rules at the end, all scoped to `html[data-look=clean]`: no hero art, the nav and cards on the soft fill with no frames, and phone tap sizes for the site's own buttons and nav. Impl also adds `("clean", "Clean")` to `site/src/looks.rs` `NAMES`. `render.sh` does that in its temp copy.
- `proposal/axes.css` holds the stand-in for the proposed axis values, Inter, the #688 tab bar and the #689 row key styling.
- `proposal/fonts/` holds Inter's variable font file and its OFL licence; `icons/` holds the six 16 px line icons.
- `app.html` and `app.js` are the sample app shell, drawn by blocks' own `mount` with the app's own source and `look: "clean"`. They're preview-only, with no product wiring.
- `render.sh` copies HEAD (with fresh file times, so a shared build folder can't reuse another branch's build) to a temp folder, swaps in the proposal, builds the real site (which runs the gate), and renders every PNG with Playwright's headless Chromium (reduced motion, light or dark by the device setting). Page heights and the phone measurements come from `probe.js`.
- `blocks.css`, `blocks.js`, `site.css`, `looks.js` and `media/` come from that build, so the pages open on their own.

## Renders

The approved round 2 renders, mockups and `render.sh` live in this issue's history at commit `96b6734d2bff2c03a89483d521b41c2bd6cd9d3b`, folder `docs/design/clean/` (`git show 96b6734:docs/design/clean/<file>`). Only this README lands.
