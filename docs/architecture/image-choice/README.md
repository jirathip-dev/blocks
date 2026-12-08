# image choice: a grid of pictures, one selected, an action on a tap (#471)

## Summary

Decision: the question kind, choice, grows; the image strip stays as it is. An option may carry a picture and the
choice may name the selected option: with pictures it is drawn as a grid of tiles, the selected one marked, and a tap
sends the action a choice sends today, naming the picked option. Where a picture cannot be drawn the label still works.
Slices: four in one PR, about 140 lines: the fields, fixture and static page; the web and React; SwiftUI; the desktop.
Open questions: (1) the desktop draws no pictures until it has an image decoder, a new dependency: labels there for
now? (2) SwiftUI draws only pictures with a full web address: file a way for an app to supply bundled ones?

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: the app builds the picker, takes the tap, moves the selection; a TS app; the test |
| `adr.md` | the question, what exists, the four options, the decision in nine parts, consequences, hot files, the `arch.toml` lines |
| `shapes.md` | the two fields, the JSON, what a tap sends, the markup the three HTML writers share, roles and names, the fixture |
| `boundaries.md` | which module gains what, what every renderer does, the rules and their checks, the statechart |

## The answer in one table

| The issue asks | Answer |
|---|---|
| `images` or `choice` grows | `choice`: it already sends an action per option, with values and a confirm, in all five renderers, and every option has a required label |
| images in a grid | a choice whose options carry a `src` is drawn as tiles, picture over label; no layout field |
| one picked | `selected` on the choice: the `value` of the option marked; the app owns it |
| an action on a tap | today's: `action` with `values.choice` the picked option's `value` |
| in every renderer | HTML, React, the static page and SwiftUI draw the pictures; egui draws the tiles' labels with the selected one marked (question 1) |
| a fixture, shots at 1440 and 390 | a second `choice` sample, `fixtures/blocks/choice-icon.json`; the gates draw every such file at both sizes |

## The slices, in order, in one PR

| | Slice | Builds | Lines |
|---|---|---|---|
| C0 | this PR | this folder | 0 |
| C1 | the crate | `src` on `ChoiceOption`, `selected` on `Choice`, `Choice::tiled`; the `choice-icon` sample; the static page's tiles; `just gen`; the kinds page's demo; one paragraph in `docs/schema/blocks.md` | +60 |
| C2 | the web | the HTML and React views, `css/kind/choice.css`, `web/test/kind/choice.test.ts`, a markup case | +30 |
| C3 | SwiftUI | the tiles in `Kind/Choice.swift`, a render test | +45 |
| C4 | egui | the selected option drawn pressed in `draw/choice.rs` | +6 |

C2, C3 and C4 need only C1. The PR body carries a For apps line: the schema gains two optional fields.

## What the design stage draws

At 1440 and 390, light and dark, on the default look:

- six tiles with one selected; two tiles; the 200 of the stress fixture (the grid wraps, it never scrolls sideways)
- the selected mark: seen without colour alone, at AA contrast in both modes
- a long label under a tile (how many lines before it is cut), a tile whose picture is missing, a tile whose
  action is out
- the tile's size and the picture's corner, from the look's tokens
- a choice of plain buttons with one selected (the same mark on a button)
- the grid inside a section with a header, and with a `question`

## Open questions

1. **The desktop.** egui draws no picture today: `images`, `media`, `hero` and `pages` draw their fallback row there,
   and an image decoder is a new dependency (`docs/desktop.md`). With this decision the desktop still offers every
   option by its label, marks the selected one and sends the action. Accept that for #471 (recommended), or ask for
   the decoder first.
2. **A bundled picture in SwiftUI.** `Picture` draws a `src` that is a full `http` or `https` address, or inline
   `data:image/`; a relative `src` draws nothing, and `Built::check` faults an inline one as a bad link. So an offline
   app like the native app has no clean `src` for a picture in its bundle. This is older than #471 and the same for
   `images` and `media`. File it as its own issue: an app hands SwiftUI a resolver from `src` to a picture
   (recommended), or widen #471 to hold it.

Found on the way, not part of this: a single pick in `chips` is sent as a list by the web and egui, and as a string
by SwiftUI and the static page.

## What was read

blocks `staging` at `3103d24`: `kind/` (macros, parts, `choice`, `images`, `chips`), `built.rs`, `tree.rs`,
`behave.rs`, `wire.rs`, the guard's rules; `choice`, `images` and `chips` in `site/kind/`, `web/src/render/kind/`,
`web/react/src/kinds/`, `BlocksUI/Kind/` and `blocks-desktop/src/draw/`; `Part/Picture.swift`; `site/write.rs`;
the stress table and its test; `web/shot/shot.ts`; `docs/schema/`, `docs/desktop.md`, `arch.toml`,
the build orchestrator's hotspots report; the native app's `docs/architecture/rust-core/blocks.md`, gap B6.
Nothing was measured: the change draws no more than a row of buttons does. The line counts are estimates from the
size of `chips` and `choice` in each renderer.
