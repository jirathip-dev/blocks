# ADR: typed form input (#793)

## Summary

Decision: one struct is both a form's fields and what its handler reads. No renderer's form sends null; an empty
field is blank or left out, depending on the renderer, so all three read as "nothing". Option covers a submitted
form; Sometimes is only for a live form, which sends one field per action. A wrong field type does not compile.
Slices: three in one PR, about 570 lines: the reading rules, the blocks-macros derive behind an input feature, release wiring.
Open questions: (1) blocks-macros needs its first crates.io publish and trusted publisher from you before the next
tag: OK? (2) React hands its host null values, which Rust's Action refuses: file a follow-up bug?

## The question

A server app writes a `Form`'s field list in one place and reads `Action.values` in its handler in another. A
renamed field, a slider read as text or a new option changes one and not the other, and nothing fails until a user
submits. What trait and derive make one struct the source of both, what do "left out" and "null" mean on today's
wire, and how does it stay out of the default and wasm builds?

## The wire today

Read at `fa22c5ca6`. What a form's submit puts in `values` for each field type:

| Field | HTML shell | React | SwiftUI | Desktop | Static page post |
|---|---|---|---|---|---|
| `text`, `search` | string, `""` when empty | string; left out when untouched with no `value` | as React | string, `""` when empty | string |
| `toggle` | bool | bool | bool; left out when untouched with no `value` | bool | `"on"`; left out when off |
| `picker` | string; left out when segmented with no pick | as HTML | string; left out with no `value` | string | string |
| `slider` | number | number | number | number | digits as a string |
| `tick` | amount as a string, or `false` | same | same | same | amount; left out when unticked |
| `secret` | string; left out when empty | same | same | same | string |
| `upload`, `scan` | list of ids | same | same | drawn as text | multipart, not `from_form` |

| Finding | Evidence |
|---|---|
| A submit never carries null: both web renderers keep only strings, bools, numbers and lists | `web/src/render/kind/form.ts:89-96`, `web/react/src/kinds/form.ts:43-51` |
| The desktop drops a null and skips a hidden field | `crates/blocks-desktop/src/draw/form.rs:192`, `:168` |
| SwiftUI sends a field's start value and its edits, all strings, bools, numbers or lists; a field with neither is left out | `swift/Sources/BlocksUI/Drawn.swift:129`, `Part/Fields.swift:65`, `Field/FieldRowView.swift:91-98` |
| An empty secret is left out everywhere | `web/src/render/field/_input.ts:19`, `web/react/src/fields/secret.ts:7`, `swift/.../Field/SecretField.swift:4`, desktop `form.rs:154` |
| A post is all strings; an unticked box and an unticked row's amount are not posted | `crates/blocks/src/wire.rs:325`, `site/field/toggle.rs:7`, `site/field/tick.rs:30` |
| A live form sends only the field that changed | `form.ts:19`, React `kinds/form.ts:59`, `Part/Fields.swift:33`, desktop `form.rs:190` |
| A live edit is a string, bool, number or list, never null | `web/src/render/field/_input.ts:18`, `toggle.ts:10`, `slider.ts:30`, `picker.ts:16`, `tick.ts:25` |
| `Action` keeps a null a button's own `values` carried: the server wrote it | run: `{"values":{"note":null}}` parses, `note` is `Null` |
| React hands its host `values: null` for a tap, a menu entry or a form's second button with no values; `Action` refuses it | `web/react/src/act.ts:78` and `:95`, `menu.ts:20`, `web/react/test/frame.test.ts:88`; run: `invalid type: null, expected a map` |

So, for a form's fields:

- **Null is not sent.** The only null a handler can meet in `values` is one the server wrote into a button, or an
  unknown-type field whose `value` was written as null (`swift/.../Field/FieldRow.swift:67`).
- **Left out is common, and means "nothing"**: an empty secret, an untouched field in SwiftUI and React, an unpicked
  segment, an unticked box in a post. The same empty text field is `""` from HTML and left out from SwiftUI.
