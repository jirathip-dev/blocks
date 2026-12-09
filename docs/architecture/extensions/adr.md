# ADR: extension registration: one `Extensions` value per renderer (#794)

## Summary

Decision: no provider trait with a lifecycle. An app's or a package's kinds, islands and styles go in one plain
value, called `Extensions` on every platform, that merges with another and is handed to the renderer once. A kind or
an island named twice is refused; styles go in order. Local behaviour stays data in the screen, the look stays the app's.
Slices: four: Rust (the crate and the desktop renderer) with the package guidance and the skill page, which this
issue's impl lands; the web shell and React; SwiftUI; and at 4.0 the removal of today's calls, kept until then.
Open questions: none.

`README.md` has the tables; this page has the reasons.

## Question

Blocks has four extension kinds: an app's own kinds, styles, local behaviours and islands. Should an app, or a
package an app installs, register all of them in one place on each platform, as a Laravel `ServiceProvider` does
with `config`, `register` and `boot`? And what does a package's manifest say so that it never drags a renderer or
a transport into a build that did not ask for one?

## Inventory: where each is registered today (at `fd0bbe0c8`)

| | Rust: `crates/blocks` (server, tests) | Rust: `blocks-desktop` | Web: HTML shell | Web: React | SwiftUI |
|---|---|---|---|---|---|
| **app kinds** | a name list, `app: &[&str]`, in eight functions: `Built::check` `built.rs:350`; `guard::lint`, `lint_for`, `hatches`, `example` `guard/mod.rs:27,32,40,88`; `explore::walk`, `replay` `guard/explore.rs:198,230`; `testing::gate` `testing.rs:64`. The CLI's list: `Config.kinds` `guard/shape.rs:164` | `Kit::kind` `stage.rs:70`, kept in `Apps` `island.rs:57`, read `island.rs:80` | `Mount.blocks` `shell/mount.ts:30`; `adopt`'s `blocks` `shell/adopt.ts:62`; kept as `Own.apps` `shell/host.ts:15`, read `render/block.ts:27`. Names for a test: `check(screen, app)` `core/check.ts:180` | `BlocksViewProps.kinds` `react/src/view.ts:10` (`act.ts:34`), read `block.ts:88` | `AppBlocks.init` `AppBlocks.swift:16`, `.appBlocks` `:44`; twin `Snapshot.swift:78` |
| **styles** | tokens only: `site::Look` and `Site.css` `site/page.rs:35,45`; the CLI's `Config.css` `guard/shape.rs:165` | `Kit::wrap` `stage.rs:93`, read `cx.rs:198` | `Mount.css` `mount.ts:32`, linked `:65`; in that CSS, `.b-<kind>` and `.as-<finish>` | none: the page's own CSS | `.blockStyle` `AppBlocks.swift:54`, `.finishStyle` `Finish/FinishStyle.swift:64`; twins `Snapshot.swift:65,70` |
| **local behaviours** | none: built into the screen, read by `behave::view` `behave.rs:129` | none: `stage.rs:3` uses the crate's | none: `behave` `behave.ts:10` | none: `useCx` `act.ts:53` | none: `Behaviour` `Blocks/Behave.swift:165` |
| **islands** | none: `Island` is a kind `kind/core/island.rs:18`; the static page writes the tag `site/kind/island.rs:6`. The CLI's `Config.scripts` `guard/shape.rs:166` | `Kit::island` `stage.rs:84`, read `island.rs:112` | no blocks call: the page's script runs `customElements.define`; blocks only asks `customElements.get` `island.ts:20` | `Props.islands` `act.ts:35`, read `island.ts:19` | `.islands` `Islands.swift:12`, read `Kind/Island.swift:11`; twin `Snapshot.swift:83` |

Beside them, and not extensions: the look (`Kit::new(look)` `stage.rs:42`, `Mount.theme`/`schemes`/`look`
`mount.ts:33-35`, `.blocksLook` `Tiles.swift:157`) and the app's art (`Kit::art`, `Kit::pictures`, `AppBlocks`'
`figure` and `poster`).

