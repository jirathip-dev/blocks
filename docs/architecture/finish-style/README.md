# finish style: an app's own SwiftUI drawing for a named finish (#469)

## Summary

Decision: an app hands BlocksUI one style per finish, and that style paints every part that wears the finish, in
place of Blocks' own paint. The kind still lays the part out; Blocks still reports it, animates it and names it.
Wearing a finish and drawing through its style become one call, so no part can do one without the other. With no
style registered, Blocks runs today's drawing code.
Slices: four, in one PR: the seam; the five finish files drawn through it; the press handed to the styles; tests and docs.
Open questions: one: the part carries no "on" flag, since a part wears a finish only while it is on. Recommended: leave it out.

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: an app's registration, three styles, a kind, a finish file, a test, the docs page |
| `adr.md` | the question, where it stands, the options, the decision in seven parts, consequences, the open question, the `.drover/arch.toml` lines |
| `shapes.md` | `FinishStyle`, `FinishPart`, what each finish fills in, the files |
| `boundaries.md` | which module may call which and what enforces it; two statecharts (a part's drawing, one press) |

## The answer in one table

| The issue asks | Answer |
|---|---|
| one style per finish | `.finishStyle(.surface, MySurface())` on any view above the blocks; the nearest one wins, as `.blockStyle` does |
| every kind's part of that finish draws through it | yes, by construction: the one function that reports a part as wearing a finish is the one that looks the style up |
| every finish, the label roles included | all 15: `surface`, `tint`, `button`, `mark` and the eleven labels; a label's style gets its text, size and weight, so a look can set its own face |
| Blocks knows no shader | the style is the app's view code; Blocks hands it the part's content and what it knows of the part |
| with no style, every snapshot is unchanged | the plain path is today's code, and the buttons keep the plain button style; the existing snapshot gates run with no style |
| the shape Sendmeter sketched | kept, with three changes: `isOn` is left out (the open question), `tint` is added (a button's or a card's own colour), and a label's `text`, `size` and `weight` are added |

## The slices, in order, one PR

| | Slice | Builds | Lines in `swift/Sources`, about |
|---|---|---|---|
| F1 | the seam | `Finish/FinishStyle.swift`: the protocol, the part, `.finishStyle`, the registry and the one dispatch function; `Finish.Variant` generated from the crate's `theme::Variant` | +75 |
| F2 | the finishes | `SurfaceFinish`, `TintFinish`, `ButtonFinish`, `MarkFinish` and `LabelFinish` each hand their part to the seam with today's paint as the plain path; `LookText` takes its size and weight (8 calls); a card's stripe folds into its surface (1 call) | +35 |
| F3 | the press | `Finish/Pressed.swift`: a button style that hands the held state to the styles; `ActButton` and the two bare buttons that hold a `CardButton` use it once a ground style is registered | +45 |
| F4 | tests and docs | `Snapshot.finishStyle` and `.held`; `FinishStyleTests`; `docs/extending.md`'s new step; one row of `renderers.md` section 2 | +10 |

F1 and F2 are the AC. F3 can be cut at approval without touching them: `isPressed` then leaves the part.

## What a style reaches today

A style reaches the parts SwiftUI wears, which `fixtures/look/worn.json` and the `swift` lines of
`ci/tokens/finishes.txt` list. That file has 23 `swift lacks` lines: parts the web tags and SwiftUI does not draw
through a finish yet, so no style reaches them. The ones an app will notice:

- `button` reaches `CardButton` only (10 calls). A chip, a row's button and the buttons of a form, a modal, a
  sheet, pages and a sidebar are not `button` parts in SwiftUI. A row's button is a `tint` part.
- `title-label` and `screen-label` have no part in SwiftUI; `steps` wears no `mark` or `tint`.

Each line closes in its own gap issue (#392's S5). When one closes, the registered style reaches the new part with
no change here: that is what "one call" buys.
