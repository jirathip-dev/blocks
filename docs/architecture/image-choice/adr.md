# image choice: the decision (#471)

## Summary

Decision: the question kind, choice, grows; the image strip stays as it is. An option may carry a picture and the
choice may name the selected option: with pictures it is drawn as a grid of tiles, the selected one marked, and a tap
sends the action a choice sends today, naming the picked option. Where a picture cannot be drawn the label still works.
Slices: four in one PR, about 140 lines: the fields, fixture and static page; the web and React; SwiftUI; the desktop.
Open questions: (1) the desktop draws no pictures until it has an image decoder, a new dependency: labels there for
now? (2) SwiftUI draws only pictures with a full web address: file a way for an app to supply bundled ones?

## The question

An app icon picker is a grid of pictures with one selected, and a tap picks another. No core kind draws that.
Which of `images` and `choice` grows, by which fields, and what does each of the five renderers do with them?

## What exists

Read at `staging` `3103d24`.

| | `images` | `choice` | `chips` |
|---|---|---|---|
| is | a strip of `Image` (`src`, `alt`, `caption`) and a `size` | an `action` and `options` (`value`, `label`, `values`, `confirm`), with a `question`, a `recommended` option, a free answer and a timed default | a `name`, `options` (`value`, `label`), `selected`, `multi`, an `action` |
| a tap | opens the viewer; sends nothing | sends `action` with `values.choice` the option's `value`, after the option's confirm | sends `action` with the picked values under `name` |
| each item's name | `alt`, optional | `label`, required | `label`, required |
| a selection | none | none | `selected`, a list, seeded into local state |
| egui | the fallback row: no image decoder (`docs/desktop.md`) | drawn | drawn |

Two facts about pictures hold for every kind and are not changed here: `Built::check` and the guard's
`catalog/media` read every `src` as a link (`http`, `https` or relative), and egui draws no picture at all.

## The options

**1. `images` grows.** A `pick` on the block (the action, the selected value) and a `value` on each image.

- A client older than the field ignores it, draws the strip and opens the viewer on a tap: the picker is on
  screen and does nothing. `docs/schema/versioning.md` lets a reader ignore a new field, so a new field must not
  carry the block's whole purpose.
- egui draws `images` as its fallback row. The desktop would have no picker until it has a decoder.
- A tile's name would be `alt`, which is optional: a tappable tile with no name can be built, and a new check
  would have to refuse it.
- A tap on an image would mean two things, by a field. The action, its values, its confirm and its busy state
  would be written again in five renderers beside `choice`'s.

**2. `choice` grows (chosen).** A `src` on each option and a `selected` on the block.

- An older client draws the options as buttons by their labels and sends the same action: the picker works,
  without pictures and without the mark.
- egui does the same today, and marks the selected option with one line of code.
- Every option has a required `label`, so every tile has a name by its type, and the picture is decoration.
- The action, values, confirm and busy state exist in all five renderers. The app's handler reads
  `values.choice`, as for any choice.
- Its cost: `choice` has meant an ask that is answered once, and now also a setting with a current value.
  `recommended`, the free answer and the timed default mean little on an icon picker; they stay legal and do what
  they do today.

**3. `chips` grows.** It has the selection already. Not chosen: the issue names the other two; a chip is a pill
of text and a filter; and its renderers disagree today on what a single pick sends (a list from the web and egui,
a string from SwiftUI and the static page), which a picker should not be built on.

**4. A new kind.** One more kind with its file in every renderer, its stress row, its docs and a copy of
`choice`'s action, values and confirm. Not chosen: more of everything, for what two optional fields say.

## The decision

1. **`choice` grows by two optional fields**: `src` on `ChoiceOption`, `selected` on `Choice` (`shapes.md`).
   `images` and `chips` do not change.
2. **Pictures make it a grid.** A choice with a `src` on any option is drawn as tiles, picture over label; with
   none it is the buttons of today. There is no layout field, so a grid with no pictures, or pictures in a column
   of buttons, cannot be written.
3. **`selected` marks one option**, in both forms: the one whose `value` it equals is marked and says pressed,
   and every other says not pressed. A value that matches no option marks none and is no fault.
4. **The tap is today's.** It sends `action` with the block's `values`, the option's `values` and `choice`, after
   the option's `confirm`. A tap on the selected option sends too: the app treats a pick of the current value as
   no change. One rule in five renderers, not two.
5. **The app owns the selection.** No renderer keeps a pick or marks one early. The tapped option is busy while
   its action is out, and the mark moves when the app's next screen says so (`boundaries.md`, the statechart).
6. **The picture is decoration, the label is the name.** Each renderer draws a tile's picture by the rule it has
   for any picture and hides it from assistive technology. A picture that is missing, refused or still loading
   leaves its box empty over the label, and the tile works.
7. **The rest of `choice` is untouched**: the question, the recommended option first, the free answer and the
   timed default are drawn as today in both forms.
8. **Nothing else is new**: no kind, op, layer, dependency, finish, style part, guard rule or state key, and the
   schema version stays, since both fields are additive.
9. **The fixture is a second `choice` sample**, `choice-icon`: `just gen` writes its block, trees, markup and
   three stress files, and the existing gates draw each at 390 and 1440 in every harness. The kinds page shows it
   with real pictures.

## Consequences

- Sendmeter's icon picker is a `Choice` with a `src` per icon and `selected`; its handler reads `values.choice`.
- A text choice gains a current answer too: a plan picker, a theme picker.
- The static page, HTML and React share one new piece of markup; `fixtures/html` holds them equal.
- SwiftUI's button form keeps its red last option, an ask's habit; the tile form does not have it.
- The fixture's shots show empty picture boxes, because no harness serves a picture; the kinds page and the
  design's mock-ups show them filled (`shapes.md`, The fixture).
- The PR body carries a For apps line: two optional fields on `choice`.
- Not done, and not asked: several selected at once, a tile with a picture and no visible label, a size word for
  tiles, a state key for the selection.

## Hot files

`drover hotspots blocks` lists two today: `.drover/arch-baseline.txt` and `crates/blocks/src/codegen/swift.rs`.
This work edits neither: the generator is run, not changed. Every file it touches is one kind's own file in a
collected folder (`kind/core/`, `site/kind/`, `web/src/render/kind/`, `web/src/css/kind/`, `BlocksUI/Kind/`,
`web/test/kind/`), a generated file `just gen` rewrites, or `kind/parts.rs`, `site/write.rs` and
`site/src/kinds.rs`, none of them hot. Nothing is converted.

## The `.drover/arch.toml` lines

None. No file becomes frozen or generated, and no layer, ban or size rule changes. The impl PR adds no line to
`.drover/arch.toml`: its new test file goes in `web/test/kind/`, which is collected today, and its new fixtures are
written by `just gen` into folders listed under `generated` today.
