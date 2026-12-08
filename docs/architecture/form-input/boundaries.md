# Boundaries

## Which module may call which

```
an app's struct ──#[derive(FromValues)]──▶ blocks-macros   (syn, quote, proc-macro2; runs at build time only)
       │                                        │ writes calls to
       ▼                                        ▼
blocks::input   Read, Invalid, FromValues  ──▶  blocks::kind
   (input.rs)                                     kind/sent.rs          Sends, FromField, Misfit, Sometimes, readers
                                                  kind/field/<type>.rs  that type's Sends and FromField impls
                                                  kind/macros.rs        fields!: Field's keep and error, per variant
```

| Module | May use | Must not |
|---|---|---|
| `crates/blocks-macros` | `syn`, `quote`, `proc-macro2` | depend on `blocks` (a cycle); name a field type or a setter; read a file or the environment |
| `blocks::input` (`crates/blocks/src/input.rs`) | `kind` | use `wire`, `model`, `site` or any other layer |
| `kind` (`kind/sent.rs`, each `kind/field/<type>.rs`) | what it uses today | use `input` |
| every other layer of `blocks` | | use `input`: it is for apps |
| an app | `blocks::{FromValues, FromField, Sends, Sometimes, Misfit, Invalid}`; `blocks::input::Read` for a `from_values` it writes by hand | name `blocks-macros` |

- `lib.rs` re-exports the derive and the trait under one name, as serde does: `use blocks::FromValues` brings both.
- `input` takes `&Fields`, never an `Action`: it needs no `wire`, and `model::own`'s values read the same way.
- No transport, clock, file or process anywhere: reading values is pure.
- A new field type adds its `impl Sends` and `impl FromField` lines in its own file. `fields!` calls `Sends::keep`
  for every variant, so a type without them fails the `--all-features` build CI's test gate runs.

What enforces it: the `input` and `macros` layers in `.drover/arch.toml` (`adr.md`, last part); cargo itself for
the cycle; `deny.toml`'s bans for transports; the `targets` and `client` gates for the default build.

## The feature gate

Everything is `#[cfg(feature = "input")]`: `kind/sent.rs`, the impls in each field file, the two `Field` methods in
`fields!`, `input.rs`, and the optional `blocks-macros` dependency. With the feature off the crate compiles the
same source it compiles today.

## A form's round, at the server

```mermaid
stateDiagram-v2
    [*] --> Drawn: T::fields()
    Drawn --> Read: the action arrives, T::from_values(values)
    Read --> Typed: every field fits
    Read --> Refused: a field does not fit (Invalid)
    Typed --> Refused: the app's own check fails (Invalid::of(values).say(..))
    Typed --> [*]: the handler acts on T
    Refused --> Drawn: no.onto(T::fields(), lang), each finding on its field, what was typed kept
```

The handler holds no state between the steps: `Invalid` carries the findings and the sent values, and `onto` is the
only way back to `Drawn`. A live form has no `Refused` round of its own design here: its handler answers a finding as
it does today (a toast, or the field's `error` in its next screen).

## One field's read

```mermaid
stateDiagram-v2
    [*] --> Missing: the values have no such name
    [*] --> Nothing: null, blank, an empty list, a tick's false
    [*] --> Value: anything else
    Missing --> Ok: T::missing() is Some
    Missing --> Required: T::missing() is None
    Nothing --> Ok: T::absent() is Some
    Nothing --> Required: T::absent() is None
    Value --> Misfit: the field refuses it, or T::read fails
    Value --> Ok: T::read
```

A `Required` or a `Misfit` is kept under the field's name and the read goes on to the next field.

## Tests

| Test | Where | Proves |
|---|---|---|
| the round trip | `crates/blocks/tests/model/input.rs` | a derived struct's `fields()` is the JSON a hand-written form gives; what each renderer sends for those fields (the table in `adr.md`, as cases) reads to the same struct |
| left out, null, blank | the same file | the table in `shapes.md`, row by row, for `T`, `bool`, `Option<T>` and `Sometimes<T>` |
| findings | the same file | every misfit is named, in order; `onto` puts each on its field and keeps what was typed; a secret keeps nothing |
| a post | the same file | `Action::from_form`'s strings read to the same struct |
| the mismatch | `docs/input.md`, a `compile_fail,E0277` block | `#[input(toggle)]` on a `u32` does not build |
| the examples | `docs/input.md`, its other blocks | the how-to page compiles and runs |
| the default build | CI's `targets` and `client` gates, unchanged | no new dependency, `meter.wasm` under its ceiling |

`docs/input.md` is the feature's how-to page, as `docs/fields.md` is for fields. `input.rs` includes it only under
`cfg(doctest)`, so `cargo test --all-features` runs its blocks and a packaged crate never reads it. The mismatch
needs no new test dependency this way (`trybuild` is not in the lock file).
