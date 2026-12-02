# Shapes

## Layout

```text
.drover/arch-baseline.txt                  two lines; frozen
.drover/arch.toml                          its own [[size]] rule, 1500

crates/blocks/src/codegen/swift.rs         the mod lines and files(): a list            shared, 40
crates/blocks/src/codegen/swift/
  emit.rs       a schema definition as Swift text: the one file that knows Swift's syntax
  blocks.rs     swift/Sources/Blocks/Gen/Blocks.swift         the schema version, then every definition
  style.rs      swift/Sources/Blocks/Gen/Style.swift          Style, LabelRole, the Finish enum
  layout.rs     swift/Sources/Blocks/Gen/LayoutShapes.swift   Edit, Transition
  kinds.rs      as today

crates/blocks/src/kind/fit.rs              the Fit trait
crates/blocks/src/kind/macros.rs           kinds! gives Block two more functions; fit! is new
crates/blocks/src/kind/core/mod.rs         generated: the kinds! list, then one fit! line
crates/blocks/src/kind/core/<kind>.rs      steps, chart, plot, boxplot, table: an impl Fit each
crates/blocks/src/codegen/rust/kinds.rs    writes the fit! line
crates/blocks/src/built.rs                 names no kind's type                         shared, 400

swift/Sources/BlocksUI/BlockActs.swift     as today                                     shared, 150
```

## The baseline

One entry a line, as gatekeeper writes it. No type changes; what changes is which lines may exist.

```text
<path> <lines>                 a file over its max_file_lines      none after slice 0
<path>:<function> <lines>      a function over its max_fn_lines    two, and never a third
```

## The Swift generator

Where each part of today's `swift.rs` goes. Nothing is rewritten but one name.

| today, in `swift.rs` | after |
|---|---|
| `files` | `swift.rs`, a loop over the outputs |
| `impl Ty { swift, case }`, `SWIFT_WORDS`, `word`, `CODABLE`, `swift_struct`, `swift_words`, `swift_union`, `swift_tagged`, `swift_keyed` | `swift/emit.rs`, all private |
| `swift_defs` | `swift/emit.rs`, as `defs` |
| `swift` | `swift/blocks.rs` |
| `style_swift` | `swift/style.rs` |
| `layout_swift` | `swift/layout.rs` |

```rust
// swift/emit.rs: the only item the outputs call
pub(super) fn defs(s: &Value) -> Out;

// swift/blocks.rs, style.rs, layout.rs, kinds.rs: one signature, the one rust/'s files have
pub(super) fn files(root: &Path, s: &Value) -> std::io::Result<Files>;
```

## A kind's rules

```rust
// crates/blocks/src/kind/fit.rs
// The rules a kind brings to a built screen. Both are none unless the kind's own file names them.
pub(crate) trait Fit: Sized {
    // Why a block of the kind is unfit to send. Built::check reports it as Fault::Shape.
    const UNFIT: Option<fn(&Self) -> Option<String>> = None;
    // What a client that cannot draw the kind shows, in place of the plain title and subtitle.
    const FALLBACK: Option<fn(&Self) -> Fallback> = None;
}
```

The five that name one today. Each right-hand side is a public method the kind already has, but `Steps::unfit`,
which is `built.rs`'s `unplaced` moved and returning `Option<String>`:

| type | `UNFIT` | `FALLBACK` |
|---|---|---|
| `Steps` | `Steps::unfit` | none |
| `Chart` | `Chart::unfit` | none |
| `Plot` | `Plot::unfit` | `Plot::fallback` |
| `Boxplot` | `Boxplot::unfit` | `Boxplot::fallback` |
| `Table` | none | `Table::fallback` |

What `kinds!` adds to `Block`, one arm per listed kind, so `sheet` and `config` follow `Modal` and `Form`:

```rust
impl Block {
    // The block's own fit rule; none for an app's block and for a kind with no rule.
    pub(crate) fn unfit(&self) -> Option<String>;

    // The kind's own fallback for the raw fields `o`. None when the kind names no fallback, when `kind` is
    // no core kind, or when `o` does not read as the kind: the caller then writes the plain one, as today.
    // The constant is tested before `o` is copied.
    pub(crate) fn fallback_of(kind: &str, o: &Fields) -> Option<Fallback>;
}
```

The generated list, after `just gen`. The generator puts a type on the `fit!` line when its file has no
`impl Fit for`, once per type however many names it has:

```rust
// crates/blocks/src/kind/core/mod.rs, generated
kinds! {
    screen { Screen(Screen) = "screen" }
    // the other 40 files, as today
}

fit! { Screen, Modal, Section, List, Row, Card /* and the other 30 types with no rule */ }
```

```rust
// crates/blocks/src/kind/macros.rs
macro_rules! fit {
    ($($t:ty),* $(,)?) => { $(impl $crate::kind::Fit for $t {})* };
}
```

`Fault`, `Built` and their JSON do not change. `fixtures/check/cases.json` and `fixtures/built/every.json` are
the proof.
