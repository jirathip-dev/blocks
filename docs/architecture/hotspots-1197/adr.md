# ADR: the 6 busy files of the week of 2026-12-14 (#1197)

## Summary

Decision: the CLI's one big file becomes a folder with one file per command and one per `check` mode, plus a
mode table the generator writes. The skill generator's hand-written prose moves to Markdown files it reads. The
publish script and its test split per registry (npm, crates.io). The two Cargo manifests stay as they are, with a size limit.
Slices: five, one PR each: 0 limits only; 1 CLI commands; 2 check modes (after 1); 3 skill prose; 4 publish.
Open questions: one. Two feature PRs also bumped the release version. Should a version bump only ship in its own
release PR? I recommend yes, as a follow-up issue outside these slices.

## The question

Six files were each edited by 9 to 13 of the last 183 merged PRs. `crates/blocks-cli/src/lib.rs` alone had 58
predicted conflicts. For each file: why do unrelated PRs meet in it, and what layout stops that?

## Why each file is busy

Read from each file's commits since 2026-11-20.

| File | PRs | What the PRs did to it | Class |
|---|---|---|---|
| `crates/blocks-cli/src/lib.rs` (732 lines) | 13 | each new command or `check` mode (`--hook`, `--contract`, `--app`, `--visual`, `--stress`, `--fix`, `mcp`, `scaffold`, `inventory`) added a `mod` line, its fields in `Flags`, its arms in `flags()` and `run()`, its part of the one-line `USAGE`, its sentence in `main`'s doc line, and itself to two or three "cannot be combined" lists | central lists (6 of them) |
| `crates/blocks/src/codegen/skill.rs` | 9 | each guide, example or command added its line to the guides list, its section (`MCP`, `HOOK`) as a Rust string, or its clause to the intro, all inside Rust strings | prose kept in code |
| `scripts/publish.sh`, `scripts/publish.test.sh` | 9, 9 | npm provenance, crates.io trusted publishing, the User-Agent, one more crate. Each change touched both registries' code and the one test. No conflict predicted, no update round | one file for 2 areas |
| `Cargo.toml`, `Cargo.lock` | 12, 11 | 7 version bumps (5 release PRs, 2 feature PRs that also shipped), one new crate's dependencies, profile and lint keys. No conflict predicted, no update round | manifest |

## Options

**`lib.rs`.**

- A. One file per command in `src/cmd/`, one per `check` mode in `src/cmd/check/mode/`. Each file declares its own
  usage and parses its own flags. The generator writes each folder's `mod.rs` with the table, as it already does
  for `guard/rules/mod.rs` and `theme/axis/mod.rs`. `lib.rs` keeps `main` and the lookup, and is frozen.
- B. The same files, with a `build.rs` that scans the folder. That is a second generator, and it writes a file
  from a build script, which the repo's file-write bans exist to stop.
- C. A registry crate (`inventory`, `linkme`). That adds a dependency. Owner call, and no gain over A.
- D. Split by hand into a few modules and keep hand-kept lists. The lists stay shared, so the conflicts move but stay.

**The "cannot be combined" lists.** Each new mode added itself to the other modes' refusal lists. Either keep a
mode × mode table, or let each mode declare which other modes' flags it accepts, and refuse every other
combination by one rule. The second needs no edit to another mode's file.

