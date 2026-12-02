# Boundaries and state

## Who may use whom

| module | may use | never |
|---|---|---|
| `built.rs` | `Block::{KINDS, read, more, unfit, fallback_of}`, `kind::{linkable, Fallback, Fields, Screen, Tap}`, `gesture::Word` | a kind's type by name, for its fit or its fallback |
| `kind/fit.rs` | `kind::Fallback` | a kind |
| `kind/core/<kind>.rs` | `kind::Fit`, the parts, `expr`, `gesture` | `built` |
| `kind/macros.rs` (`kinds!`, `fit!`) | `Fit`'s two constants | a kind by name |
| `codegen/rust/kinds.rs` | the names and the text of the files in `kind/core/` | a list of kinds with a rule |
| `codegen/swift.rs` | the `files` of each module in `swift/` | Swift text, a path under `swift/Sources` |
| `codegen/swift/emit.rs` | `codegen::model` | `crate::theme`, `crate::layout`, a path, another module of `swift/` |
| `codegen/swift/blocks.rs`, `style.rs`, `layout.rs` | `emit::defs`, `codegen::model`, the crate types they write | each other, `kinds.rs` |
| `codegen/swift/kinds.rs` | as today | `emit` |
| a PR that adds a rule to `arch.toml` | `arch.toml` | the baseline |

The crate's layers do not change: `kind/fit.rs` is in `kind`, which `built` may already use, and every file of
`codegen/swift/` is in `codegen`. What holds each rule:

| rule | held by |
|---|---|
| the baseline gains no line | arch-check: `frozen` |
| `arch.toml` is not excused by a count | arch-check: its own `[[size]]` rule and no baseline line |
| `swift.rs` stays a list | arch-check: `shared`, 40 lines |
| the split writes the same Swift | arch-check: `swift/Sources/Blocks/Gen/*.swift` and `BlocksUI/Gen/Kinds.swift` are `generated` |
| every kind has its `Fit`, once | the compiler: `kinds!` asks each listed type for it; a second `impl` is an error |
| the `fit!` line is current | arch-check: `kind/core/mod.rs` is `generated` |
| a kind's rule runs | the kind's test through `Built::check`; `fixtures/check` for steps; `fixtures/built` for the three fallbacks |
| `built.rs` names no kind's type | none; review, against this ADR. Its 400-line limit stops the lines piling up again |
| `built.rs` and `BlockActs.swift` stay small | arch-check: `shared`, 400 and 150 lines |

## A size offender, as a statechart

The states of one file or function under a `[[size]]` rule. After slice 0 nothing enters `[listed]`.

```text
  [within its limit]
     │ grows past the limit
     ▼
  [failing]  arch-check fails the PR
     │                                   │
     │ shortened in the same PR           │ the limit is wrong for this file: its own [[size]] rule,
     ▼                                   ▼ written in arch.toml, where a reviewer reads the number
  [within its limit]                   [within its limit]

  [listed]  in the baseline at N lines: composer at 170, stream at 81, and no other
     │ grows past N ───────────────▶ [failing]
     │ shortened, still over its limit: its line is lowered (a changed line, which frozen allows) ──▶ [listed]
     │ shortened to its limit: its line is deleted
     ▼
  [within its limit]  and it cannot be listed again: a new line in the baseline fails arch-check
```

`arch.toml` itself was `[listed]` with an N that every PR raised. Slice 0 moves it to `[within its limit]`.

## A listed hot file

The chart in `../hotspots-2026-11-16/boundaries.md` holds. This report adds no ending to it: the baseline
ends `[frozen]`, `swift.rs` and `built.rs` end `[shared]` once their lists have left, `BlockActs.swift` ends
`[shared]` as it is.
