# Shapes

Only the theme slice has shapes. The baseline changes nothing, and `codegen/swift.rs` is in
`../hotspots-424/shapes.md`.

## Layout

```text
crates/blocks/src/theme/finish.rs          On is new; Rule.on is an On; write() takes an On
crates/blocks/src/theme/axis/
  type_.rs      TypeDesign and its AXIS      new, from typeset.rs
  figures.rs    Figures and its AXIS         new, from typeset.rs
  buttons.rs, fills.rs, marks.rs, sections.rs, surface.rs      as today
  mod.rs        generated: seven mods, AXES: [Axis; 7], one axis per line
crates/blocks/src/theme/typeset.rs         deleted
crates/blocks/src/theme/mod.rs             the pub use line names the two from axis; On exported
crates/blocks/src/theme/css.rs             axes(): the loop over AXES, then the labels
crates/blocks/src/codegen/theme.rs         rules is the loop over AXES alone          shared, 120
crates/blocks/src/codegen/fixtures/worn.rs :77 and :79 keep the rows On::finish() gives a finish for
crates/blocks/src/codegen/rust/axes.rs     writes AXES one axis per line; the doc line names every axis
fixtures/look/worn.json                    generated: values gains figures and type, each value []
crates/blocks/tests/theme_css.rs           two hand-written walks go
crates/blocks/tests/theme_finish.rs        one test more: a row names real kinds
```

## The types

```rust
// crates/blocks/src/theme/finish.rs

/// What a row lands on: the parts that wear a finish, the whole page, or every block of the named kinds.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum On {
    Finish(Finish),
    Page,
    Kinds(&'static [&'static str]),
}

/// One row of a style value: declarations on a finish, the page or some kinds.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Rule {
    pub on: On,
    pub at: At,
    pub put: &'static str,
}

impl On {
    /// The finish this row restyles; `None` on the page or on kinds.
    pub const fn finish(self) -> Option<Finish>;
}

impl Rule {
    pub const fn on(on: Finish, put: &'static str) -> Self;
    pub const fn page(put: &'static str) -> Self;
    pub const fn kinds(kinds: &'static [&'static str], put: &'static str) -> Self;
    pub const fn at(self, at: At) -> Self;
    pub fn css(self) -> String;
}
```

`Axis`, `At`, `Variant` and `Finish` keep their shape. `Rule::on` keeps its signature, so no axis file of today
changes. Two other places do: `theme/css.rs:36` hands `write` a label's finish, now wrapped as `On::Finish`, and
`codegen/fixtures/worn.rs` asks `On::finish()`. With these the crate, its generator and its theme tests compiled on
the throwaway copy. No other crate of the workspace names `Rule`, `AXES`, `TypeDesign::css` or `Figures::css`.

## What a row writes

| `on` | selector | today's text it must equal |
|---|---|---|
| `On::Finish(f)` | `f.selector()`; no rule when it is `None` | as today |
| `On::Page` | `:root` | `:root{font-family:ui-serif,Georgia,Cambria,serif}` |
| `On::Kinds(&["stat", "table", "lines", "chart"])` | `.b-stat,.b-table,.b-lines,.b-chart` | `.b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:tabular-nums}` |

`at` is applied to each selector of the list, as `write` does for a finish today.

## The two axes

| axis | value | rows |
|---|---|---|
| `type` | `default` | `Rule::page("font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif")` |
| | `mono` | none |
| | `serif` | `Rule::page("font-family:ui-serif,Georgia,Cambria,serif")` |
| `figures` | `default` | none |
| | `tabular` | `Rule::kinds(&["stat", "table", "lines", "chart"], "font-variant-numeric:tabular-nums")` |

## The generated outputs

Two change. `theme/axis/mod.rs` gains two `mod` lines and two entries of `AXES`, now one per line:

```rust
/// Every axis, in the order `Style` lists them.
pub const AXES: [Axis; 7] = [
    type_::AXIS,
    figures::AXIS,
    surface::AXIS,
    // fills, buttons, marks, sections
];
```

`fixtures/look/worn.json` gains two entries under `values`; `kinds` and the other six entries stay:

```json
"figures": { "default": [], "tabular": [] },
"type": { "default": [], "mono": [], "serif": [] }
```

Its shape does not change: `values` is axis to value to a list of finish names. The rule of `worn.rs:80` stays
too: a value after the first with no finish of its own takes every finish of its axis, so `mono` takes the
finishes of `type`, which are none.

`web/src/gen/schemes.ts` is byte for byte today's: `rules` lists `type`, `figures`, `surface`, `fills`,
`buttons`, `marks`, `sections`, each a table of value to CSS text. No schema changes: `Style`, `TypeDesign` and
`Figures` keep their names, fields and values.