**`skill.rs`.** Move the prose to Markdown the generator reads (a fixed head, a folder of sections, one blurb file
per listed example, guide lines from each guide's own title). Or keep it in Rust split across more files. The
second keeps prose in code, and every new guide still edits a Rust list.

**`publish.sh`.** Split per registry. That matches CI, where `release-npm` and `release-crates` are already
separate jobs. Or leave it: no PR conflicted. Splitting is cheap and puts the npm and crates.io histories in
separate files.

**`Cargo.toml`, `Cargo.lock`.** A manifest cannot be split into folders, and the lockfile cannot be a `generated`
file: arch-check deletes generated files before it runs the generator, and `scripts/gen.sh` runs cargo with
`--locked`, which fails when the lockfile is missing. Neither had a conflict.

## Decision

1. **Commands are files, option A.** `src/cmd/<name>.rs` is the `blocks <name>` command: `check`, `eval`,
   `inventory`, `mcp`, `new`, `prompt`, `read`, `scaffold`, `skill`, `theme`. `eval --skill` moves into
   `cmd/eval.rs`, which hands it to its child `cmd/eval/skill.rs`. A command's private helpers are its child
   modules (`cmd/mcp/catalog.rs`, `cmd/mcp/guard.rs`, `cmd/scaffold/templates.rs`). Code that two commands use
   goes in `src/common/` (`files`, `fetch`, `sum`, `pin`, the theme loader, `out` with `json` and `write`, `args`
   with `value` and `number`).
2. **The generator writes `cmd/mod.rs` and `common/mod.rs`.** It runs as `crates/blocks/src/codegen/rust/cli.rs`
   inside `just gen`, beside `rules.rs`. It reads only file names (one table entry per `cmd/*.rs`, `mod.rs` left
   out) and fails on a stem that is not a valid command name.
3. **`lib.rs` is frozen.** It holds `mod cmd; mod common; mod gen`, `main` with a fixed doc line, and `run`, which
   finds the command by name or prints the usage joined from the table. `blocks --help` lists the commands in
   file-name order: same text as today, possibly in a different order.
4. **`check` modes are files.** A mode is a `check` run picked by one flag: `hook`, `contract`, `app`, `visual`,
   `replay`, `shot`, `stress`, `fix`, each in `cmd/check/mode/<name>.rs`, with a table in `mode/mod.rs` that the
   generator writes. Plain `blocks check` (with `--base`, `--all`, `--render`, `--states`, `--css`, `--explore`,
   `--tighten`, `--format`, `--out`) is the lint run. It is not a mode: its flags and its whole evaluation move to
   `common/lint.rs`, which `cmd/check.rs`, `stress` and `fix` call. `draw` and `explore` go to `common/` the same
   way.
5. **One rule replaces the "cannot be combined" lists.** Each mode declares its trigger flag and the other
   triggers it takes (`visual` takes `--app` and `--shot`, `stress` takes `--shot`, `fix` takes `--stress`). Of
   the triggers given, the mode that takes all the others runs. With no trigger, the lint run runs. Anything else
   is refused, naming the triggers given. A mode's own parser refuses a flag it does not know. The statechart is
   in the README. Slice 2 starts with a table test over today's accepted and refused combinations, as
   `crates/blocks-cli/tests/check.rs` drives them. Where a refusal's wording changes, the test pins the new line.
6. **A command reaches `common/` and `gen`, never another command.** A `[[ban]]` on `crate::cmd` in `cmd/**` and
   `common/**` enforces it. A mode may use its sibling modes only through `common/`. This one is enforced by rev.
7. **The skill's prose is Markdown.** `docs/guard/skill/head.md` holds the front matter and the intro, byte for
   byte as today. The `## Guides` list is built from the guides themselves: each `docs/guard/rules/*.md` and
   `docs/guard/templates/*.md` is listed with its `# ` title, and each `docs/guard/examples/<name>.md` adds its
   one-paragraph blurb for `fixtures/guard/ok/<name>.json`. A blurb with no fixture of that name fails the
   generator. `docs/guard/skill/sections/<nn>-<name>.md` holds the More, MCP server and PostToolUse hook sections,
   appended in file-name order. `skill.rs` keeps only paths and assembly. A new command's skill text is a new
   section file, never an edit to `head.md`. The `check_index` part of the `skill/stale` rule (every guide is
   listed in `SKILL.md`) is deleted: the generator now lists every guide by construction.
8. **`publish.sh` splits per registry.** `scripts/publish/version.sh` holds the tag, version and pin checks
   (`--check`), `scripts/publish/npm.sh` the npm publish and `scripts/publish/crates.sh` the crates.io publish.
   `scripts/publish.sh` keeps its name and flags, because CI, `release.sh`, `package.sh` and the docs call it,
   and only dispatches. The test splits the same way: `scripts/publish/{version,npm,crates}.test.sh` over shared
   fakes in `scripts/publish/fake.sh`. The `package` gate runs `for t in scripts/publish/*.test.sh`, so a new test
   file needs no gate edit. `publish.test.sh` is deleted and frozen.
9. **`Cargo.toml` and `Cargo.lock` stay as they are**, `shared` under a size limit. That ends their hotspot count
   (frozen, generated and shared files are never hot). The limit on the lockfile also flags dependency growth.

## Consequences

- A new command, `check` mode, skill guide, skill section or example edits no file another such PR edits.
  Exceptions: a lint-run flag edits `common/lint.rs`, and a new mode that takes another mode's trigger edits only
  its own `TAKES`.
- `.drover/arch.toml` paths follow the moves: the `"fetch"` ban's `except` becomes `common/fetch.rs`, and
  `.gatekeeper/baseline/rust-complexity.txt`'s `explore.rs` line becomes `common/explore.rs`. The `cli` layer's
  `crates/blocks-cli/src/**` already covers the new folders.
- The `--help` and `USAGE` order may change to file-name order. The generated skill's guide lines change from
  hand-written blurbs to each guide's title. Both are generated text, regenerated by `just gen`. The slices show
  the diff in their PR.
- The order the crates publish in stays in two lists (`publish.sh`'s crates loop, `package.sh`). Only one PR in a
  month changed it. That is not converted here.
- Freezing a file in the PR that rewrites it: if arch-check judges `lib.rs`'s new lines against the head's
  `frozen` list, slice 1 adds the `frozen` line in a one-line follow-up PR instead. The same goes for
  `publish.test.sh`, which is deleted and so adds no line.
- Not converted, because no conflict and no layout fixes it: release version bumps. See the open question.

## Open question

Feature PRs #1204 and #795 also bumped the release version ("ship as 3.4.0"). A bump touches `Cargo.toml`,
`Cargo.lock`, `package.json`, three demo or bench lockfiles and `gen/skill.rs`, so two bumps written at the same
time would conflict in six files. I recommend a follow-up issue: a version bump ships only in its own release PR,
added as a `.drover/rules.md` line enforced by rev. Not part of these slices.

## Slices

| Slice | Converts | Depends on |
|---|---|---|
| 0 | limits only: `Cargo.toml`, `Cargo.lock` | none |
| 1 | `lib.rs` → `cmd/`, `common/`, generated `cmd/mod.rs` and `common/mod.rs`. `check` moves whole into `cmd/check.rs` | none |
| 2 | `cmd/check.rs` → `cmd/check/mode/`, `common/lint.rs`, generated `mode/mod.rs`, the selection rule | 1 |
| 3 | `skill.rs` prose → `docs/guard/skill/`, `docs/guard/examples/` | none |
| 4 | `publish.sh`, `publish.test.sh` → `scripts/publish/` | none |

Slices 1 and 2 both edit the CLI. Queue them in that order (`--serial` or a blocker). Slice 1 is a pure move:
no behaviour change, and the existing `crates/blocks-cli/tests/*.rs` pass unchanged.

## The `arch.toml` lines

Each slice adds its lines in the PR that converts its files. `frozen`, `generated` and `shared` entries go into the
existing arrays. The tables go at the end of the file. Where a limit is for a file the slice shrinks, the slice sets
it to that file's line count rounded up to the next ten, and never above the number here.

**Slice 0, limits only**

```toml
shared = ["Cargo.toml", "Cargo.lock"]

[[size]]
paths = ["Cargo.toml"]
max_file_lines = 90

[[size]]
paths = ["Cargo.lock"]
max_file_lines = 2000
```

**Slice 1, CLI commands**

```toml
frozen = ["crates/blocks-cli/src/lib.rs"]
generated = ["crates/blocks-cli/src/cmd/mod.rs", "crates/blocks-cli/src/common/mod.rs"]

[[collect]]
dir = "crates/blocks-cli/src/cmd"
glob = "*.rs"

[[collect]]
dir = "crates/blocks-cli/src/common"
glob = "*.rs"

[[ban]]
pattern = "crate::cmd"
paths = ["crates/blocks-cli/src/cmd/**", "crates/blocks-cli/src/common/**"]
reason = "a command reaches common/ and gen, never another command: code two commands use goes in common/"
```

and in the existing `"fetch"` ban: `except = ["crates/blocks-cli/src/common/fetch.rs"]`.

**Slice 2, check modes**

```toml
generated = ["crates/blocks-cli/src/cmd/check/mode/mod.rs"]
shared = ["crates/blocks-cli/src/cmd/check.rs", "crates/blocks-cli/src/common/lint.rs"]

[[collect]]
dir = "crates/blocks-cli/src/cmd/check/mode"
glob = "*.rs"

[[size]]
paths = ["crates/blocks-cli/src/cmd/check.rs"]
max_file_lines = 120

[[size]]
paths = ["crates/blocks-cli/src/common/lint.rs"]
max_file_lines = 400
```

**Slice 3, skill prose**

```toml
shared = ["crates/blocks/src/codegen/skill.rs", "docs/guard/skill/head.md"]

[[collect]]
dir = "docs/guard/skill/sections"
glob = "*.md"

[[collect]]
dir = "docs/guard/examples"
glob = "*.md"

[[collect]]
dir = "docs/guard/rules"
glob = "*.md"

[[size]]
paths = ["crates/blocks/src/codegen/skill.rs"]
max_file_lines = 280

[[size]]
paths = ["docs/guard/skill/head.md"]
max_file_lines = 15
```

**Slice 4, publish**

```toml
frozen = ["scripts/publish.test.sh"]
shared = ["scripts/publish.sh"]

[[collect]]
dir = "scripts/publish"
glob = "*.sh"

[[size]]
paths = ["scripts/publish.sh"]
max_file_lines = 40
```
