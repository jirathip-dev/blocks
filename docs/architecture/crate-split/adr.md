# ADR: split the blocks crate into core, html and guard behind a facade (#1088)

## Summary

Decision: the core contract moves to a new `blocks-core` crate. The HTML renderer (`site`, `web`) moves to `blocks-html`
and the guard tooling (`guard`, `catalog`, `model`, `testing`) moves to `blocks-guard`. Both depend on core only. `blocks`
re-exports all three with no opt-out features, so apps see no change. `codegen` stays in `blocks`, behind `schema` as today.
Our own crates depend only on what they use: the desktop and the server use core alone.
Slices: one PR in three ordered commits, each green: 1 carve out core and move desktop, desk and server onto it; 2 move html; 3 move guard.
Open questions: one. Three new crate names go to crates.io, and a new crate cannot use trusted publishing until it exists. Will you
publish the three names once by hand, or should the impl lane add a one-time token step? I recommend the hand publish.

## Question

`crates/blocks` holds the core contract with two heavy subsystems: the static HTML renderer (`site/`, `web.rs`, about 7.6k
lines) and the guard tooling (`guard/`, `catalog/`, `model/`, `codegen/`, about 7.1k lines). Any edit to one of them
recompiles `blocks-desktop`, `blocks-desk` and `blocks-server`, which use none of it. The owner has decided the split
(the core stays whole, site and web go one way, the guard tooling the other) and that `blocks` stays as a facade.
That leaves four questions. Which crate is the root, and where does `codegen` live? Does the facade gate the new crates
behind features? Which tooling and policy files move with the code? How do we prove the compile-time win?

## What the code says

- Core never names site, web, guard, catalog, model or codegen. The one hit is the string `"guard"` in `kind/syntax.rs`.
- `site/` uses kind, theme, behave, tree and the root items (`syntax`, `hit_runs`). `web.rs` uses nothing: it only
  `include_str!`s `dist/`.
- `guard/` uses expr, kind, built, behave, tree, wire, patch, theme, layout and `catalog`. `model/` uses kind, built,
  wire, catalog and guard. `catalog/` uses kind. `testing.rs` uses guard, layout and tree.
- `codegen/` uses everything, `site` and `guard` included. It also writes generated files into core (`kind/core/mod.rs`,
  `theme/axis/mod.rs`), into html (`site/kind/drawn.rs`) and into guard (`guard/rules/mod.rs`, `catalog/cards.rs`).
- The `schema` cfg appears only on core types (44 files) and on `codegen`. Neither site nor guard has a feature cfg.
- No file under `site/` names guard, and no file under `guard/` names site. That makes html and guard true siblings.

## Options

### 1. The root and `codegen`

| Option | For | Against |
|---|---|---|
| **A. `blocks-core` as root; `codegen` stays in the `blocks` facade behind `schema`** | `codegen` uses all three crates, and the facade is the one crate that depends on all three. `blocks::codegen` keeps its literal path, and `scripts/gen.sh` (`-p blocks --features schema --bin blocks-codegen`) stays as it is. No fourth crate is published. | The facade carries about 4k lines that a default build never compiles. |
| B. A `blocks-codegen` crate | The facade is pure re-exports. | `blocks::codegen` would need the facade to depend on it, which makes a fourth published crate. That only moves the same code. |
| C. Keep core in `crates/blocks` and put the facade in a new folder | Fewer moved paths. | The facade is named `blocks`, but `crates/blocks` would hold `blocks-core`. Every reader trips on it, and it fights the owner's note that `crates/blocks` is the facade. |

### 2. Facade features

| Option | For | Against |
|---|---|---|
| **A. The facade always depends on html and guard. Workspace crates depend on the crate they use.** | Zero change for every `blocks` pin, and one build shape to test. Our crates get the compile win from their own manifests. An app that wants the same win depends on `blocks-core`. | An app on `blocks` still compiles html and guard. That is true today, too. |
| B. `html` and `guard` as default-on features of `blocks` | An app can opt out without changing its crate name. | A cfg matrix to test (`--no-default-features`). An app that sets `default-features = false` for `schema` alone breaks. Two ways to get the same win. |