- **In a live form, left out means "not this field"**, which is a different thing from blank.

## Options

**The trait.**

| | Option | Verdict |
|---|---|---|
| A | `T: DeserializeOwned` from the values, with serde | no: `"8"`, `"on"` and a left-out toggle do not parse; the first error hides the rest; nothing ties it to the field list |
| B | `FromValues` with `from_values` only; the field list a separate inherent function | no: two things a hand-written impl can let drift |
| C | `FromValues` with `fields()` and `from_values()`; each value read by `FromField<K>`, `K` the field type | **yes** |

**Null and left out.**

| | Option | Verdict |
|---|---|---|
| A | three states for every field (left out, null, value), `Sometimes<Option<T>>` everywhere | no: a submit cannot tell them apart; a handler would behave differently per renderer |
| B | left out, null and blank are one "nothing"; `Option<T>` takes it | **yes**, for a submitted form |
| C | B, plus `Sometimes<T>` that tells left out from the rest | **yes**, for a live form only |

**A field type that cannot hold the Rust type.**

| | Option | Verdict |
|---|---|---|
| A | a parse error at the first submit | no: it is known at build time |
| B | a compile error from the trait bound `T: FromField<K>` | **yes**: rustc's own error, with a message that names both |

**Where a field type's reading rules live.**

| | Option | Verdict |
|---|---|---|
| A | one file in `input` listing every field type | no: a second central list every new field type's PR edits |
| B | in each type's own file under `kind/field/`, behind the feature | **yes**: `docs/fields.md`'s one file per type holds |

**The attributes.**

| | Option | Verdict |
|---|---|---|
| A | one attribute key per field option, known to the macro | no: a third copy of every builder, to drift |
| B | `key = value` is the builder's own setter; the type word is the type's name | **yes**: the macro knows no field type and no setter, rustc checks both |

## Decision

1. **One trait, two methods.** `FromValues` has `fields()` and `from_values(&Fields)`. The derive builds each field
   once and uses it in both. Shapes: `shapes.md`.
2. **It reads values, not an action.** `&Fields` is what `Action.values` and `model::own` both give.
3. **Each value is read by `FromField<K>`**, `K` being the field type (`TextField`, `SliderField`). A Rust type
   reads only from the field types it is implemented for; anything else is error E0277 at build time.
4. **Nothing is one case.** Left out, null, a blank string, an empty list and a tick's `false` are "the field holds
   nothing". A plain type is then `Required`; `bool` is false; `Option<T>` is `None`.
5. **`Sometimes<T>` exists, for live forms.** `Unsent` when the action does not name the field, else `Sent`. A
   submitted form never needs it.
6. **Readers are lenient across renderers**: a number reads from digits, a bool from `"on"`, so one struct reads
   JSON from four renderers and a static page's post.
7. **A field refuses what it would not send**: a slider a number off its track, a picker text outside its options.
8. **Every finding is kept, by field name.** `Invalid::onto` puts each on its field as `error` and puts back what
   was typed (never a secret). An app's own finding goes through `Invalid::say`. Built-in words are English and Thai.
9. **The derive is `#[derive(FromValues)]` in a new crate `blocks-macros`**, with one attribute, `#[input(..)]`
   (`shapes.md`). It uses `syn` 3, `quote` and `proc-macro2`, the versions and features `serde_derive` already
   resolves: no new package in any lock file but `blocks-macros` itself.
10. **One feature, `input`**, on `blocks`: it turns on the trait, the readers and the optional `blocks-macros`
    dependency. Off, the crate is today's source.
11. **The tests need no new dependency**: the mismatch is a `compile_fail` block in `docs/input.md`
    (`boundaries.md`, Tests).

## Consequences

