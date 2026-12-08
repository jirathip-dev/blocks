# ADR: the 15 busy files of the week of 2026-12-07 (#747)

## Summary

Decision: 7 of the 15 busy files are lists that grow by an entry per change (desktop stage tests, the right-to-left
sample, guard tests, the parity list, theme CSS tests, two docs): each becomes a folder, one file per entry. 2 hold
a hand-kept number or name list the generator now writes. 6 are one concern each already: a size limit only.
Slices: five, one PR each: 0 limits only; 1 desktop tests; 2 guard; 3 theme; 4 docs (after 2).
Open questions: one. Two guard rules written at once can take the same version number and still merge (so today,
unchanged here). File a follow-up check? I recommend yes.

## The question

The report lists 15 files that 5 to 13 of the last 103 merged PRs edited. For each: why do unrelated PRs meet in
it, and what layout stops that?

## Why each file is busy

Read from each file's commits since 2026-11-23.

| File | PRs | What the PRs did to it | Class |
|---|---|---|---|
| `crates/blocks-desktop/tests/stage/main.rs` | 13 | each egui kind appended its tests (848 lines, limit 1000) and edited a hand-kept list of drawn kinds | list |
| `crates/blocks-desk/tests/rtl/screen.json` | 9 | each egui kind added one line: its right-to-left block | list |
| `crates/blocks/tests/guard/main.rs` | 9 | each rule bumped three counts (`RULES.len()`, the lint count, the pairs judged) and some appended a test | list |
| `ci/parity/known.txt` | 8 | lines out as a renderer reads a field, lines in with a new field | list |
| `crates/blocks/tests/theme_css/main.rs` | 5 | each style option appended its test and its fixture's name | list |
| `docs/guard.md` | 9 | each rule copied its row in; config keys; CI text | doc of 9 areas |
| `docs/consume.md` | 7 | the release and publish text, six times; the rest is how an app installs | doc of 6 areas |
| `crates/blocks/src/guard/mod.rs` | 6 | `VERSION` bumped by hand, in 10 of its last 11 commits | hand-kept number |
| `crates/blocks/src/theme/mod.rs` | 5 | the `pub use axis::{…}` line gained a name per option | hand-kept list |
| `web/test/hooks.test.ts`, `web/test/site.test.ts` | 5, 5 | `kinds.length, 76`: a count bumped per kind. #744 replaced it with a read of `fixtures/built/every.json` | fixed already |
| `swift/…/Kind/Card.swift`, `Kind/Row.swift`, `crates/blocks-desktop/src/draw/card.rs` | 5, 5, 5 | features of that one kind: a divider, a menu, a tap, a progress bar. No conflict predicted, no update round | one concern |
| `.gatekeeper/config.toml` | 5 | the pin, a budget, a leg, a switch: gatekeeper reads one path (27 lines) | one concern |

## Options

**The three test files** (`stage.rs`, `guard.rs`, `theme_css.rs`).

- A. One test file per entry beside the old one (`stage_<kind>.rs`), each its own test binary; helpers in
  `tests/support/`. The repo already does this twice (`site_*.rs`, `theme_*.rs`). Cost: one link per file.
- B. One binary whose `mod` list the generator writes. One link, but a new generated file and a build step
  between adding a test file and running it.
- C. Leave them and raise the limit. `stage.rs` grew about 560 lines in these two weeks and has 150 left.

**The guard version.**

- A. Generated: the newest `since` in the rule table. The rule's own file is the only place a number is written.
- B. A count of rules. Wrong: `since` could no longer be compared with a baseline's number.
- C. Leave the constant. Every rule PR keeps editing the same line.