### 3. Tests

| Option | For | Against |
|---|---|---|
| **A. The integration tests stay in `crates/blocks/tests`. Unit tests move with their files.** | They test through `blocks::` paths, the very paths the facade must keep. A green run there proves the facade. No `[[collect]]` or gate path for tests changes. | Editing site recompiles the facade's test binaries. That is fine, because the AC is about the desktop. |
| B. Split the tests per crate | Smaller test binaries. | It churns 90 files and the `site_*.rs` and `theme_*.rs` collect rules, for no AC. |

## Decision

Option A on all three. The crates and their files:

| Today under `crates/blocks/src/` | Moves to |
|---|---|
| `kind/ built.rs built/ wire.rs patch.rs diff.rs shelf.rs mirror.rs behave.rs tree.rs theme/ layout.rs layout/ expr.rs gesture.rs route.rs extensions.rs input.rs`, and `lib.rs` less the moved modules (`SCHEMA_VERSION` included) | `crates/blocks-core/src/` (same relative paths) |
| `site/ web.rs dist/` | `crates/blocks-html/src/` |
| `guard/ catalog/ model/ testing.rs` | `crates/blocks-guard/src/` |
| `codegen/ bin/codegen.rs`, the new re-export `lib.rs` | stay in `crates/blocks/src/` |

Every module keeps its path inside its own crate, so `crate::site::…` and `crate::guard::…` lines do not change. A reach
into core becomes `blocks_core::…`, through the root re-export, not the private `kind` module. A core item that the
moved code uses but today holds `pub(crate)` becomes `pub` with `#[doc(hidden)]`. That widens nothing documented, and the
facade's documented API stays as it is today. The derive in `blocks-macros` keeps emitting `::blocks::…` paths, so the
derive is for facade users. No workspace crate uses it.

`.drover/arch.toml`'s layer graph does not change. It only follows the files. A file in html or guard that names
`blocks_core::kind::X` is checked against the `kind` layer, because each core layer adds `blocks_core::<name>` to its `mods`.

### Slices: one PR, three ordered commits, each green

1. **core.** Create `crates/blocks-core` and `git mv` the core files. `blocks` depends on it and its `lib.rs` re-exports
   it. Site, guard and codegen still sit in `blocks` and now name `blocks_core::`. Move `blocks-desktop`, `blocks-desk` and
   `blocks-server` onto `blocks-core`. This commit alone already meets the desktop half of the AC. Kani gates go to
   `-p blocks-core`. `SCHEMA_VERSION` readers go to `crates/blocks-core/src/lib.rs`.
2. **html.** Create `crates/blocks-html` and `git mv site/ web.rs dist/`. `blocks-site` goes to core plus html. The
   paths `blocks-cli new` writes and the `include_str!`s in `site/src/play.rs` follow the files.
3. **guard.** Create `crates/blocks-guard` and `git mv guard/ catalog/ model/ testing.rs`. `blocks-cli` goes to core plus
   guard. `codegen`'s output paths follow the files. Publishing, the cross-reference and the bans land here.

The work is one PR, so it moves hot files only once. It is a mass rename that collides with any open PR under
`crates/blocks/src/`, so queue it `--serial`. A PR that lands first gets an update round, and git's rename detection
carries most of those changes over.

## Consequences

- Touching `blocks-guard` or `blocks-html` no longer rebuilds `blocks-desktop`, `blocks-desk` or `blocks-server`, since
  neither crate is in their tree. Touching core still rebuilds everything, as it must.
- Apps on `blocks` see no change, and apps on `blocks` with `testing`, `schema` or `input` keep their features.
  `cargo doc` for `blocks` shows the same modules. Some formerly `pub(crate)` core items exist as hidden `pub` items.
- crates.io gets three more crates, released in lock-step with `blocks` at the same version.
  `scripts/publish/crates.sh`'s order becomes `blocks-macros blocks-core blocks-html blocks-guard blocks blocks-desktop blocks-cli`.
  The same order goes into `scripts/publish/fake.sh`, `crates.test.sh` and `scripts/package.sh`'s dry run. Each new crate
  gets `ci/package/<crate>.txt`, and `ci/package/blocks.txt` loses `src/dist/*`, which moves to `blocks-html.txt`.