- A handler cannot read a field the form does not have, or read it as a type its field cannot send.
- A handler behaves the same on every renderer for an empty field. It cannot tell `""` from left out, by design.
- A `String` field is required. An optional one is `Option<String>`; there is no "empty string allowed" form.
- Default and wasm builds: no new dependency and no new code. `demo/client/Cargo.lock` shows an optional dependency
  that is off never reaches a dependent's lock (it has no `schemars`). The `targets` and `client` gates are untouched.
- `blocks` on crates.io then depends on `blocks-macros`, so it is a third published crate, published first.
  The name is free: `index.crates.io` answers 404 for `blocks-macros` today. Its trusted publisher is added in its crates.io
  Settings page, which exists only once the crate does, so the first publish is by hand: open question 1.
- The derive names `::blocks::` paths: an app that renames the `blocks` dependency cannot use it.
- A new field type must say what it sends before `--all-features` builds. That is one more thing per type, in its
  own file.
- The PR needs a For apps line and three lines in `.gatekeeper/deps.toml` (below); the issue's spec is their OK.

## Not in this issue

- A struct's current values as the fields' start values (an edit form). `FromField` reads one way; a `ToField` can
  be added later without changing it.
- Client-side `checks` written from the struct (required, range).
- An enum derive for a picker's options: an app implements `FromField<PickerField>` by hand (`usage.md` part 9).
- Options that come from data at run time: the app sets them on the field `fields()` returns and checks them itself.
- `Action` reading `values: null` (open question 2). It is one tolerant read in `wire.rs`, and no schema change.
- TS and Swift tests that pin what each field sends. The table above is evidence, not yet a cross-language fixture.

## Slices, in one PR

| | Slice | Builds | Lines, about |
|---|---|---|---|
| S1 | the reading rules | `kind/sent.rs`; the impls in the nine `kind/field/<type>.rs`; `Field`'s `keep` and `error` in `fields!`; `input.rs` with `Read`, `Invalid`, `FromValues`; the `input` feature; tests with a hand-written impl | 300 |
| S2 | the derive | `crates/blocks-macros`; the re-export; the same tests through `#[derive(FromValues)]`; `docs/input.md` and its `compile_fail` block; the layers and the `deps.toml` lines | 250 |
| S3 | the release wiring | `blocks-macros` first in `scripts/publish.sh` and `scripts/package.sh`; `ci/package/blocks-macros.txt`; `scripts/publish.test.sh`; `docs/consume/registry.md` names the third crate | 20 |

## Hot files

None is converted here. `drover hotspots blocks` lists `Cargo.toml`, `Cargo.lock`, `scripts/publish.sh` and
`scripts/publish.test.sh`, hot from release bumps; this PR touches each once:

- `Cargo.toml`: four lines in `[workspace.dependencies]`. The `blocks-macros` version pin goes there, not in
  `crates/blocks/Cargo.toml`, so a release bump edits no new file.
- `Cargo.lock`: regenerated by `cargo check --workspace --all-features`, never hand-merged. It gains the
  `blocks-macros` package and one line under `blocks`.
- `scripts/publish.sh`, `scripts/publish.test.sh`: one more name in the crate loop and its expected calls.
- `crates/blocks/src/kind/field/mod.rs`, `crates/blocks/src/lib.rs`, `.drover/arch.toml`: already `shared`.

## The lines the impl lane adds

`.drover/arch.toml`:

```toml
[[layer]]
name = "input"
paths = ["crates/blocks/src/input.rs"]
mods = ["crate::input", "blocks::input"]
may_use = ["kind"]

[[layer]]
name = "macros"
paths = ["crates/blocks-macros/src/**"]
mods = ["blocks_macros"]
may_use = ["input"]
```

`.gatekeeper/deps.toml`, under `[cargo]`:

```toml
proc-macro2 = "the token types of the FromValues derive, in blocks-macros only; already built for serde_derive"
quote = "writes the FromValues derive's output, in blocks-macros only; already built for serde_derive"
syn = "parses the struct the FromValues derive is on, in blocks-macros only; serde_derive's version and features"
```