## What the inventory shows

1. **Local behaviour has no registration, on any platform.** It is an `Expr` tree in the screen and three
   evaluators held equal by `fixtures/behave/`. There is nothing to bundle, and a slot for it would be code in a
   screen, which `docs/architecture/blocks/adr.md` part 13 refuses.
2. **A package cannot hand an app one thing.** In SwiftUI a kind, an island and a finish style are three modifiers
   the app must each remember. On the desktop the one value is `Kit`, but it holds the app's look, so a package
   cannot make one. On the web an island is a side effect of importing the package's script.
3. **The calls do not compose the same way.** `.appBlocks` replaces what was there (`AppBlocks.swift:45`), so of two
   packages' `.appBlocks` the outer one is lost with no error; `.islands` merges (`Islands.swift:13`). A second view
   for one name silently wins everywhere (`Islands.swift:13`, `stage.rs:78`, an object spread on the web).
4. **A desktop app names its kinds twice**: once for `Kit::kind`, once for `check`. `BlocksSnapshot` copies each
   SwiftUI modifier by hand (`Snapshot.swift:65-84`), so every new registration needs its twin.
5. **`blocks` has no default feature** (`crates/blocks/Cargo.toml:15-18`: `schema`, `input`, `testing`, and no
   `default` line). Its default build is the wasm build (`targets` gate), and `demo/client`'s wasm is held under
   140,000 bytes gzipped (`.gatekeeper/gates/client.toml:16`).

## Options

**A. A provider trait with a lifecycle** (`trait Extension { fn config(); fn register(&mut Registry); fn boot(); }`,
and its like in TS and Swift). No. A provider needs a container that calls it, and blocks has none: it is functions
over a screen and views over a block. `boot` means code that runs at a time blocks chooses; the crate may not start
a process, read a clock or load code (`.drover/rules.md`), and a view is drawn from its block alone, so no extension
can need another to have run first. `config` is the look, which is one per app. What is left of the trait is
`register`, and a value says that without a registry to mutate.

**B. One plain value per renderer, mergeable** (chosen). The desktop's `Kit` already shows the shape; it only needs
the app's look taken out of the part a package gives.

**C. One manifest for all platforms** (a `blocks.ext.json` naming kinds, islands and styles, with generated glue).
No. A view is code in its renderer's language; the file could carry the names only, and the three registrations
would still be written by hand under it. It would also be a new config file and a new generator.

**D. Documentation only**: a page that shows today's calls side by side. No. It fixes none of findings 2 to 4.

## Decision

1. **One value, `Extensions`, per renderer.** It holds what a package can give: kinds, islands and styles
   (`shapes.md`). It is built by chaining, merged with another (`and` in Rust, `extend(…)` in TS, `merging` in
   Swift), and handed over once: `Kit::extensions`, `mount`'s and `BlocksView`'s `extensions`, `.extensions(_:)`.
   A package exports one; an app merges its packages' with its own.
2. **Rust has two, because it has two crates.** `blocks::Extensions` is names only: what a server and its tests
   check a screen against. `blocks_desktop::Extensions` is the views, and keeps the names as it is built
   (`names()`), so a desktop app writes each kind once. The eight functions that take `app: &[&str]` keep it, since
   about 100 callers pass `&[]`; the bundle gives the list with `kinds()`.
3. **A name the bundle owns is refused twice; a style goes in order.** A kind or an island named twice, in one
   bundle or across a merge, is an error that names it; so is a kind with a core kind's name, as today. A style
   decorates a kind or a finish that is not the bundle's own, so the later one wins, as CSS order has it, and the
   app merges its own bundle last. Nobody replaces another's view: that is the core-kind rule, now for packages too.
4. **No slot for local behaviour, the look or the art.** Behaviour is data (finding 1). Tokens, schemes, theme
   packs, figures and pictures are one per app and stay where they are (`shapes.md`, "Not in the bundle").