- `deny.toml` needs no edit. The new crates are path deps with exact version pins, the same shape as `blocks-macros`.
  `cargo deny --locked check` must pass as is. The no-egui gate still runs `cargo tree -p blocks --all-features`, which
  now spans all three crates.
- `.gatekeeper/deps.toml` needs no edit. Path crates are not on the allow-list, and no new third-party crate comes in.
- Paths outside `docs/` that name moved files follow them: `.gatekeeper/gates/{law-*,kind-cap,…}.toml`,
  `.gatekeeper/baseline/rust-complexity.txt`, `ci/for-apps.paths`, `scripts/{release,compat,release.test,for-apps.test}.sh`,
  `site/src/play.rs`, `crates/blocks-cli/src/cmd/new.rs` and its test, `examples/README.md`. The impl proves none is
  left: `git grep -nE 'crates/blocks/src/(kind|built|wire|patch|diff|shelf|mirror|behave|tree|theme|layout|expr|gesture|route|extensions|input|site|web|dist|guard|catalog|model|testing)' -- ':!docs/design' ':!docs/architecture'` prints nothing.
  Old design and architecture docs are records and are not rewritten.
- `docs/architecture/wasm-core/adr.md` gets one line at the end of its Summary: "#1088 later split the crate (see
  `../crate-split/`): this ADR measured wasm size only, where a split saves 0.1%; the split isolates compile
  boundaries, which this ADR did not weigh."
- Risk: `frozen` contains `crates/blocks/src/site/views.rs`. If `arch-check` reads the move as added lines, the impl names
  it in the PR body. The fix is the frozen list's new path in the same commit, and no line of the file changes.

## Compile-time plan

The numbers go in the PR body under `## Perf`, base (`staging` at the merge base) against head, on the main host:

```sh
cargo check --locked -p blocks-desktop                 # warm the cache
for f in <guard>/guard/rules/no_name.rs <html>/site/kind/card.rs; do
  for i in 1 2 3; do touch "$f"; /usr/bin/time -p cargo check --locked -p blocks-desktop; done
done
```

`<guard>` and `<html>` stand for `crates/blocks/src` on the base, and for `crates/blocks-guard/src` and
`crates/blocks-html/src` at head. The expected result is a full rebuild of `blocks` and `blocks-desktop` on the base, and
on the head a `Finished` with no `Checking` line in well under a second. The same three runs with core's
`kind/core/card.rs` touched show that core edits still rebuild the desktop (no false win). The structural proof is in
`cargo tree --locked -p blocks-desktop -e normal --prefix none`: it lists no `blocks-html`, `blocks-guard` or `blocks `
line. The bans below hold that in CI.

## `.drover/arch.toml` lines

The impl adds these in the same PR. A rename rule first, applied to every `paths`, `except`, `frozen`, `generated`,
`shared`, `[[collect]] dir` and `[[size]] paths` entry:

| Prefix today | Becomes |
|---|---|
| `crates/blocks/src/{kind,built,wire,patch,diff,shelf,mirror,behave,tree,theme,layout,expr,gesture,route,extensions,input}…` | `crates/blocks-core/src/…` |
| `crates/blocks/src/{site,web.rs,dist}…` | `crates/blocks-html/src/…` |
| `crates/blocks/src/{guard,catalog,model,testing.rs}…` | `crates/blocks-guard/src/…` |
| `crates/blocks/src/lib.rs` in `shared` | both `crates/blocks/src/lib.rs` and `crates/blocks-core/src/lib.rs` |

The generated entries that move are `crates/blocks-core/src/kind/core/mod.rs`, `crates/blocks-core/src/theme/axis/mod.rs`,
`crates/blocks-html/src/site/kind/drawn.rs`, `crates/blocks-guard/src/guard/rules/mod.rs` and
`crates/blocks-guard/src/catalog/cards.rs`. `generate = "sh scripts/arch-gen.sh"` does not change. The collect entries that move:

