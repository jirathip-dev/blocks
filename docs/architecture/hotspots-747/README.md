# hotspots: week of 2026-12-07 (#747)

## Summary

Decision: 7 of the 15 busy files are lists that grow by an entry per change (desktop stage tests, the right-to-left
sample, guard tests, the parity list, theme CSS tests, two docs): each becomes a folder, one file per entry. 2 hold
a hand-kept number or name list the generator now writes. 6 are one concern each already: a size limit only.
Slices: five, one PR each: 0 limits only; 1 desktop tests; 2 guard; 3 theme; 4 docs (after 2).
Open questions: one. Two guard rules written at once can take the same version number and still merge (so today,
unchanged here). File a follow-up check? I recommend yes.

`adr.md` holds the cause per file, the options, the decision, its consequences and the exact `arch.toml` lines.

## How a change reads afterwards

Each line is a change that edits a busy file today, and the files it edits after its slice.

| The change | Today | Afterwards |
|---|---|---|
| draw a kind in egui (`toast`) | `draw/toast.rs`, a test appended to `tests/stage.rs`, a line in `rtl/screen.json`, the kind list in `stage.rs`, lines out of `known.txt` | `draw/toast.rs`, `tests/stage/toast.rs` and its `mod` line, `rtl/kind/toast.json`, delete `ci/parity/known/egui/toast.txt` |
| add a guard rule (`lint/nav-depth`) | `rules/nav_depth.rs`, its fixtures, `VERSION` in `guard/mod.rs`, three counts and a test in `tests/guard.rs`, a row in `docs/guard.md` | `rules/nav_depth.rs` (its `since` is the new version), its fixtures, `tests/guard/nav_depth.rs` and its `mod` line when it needs more than the fixture |
| add a style option (`page`) | `theme/axis/page.rs`, a field in `style.rs`, the `pub use` in `theme/mod.rs`, a test and a name in `tests/theme_css.rs` | `theme/axis/page.rs`, the field in `style.rs`, `fixtures/styles/plain-page.json`, `tests/theme_css/axis_page.rs` and its `mod` line |
| a renderer reads a field it skipped | a line out of `ci/parity/known.txt` | a line out of `ci/parity/known/<renderer>/<kind>.txt` |
| add a field no renderer reads yet | four lines in `known.txt` | one line in each `ci/parity/known/<renderer>/<kind>.txt` |
| change how a release is published | `docs/consume.md` | `docs/consume/releases.md` |
| a guard config key | `docs/guard.md` | `docs/guard/setup.md` |
| a new part on a row (a progress bar) | `Kind/Row.swift` | `Kind/Row+Bar.swift` once `Row.swift` is at its limit |

A new rule's test, as it reads in its own file:

```rust
#[path = "support/guard.rs"]
mod support;
use support::{lint_file, at_and_detail};

#[test]
fn nav_depth_names_the_chain_of_bars() {
    let seen = lint_file("fixtures/guard/bad/lint/nav-depth.json");
    assert_eq!(at_and_detail(&seen), [("screen#s/nav#third", "sidebar > nav > nav")]);
}
```

A kind's stage test, as it reads in its own file:

```rust
mod support;
use support::{staged, taps};

#[test]
fn a_click_on_a_toasts_undo_sends_its_action() {
    let mut stage = staged(support::json("fixtures/blocks/toast.json"));
    assert_eq!(taps::click(&mut stage, "Undo").actions, ["unarchive"]);
}
```

The helper names are examples; the rule is that a kind's file names only its kind and `support`.

## The layout

```
crates/blocks-desktop/tests/stage/
  main.rs                   the one test binary: a mod line per file and the tests that name no kind; under a limit
  <kind>.rs                 one kind's behaviour (row.rs, toast.rs, pictures.rs)
  support/                  the helpers two files share (pass, tap, click, key), split by need
crates/blocks-desk/tests/rtl/
  screen.json               the screen the two PNGs show; under a limit, never grows
  kind/<kind>.json          one right-to-left block per kind egui draws natively
crates/blocks/tests/guard/, crates/blocks/tests/theme_css/
  guard/main.rs             one test binary: a mod line per file and the rule-table tests, no counts; under a limit
  guard/<rule or topic>.rs  one rule's own behaviour (format_mixed.rs, explore.rs, parity.rs)
  theme_css/main.rs         one test binary: a mod line per file and the tests that walk every option; under a limit
  theme_css/axis_<axis>.rs  one option's own CSS (axis_page.rs, axis_figures.rs)
ci/parity/known/<renderer>/<kind>.txt     the fields that renderer does not read of that kind
docs/guard.md, docs/consume.md            a first paragraph and a table of links; frozen
docs/guard/<area>.md, docs/consume/<area>.md
```