5. **On the web the bundle carries an island's class, and `mount` defines it.** Importing a package defines
   nothing. An island loaded later stays out of the bundle and is defined by its own script, as today: blocks still
   loads no code.
6. **A refusal is a value, at build time of the bundle**: `Err(Refused)`, a thrown `Twice`, a thrown
   `ExtensionsError`. A SwiftUI modifier cannot throw, so two `.extensions` on one tree let the nearer one win; the
   refusal is in `merging`.
7. **Today's calls stay through 3.x as one line each over the bundle, marked deprecated, and go at 4.0**, as the
   old kind names do (`docs/consume/compat.md`). Inside each renderer there is one stored bundle and one lookup.

## Features: what a downstream package's manifest says

`blocks` gets an explicit `default = []`, and a test over its manifest holds it. So `default-features = false` and
the default are the same build today, and a package that writes it is safe if a default is ever added.

| Rule for a package | Why | Held by |
|---|---|---|
| depend on `blocks` (and `blocks-desktop`) with `default-features = false`, naming each feature it uses | Cargo unions features over the whole graph: one package that turns on a feature turns it on for the app | the package's own CI; here, the manifest test and the `targets` gate keep blocks' default the wasm build |
| its own `default` is empty; each renderer is its own feature (`desktop = ["dep:blocks-desktop"]`) | a server and a wasm app link the names and no toolkit | the package's `cargo build --no-default-features --target wasm32-unknown-unknown` |
| never turn on `schema`; `testing` only under `[dev-dependencies]`; `input` only if it reads sent values | `schema` is codegen's and brings `schemars`; `testing` is for tests | the app's `cargo deny` and its lock file diff |
| no transport, clock or process in the bundle | a bundle is names and views; what talks to a network is the app's code | the app's review; in this repo `deny.toml` and the arch bans |
| npm: one entry per renderer in `exports` (`./shell`, `./react`), `react` an optional peer, nothing run at import | a page that draws HTML does not download React; an element is defined by `mount`, once | the package's `publint`; here S2's ban on `customElements.define` outside the shell |
| SwiftPM: one library product over `BlocksUI`, exporting a function that returns its `Extensions` | Swift has no server half, so there is nothing to gate | the compiler |

The page for package authors is `docs/consume/packages.md` (new in S1): this table, and `usage.md`'s three package
sketches.

## Migration from today's calls

| Today | Becomes | The old call, through 3.x |
|---|---|---|
| `built.check(&["herd"])`, `lint(&b, &["herd"])`, `gate(&["herd"])` | `built.check(&ext.kinds())`, and so on | unchanged: the list argument stays for good |
| `Kit::new(look).kind(n, f)?.island(n, m).wrap(k, w)` | `Kit::new(look).extensions(Extensions::new().kind(n, f)?.island(n, m)?.wrap(k, w))` | `Kit::kind`, `Kit::island`, `Kit::wrap`: one line each onto the kit's bundle; `Clash` stays their error |
| `mount({ blocks, css })`, `adopt({ blocks })` | `mount({ extensions: { kinds, css } })`, `adopt({ extensions })` | `blocks` and `css` are merged in front of `extensions` |
| the page's `customElements.define("x-chart", Chart)` | `extensions: { islands: { "x-chart": Chart } }` | still works, and is the way for a lazily loaded island |
| `<BlocksView kinds={…} islands={…}>` | `<BlocksView extensions={{ kinds, islands }}>` | the two props are merged in front of `extensions` |
| `.appBlocks(try AppBlocks(views, figure:poster:))` | `.extensions(try Extensions().kind(…))` and `.appBlocks(try AppBlocks([:], figure:poster:))` | `.appBlocks` keeps its art and merges its `views` into the bundle |
| `.islands([…])`, `.blockStyle(t, s)`, `.finishStyle(f, s)` | `.extensions(try Extensions().island(…).blockStyle(t, s).finishStyle(f, s))` | one line each: `.extensions` of a bundle with that one entry |
| `Snapshot`'s `appBlocks`, `islands`, `blockStyle`, `finishStyle` | `Snapshot.extensions(_:)` | one line each |

