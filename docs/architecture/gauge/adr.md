# ADR: gauge, a core kind whose face is a finish (#470)

## Summary

Decision: gauge is a new core kind: a title, one value from 0 to 100, up to five named marks, the number, and up to
three small gauges beside it. Its face is a new finish, the sixteenth: Blocks draws a plain ring, and an app's style
may draw the face instead (a moon) and is told how full it is. The number and the marks stay Blocks' text.
Slices: four in one PR, about 450 lines: the kind, the finish and the static page; the web and React; SwiftUI; docs.
Open questions: (1) I added a "no reading yet" state the issue does not name: keep it (recommended) or cut it?
(2) The desktop app shows a gauge as one plain row with its reading in words: accept (recommended) or file its drawing?

Status: proposed. `README.md` has the tables; this page has the reasons.

## Question

How does Blocks draw one value on a scale, with named marks and small gauges beside it, in every renderer, so that
an app with its own look can draw the face itself, on the web and in SwiftUI, while the number and the marks stay
text that Blocks draws, names and lays out?

## Where it stands (staging `d35d17b`)

- **No kind draws a value on a scale.** `stat` is a figure and a sparkline. `steps` has progress bars
  (`Bar`: a label, a value from 0 to 100, a tone), which say how far a task has got and are drawn as `progressbar`s.
