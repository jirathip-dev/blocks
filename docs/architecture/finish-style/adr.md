# ADR: an app's own SwiftUI style for a named finish (#469)

## Summary

Decision: an app hands BlocksUI one style per finish, and that style paints every part that wears the finish, in
place of Blocks' own paint. The kind still lays the part out; Blocks still reports it, animates it and names it.
Wearing a finish and drawing through its style become one call, so no part can do one without the other. With no
style registered, Blocks runs today's drawing code.
Slices: four, in one PR: the seam; the five finish files drawn through it; the press handed to the styles; tests and docs.
Open questions: one: the part carries no "on" flag, since a part wears a finish only while it is on. Recommended: leave it out.

Status: proposed. It is the "later" row of `docs/architecture/style-hooks/README.md`, asked for by the native app (#469).

## Question

On the web an app's CSS may style `.as-<finish>`. In SwiftUI a finish is drawn by Blocks' own helper in
`BlocksUI/Finish/`, and an app cannot change how. How does an app with its own drawing (a shader on every tile and
button, its own label face) hand that drawing to BlocksUI, for every finish, without Blocks knowing what a shader
is and without a pixel moving for an app that registers nothing?

## Where it stands

- **The finishes are in place (#400).** Five files in `Finish/` are the only code that reads a style value: `.surface`
  (19 calls), `.tinted` and `.chip`, `CardButton` (10), `Mark`, `LookText` (8). Each paints its part and ends in
  `.wears(finish)`, which reports the part to the harness.
- **Wearing and painting are two calls today.** A helper paints, then says what it wore. Nothing ties them: a part
  could report `surface` and paint its own tile.
- **An app has one SwiftUI hook, `.blockStyle`.** It wraps a whole block and cannot reach a part inside it.
- **A label's size is not the label's.** A kind writes `LookText(.header, text).ui(12, .semibold, look)`: the font is
  set outside, so nothing handed to a style could say what size the text is.
- **A button's held state is the system's.** Every BlocksUI button uses the plain button style, which dims the label
  itself and tells the label nothing.
- **SwiftUI wears fewer parts than the web.** `ci/tokens/finishes.txt` has 23 `swift lacks` lines; #392's S5 closes them.

## Options

| | Option | For | Against |
|---|---|---|---|
| A | One protocol, one part value, one modifier that registers a style per finish in the environment: the issue's sketch | three public names for 15 finishes; reads like `.blockStyle`; `renderers.md` section 2 and the native app's ADR already sketch it; a field can be added without breaking an app | some facts apply to some finishes only (a label has no radius) |
| B | A protocol per class of finish, as SwiftUI has `ButtonStyle` and `LabelStyle`: surface, tint, button, mark, label | each part type holds only what applies | five protocols, five part types and five modifiers; an app's look is written five ways |
| C | The style is a `ViewModifier`, as `BlockStyle` is, and reads the part's facts from the environment | the content stays typed, no `AnyView` | the facts hide in an environment entry; the style's signature says nothing of what it is handed |
| D | The drawing lives in `Look`, beside the palette and the style values | a look is one value | `Look` is data: a pinned theme's JSON decodes to it. Closures in it end that, and the web has no equal |
| E | The style decorates Blocks' paint instead of replacing it | no plain path to keep apart | the app cannot take the tile, the glass or the fill away from under its shader, which is what it asked for |

## Decision

A. Seven parts.

1. **One style per finish, registered in the environment.** `.finishStyle(.surface, MySurface())` on any view above
   the blocks; the nearest wins. All 15 finishes take one: `surface`, `tint`, `button`, `mark` and the eleven labels.
   Blocks registers none and knows nothing of what a style draws.

2. **The style replaces the paint and nothing else.**

   | Whose | What |
   |---|---|
   | the kind's | what is in the part and how it is laid out: padding, frame, line limit |
   | the finish's: Blocks' paint, or the app's style | ink, ground, edge, shadow, the face of a label |
   | Blocks', around either | the worn report, the build-up, the accessibility name, the act |

   So the content arrives laid out and unpainted, and an app's style cannot move a part or drop its name. A card's
   stripe is paint: it folds into the surface and its colour reaches the style as the part's tint.

3. **Wearing a finish and drawing through its style are one call.** `finished(facts) { today's paint }` looks the
   style up, draws it or the closure, and reports the finish. `wears` becomes private to it. "Every kind's part of
   that finish draws through it" is then the same fact the parity check already measures (`worn.json`,
   `ci/tokens/finishes.txt`), and a gap that S5 closes is reached by the app's style the day it closes.

4. **The part is one value with the facts a style needs.** The content, the finish, the variant (`primary`, generated
   from the crate's list), the part's own colour, the corner the look gives it, whether it is held, and for a label
   or a mark its text, size and weight. An app only reads it. Inside, two constructors build it: a ground or a
   lettered part, so a wrong mix cannot be built. `shapes.md` has the table of what each finish fills in.

5. **A label owns its size and weight.** `LookText(.header, text, 12, .semibold)` replaces `LookText(…).ui(…)` at its
   8 calls (one is `CardButton`'s own). Blocks sets that font around the style's result as the default, so a style that only tracks the letters
   keeps Blocks' type and one that sets a face wins.

6. **The press is handed to the styles, and only once an app paints a ground.** While no style for `surface`, `tint` or
   `button` is registered, every button keeps the plain button style: today, exactly. Once one is, the buttons that
   hold finish parts use Blocks' own button style: it passes the held state down, and it dims the label itself
   when held or disabled unless a ground under the label was drawn by an app's style. `boundaries.md` section 3 has
   the table. This is slice F3 and can be cut alone.

7. **With no style registered, today's code runs.** Each finish file's plain path is its body as it is now. The plain
   path builds no type-erased view, so a 200-row list pays one environment read and one empty-dictionary lookup a part.

## Consequences

- The native app's finishes slice can start: its surface, button and label styles are the three sketches in `usage.md`.
- A style reaches what SwiftUI wears today, not what the web tags: `button` is `CardButton` only, and chips, `title-label`
  and `screen-label` are not reached until their gap lines close (`README.md`, last section). No work here when they do.
- Two finishes can nest on the plain path only: a chip with no `tint` style is drawn by the app's `surface` style, as a pill.
- A styled part costs one type-erased view. That cost is the app's choice; the perf gate keeps measuring the plain path.
- A style that needs the environment (`isEnabled`, the `look`) reads it in a view it returns: the style itself is not a view.
- An app's style can hide content by not drawing `part.content`. That is the hole `BlockStyle` has, and the same gate
  covers it: the app's headless run with its styles.
- Registering or removing a style while the app runs builds the parts again and resets local state under them.
- 8 calls outside `Finish/` change shape (7 `LookText`, 1 stripe) and `View.stripe` is deleted. No kind gains a branch.
- The PR body carries a `For apps` line: the new public names, and that nothing changes for an app that registers none.
- The desktop renderer is not in this: it has no finish files yet (#392, consequences).

## Open question

1. **Should the part say whether it is on?** The native app's sketch has `isOn`. Recommended: no. #392's rule is that a
   part wears `tint` only while it is on (a picked chip, a done mark); off, it is a plain part the kind draws. So
   every part a style is handed is on, and the flag would always be true. Drawing the off state through the style
   too is a wider change: the part would wear `tint` while off, on the web as well, and the parity file would change.
   If the native app needs it, that is its own issue, and the field can be added then without breaking a style written now.

## Hot files

None is made, and none is converted. The public names go in the collected `swift/Sources/BlocksUI/Finish/` folder,
not in `AppBlocks.swift` (shared, 95 of its 100 lines). `docs/extending.md` is in the collected `docs/` folder.
`swift/Sources/BlocksSnapshot/Snapshot.swift` (shared, 190 of 200) gains two short functions.

## The `arch.toml` lines

Added in the PR, after the `look.style` ban:

```toml
[[ban]]
pattern = ".finished("
paths = ["swift/Sources/BlocksUI/**"]
except = ["swift/Sources/BlocksUI/Finish/**"]
reason = "a kind calls its finish's helper; only Finish/ hands a part to an app's style"

[[ban]]
pattern = "partPressed"
paths = ["swift/Sources/BlocksUI/**"]
except = ["swift/Sources/BlocksUI/Finish/**"]
reason = "a kind draws no pressed look of its own: the finish, or the app's style, does"
```