In this repo the callers move in the slice that adds the bundle: 7 `Kit` calls (`blocks-desk/src/lib.rs:128`,
`main.rs:88`, 5 in tests), 31 SwiftUI calls (4 in `Sources`), the web tests that pass `blocks`. One behaviour
changes for an app: two nested `.appBlocks` now both count, where the outer one was dropped.

## Consequences

- An app registers a package with one merge per renderer, and a package author has one thing to export and one
  page to read.
- Two packages that pick the same kind or island name fail at start with the name, not at some draw. An app cannot
  swap a package's view for its own; it styles it or uses its own kind. Loosening that later breaks nobody;
  tightening it later would.
- The Rust crate gains one small file with no dependency and no serde derive. S1's PR body carries
  `demo/client`'s wasm size before and after; the ceiling does not move.
- `.blocks/guard.json` still lists an app's kinds, CSS and scripts for the CLI, which reads no code. That is a
  second place, and it stays: an app's test may hold `config.kinds` equal to `ext.kinds()`.
- Two spellings exist until 4.0. Each old one is one line and deprecated, so the compiler points at it.
- Not built: a registry, a provider trait, a manifest file, a slot for behaviours, island names in the Rust crate
  (nothing there reads them), package-supplied schemes.

## Slices

| | Slice | Builds | Counted lines | After |
|---|---|---|---|---|
| S0 | this folder | the ADR | 0 | |
| S1 | Rust, guidance, skill page (this issue's impl) | `blocks::Extensions`, `Refused`; `blocks_desktop::Extensions` from `Apps`, `Kit::extensions`, `Kit::names`, the three `Kit` methods as one line each; blocks-desk and its tests moved; `default = []` and its manifest test; `docs/consume/packages.md`; `skill/blocks/extensions.md`, generated from `crates/blocks/tests/check/extensions.rs` as `testing.md` is from its test | about +90 | S0 |
| S2 | web | `core/extend.ts`, `Twice`; `Extensions` in the shell and in React; `mount`, `adopt` and `BlocksView` take `extensions`; the old keys and props as one line each; the ban; `web/test/extensions.test.ts`, added to the skill page | about +55 | S1 |
| S3 | SwiftUI | `Extensions`, `ExtensionsError`, `.extensions(_:)`; one environment entry for four; the four modifiers and `Snapshot`'s four as one line each; `ExtensionsTests.swift`, added to the skill page | about +70 | S1 |
| S4 | at 4.0 | the old calls in the migration table's third column are deleted | about -60 | S2, S3, the 4.0 issue |

S2 and S3 can run side by side; each waits for S1 only for the skill page it adds to. Each PR body says
`For apps: nothing to change; <the new call> is the one place, the old calls work through 3.x`.

## Hot files

None of this touches a file on `drover hotspots blocks` (2026-12-09). `built.rs` is 385 of its 400 lines, which is
one more reason the bundle is its own file. The `.drover/arch.toml` lines, each added in the slice named:

S1, with `crates/blocks/src/extensions.rs`:

```toml
[[layer]]
name = "extensions"
paths = ["crates/blocks/src/extensions.rs"]
mods = ["crate::extensions"]
may_use = ["kind"]
```

The skill page's generator reads the test file as text, so `codegen` gains no `may_use`. The desktop bundle is in
`island.rs`, already in `desktop-cx`: no line.

S2, with `mount` defining a bundle's islands:

```toml
[[ban]]
pattern = "customElements.define"
paths = ["web/src/**", "web/react/src/**"]
except = ["web/src/shell/**", "web/src/play/**"]
reason = "an island's element is the app's or its bundle's: only the shell defines one"
```

S3 and S4 add none.