- **A new kind is a worn path.** One file per renderer in folders that are collected; `just gen` writes the lists,
  the schema, the types and the fixtures. `heat` (#352) and `boxplot` (#353) went this way.
- **Finishes are in place on both sides.** 15 names in `theme::Finish`. The web tags a part `as-<finish>` and an
  app's CSS may style it (#392). SwiftUI draws a part through `finished(…)`, and an app's `.finishStyle` replaces
  the paint (#469, merged). One call both reports the part and looks the style up.
- **A part's facts are fixed.** A style is handed the content, the variant (`primary`), a tint, a radius, the press,
  and a label's text, size and weight. Nothing says "how full".
- **#392 set a rule:** a finish is added only together with a style value that restyles it, none on speculation.
- **React draws its own view for some kinds** and the fallback row for the rest (`chart`, `heat`, `plot`). The AC
  asks for a real React view here.
- **The desktop (egui) draws its fallback row** for every kind it has no file for: today the heat map, the plot
  and the box plot.
- **The native app's design** (its #1060, gap B5) draws a moon whose lit part is the score, the number on the moon's lit
  or dark side, three marks in a row under it and two small moons with a figure each. Its SwiftUI moon is a shader.
  Its first screen has no reading until Apple Health is allowed.

## Options

### What holds the value

| | Option | For | Against |
|---|---|---|---|
| A | A new kind, `gauge` | what the issue asks; its own role (`meter`), its own fixtures | one more kind in each renderer |
| B | `stat` grows a gauge form | no new kind | a stat is a list of tiles with figures of any type; marks, side gauges and a face fit none of its fields |
| C | `steps`' bars grow marks | the 0 to 100 value exists | a bar is task progress, announced as such; a row of bars has no main face and no number on it |
| D | The native app keeps an app kind | no work here | the next app draws its own again; no web, React or fallback drawing comes with it |

### How an app draws the face

| | Option | For | Against |
|---|---|---|---|
| 1 | A new finish, `gauge`, worn by each face, handed how full it is | the mechanism both renderers already have; one CSS class, one `.finishStyle` | a sixteenth public name; amends #392's rule; one new fact on the part |
| 2 | The face wears an existing finish (`tint` or `mark`) | no new name | an app's tint style is for chips and pills: it cannot tell a face from a chip, and a chip has no fraction |
| 3 | `.blockStyle(.gauge, …)` | exists | it wraps the whole block and cannot reach the face; replacing a core kind's view is refused by rule |
| 4 | A style value, `gauges: ring` or `moon`, in style.json | the look stays data | Blocks would carry one app's shader; a moon is a drawing, not a value |
| 5 | The server sends a picture of the face | any face | a picture per value, no motion, nothing for dark mode or size |

### What a mark is

| | Option | For | Against |
|---|---|---|---|
| a | A named point: a label and where it starts (`at`) | covers bands (REST, TRAIN, SEND) and a single goal line; the client works out the current one | none found |
| b | A band with both ends | explicit | two numbers to keep consistent; gaps and overlaps to refuse |
| c | The server names the current mark | no rule on the client | a value and a mark that can disagree; two fields to change per update |

## Decision

A, 1 and a. Nine parts.

1. **`gauge` is a core kind** with a required `title`, an optional `value` from 0 to 100, `marks`, `sides` and an
   `empty` text. The number shown is the value. `shapes.md` has the types.

2. **A mark is a label and the value it starts at.** The current mark is the highest one the value has reached;
   every client works it out. Marks rise, there are at most five, and a value under the first mark has none current.

3. **A side gauge is a label, its own 0 to 100 value, and the figure it shows** (`text`, such as "64 ms"), with an
   optional quiet line under it. At most three.

4. **No reading is a state, not a zero.** Without a `value` the face is empty, the number is a dash and the `empty`
   text stands where the marks would. A side gauge without a value has an empty face beside its figure. This is
   open question 1.

5. **The face is the finish `gauge`.** It joins `surface`, `tint`, `button` and `mark` in `theme::Finish`; the web
   class is `as-gauge` and the Swift case `Finish.gauge`, both generated. The main face is its `primary` variant,
   the one variant finishes already have; a small face has none. No new variant name.

6. **A face is told how full it is.** Web: the custom property `--fraction`, 0 to 1, readable on the face and on
   the number. SwiftUI: `FinishPart.fraction`. Absent with no reading. This is the one new fact a style is handed,
   and the first public custom property that is not a token.

7. **The number is Blocks' text on the app's face.** Blocks makes the text, sizes it and names it. Its ink and its
   place on the face belong to the finish, as a button's label ink does: on the web the number is the public part
   `b-gauge__value`, in SwiftUI it is the `content` of the main face's part. So the native app can move the number to
   the moon's lit side; it cannot change what it says. The marks and the side figures are outside the face and no
   style reaches them.

8. **Blocks' own face is a ring, painted in one place per renderer.** Web: one rule on `.as-gauge` in
   `css/look/gauge.css`, so an app's rule replaces it by the cascade. SwiftUI: the plain path in
   `Finish/GaugeFinish.swift`. No mark is drawn on the face: the marks are a row beside it and hold under any face.

9. **#392's rule gains a second door.** A finish is added with a style value that restyles it, or with a part an
   app's style is asked to draw in a filed issue. Still none on speculation. `gauge` comes by the second door: no
   style value restyles it, so no axis names it and the look check gains no fact.

Accessibility: the block is a group named by its title; the main dial and each side dial are meters with their
value and their reading in words ("82, SEND"; "64 ms, +6"); the current mark carries `aria-current`.

## Consequences

- The native app's Today can be built: its Rust is `usage.md` section 1, its moon is sections 5 and 6.
- An app that registers nothing gets the ring, in the look's colours, on every renderer.
- **The desktop draws the fallback row**: the title over "82, SEND · HRV 64 ms, +6 · Sleep 7h 40, 92%". The same
  row is what a client built before this draws. Open question 2.
- **Public names grow**: the kind and its two generated parts, `as-gauge`, `--fraction`, `Finish.gauge`,
  `FinishPart.fraction`. An app that switches over every `Finish` case in Swift must add one.
- **`Blocks.Gauge` shares its name with SwiftUI's `Gauge`**, as `Text`, `Button`, `List` and `Scene` do: a file
  that imports both writes `SwiftUI.Gauge` or `Blocks.Gauge`.
- **The field is `marks`, the owner's word.** It is not the `mark` finish (a symbol a look may write as a word),
  and `media` has its own `Mark` type, so this one is `GaugeMark`.
- **Other kinds do not wear `gauge`.** A step's progress bar and #611's row bar stay bars: if a look should draw
  them too, that is their own issue, and the fraction is already on the part for it.
- **Left out, each addable later as an optional field**: a tone, a tap, a unit, a subtitle, a colour per mark.
- The web's fill moves because `--fraction` is registered as a number; an app's face that reads it moves with it.
- The PR body carries a For apps line: a new kind, the new public names above, and no change for an app that does
  not use them.

## Open questions

1. **Keep the no-reading state?** The issue says "one value 0 to 100". I made the value optional because
   the native app's first screen has no reading until Apple Health is allowed, a night without the watch has no sleep
   figure, and a zero would say "worst" where the truth is "unknown". It costs one optional field (`empty`), one
   fixture and one branch in each renderer. Recommended: keep. If cut: `value` is required on the gauge and on a
   side, `empty` goes, and an app with no reading shows another block.
2. **The desktop.** The AC names HTML, React and SwiftUI. egui draws the fallback row, as it does for the heat map,
   the plot and the box plot. Recommended: accept, and file "egui: draw gauge" when a desktop app shows one.

## Hot files

None is touched: the hotspots report (2026-12-05) lists nine files and the gauge edits none of them. Every new
file is one of a per-kind or per-finish folder (`kind/core`, `site/kind`, `web/src/render/kind`, `web/react/src/kinds`,
`web/src/css`, `BlocksUI/Kind`, `BlocksUI/Finish`), and the lists a kind and a finish join are generated by `just gen`.

## The `arch.toml` lines

None. No file is converted and no new folder, ban or size rule is needed.
