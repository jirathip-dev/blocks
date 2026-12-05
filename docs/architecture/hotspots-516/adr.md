# ADR: hotspots, fourth report: two files already decided, and one list left in the theme generator (#516)

## Summary

Decision: the two files in the table were decided last week (#424) and need nothing new: the baseline is frozen, the
Swift generator's split is #533. The theme generator still names two style options by hand; both become files in the
folder the other five use. Revised (q5177): the finish table `worn.json` lists the two new options with no finish,
since they restyle the page and four kinds, not a part. The slice was built on a throwaway copy: it compiles.
Slices: none for the two listed files; one new issue for the theme generator.
Open questions: three more files joined today's report (two guard docs, the guard test); I left them for Monday's report.

Status: proposed, revised after q5177 (architect lane, 2026-12-05). Read `README.md` first: it has the table of the
three files, the build order and the run that checked the slice.

## Question

The issue lists two files that the last report also listed. Does either need a new decision, and is there a
hot file the last report did not see?

## Where it stands

- `.drover/arch-baseline.txt` is two lines, both functions over 80 lines. #536 (Dec 3) deleted the line that
  counted `arch.toml`, gave `arch.toml` its own limit and listed the baseline `frozen`. The issue's count of 7
  was taken before that. `drover hotspots blocks` no longer lists it.
- `codegen/swift.rs` is 332 lines. #618 (Dec 4) added five lines to one output's function; nothing else changed
  since #424 read it. #533 carries the decided layout (a list, one file per output in `swift/`, `shared` under
  40 lines) and is queued.
- `drover hotspots blocks` today lists `codegen/theme.rs`, 6 of 66 merged PRs, no conflict predicted, and three
  files new to any report (`README.md`, "What waits").
- `codegen/theme.rs` (108 lines) writes `schemes.ts` and `Schemes.swift`. In `schemes.ts`, `rules` holds each
  style option's values with their CSS. Five options come from the loop over `theme::AXES` (`:38`), which
  `just gen` collects from `theme/axis/`. Two are named by hand, `type` and `figures`: a slot in the format
  string (`:27`) and an argument (`:36`, `:37`). `theme/css.rs:30` and `:31` name the same two again.
- They are by hand because an axis's row lands on a `Finish`, a part that wears a class, and these two land
  elsewhere: `type` on `:root`, `figures` on four kinds' own classes. Their CSS is a whole rule in a
  `css()` method (`theme/typeset.rs`), selector included.
- `codegen/fixtures/worn.rs:77` and `:79` read each row's `on` as a `Finish` to write the `values` table of
  `fixtures/look/worn.json`: the finishes each style value must visibly change. `web/test/measured.test.ts:28`
  hands that table to the measured look check. The first version of this ADR missed this reader.
- #337 made the list, #382 and #539 each added an option to it, #408 moved five out. #479, queued, is a
  page with no dot grid: one more option that lands on the page.
- The web reads `rules` by key (`web/src/core/look.ts:25`), so it is already free of the list.

## Options

| | Option | Verdict |
|---|---|---|
| 1 | Baseline: anything more | No: frozen, and off the report |
| 2 | `swift.rs`: decide it again here | No: #618 fits the decided layout; #533 stands |
| 3 | `theme.rs`: leave it; it falls under the bar on Dec 6 | No: #479 writes the next option into the same lines |
| 4 | `theme.rs`: `shared` under a limit, nothing moved | No: part of it is a list |
| 5 | `theme.rs`: a second list beside `AXES`, for options that land on no finish | No: two sorts of axis, and all three readers loop twice |
| 6 | `theme.rs`: two new finishes, `page` and `figures`, so both fit today's row | No: a finish is what a part wears; two more names in the generated Swift and the web's classes is a change to the look |
| 7 | `theme.rs`: a row may land on the page or on named kinds; `type` and `figures` become axis files | **Yes** |
| 8 | `theme.rs`: also one file per output (`schemes.ts`, `Schemes.swift`), as `rust.rs` | Not now: two outputs, and 2 PRs of 6 touched the Swift one |

What `worn.json` says of an axis whose rows land on the page or on kinds:

| | Option | Verdict |
|---|---|---|
| A | The axis is listed, each value with the finishes its rows land on: none | **Yes** |
| B | An axis with no finish is left out, so `worn.json` does not change | No: a filter in `worn.rs` for one case, and an axis that lands on both a part and the page would still be listed |
| C | The table also names the page and kinds, and the measured check draws them | No: the check finds parts by their finish class, so this is a new measurement with new lines in `ci/tokens/finishes.txt`; it is a feature, not this conversion |

## Decision

1. **The baseline.** Nothing. #424's decision holds: a PR may lower or delete a line and may not add one.
2. **`codegen/swift.rs`.** Nothing new. #533 builds #424's slice 1 as written, with its own `arch.toml` lines.
3. **`codegen/theme.rs`.** A row of an axis says what it lands on: a finish, the page, or a list of kinds
   (`shapes.md`). `type` and `figures` each get a file in `theme/axis/`, shaped like `buttons.rs`, and
   `theme/typeset.rs` is deleted with both `css()` methods. `AXES` then holds seven, in the order `Style`
   lists them, which is the order `rules` has today. `theme/css.rs`, `codegen/theme.rs` and
   `codegen/fixtures/worn.rs` loop over `AXES` and name no option. `codegen/theme.rs` is `shared` under 120 lines.