**The parity list.** By renderer then kind, by kind only, or one file per renderer. Renderer lanes for one kind run
side by side (terminal's HTML, egui and SwiftUI views were three PRs in one week), so per kind only would still
have them meet.

**The docs.** A frozen index with a folder per doc (as `docs/schema.md` has), or one new `docs/release.md` and
`docs/guard-rules.md`. The second leaves two files that every release or rule change still edits.

**The kind files** (`Card.swift`, `Row.swift`, `draw/card.rs`). Split each by part now, or leave them under a limit.
They are already one file per kind, their PRs changed different lines and none conflicted.

## Decision

1. **Per-entry test files, option A.** A test that names one kind, rule or style option lives in
   `stage_<kind>.rs`, `guard_<rule>.rs` or `theme_axis_<axis>.rs`. The old file keeps only the tests that walk the
   whole table or folder, and is `shared` under a limit just above what is left, so a new entry's test does not
   fit. The modules `stage.rs` pulls in today (`lines/`, `table/`, `pictures/`) and `guard/parity.rs` become
   `stage_lines.rs`, `stage_table.rs`, `stage_pictures.rs` and `guard_parity.rs`.
   Amended at build: the gatekeeper `rust/build-shape` gate caps test binaries per crate, so each area is one
   binary, `tests/stage/main.rs`, `tests/guard/main.rs` and `tests/theme_css/main.rs`, and each entry's file sits
   in that folder (`tests/stage/<kind>.rs`, `tests/guard/<rule>.rs`, `tests/theme_css/axis_<axis>.rs`) with one
   `mod` line in its `main.rs`; the helpers sit beside them (`stage/support/`, `guard/repo.rs`,
   `theme_css/theme.rs`). The `.drover/arch.toml` lines below use those paths.
2. **No test states a count of a growing set.** In `guard.rs`, `RULES.len() == 64`, the lint count, the catalog
   count and `judged == 36` go: each sits beside a comparison of the table with a fixture folder, which proves
   more. Where a count guarded an empty walk, a not-empty check replaces it.
3. **The hand-kept list of kinds egui draws is deleted.** `rtl/kind/<kind>.json` takes its job: a kind in
   `kinds()` with no file fails, and a file whose kind is not in `kinds()` fails, so a kind cannot quietly go back
   to its fallback. Each file is drawn alone with the right-to-left fonts and must pass the order check, which
   today only the first screenful of `screen.json` does.
4. **`rtl/screen.json` is the PNG's screen only**: it keeps the blocks the 390 by 844 shots show and is `shared`
   under its line count. If the PNGs differ after the cut, the slice blesses them again and says so in its PR.
5. **The guard version is generated, option A.** `rules/mod.rs` (generated already) gains `VERSION`, the newest
   `since`; `guard/mod.rs` re-exports it. A new rule, or a rule made stricter, sets its `since` one above the
   version `skill/blocks/rules.md` prints.
6. **The theme's option types are re-exported by the generated `axis/mod.rs`**; `theme/mod.rs` names no option.
   `theme_css.rs` reads the style names from `fixtures/styles/*.json` in place of its hand-kept list.
7. **The parity list is `ci/parity/known/<renderer>/<kind>.txt`**, a line per field. `known.txt` is deleted and
   frozen. The test's messages name the file to edit.
8. **`docs/guard.md` and `docs/consume.md` become frozen indexes** over `docs/guard/` and `docs/consume/`. Their
   paths stay: the crate's and the package's homepage, the site and the skill link them.
9. **A guard doc does not copy a rule's row.** The rows in `docs/guard.md` repeat each rule's `what` and `fix`,
   which `just gen` already writes into `skill/blocks/rules.md`. They are removed; the docs name a rule by id and
   link the table. Three bans keep them out.
10. **The 6 one-concern files stay as they are**, `shared` under a limit just above today's size. When a kind's
    file is full, its next part goes beside it: `Kind/Row+<Part>.swift`, `draw/card/<part>.rs` (the parity test
    reads both as that kind already). The two web tests need nothing more: #744 removed their count.

## Consequences

- A new egui kind, guard rule or style option edits no file another such PR edits, except `style.rs` for an option
  (one field; `shared` already).
- About 14 more test binaries in `blocks-desktop` and 11 in `blocks`, each a link. If the `test` gate's time grows
  by more than a minute, option B is the fallback; the per-entry files stay as they are and only the list is added.
- Drawing each right-to-left block alone may show an order fault the tall sample hid below its first screen. Such
  a fault is a bug: slice 1 fixes it.
- The limits bite. The next feature that does not fit `Row.swift` (190 lines) starts `Row+<Part>.swift` in its own
  PR. That is the rule `docs/architecture/kind-files.md` already states for a shared file.
- `docs/guard.md` loses its rule tables. An app owner reads rules in `skill/blocks/rules.md`, which cannot be stale.
- `.drover/rules.md` says "prose goes in docs/guard.md" and "an Incorrect/Correct pair in docs/guard.md". Slice 4
  rewords both lines: the prose is `docs/guard/`, and the pair is the rule's files in `fixtures/guard/bad/` and
  `fixtures/guard/fixed/`, which is where the generator has read them since #403.
- Not converted, because not on the report: the same kind of count in `web/test/pages/showcase.test.ts`
  (`files.length, 56`) and `crates/blocks/tests/theme_finish.rs` (`names.len(), 16`).

## Open question

Two rule PRs written at the same time both take the next guard number. Both bump `VERSION` from 14 to 15, git
merges two identical edits without a conflict, and both rules say `since: 15`. An app pinned between the two
merges has baselines at 15, so the second rule's findings count as baseline growth, not as a new rule's. This is
true today and this ADR leaves it as it is. A check against the base would close it: a PR that adds or changes a
`since` must set it above the base's version. I recommend a follow-up issue for it, outside these slices.

## The `arch.toml` lines

Each slice adds its lines in the PR that converts its files. `frozen` and `shared` lines go inside the existing
arrays; the tables go at the end of the file. Where a limit is for a file the slice shrinks, the slice sets it to
that file's line count rounded up to the next ten, and never above the number here.

**Slice 0, limits only**

```toml
shared = [
    ".gatekeeper/config.toml",
    "web/test/hooks.test.ts", "web/test/site.test.ts",
    "swift/Sources/BlocksUI/Kind/Card.swift", "swift/Sources/BlocksUI/Kind/Row.swift",
    "crates/blocks-desktop/src/draw/card.rs",
]

[[size]]
paths = [".gatekeeper/config.toml"]
max_file_lines = 35

[[size]]
paths = ["crates/blocks-desktop/src/draw/card.rs"]
max_file_lines = 50

[[size]]
paths = ["web/test/hooks.test.ts"]
max_file_lines = 125

[[size]]
paths = ["swift/Sources/BlocksUI/Kind/Card.swift"]
max_file_lines = 150

[[size]]
paths = ["swift/Sources/BlocksUI/Kind/Row.swift"]
max_file_lines = 190

[[size]]
paths = ["web/test/site.test.ts"]
max_file_lines = 245
```

**Slice 1, desktop**

```toml
shared = ["crates/blocks-desktop/tests/stage/main.rs", "crates/blocks-desk/tests/rtl/screen.json"]

[[collect]]
dir = "crates/blocks-desktop/tests/stage"
glob = "*.rs"

[[collect]]
dir = "crates/blocks-desk/tests/rtl/kind"
glob = "*.json"

[[size]]
paths = ["crates/blocks-desk/tests/rtl/screen.json"]
max_file_lines = 41

[[size]]
paths = ["crates/blocks-desktop/tests/stage/main.rs"]
max_file_lines = 260
```

**Slice 2, guard**

```toml
frozen = ["ci/parity/known.txt"]
shared = ["crates/blocks/tests/guard/main.rs", "crates/blocks/src/guard/mod.rs"]

[[collect]]
dir = "crates/blocks/tests/guard"
glob = "*.rs"

[[collect]]
dir = "ci/parity/known"
glob = "*/*.txt"

[[size]]
paths = ["crates/blocks/src/guard/mod.rs"]
max_file_lines = 100

[[size]]
paths = ["crates/blocks/tests/guard/main.rs"]
max_file_lines = 290
```

`crates/blocks/src/guard/rules/mod.rs` is in `generated` already; `generate = "sh scripts/arch-gen.sh"` is unchanged.

**Slice 3, theme**

```toml
shared = ["crates/blocks/src/theme/mod.rs", "crates/blocks/tests/theme_css/main.rs"]

[[size]]
paths = ["crates/blocks/src/theme/mod.rs"]
max_file_lines = 45

[[size]]
paths = ["crates/blocks/tests/theme_css/main.rs"]
max_file_lines = 170
```

`crates/blocks/src/theme/axis/mod.rs` is in `generated` already.

```toml
[[collect]]
dir = "crates/blocks/tests/theme_css"
glob = "axis_*.rs"
```

**Slice 4, docs**

```toml
frozen = ["docs/guard.md", "docs/consume.md"]

[[collect]]
dir = "docs/guard"
glob = "*.md"

[[collect]]
dir = "docs/consume"
glob = "*.md"

[[ban]]
pattern = "| `lint/"
paths = ["docs/guard.md", "docs/guard/**"]
reason = "a rule's row is generated into skill/blocks/rules.md: a guard doc names the rule by id and links it"

[[ban]]
pattern = "| `catalog/"
paths = ["docs/guard.md", "docs/guard/**"]
reason = "a rule's row is generated into skill/blocks/rules.md: a guard doc names the rule by id and links it"

[[ban]]
pattern = "| `guard/"
paths = ["docs/guard.md", "docs/guard/**"]
reason = "a rule's row is generated into skill/blocks/rules.md: a guard doc names the rule by id and links it"
```
