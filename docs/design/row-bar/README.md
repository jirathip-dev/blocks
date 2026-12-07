## Summary

Decision: a row can carry one progress bar, the same `Bar` that `steps` uses. It is drawn inside the row as a thin 4 px ink track under the title and subtitle, as wide as the row's text column (it stops before the value and any trailing buttons). The bar draws no label and no number of its own: the row's title names it, and the row's value shows the count (for example "5 / 8"). The tone shows only as the small tick at the end of the fill, as on `steps`.
Screens: the queue app's Projects list (eight epics, merged over total), every value and tone, and the bar beside the row's other parts plus the stress cases. Each is drawn at 1440 and 390.
Open questions: (1) No pack from the theme repo is pinned in Cargo.toml, package.json or Package.swift, so these are drawn on the repo's default theme. (2) The bar goes under the subtitle, not between the title and the subtitle, so the text stays together. Is that right?

## Images

The bar inside a row is what this issue builds, so Blocks cannot draw it yet. In every image a separate one-bar `steps` block under each row stands in for it, marked `⚠ STAND-IN`. The row above each stand-in is drawn exactly as it will look, minus the bar.

| Image | What it shows |
|---|---|
| `projects-1440.png`, `projects-390.png` | the queue app's /desk Projects (slice 8 of an issue in the queue app): eight epic rows. Each has its title, "N of M merged" as the subtitle, and "N / M" as the value, with merged over total as the bar. Tones follow the epic's state: working, ok when done, idle at 0, warn and bad. Eight rows overflow the screen, which is the many-rows stress case |
| `tones-1440.png`, `tones-390.png` | Each value and tone. No tone: an ink fill with no tick. ok at 100 %: a full track. working, warn and bad: an ink fill with a tone-coloured tick at its end (a bad row's subtitle can say why, here "overdue"). idle at 0 %: an empty track with no tick |
| `fit-1440.png`, `fit-390.png` | With a badge (it stays on the title line). Indented one level (the bar starts at the indented title, not the row's edge). No subtitle and no value (the bar sits right under the title and runs the full width). A long title that wraps on a phone (the bar sits under the last line). An empty epic (0 / 0: the track only). A value of 130 (clamped to a full bar) |

## Rules impl follows

- **Wire.** `row.bar: Option<Bar>`, the existing `Bar` type (`label`, `value` 0 to 100, `tone`, `sub`); no new type. A value over 100 draws as 100. Add it to the HTML renderer, the React adapter and SwiftUI together, and add a For apps line to the PR.
- **Place.** Inside the row's text column (`rm` on the web), after the title line and the subtitle. It starts at the title's left edge, so it follows `indent` and a figure. It ends where the value and trailing buttons begin. There is 6 px of space above it, and the row's height grows by that plus the bar.
- **Look.** A 4 px track in `--line` with an ink fill (`--l`), and square ends from `--radius`, the same as `steps`' bar at half its height. The tone draws only a 3 px wide tick at the end of the fill, in the tone colours `steps` uses. No tone and a value of 0 draw no tick. Colours and sizes come from tokens only.
- **Text.** The bar draws no label, number or note. `label` is its accessible name and `sub` its `aria-valuetext`. The app puts the visible count in the row's `value` and any note in `subtitle`.
- **Accessibility.** The bar is a `progressbar` (min 0, max 100, its value), as in `steps`. The row's tap, swipe, menu, rounds and button are unchanged, and the bar itself never takes a tap or focus.
- **Motion.** When the value changes, the fill and tick slide over `--enter`, and do not move with reduced motion, as in `steps`. There is no clip.
- **SwiftUI.** The same parts, under the title VStack: a 4 pt square-ended track, the ink fill and the tone tick.
- **Fixtures.** Long text (a wrapped title), empty (0 / 0) and many rows (eight bars in one list) for the row's stress set.

## Stand-ins

Each one is marked `⚠ STAND-IN` in the images.

- A bar inside a row: blocks#611, this issue. It is drawn as a separate one-bar `steps` block under each row, so it shows a visible label and percentage that the real row bar will not have. No other issue was filed: this issue is the missing piece.

## Renders

The six images and the three `screens/*.json` mockups (with their `.blocks/guard.json`) are kept out of the tree: only this README lands under `docs/design/`. They are at commit `300b4f49d913ce3719ad98e2333b004ba1cba61d` on branch `issue-611`, under `docs/design/row-bar/` (`git show 300b4f49:docs/design/row-bar/projects-1440.png > projects-1440.png`). `blocks check --all --render` over those screens passed: `3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`.