4. **`worn.json`.** Its `values` table stays a table of finishes (option A). `On::finish()` gives a row's finish,
   or none for the page and for kinds; `worn.rs` keeps the rows that have one. `type` and `figures` are listed
   with an empty list for each value. The measured check skips an empty list, so it measures what it does today.

Not moved, on purpose:

- `Style`'s fields, and the `pub use` line of `theme/mod.rs`. A new option is a new field of the type; that
  line is the type, not a list beside it. `theme/style.rs` is already `shared` under a limit.
- The four kinds `swift/Sources/BlocksUI/Finish/FiguresFinish.swift` names for tabular numbers. Swift draws a
  style value in code, one file per finish, and that file is the option's own.
- `easing`, `space`, `radius`, `motion` and `labels`. They are numbers, a curve and a map, not a pick of
  rules, and no PR in the window added one.

## Consequences

- A new style option is its file in `theme/axis/`, its field in `Style` and its name on the `pub use` line.
  `codegen/theme.rs`, `theme/css.rs` and `codegen/fixtures/worn.rs` are not opened. #479 is the first to use it.
- `just gen` changes two files. `theme/axis/mod.rs` lists seven axes. `fixtures/look/worn.json` gains `figures`
  and `type` under `values`, each value an empty list. `schemes.ts`, `fixtures/css`, the theme goldens and the
  web bundle do not change: the seven tables come out in today's order with today's text. A run on a throwaway
  copy showed exactly this (`README.md`, "Checked by a run").
- The finish fact does not measure `type` or `figures`, as today. `web/test/axes.test.ts:13` and `:23` measure
  both by computed style. Option C stays open as its own issue if a page or kinds row ever needs the pixel check.
- `codegen/rust/axes.rs` changes in two lines. It writes `AXES` one axis per line: on one line seven axes are
  131 columns, and `cargo fmt --check` fails over 120. Its doc line drops "that restyles a part". It still
  orders the files by where `Style` declares `pub <file name>:`, and `type_.rs` matches the field `type_`.
- The generator is a binary of the crate, so the slice is built in two steps that each compile (`README.md`,
  "Build order").
- The crate's public surface changes: `TypeDesign::css` and `Figures::css` go, `Rule.on` is an `On` where it
  was a `Finish`, and `theme::On` is new. `Rule::on(finish, put)` keeps its signature, so the five axis
  files and `tests/theme_finish.rs` stay as they are. The schema, the wire, the builders and the look do not
  change, so no For apps line is owed; the PR body names the two methods that went.
- A row that names a kind which does not exist would style nothing, silently. One new test holds it: every
  kind an `On::Kinds` names is in `Block::KINDS`. The test that a row's `put` holds declarations only
  (`tests/theme_finish.rs:4`) now covers `type` and `figures` too, which their `css()` methods escaped.
- `tests/theme_css.rs` drops its two hand-written walks (`:156`, `:157`); its loop over `AXES` walks them.
  So the slice is not queued `--refactor`.
- `codegen/theme.rs` is 106 lines after the slice. It can still become hot from changes to the scheme's shape;
  the 120 limit is where a split per output (option 8) is next looked at.
- `src/` net +69 lines on the throwaway copy, most of it the `On` type and its two constructors.

## Open questions for the owner

1. **Three new files on today's report.** `docs/consume.md`, `docs/guard.md` and `crates/blocks/tests/guard.rs`
   are not in this issue's table and no earlier report decided them. I left them for the report of the week of
   Dec 7. Say so if you want them decided here instead.

Answered or gone since the first version: the scope question (q5177 revised the theme slice, which I read as
"build it"), and #424, which is `ready`; its merge fails each pass on a forge error only the owner or drive can
clear (`README.md`, "What waits").

## The `.drover/arch.toml` lines

The baseline: none. `.drover/arch-baseline.txt` is on `frozen` (line 6) since #536.

`codegen/swift.rs`: #533 adds them, as `../hotspots-424/adr.md` ends. Restated for today's line numbers:
`shared` gains the path on line 31, beside `codegen/mod.rs`, and the 40-line table at line 731 gains it too:

```toml
shared = ["crates/blocks/src/codegen/swift.rs"]

[[size]]
paths = ["web/src/shell.ts", "crates/blocks/src/codegen/swift.rs"]
max_file_lines = 40
```

`codegen/theme.rs`, the new slice. `shared` gains the path on line 46, beside `site/src/main.rs`, and the
120-line table at line 642, which holds `web/react/test/markup.test.ts`, gains it too:

```toml
shared = ["crates/blocks/src/codegen/theme.rs"]

[[size]]
paths = ["web/react/test/markup.test.ts", "crates/blocks/src/codegen/theme.rs"]
max_file_lines = 120
```

`crates/blocks/src/theme/axis` is already a `[[collect]]` folder, and `theme/axis/mod.rs` and
`fixtures/look/worn.json` are already `generated` (lines 24 and 25). Lines 31, 46 and 63 (#534's) of `shared`
are apart, and each slice edits a different `[[size]]` table, so the three do not conflict with each other in
`arch.toml`.
