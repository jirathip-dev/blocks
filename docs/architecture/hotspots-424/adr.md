# ADR: hotspots, third report: a count nobody should write, and two lists (#424)

## Summary

Decision: the baseline is hot because its first line counts the lines of the checker's config, and every PR that adds
a rule there rewrites the count: drop that line, give the config a limit it meets, freeze the baseline so it only shrinks.
The Swift generator becomes a short list with one file per output. A kind's own fit rule and fallback move into the
kind's file, so the screen check names no kind. The swipe-and-menu file is no list: it stays whole, under a limit.
Slices: this PR (config only: the baseline, the swipe file); then two refactors: the Swift generator, the kind rules.
Open questions: one PR in three edits the checker's config, which must be one file: ask its tools for a folder (recommended)?

Status: proposed (architect lane, 2026-12-03). Read `README.md` first: it has the table of the four files.

## Question

Four files are over the bar. Which of them is a list that PRs share, which is something else, and what takes
each one off the report for good?

## Where it stands

- `.drover/arch-baseline.txt` is three lines: `.drover/arch.toml 725` and two functions over 80 lines
  (`composer` 170, `stream` 81). `arch.toml:586` limits `arch.toml` to 300 lines. It was 514 lines when that
  entry was first written (#232), and 14 PRs have raised the number since, by hand. Every commit to the
  baseline but its first changed that line. #531, open, raises it to 727.
- Nothing refuses a raised number. gatekeeper 1.10.1 passes a size at or under its listed one, and its
  `baseline core/arch` only lowers a number, but a hand edit is a changed line like any other. #263 raised
  `Snapshot.swift:run` from 105 to 106 the same way.
- `arch.toml` is `shared`, so no report lists it. 71 of the 213 PRs merged in 14 days edited it. 59 bans, 27
  layers, 23 size rules and 20 folders are 725 lines; a ban is five. gatekeeper and drover each read the one
  file and refuse a key they do not know, so it cannot be a folder today.
- `codegen/swift.rs` (327 lines) holds three jobs: the list of Swift outputs (`:11`), the emitter that turns a
  schema definition into Swift (`:30` to `:289`), and what goes in three of the outputs (`:291` to the end).
  Its sibling `codegen/rust.rs` is 31 lines, a list over five files in `rust/`. `swift/` has one file, `kinds.rs`.
- `built.rs` (408 lines) names kinds in three places a new kind's PR edits: the `use` at `:7`, a branch of
  `plain` for its fallback (`:99` to `:110`: table, plot, boxplot) and an arm of `core` for its fit (`:316`:
  steps, chart, plot, boxplot). #357 and #366 each added one to all three, on the same day. 8 of the file's 20
  commits are a kind adding its lines. The steps rule itself (`unplaced`, `:184`) lives here, not in `steps.rs`.
- `built.rs` also holds rules of the whole screen that name a kind by its `type` string: ids, state keys,
  search aims, where a side section may sit. #373 and #387 each added one, 20 and 12 lines, and did not conflict.
- `BlockActs.swift` (141 lines) is a row's and a card's menu and swipe, with two public parts beside it
  (`MenuItems`, `Refreshing`). Its 6 PRs were one-off passes over every view: the frame budget, generated
  types, ids, public parts, the iOS build, the watchOS build. No conflict was predicted on it and it took no update round.

## Options

| | Option | Verdict |
|---|---|---|
| 1 | Baseline: list it `generated`, rewritten by the baseline command inside `just gen` | No: a conflict would settle by a rerun, but a raise would be written by a tool and reviewed by nobody |
| 2 | Baseline: keep the 300 limit and bring `arch.toml` under it, each rule on one line | No: 725 lines rewritten for a count; every open PR on it conflicts once; it grows again |
| 3 | Baseline: `shared` with a limit of 3 lines | No: a lane could still swap one offender for another |
| 4 | Baseline: delete line 1, give `arch.toml` its own limit that it meets, freeze the baseline | **Yes** |
| 5 | `swift.rs`: keep whole, `shared` under a limit | No: part of it is a list, and its sibling shows the layout |
| 6 | `swift.rs`: a list like `rust.rs`; the emitter and each output in a file of `swift/` | **Yes** |
| 7 | `swift.rs`: also one file per shape of definition in the emitter | No: 2 PRs in 14 days changed the emitter |
| 8 | `built.rs`: keep whole, `shared` under a limit, nothing moved | No: the next two kinds with a rule conflict as plot and boxplot did |
| 9 | `built.rs`: a trait every kind implements by hand | No: 36 kinds would write an empty `impl` |
| 10 | `built.rs`: a trait a kind with a rule implements in its file; `just gen` writes the empty ones | **Yes** |
| 11 | `built.rs`: one file per rule of the check, as `guard/rules/` | No: 2 new screen rules in 14 days, no conflict |
| 12 | `built.rs`: a folder by job (the walk, the fallbacks, the check) | Not now: the limit names it as the next step |
| 13 | `BlockActs.swift`: move the two public parts to `Part/` | Not now: 4 of its 6 PRs edited the modifier itself |
| 14 | `BlockActs.swift`: keep whole, `shared` under a limit | **Yes** |

## Decision

1. **The baseline.** Line 1 is deleted. `arch.toml` gets its own size rule, 1500 lines, and the `justfile`
   keeps 300. The baseline is listed `frozen`: a PR may lower or delete a line and may not add one. A new size
   offender is shrunk, or given its own `[[size]]` rule in `arch.toml` where a reviewer reads it.
2. **`codegen/swift.rs`** keeps its `mod` lines and `files`. The emitter moves to `swift/emit.rs` unchanged,
   with `swift_defs` renamed `emit::defs`. `Gen/Blocks.swift`, `Gen/Style.swift` and `Gen/LayoutShapes.swift`
   each get a file in `swift/` with one `files` function of the signature `rust/`'s have. `swift.rs` is
   `shared` under 40 lines.
3. **`built.rs`.** `kind/fit.rs` holds a trait, `Fit`, with two constants that default to none: the kind's fit
   rule and its fallback (`shapes.md`). Steps, Chart, Plot, Boxplot and Table name theirs in their own files;
   their public `unfit` and `fallback` methods stay as they are, and `unplaced` moves to `steps.rs` as
   `Steps::unfit`. The generator of `kind/core/mod.rs`, which already reads each kind file for its `listed!`
   line, writes one `fit!` line with every kind whose file has no `impl Fit for`. `kinds!` gives `Block` two
   functions over the constants, and `built.rs` calls those. `built.rs` is `shared` under 400 lines.
4. **`BlockActs.swift`** is `shared` under 150 lines. Nothing moves.

Not moved, on purpose: the screen rules in `built.rs` that test a `type` string (`"island"`, `"table"`,
`"chips"`, `"form"`, `"list"`, `"section"`, `"toast"` and the three kinds every client draws). They read raw
JSON that may not fit its kind, and `web/src/core/check.ts` mirrors them, held equal by `fixtures/check`.

## Consequences

- A PR that adds a ban, a folder or a size rule no longer touches the baseline. The 38 predicted conflicts
  were pairs of such PRs.
- 1500 is twice today's `arch.toml`. It grew 150 lines in the 11 days since #329; at that rate the limit is
  about two months away. Reaching it is the signal for the open question below.
- The two listed functions stay listed. A lane that shortens one lowers or deletes its line. Their numbers can
  still be raised by hand in place, as before; with two lines a reviewer sees it. When the last line goes,
  gatekeeper deletes the file.
- A tool update that reports a new offender cannot be baselined in the same PR. That PR fixes the offender or
  writes its limit in `arch.toml`.
- A kind with a rule and no `impl Fit` compiles and its rule never runs. What catches it is the kind's own
  test through `Built::check`, as `tests/plot.rs` does. The other two mistakes fail the build: an `impl` in a
  file the generator did not see is a second `impl`; a kind the generator skipped has none.
- `Steps::unfit` is one new public method, beside `Chart::unfit` and `Plot::unfit`. The wire, the schema and
  the builders do not change, so no For apps line is owed.
- `Built::of` reads a block as its kind only when the kind names a fallback, as today: the constant is tested
  before the block is copied. The perf budget sees the same work.
- Slice 1 and slice 2 are behaviour-preserving. Their proof is that `just gen` leaves the generated Swift,
  `fixtures/check` and `fixtures/built` as they are.
- `src/` net about +40 lines over both slices.

## Open questions for the owner

1. **`arch.toml` as a folder.** It is the real hot file: one merged PR in three edits it, and it is off the
   report only because it is `shared`. It cannot be split while gatekeeper and drover read one file. Ask both
   for `.drover/arch/*.toml`, read as one config (recommended; one issue in each repo, nothing here waits on
   them), or leave it one file under the 1500 limit?

## The `.drover/arch.toml` lines

Slice 0, this PR. `frozen` (line 5) and `shared` (line 59, beside `BlockNode.swift`) each gain one path. The
table at line 586, which holds `arch.toml` and the `justfile` at 300, becomes the first two below:

```toml
frozen = [".drover/arch-baseline.txt"]
shared = ["swift/Sources/BlocksUI/BlockActs.swift"]

[[size]]
paths = ["justfile"]
max_file_lines = 300

[[size]]
paths = [".drover/arch.toml"]
max_file_lines = 1500

[[size]]
paths = ["swift/Sources/BlocksUI/BlockActs.swift"]
max_file_lines = 150
```

In the same PR, `.drover/arch-baseline.txt` loses its first line and keeps:

```text
web/src/render/kind/composer.ts:composer 170
web/src/stream.ts:stream 81
```

Slice 1, the Swift generator. `shared` gains the path on line 30, beside `codegen/mod.rs`, and the 40-line
table that holds `web/src/shell.ts` gains it too:

```toml
shared = ["crates/blocks/src/codegen/swift.rs"]

[[size]]
paths = ["web/src/shell.ts", "crates/blocks/src/codegen/swift.rs"]
max_file_lines = 40
```

Slice 2, the kind rules. `shared` gains the path on line 61, beside `theme/style.rs`. `kind/core/mod.rs` is
already `generated` and `crates/blocks/src/kind` is already a `[[collect]]` folder:

```toml
shared = ["crates/blocks/src/built.rs"]

[[size]]
paths = ["crates/blocks/src/built.rs"]
max_file_lines = 400
```

The three slices write to different lines of `shared`, so they do not conflict with each other there.