The file shapes:

| File | Shape |
|---|---|
| `ci/parity/known/<renderer>/<kind>.txt` | a line per field: `<field> #<issue>`. `<renderer>` is one of the test's `RENDERERS` (`html`, `react`, `swift`, `egui`). No empty file: the last line out deletes the file |
| `rtl/kind/<kind>.json` | one `Block` whose `type` is `<kind>`, its text Hebrew or Arabic |
| `docs/guard/` | `setup.md`, `commands.md`, `ratchet.md`, `ci.md`, `catalogs.md`, `harness.md`, `raw-ui.md`, `parity.md` |
| `docs/consume/` | `install.md`, `npm.md`, `swift.md`, `releases.md`, `registry.md`, `compat.md` |

The guard version, written by the generator into `guard/rules/mod.rs` beside the table it already writes:

```rust
pub const VERSION: u16 = newest(&TABLE);

const fn newest(rules: &[&Rule]) -> u16 {
    match rules {
        [] => 0,
        [first, rest @ ..] => {
            let rest = newest(rest);
            if first.since > rest { first.since } else { rest }
        }
    }
}
```

`Rule` keeps its shape (`id`, `severity`, `since`, `what`, `fix`), and so does a baseline's `guard` number. Today the
newest `since` is 14 and `VERSION` is 14: nothing an app sees changes.

The theme's options, written by the generator into `theme/axis/mod.rs` beside `AXES`:

```rust
pub use page::Backdrop;
pub use type_::TypeDesign;
```

one line per axis file, its type read from the file's `pick!`. `theme/mod.rs` then says `pub use axis::*;`.

## Boundaries

| Who | May | May not |
|---|---|---|
| `stage/<kind>.rs`, `guard/<rule>.rs`, `theme_css/axis_<axis>.rs` | use the crate's public API and the folder's helpers | import another test file; state how many kinds, rules or fixtures exist |
| `stage/main.rs`, `guard/main.rs`, `theme_css/main.rs` | walk the generated table or a fixture folder | name one kind, rule or option; grow past the limit |
| `rtl/kind/` | be the list of kinds egui draws natively: the test fails on a kind with no file and on a file whose kind is not drawn | hold two kinds in one file |
| the parity test (`guard/parity.rs`) | read `ci/parity/known/`; nothing else reads it | accept a renderer folder outside `RENDERERS`, an empty file or a line twice |
| a rule file | set its own `since` | name `VERSION` |
| `guard/mod.rs`, `theme/mod.rs` | re-export what the generated list beside them names | name a rule, a version number or an axis |
| a guard doc | name a rule by its id and link `skill/blocks/rules.md` | copy a rule's row (a ban in `arch.toml`) |

No layer in `arch.toml` changes. Nothing here holds state, so there is no statechart.

## Slices

Each is one PR and adds its own `arch.toml` lines (`adr.md`, last section). They share only `arch.toml`.

| Slice | Does | Done when |
|---|---|---|
| 0 limits | marks the 6 one-concern files `shared`, each under a size limit | arch-check passes; no other file changes |
| 1 desktop | `stage.rs` split by kind with the kind-list test deleted; `rtl/kind/` with the per-kind test; `screen.json` cut to what the PNGs show | `cargo test -p blocks-desktop -p blocks-desk` passes with the PNGs unchanged |
| 2 guard | `VERSION` generated; `guard.rs` split with its counts gone; `known.txt` to `ci/parity/known/` | `cargo test -p blocks --test guard` passes; `just gen` writes nothing new; `skill/blocks/rules.md` unchanged |
| 3 theme | the generated re-exports; `theme_css.rs` split, its style list read from `fixtures/styles/` | `cargo test -p blocks --test theme_css` passes; `fixtures/css/` unchanged |
| 4 docs | `docs/guard/`, `docs/consume/`, the two indexes, the rule rows removed; two lines of `.drover/rules.md` and two of `docs/README.md` reworded | every relative link resolves; the site's tests pass |
