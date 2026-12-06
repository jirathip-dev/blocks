# Boundaries and state

## Who may use whom

| module | may use | never |
|---|---|---|
| `codegen/theme.rs` | `theme::{AXES, default, DEFAULT_STYLE, Easing, LabelCase, LabelRole, Finish}` | a style option by name (`TypeDesign`, `Figures`, `Buttons`, …) |
| `theme/css.rs` | `AXES`, `write`, and `Style`'s `space`, `radius`, `motion`, `easing`, `labels` | a style option by name |
| `codegen/fixtures/worn.rs` | `AXES`, `On::finish()`, `Finish`, `LabelRole` | a style option by name; a row's `on` as anything but its finish |
| `theme/axis/<name>.rs` | `Axis`, `Rule`, `On`, `Finish`, `At`, `Variant`, its own field of `Style` | another axis; a selector inside `put` |
| `theme/finish.rs` | `Style`, for `Axis.of` | an axis |
| `codegen/rust/axes.rs` | the file names of `theme/axis/`, the text of `theme/style.rs` | a list of axes |
| `web/shot/look.ts`, `web/test/measured.test.ts` | `values` of `worn.json`: finish names only | the page or a kind as a thing to measure |
| `web/src/core/look.ts` | `rules` of `gen/schemes.ts`, by key | an option by name; as today |
| `codegen/swift.rs` and `codegen/swift/` | as `../hotspots-424/boundaries.md` | |
| a PR that adds a rule to `arch.toml` | `arch.toml` | the baseline |

The crate's layers do not change. `theme` still stands alone: `On::Kinds` holds kind names as text, as
`Figures::css` holds their classes today, and imports nothing from `kind`.

What holds each rule:

| rule | held by |
|---|---|
| the baseline gains no line | arch-check, `frozen` |
| `theme/axis/mod.rs` lists every file of the folder | arch-check, `generated`: `just gen` rewrites it |
| an axis file names a field of `Style` | `codegen/rust/axes.rs` fails `just gen` otherwise |
| a row's `put` holds declarations, no selector | `tests/theme_finish.rs`, over `AXES` |
| a row names real kinds | the new test in `tests/theme_finish.rs`, against `Block::KINDS` |
| every value of every axis writes its own rule and nothing else | `tests/theme_css.rs`, over `AXES` |
| the crate and the web write the same CSS | `fixtures/css`, generated, read by the web's tests |
| `css.rs`, `codegen/theme.rs` and `worn.rs` name no option | no option has a `css()` to call once `typeset.rs` is gone; `codegen/theme.rs` under 120 lines |
| `worn.json` is what `worn.rs` writes | arch-check, `generated`: `just gen` rewrites it |
| the generated `mod.rs` is formatted | `cargo fmt --check` in CI, over the file `axes.rs` writes |
| `type` and `figures` still draw | `web/test/axes.test.ts:13` and `:23`, by computed style |

## State

No statechart: nothing in these files holds state. A style option is a constant table, read once by
the CSS writer and once by the generator.
