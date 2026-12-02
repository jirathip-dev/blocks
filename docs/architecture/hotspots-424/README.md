# hotspots: blocks week of 2026-11-23 (#424)

## Summary

Decision: the baseline is hot because its first line counts the lines of the checker's config, and every PR that adds
a rule there rewrites the count: drop that line, give the config a limit it meets, freeze the baseline so it only shrinks.
The Swift generator becomes a short list with one file per output. A kind's own fit rule and fallback move into the
kind's file, so the screen check names no kind. The swipe-and-menu file is no list: it stays whole, under a limit.
Slices: this PR (config only: the baseline, the swipe file); then two refactors: the Swift generator, the kind rules.
Open questions: one PR in three edits the checker's config, which must be one file: ask its tools for a folder (recommended)?

Read this file, then `adr.md` (options, decision, the `.drover/arch.toml` lines), `shapes.md` (the layout and the
types) and `boundaries.md` (who may use whom, one statechart). Earlier reports: `../hotspots-2026-11-16/` (#113)
and `../hotspots-321/` (#321). This one keeps their rules.

## Where it stands (staging 7ae839e)

| file | PRs | predicted conflicts | what the PRs did | ending |
|---|---|---|---|---|
| `.drover/arch-baseline.txt` | 7 | 38 | all 7 raised line 1, the line count of `arch.toml` | line 1 gone; frozen |
| `crates/blocks/src/codegen/swift.rs` | 7 | 0 | 2 the list of outputs, 2 the emitter, 2 one output, 1 made it | a list; one file per output |
| `crates/blocks/src/built.rs` | 6 | 10 | 2 added a kind to the same `use` line, `plain` and `core`; 4 changed the walk or a screen rule | no kind named; shared, 400 lines |
| `swift/Sources/BlocksUI/BlockActs.swift` | 6 | 0 | each a pass over every Swift view (types, ids, public parts, iOS, watchOS) | shared, 150 lines |

`drover hotspots blocks` today (the bar is now 7 of 146) lists only the first two: `built.rs` and
`BlockActs.swift` have had no PR since Nov 25 and Nov 22.

The baseline is the one that costs. It has three lines. Line 1 is `.drover/arch.toml 725`: the config has a
written limit of 300 lines, is 725 long, and the baseline excuses it at exactly its length. So a PR that adds
one ban must also raise that number, and any two such PRs conflict on the same line. 71 of the last 213 merged
PRs edited `arch.toml`; 14 PRs have raised the number since it was first written at 514.

## How the callers read, after

A PR that adds a rule to `arch.toml` edits `arch.toml` and nothing else. The baseline holds two functions that
are too long, and no PR may add a third line.

A new generated Swift file is one new file in `codegen/swift/` and two lines of the list:

```rust
// crates/blocks/src/codegen/swift.rs, the whole file but its imports
mod blocks;
mod emit;
mod kinds;
mod layout;
mod style;

pub(super) fn files(root: &Path, s: &Value) -> std::io::Result<Files> {
    let mut out = vec![];
    for output in [kinds::files, blocks::files, style::files, layout::files] {
        out.extend(output(root, s)?);
    }
    Ok(out)
}
```

```rust
// crates/blocks/src/codegen/swift/style.rs: one output, its path and what goes in it
pub(super) fn files(_: &Path, _: &Value) -> std::io::Result<Files> {
    Ok(vec![("swift/Sources/Blocks/Gen/Style.swift".into(), text().map_err(std::io::Error::other)?)])
}

fn text() -> Out {
    let style = emit::defs(&schema_for!(theme::Style).to_value())?;
    Ok(style + &emit::defs(&schema_for!(theme::LabelRole).to_value())? + &finishes())
}
```

A new kind with a rule of its own (say `gauge`, unfit when its value is outside its range) says so in its own
file, and `built.rs` is not opened:

```rust
// crates/blocks/src/kind/core/gauge.rs
impl Fit for Gauge {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}
```

A kind with no rule writes nothing: `just gen` gives it the empty `impl` in the generated list of kinds. The
check and the fallback writer ask the block, never a kind:

```rust
// crates/blocks/src/built.rs
use crate::kind::{linkable, Block, Fallback, Fields, Screen, Tap};

fn plain(o: &Fields) -> Fallback {
    if let Some(own) = Block::fallback_of(kind(o), o) {
        return own;
    }
    // the title, subtitle and tap from the block's named fields, as today
}

// in Walk::core, once the block is read
self.out.extend(b.unfit().map(|why| Fault::Shape { kind: k.into(), why }));
```

## Slices

This PR, slice 0, is config only: the `arch.toml` lines for the baseline and for `BlockActs.swift`, and line 1
of the baseline deleted. Then two issues, which the orchestrator files on approve, each adding its own
`arch.toml` lines (`adr.md`, the last section). Both wait for slice 0, so neither rewrites the count.

| | title | changes | proof | queue |
|---|---|---|---|---|
| 1 | `codegen: swift.rs as a list, one file per Swift output` | `swift.rs` to the list above; `swift/emit.rs`, `blocks.rs`, `style.rs`, `layout.rs` | `just gen` leaves every generated file as it is | `--refactor` |
| 2 | `kinds: a kind's fit rule and fallback named in its own file` | `kind/fit.rs`; five `impl Fit`; `kinds!` and its generator; `built.rs` loses the kinds | `just gen` changes only `kind/core/mod.rs`; `fixtures/check` and `fixtures/built` unchanged; tests untouched | `--refactor` |

Open PR on these files today: #531 (`arch.toml`, the baseline's line 1, one line of `BlockActs.swift`).
Whichever of it and slice 0 merges second takes one update round; if it is #531, it drops its baseline edit.
Lines: `src/` net about +40 over both slices (file headers, the trait, the macro's two functions).