```toml
[[collect]]
dir = "crates/blocks-guard/src/guard/rules"
glob = "*.rs"

[[collect]]
dir = "crates/blocks-core/src/kind"
glob = "*/*.rs"

[[collect]]
dir = "crates/blocks-html/src/site/field"
glob = "*.rs"

[[collect]]
dir = "crates/blocks-html/src/site/kind"
glob = "*.rs"

[[collect]]
dir = "crates/blocks-core/src/theme/axis"
glob = "*.rs"
```

Each core layer's `mods` gains `blocks_core::<name>`, for example:

```toml
[[layer]]
name = "kind"
paths = ["crates/blocks-core/src/kind/**"]
mods = ["crate::kind", "blocks_core::kind"]
may_use = ["expr", "gesture"]
```

The moved layers name their new crates:

```toml
[[layer]]
name = "site"
paths = ["crates/blocks-html/src/site/**"]
mods = ["crate::site", "blocks::site", "blocks_html::site"]
may_use = ["kind", "built", "behave", "tree", "theme"]

[[layer]]
name = "web"
paths = ["crates/blocks-html/src/web.rs"]
mods = ["crate::web", "blocks::web", "blocks_html::web"]

[[layer]]
name = "catalog"
paths = ["crates/blocks-guard/src/catalog/**"]
mods = ["crate::catalog", "blocks::catalog", "blocks_guard::catalog"]
may_use = ["kind"]

[[layer]]
name = "model"
paths = ["crates/blocks-guard/src/model/**"]
mods = ["crate::model", "blocks::model", "blocks_guard::model"]
may_use = ["kind", "built", "catalog", "guard", "wire"]

[[layer]]
name = "guard"
paths = ["crates/blocks-guard/src/guard/**", "crates/blocks-guard/src/testing.rs"]
mods = ["crate::guard", "blocks::guard", "blocks_guard::guard"]
may_use = ["expr", "kind", "built", "behave", "tree", "wire", "patch", "catalog", "theme", "layout"]
```

The `egui` ban covers the three new crates, and never the desktop pair:

```toml
[[ban]]
pattern = "egui"
paths = ["crates/blocks/Cargo.toml", "crates/blocks/src/**", "crates/blocks-core/Cargo.toml", "crates/blocks-core/src/**", "crates/blocks-html/Cargo.toml", "crates/blocks-html/src/**", "crates/blocks-guard/Cargo.toml", "crates/blocks-guard/src/**", "site/Cargo.toml"]
reason = "the blocks crates link no toolkit: egui is the desktop renderer's alone"
```

New bans keep the light crates off the heavy ones:

```toml
[[ban]]
pattern = "blocks-html"
paths = ["crates/blocks-core/Cargo.toml", "crates/blocks-guard/Cargo.toml", "crates/blocks-desktop/Cargo.toml", "crates/blocks-desk/Cargo.toml", "crates/blocks-server/Cargo.toml", "crates/blocks-cli/Cargo.toml"]
reason = "only the facade and blocks-site use the HTML renderer: an edit there must not rebuild core, the guard, the desktop or the server"

[[ban]]
pattern = "blocks-guard"
paths = ["crates/blocks-core/Cargo.toml", "crates/blocks-html/Cargo.toml", "crates/blocks-desktop/Cargo.toml", "crates/blocks-desk/Cargo.toml", "crates/blocks-server/Cargo.toml", "site/Cargo.toml"]
reason = "only the facade and blocks-cli use the guard: an edit there must not rebuild core, the renderers or the server"

[[ban]]
pattern = "blocks.workspace"
paths = ["crates/blocks-*/Cargo.toml", "site/Cargo.toml"]
reason = "workspace crates name the crate they use; the blocks facade is for apps"

[[ban]]
pattern = "blocks = {"
paths = ["crates/blocks-*/Cargo.toml", "site/Cargo.toml"]
reason = "workspace crates name the crate they use; the blocks facade is for apps"
```

No file leaves or joins `frozen` other than by the rename, and no hotspot is added. `crates/blocks/src/lib.rs`, a
`shared` file, shrinks to about ten lines and stops changing for each new module.
