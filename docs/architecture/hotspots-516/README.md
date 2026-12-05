# hotspots: blocks week of 2026-11-30 (#516)

## Summary

Decision: the two files in the table were decided last week (#424) and need nothing new: the baseline is frozen, the
Swift generator's split is #533. The theme generator still names two style options by hand; both become files in the
folder the other five use. Revised (q5177): the finish table `worn.json` lists the two new options with no finish,
since they restyle the page and four kinds, not a part. The slice was built on a throwaway copy: it compiles.
Slices: none for the two listed files; one new issue for the theme generator.
Open questions: three more files joined today's report (two guard docs, the guard test); I left them for Monday's report.

Read this file, then `adr.md` (options, decision, the `.drover/arch.toml` lines), `shapes.md` (the layout and the
types) and `boundaries.md` (who may use whom). Earlier reports: `../hotspots-2026-11-16/` (#113),
`../hotspots-321/` (#321) and `../hotspots-424/` (#424). This one keeps their rules.

## Where it stands (staging 8d15e49, Dec 5)

| file | PRs | what the PRs did | ending |
|---|---|---|---|
| `.drover/arch-baseline.txt` | 7 | each raised line 1, the line count of `arch.toml`, until #536 deleted that line and froze the file | done: frozen, two lines, no PR may add one |
| `crates/blocks/src/codegen/swift.rs` | 7 | 2 the list of outputs, 2 the emitter, 2 one output, 1 made it; since then #618 (Dec 4), five lines in one output | #533, as #424 wrote it |
| `crates/blocks/src/codegen/theme.rs` | 6 | 3 wrote a style option into the same two lines, 1 folded five of them into a loop, 2 the Swift scheme | names no option; shared, 120 lines |

The first two rows are this issue's table. The third is `drover hotspots blocks` today (6 of 66 merged PRs). Two of
its six PRs leave the window on Dec 6: the slice is for the list, not for the count.

The list is the `rules` table of `web/src/gen/schemes.ts`: one entry per style option, each value with its CSS.
#408 gave every option that restyles a part (surface, fills, buttons, marks, sections) a file in `theme/axis/`, and
the generator loops over them. Two options restyle no part: `type` sets a font on the whole page and `figures`
sets tabular numbers on four kinds. Both are written by hand in three places: the format string and the argument
list of `codegen/theme.rs` (`:27`, `:36`), and `theme/css.rs:30`. #539 added `figures` to all three. #479, queued,
asks for a page with no dot grid: the next option of this sort, and the same three lines.

## How the callers read, after

A new style option is one file in `theme/axis/` and its field in `Style`. Say #479's plain page:

```rust
// crates/blocks/src/theme/axis/ground.rs
use crate::theme::{Axis, Rule};

pick!(
    /// What the page is drawn on: the dot grid, or nothing.
    pub Ground { Dotted, Plain }
);

const PLAIN: &[Rule] = &[Rule::page("background:var(--bg)")];

pub(super) const AXIS: Axis = Axis {
    name: "ground",
    values: &[("dotted", &[]), ("plain", PLAIN)],
    of: |s| match s.ground {
        Ground::Dotted => &[],
        Ground::Plain => PLAIN,
    },
};
```

`just gen` adds it to `theme/axis/mod.rs`, to the `rules` table of `schemes.ts` and to `worn.json`. Nobody opens
`codegen/theme.rs`, `theme/css.rs` or `codegen/fixtures/worn.rs`. Those three read every option the same way:

```rust
// crates/blocks/src/theme/css.rs
fn axes(style: &Style) -> String {
    let mut out: String = AXES.iter().flat_map(|a| (a.of)(style)).map(|rule| rule.css()).collect();
    // the labels, as today
}
```

```rust
// crates/blocks/src/codegen/theme.rs, the one argument that fills `export const rules = { … }`
theme::AXES.iter().map(|a| Ok(format!("  {}: {},\n", a.name, table(rows_of(a))?))).collect::<serde_json::Result<String>>()?,
```

```rust
// crates/blocks/src/codegen/fixtures/worn.rs:77 and :79: a row on the page or on kinds names no finish
let own = names(rows.iter().filter_map(|r| r.on.finish()));
```

The two options that move read like the other five:

```rust
// crates/blocks/src/theme/axis/figures.rs
const TABULAR: &[Rule] = &[Rule::kinds(&["stat", "table", "lines", "chart"], "font-variant-numeric:tabular-nums")];
```

```rust
// crates/blocks/src/theme/axis/type_.rs
const SERIF: &[Rule] = &[Rule::page("font-family:ui-serif,Georgia,Cambria,serif")];
```

The web and SwiftUI do not change: `web/src/core/look.ts` already walks `rules` by key, and Swift reads a style
value in `Finish/`.

## `worn.json` and the two new axes

`fixtures/look/worn.json`'s `values` table says, for each style value, which finishes it must visibly change.
`web/test/measured.test.ts` draws each value that names a finish and fails when a named finish looks the same.
`codegen/fixtures/worn.rs` builds the table from the `on` of each row, which is why it stops compiling once a row
can land on something else.

Decided: the table stays a table of finishes. A row on the page or on kinds adds no name. `type` and `figures`
are listed like every axis, each value with an empty list:

```json
"figures": { "default": [], "tabular": [] },
"type": { "default": [], "mono": [], "serif": [] }
```

The measured check skips a value with an empty list (`web/shot/look.ts:112`), so it draws and reports what it does
today, and `ci/tokens/finishes.txt` keeps its lines. The two options stay measured where they are now, by computed
style in `web/test/axes.test.ts` (`:13` the font, `:23` the tabular numbers). `adr.md` has the two options not taken.

## Slices

Nothing to build for the baseline. #533 stands as filed. One new issue, which the orchestrator files on approve:

| | title | changes | proof | queue |
|---|---|---|---|---|
| 1 | `theme: type and figures as axis files; the generator names no option` | `theme/axis/type_.rs` and `figures.rs` replace `theme/typeset.rs`; `Rule` lands on a finish, the page or kinds (`shapes.md`); `css.rs`, `codegen/theme.rs` and `codegen/fixtures/worn.rs` loop over `AXES` and name no option; `codegen/rust/axes.rs` writes one axis per line; the `arch.toml` lines | `just gen` changes two files: `theme/axis/mod.rs` (seven axes) and `fixtures/look/worn.json` (the two entries above); `schemes.ts`, `fixtures/css`, the theme goldens and the web bundle stay as they are | plain, before #479 |

Not `--refactor`: `tests/theme_css.rs` loses the two lines that walk `TypeDesign` and `Figures` by hand, since its
loop over `AXES` now walks them, and one test is new (every kind a row names is a real kind).

It shares no file with #533 or #534, and its `arch.toml` lines sit away from theirs (`adr.md`, the last section).

### Build order

The generator is a binary of the crate it writes into, so the crate must compile before `theme/axis/mod.rs` can be
regenerated. Two steps, each compiling:

1. Everything but the move of the two types: `On` and its export, the two new axis files, `css.rs`,
   `codegen/theme.rs`, `worn.rs`, `axes.rs`. `theme/typeset.rs` and its `pub use` line stay. The new files are not
   yet in the crate. Run `cargo run -q --locked -p blocks --features schema --bin blocks-codegen kinds`: it writes
   `theme/axis/mod.rs` with seven axes.
2. Delete `theme/typeset.rs`; the `pub use` line of `theme/mod.rs` names the two types from `axis`. Run `just gen`.

### Checked by a run

I built the slice on a throwaway copy of staging 8d15e49 in the lane's scratch folder; none of it is committed.

| command | exit | result |
|---|---|---|
| the generator's two steps, before any edit | 0 | no file changes: the copy is a fair baseline |
| step 1, then `blocks-codegen kinds` | 0 | `theme/axis/mod.rs` lists seven axes, `type_` and `figures` first |
| step 2, then `blocks-codegen kinds` and `blocks-codegen` | 0 | two generated files differ: `theme/axis/mod.rs`, `fixtures/look/worn.json` |
| `cargo test -p blocks --test theme_css --test theme_finish --test theme_brand --test look_code` | 0 | 19 passed |
| `BLOCKS_GEN=1` on `theme_css css_writes_each_fixtures_css_file` and `theme_brand the_goldens_are_what_css_and_json_write` | 0 | `fixtures/css` and the theme goldens unchanged |
| `cargo fmt --check` | 1, then 0 | the seven-axis `AXES` line is 131 columns, over the 120 limit; 0 once `axes.rs` writes one axis per line |

Not run: `npm ci`, the web build and the six other `BLOCKS_GEN` tests of `scripts/gen.sh`. None of those tests
names the theme, and the web build reads `schemes.ts`, which did not change. Not written: the new test.

Lines: `src/` net +69 on that copy after `cargo fmt` (`finish.rs` +51 for `On` and two constructors, the two axis
files +41, the generated `mod.rs` +10, `typeset.rs` −32). The last version of this page said +25; that was a guess.

## What waits

- #533 and #534 are queued `blocked by #424`. #424 is `ready` with its work on staging (3ea455e, PR #536), but its
  merge fails each pass: `no pull requests found for 536 in blocks's local forge`. Neither slice starts until it closes.
- `drover hotspots blocks` today also lists `docs/consume.md` (6), `docs/guard.md` (6) and
  `crates/blocks/tests/guard.rs` (5, 7 conflicts predicted). None is in this issue's table or in an earlier report.
  They are left for the report of the week of Dec 7.
