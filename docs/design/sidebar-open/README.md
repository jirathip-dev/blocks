## Summary

Decision: a screen can start its sidebar pinned on wide screens with a new optional field, `pinned: true`: labels and group titles show and the page is pushed aside. Once the user taps pin or unpin, that choice is remembered for this sidebar and wins over the screen from then on. On the icon rail each link, group and footer entry shows its label as a tooltip. Phones keep the drawer unchanged. The same applies in HTML and SwiftUI.
Screens: the screen asking for it labelled, the user's pin winning, and the rail tooltip, each at 1440 and 390.
Open questions: (1) The field is named `pinned`, not the issue's example `open`, because `open` already means "group expanded" on a link and "opened over the page by hover" in the sidebar. Is that right? (2) The tooltip is the browser's own (`title` on the link), not a house hover label. Hover already opens the rail with labels after 150 ms, so I think a drawn label would be redundant. (3) No pack from the theme repo is pinned in Cargo.toml, package.json or Package.swift, so these are drawn on the repo's default theme.

## Images

| Image | What it shows |
|---|---|
| `labelled-1440.png` | The screen sends `pinned: true`. With nothing stored, the sidebar starts pinned at 600 px and wider. **Stand-in:** it is drawn as the rail, because the field does not exist yet; once built, this shot draws it pinned, as in `../sidebar/shell-pinned-light-1440.png` |
| `labelled-390.png` | Phone: unchanged. The header's `[≡]` and the drawer. `pinned` is not read under 600 px, and the drawer never starts open |
| `user-pin-1440.png` | The rail as drawn after the user unpinned it on a screen that sends `pinned: true`, and the four cases of who decides (nothing stored: the screen; `1`: pinned; `0`: rail) |
| `user-pin-390.png` | The same rules at phone width. The phone bar is unchanged |
| `tooltip-1440.png` | The rail, and where each tooltip lives: the link, a group parent, the brand and footer links, and the full text of a long label. **Stand-in:** the tooltip itself, because a shot cannot hover |
| `tooltip-390.png` | Phone: no rail, so no tooltip; the drawer shows the labels |

## Rules impl follows

- **Wire.** `Sidebar` gains `pinned: Option<bool>`, which is false when absent, so every sidebar built today is unchanged. Add it to docs/schema.md as an optional field, add a For apps line, and run `just gen`.
- **Store.** The key stays the block's id (web) and `sidebar:<id>` (SwiftUI). `[pin]` writes `1` and `[unpin]` now writes `0` (today it clears the key). It is read before the first paint, as `stored == "1" || (stored == null && pinned)`. An existing `1` keeps working. `0` is the only new value.
- **Web.** `behave` starts as `pinned` from that rule. No other state, timer or CSS changes: `data-side=pinned` and the pushed page already exist. With `pinned` and nothing stored, the HTML (site) renderer also writes `data-side=pinned` and the pushed padding into the first paint, so the page never flashes as a rail.
- **Tooltip (web).** `title` moves from the `.sdl` span onto the `a` or `button` of each link, group parent, brand and footer link. It holds the label (the full text when the row cuts it with "…"). The badge text stays in the accessible name only. No `aria-describedby`: the title equals the name, so it is read once.
- **SwiftUI.** On wide screens the column draws labelled at the open width when pinned and as the rail otherwise, with `[pin]`/`[unpin]` beside the brand, stored under the same key and rule. The rail's `.help(label)` stays. The phone keeps its `[≡]` bar.
- **Fixtures.** The sidebar fixture gets a `pinned: true` case for web and SwiftUI, and a test that a stored `0` beats `pinned: true` and a stored `1` beats its absence. The tree and HTML fixtures check that `title` is on the link.

## Stand-ins

Each one is marked "⚠ STAND-IN" in its image.

- The pinned sidebar in `labelled-1440.png`. The `pinned` field is this issue (#640); until it lands, the check refuses it in a fixture (`Extra { kind: "sidebar", field: "pinned" }`).
- The rail tooltip in `tooltip-1440.png`. A shot cannot hover: blocks#678.

## blocks check

`blocks check --render` over `screens/` (run from this folder): `3 screens checked: 0 new errors, 0 known, 6 ignored, 0 warnings. PASS`. The 6 ignored findings are one existing defect, two per screen: the sidebar's own phone `[≡]` and `[×]` buttons are 28 px, under the 44 px tap target. It is not part of this design, so it is filed as blocks#679, and `.blocks/ignore/*.json` links it.

## Files

`screens/*.json` are the three screens, drawn by Blocks' own renderer (`web/dist`) through `blocks check --shot <fixture>` at 1440 and 390. `.blocks/guard.json` points the check at them. There is no hand-written CSS. Nothing moves beyond the existing sidebar motion, so there is no clip.

## Renders

None kept: no render of this folder was ever committed (`git log --all -- docs/design/sidebar-open` holds only this README), so there is no folder on the `design` branch.
