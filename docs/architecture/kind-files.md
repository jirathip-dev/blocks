# One file per kind: the module rules

Files that every kind edits become merge conflicts. These rules keep a new kind, a new style option or a new
feature in a file of its own. `arch.toml` holds the limits and the frozen and generated lists; arch-check
enforces them.

## A kind is its own files

- A kind is one file per renderer and one per test suite, each in a folder named `kind`: `web/src/render/kind/`,
  `web/test/kind/<kind>.test.ts`, `crates/blocks/src/site/kind/<kind>.rs`, `crates/blocks/tests/site_<kind>.rs`,
  `swift/Sources/BlocksUI/Kind/<Kind>.swift` and `swift/Tests/BlocksTests/Render/<Kind>Tests.swift`. What two
  kinds share lives outside that folder (`web/src/css/base/`, `swift/Sources/BlocksUI/Part/`).
- The styles are `web/src/css/`: `base/`, `kind/<kind>.css`, `shell/`, `look/`, joined in that order inside the
  one `@layer blocks`. No nested cascade layers: they would change which rule wins.
- A kind's own fit rule and fallback sit in the kind's file (`impl Fit`), so the screen check names no kind. The
  screen rules that read a raw `type` string stay in `built.rs`, mirrored by `web/src/core/check.ts` and held
  equal by `fixtures/check`.

## A fact is written once

- A fact about a kind (that it exists, its role, its name, where its children sit, which view draws it) is
  written once, in the crate. Every other language gets it from `just gen`: `web/src/gen/kinds.ts`,
  `BlocksUI/Gen/Kinds.swift`, `Blocks/Gen/Kinds.swift`. A kind file that names no kind, or a kind with no
  file, fails the generator.
- A test that needs every kind walks the generated list. No test states a number of kinds or of fixtures.
- A style option that restyles a part is a file in `theme/axis/`; each row says what it lands on (a finish, the
  page, or a list of kinds). The CSS writer and the generators loop over `AXES` and name no option.
- The generator is `codegen/`, one file per area and one per output; each returns its files as paths and text,
  and `mod.rs` writes them.

## Shared files have a limit

- A file that is one concern, not a list, is marked `shared` under a size limit set just above its size when it
  was marked. When it is full, the next feature goes in a new file beside it. Only an ADR adds a `shared` line.
- `docs/schema.md` is frozen: a first paragraph and a table of links to `docs/schema/`. A new subject is a file
  in `docs/`.
- `arch-baseline.txt` is frozen: a change may lower or delete a line and may not add one. A new size offender is
  shrunk or given its own `[[size]]` rule in `arch.toml`, where a reviewer reads it.
- `arch.toml`, the rules file and the `justfile` stay single files (their tools read one path), each under its
  own limit.
