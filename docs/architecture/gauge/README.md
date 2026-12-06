# gauge: one value from 0 to 100, named marks, side gauges, a face an app may draw (#470)

## Summary

Decision: gauge is a new core kind: a title, one value from 0 to 100, up to five named marks, the number, and up to
three small gauges beside it. Its face is a new finish, the sixteenth: Blocks draws a plain ring, and an app's style
may draw the face instead (a moon) and is told how full it is. The number and the marks stay Blocks' text.
Slices: four in one PR, about 450 lines: the kind, the finish and the static page; the web and React; SwiftUI; docs.
Open questions: (1) I added a "no reading yet" state the issue does not name: keep it (recommended) or cut it?
(2) The desktop app shows a gauge as one plain row with its reading in words: accept (recommended) or file its drawing?

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: the app builds it, the value changes, an app's face in CSS and in SwiftUI, the kind's own files, the tests |
| `adr.md` | the question, what exists, three sets of options, the decision in nine parts, consequences, the open questions, hot files, the `.drover/arch.toml` lines (none) |
| `shapes.md` | the files, the types, the JSON, the fit rules, the words, the shared markup, the public hooks, the finish, Blocks' own ring, the fixtures |
| `boundaries.md` | which module may call which, whose is what, the rules and their enforcers, three statecharts |

## The answer in one table

| The issue asks | Answer |
|---|---|
| a core kind `gauge` | `Gauge` in `kind/core/gauge.rs`; `just gen` writes the schema, the TS and Swift types and the fixtures |
| one value 0 to 100 | `value`; over 100 is refused by `Built::check`; without it the gauge says it has no reading (question 1) |
| named marks | `marks`: each a label and the value it starts at; the client works out which is current |
| the number | the value, drawn by Blocks; on the web the public part `b-gauge__value` |
| optional small side gauges | `sides`: each a label, its own 0 to 100 value, the figure it shows and a quiet line |
| drawn by every renderer | the static page, the live page, React (its own view, not the fallback) and SwiftUI; the desktop draws the fallback row (question 2) |
| its face is a finish of its own | `gauge`, the sixteenth finish: `.as-gauge` on the web, `.finishStyle(.gauge, …)` in SwiftUI; the main face is its `primary` variant |
| an app's style can draw it | the style is told how full the face is: `--fraction` on the web, `part.fraction` in SwiftUI |
| the number and the marks stay Blocks' text | Blocks makes and names both; a style may ink and place the number on its face, and reaches no mark |
| a fixture with marks and two side gauges, shots at 1440 and 390 | `fixtures/blocks/gauge.json`; the gates draw it at both sizes in the web and Swift harnesses |

## What it looks like, under any face

```
┌──────────────────────────────────────────────┐
│ Send-o-meter                                 │   the title: the title label finish
│                                              │
│      ╭───────╮        ◔  HRV                 │   each face: the gauge finish
│      │  82   │           64 ms               │   the number: Blocks' text on the main face
│      ╰───────╯           +6                  │
│                       ◕  Sleep               │   the side gauges: a column beside the face,
│   REST  TRAIN  SEND      7h 40               │   under it when the tile is narrow
│                ‾‾‾‾      92%                 │   the marks: a row under the face, the current one marked
└──────────────────────────────────────────────┘   the tile: the surface finish
```

Blocks' own face is a ring that fills clockwise from the top. With no reading the ring is empty, the number is a
dash and the empty text stands where the marks would.

## The slices, in order, in one PR

| | Slice | Builds | Lines, about |
|---|---|---|---|
| G0 | this PR | this folder | 0 |
| G1 | the crate | `kind/core/gauge.rs` (types, `mark`, `reading`, `unfit`, `fallback`, three samples); `Finish::Gauge`; the static page's markup; the stress row; `just gen`; the kinds page | +200 |
| G2 | the web | `render/kind/gauge.ts`, `react/src/kinds/gauge.ts`, `css/kind/gauge.css`, `css/look/gauge.css`; the kind test and the markup case | +110 |
| G3 | SwiftUI | `Kind/Gauge.swift`, `Finish/GaugeFinish.swift`, `FinishPart.fraction`; the render test | +140 |
| G4 | docs | `docs/schema/blocks.md`, `renderers.md` section 2, `docs/extending.md` step 2: the new finish, `--fraction`, the second door of #392's rule | 0 |

G2 and G3 need only G1. The lines are estimates from `steps` and `heat` in each renderer; tests and generated
files are not counted.

## What the impl settles with its shots

The issue is queued with no design stage, so the impl's shots at 390 and 1440, light and dark, show:

- the fixture, the bare gauge and the no-reading gauge; the long-text and no-sides stress variants
- the face's size and its cap on a wide tile; the ring's width; the number's size
- the current mark seen without colour alone, at AA contrast in both modes
- where the side column goes when the tile is too narrow

Any of these the owner wants changed is a note on the PR's shots, not a change to this ADR.

## What was read

blocks `staging` at `d35d17b`: `kind/` (macros, parts, `stat`, `steps`, `heat`, `plot`, `media`), `built.rs`,
`tree.rs`, `patch.rs`, `theme/finish.rs`, `codegen/hooks.rs` and `codegen/fixtures/worn.rs`; `stat`, `steps` and
`heat` in `site/kind/`, `web/src/render/kind/`, `web/react/src/` and `BlocksUI/Kind/`; all of `BlocksUI/Finish/`;
the stress table and its test; the parity test; `docs/extending.md`, `docs/architecture/style-hooks/`,
`finish-style/`, `image-choice/` and `blocks/renderers.md`; `.drover/arch.toml`; `drover hotspots blocks`.
Sendmeter at `423b9729`: `docs/architecture/rust-core/blocks.md` (gap B5) and `scene.md` part 8; its design branch
at `23b69e7b`: the stand-in for the gauge (`docs/design/crag/kinds.mjs`, `README.md`).
Nothing was measured: a gauge draws less than a row of progress bars does.
