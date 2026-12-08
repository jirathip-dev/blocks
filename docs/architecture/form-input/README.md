# Typed form input: one struct for a form's fields and its handler's values (#793)

## Summary

Decision: one struct is both a form's fields and what its handler reads. No renderer's form sends null; an empty
field is blank or left out, depending on the renderer, so all three read as "nothing". Option covers a submitted
form; Sometimes is only for a live form, which sends one field per action. A wrong field type does not compile.
Slices: three in one PR, about 570 lines: the reading rules, the blocks-macros derive behind an input feature, release wiring.
Open questions: (1) blocks-macros needs its first crates.io publish and trusted publisher from you before the next
tag: OK? (2) React hands its host null values, which Rust's Action refuses: file a follow-up bug?

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: the struct, the screen, the handler and its redraw, a live form, a model-written form, a post, a mismatch |
| `adr.md` | the question, the wire today with evidence, five options tables, the decision in eleven parts, consequences, what is left out, the slices, hot files, the `arch.toml` and `deps.toml` lines |
| `shapes.md` | the traits and types, how one field is read, what each field type sends, the words, the derive's attributes, what it writes, the manifests |
| `boundaries.md` | which module may call which, the feature gate, two statecharts, the tests |

## The path in one picture

```
struct SignUp { email: String, seats: u32, .. }      #[derive(FromValues)]
        │                                  │
        ▼ SignUp::fields()                 ▼ SignUp::from_values(&action.values)
   Form::new(..) ──▶ a renderer ──▶ Action.values ──▶ Ok(SignUp)   the handler acts
        ▲                                         └─▶ Err(Invalid) every misfit, by field
        └──────────── no.onto(SignUp::fields(), lang): errors on their fields, what was typed kept
```

## The two open questions

1. **The first publish.** `blocks` on crates.io will depend on `blocks-macros`, so it must be published too, first.
   A trusted publisher is added in a crate's own Settings page (`docs/consume/registry.md`, the step done for the
   two crates of today), and that page exists only once the crate does. Recommended: after this merges and before the next tag, publish `blocks-macros` once by
   hand at the workspace version and add its trusted publisher; `scripts/publish.sh` then skips a version that is
   already there. Until then a tag's release job stops at `blocks-macros`, before `blocks`.
2. **React's `values: null`.** Found while reading the wire, outside this issue: `web/react/src/act.ts:78` hands a
   host `values: null` for a tap, a menu entry or a form's second button that has no values (a `button` block
   sends `{}`), and `serde_json::from_str::<Action>` refuses it (run below). A host that forwards React's object to
   a Rust server gets a parse error on those. Recommended: a follow-up bug issue; the fix is one tolerant read in
   `wire.rs`.

## Where each ask of the issue is answered

| The issue asks | Where |
|---|---|
| the `FromValues` trait's shape | `shapes.md`, The traits and types; `adr.md` decision 1 to 3 |
| left out and null on the wire today, with evidence | `adr.md`, The wire today |
| whether `Sometimes<T>` is needed | `adr.md` decision 4 and 5; `usage.md` part 5 |
| the derive's attributes | `shapes.md`, The derive's attributes |
| the feature gate; no dependency or size in default and wasm builds | `boundaries.md`, The feature gate; `adr.md`, Consequences |
| parse errors as per-field form errors | `adr.md` decision 8; `usage.md` part 4 |
| a field-type mismatch | a compile error: `adr.md` decision 3; `usage.md` part 8 |
| the tests | `boundaries.md`, Tests |
| no transport in `crates/blocks` | `boundaries.md`, Which module may call which |

## What was read

blocks at `fa22c5ca6`: `wire.rs`, `kind/field/`, `kind/macros.rs`, `kind/core/form.rs`, `behave.rs`,
`model/mod.rs`, the form and field views of the four renderers and the static page, `docs/fields.md`,
`docs/model.md`, `docs/client-built.md`, `docs/consume/registry.md`, the `targets`, `client` and `test` gates,
`scripts/publish.sh`, `Cargo.lock` and `demo/client/Cargo.lock`.

## What was run

In a scratch crate outside the repo, with `blocks` as a path dependency and `serde_json`, rustc 1.99.1.

How `Action` reads null and a post (each case's two output lines joined):

```
OK   {"screen":"s","action":"a"} -> values {}
ERR  {"screen":"s","action":"a","block":null,"values":null} -> invalid type: null, expected a map at line 1 column 53
OK   {"screen":"s","action":"a","values":{"note":null,"n":8,"t":"8","ok":true}} -> values {"n":8,"note":null,"ok":true,"t":"8"}
FORM _screen=s&_action=save&name=Ada&ack=on&size=110 -> values {"ack":"on","name":"Ada","size":"110"}
FORM _screen=s&_action=save&name= -> values {"name":""}
```

The prototype (the reading rules and one derived impl written by hand, removed once `crates/blocks/src/kind/sent.rs` built them) as its `src/main.rs`, exit 0:

```
html              Ok(SignUp { email: "a@b.c", seats: 8, updates: true, plan: "team", note: None, ada: None })
swift, untouched  Ok(SignUp { email: "a@b.c", seats: 8, updates: false, plan: "team", note: None, ada: None })
static post       Ok(SignUp { email: "a@b.c", seats: 8, updates: true, plan: "team", note: None, ada: Some("7.5") })
a null            Ok(SignUp { email: "a@b.c", seats: 8, updates: false, plan: "team", note: None, ada: None })
three misfits     Err([("email", Required), ("seats", Whole), ("plan", Choice)])
off the track     Err([("seats", Range)])
live {"size":110} Ok(Settings { size: Sent(110), name: Unsent })
live {"name":""} Ok(Settings { size: Unsent, name: Sent(None) })
live {"name":"Ada"} Ok(Settings { size: Unsent, name: Sent(Some("Ada")) })
live {"size":""} Err([("size", Required)])
drawn {"type":"text","name":"email","label":"Email","value":"ada","placeholder":"you@example.org","error":"That email is taken"}
drawn {"type":"slider","name":"seats","label":"Seats","min":1,"max":50,"error":"ต้องเป็นจำนวนเต็ม"}
drawn {"type":"toggle","name":"updates","label":"Updates","value":true}
drawn {"type":"picker","name":"plan","options":["free","team"],"error":"ไม่อยู่ในตัวเลือก"}
```

With `r.take::<u32, _>("seats", &ToggleField::new("seats"))` added, the build fails with
`error[E0277]: a `ToggleField` does not send a `u32``.

Also run: `cargo tree -p serde_derive -e features` (`syn` 3.0.10 with `clone-impls`, `derive`, `parsing`,
`printing`); `drover hotspots blocks`; `index.crates.io` for the two crate names (404 for `blocks-macros`).

Not run: the derive itself (no macro was written), the wasm size (the default build does not change), and the
`docs/input.md` doctest wiring.
