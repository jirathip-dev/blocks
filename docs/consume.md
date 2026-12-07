# Consuming blocks

An app pins a release: the tag `v<S>.<n>` is version `<S>.<n>.0` on npm, crates.io and SwiftPM, with a test in the
app that the pins agree:

```sh
npm install @jirathip-dev/blocks@<version>
```

```toml
[dependencies]
blocks = "<version>"
```

SwiftPM pins `exact:` on the tag (`exact: "3.0.0"`). An app that needs a commit on blocks' `staging` before it is
released pins it instead: npm `github:jirathip-dev/blocks#<sha>`, Cargo `rev`, SwiftPM `revision`.

## Client-built from the app's own Rust

An app whose Rust builds its screens (wasm in the page, native behind its FFI on iOS) hands them to `mount` through
`local({ screen, act })` and to `BlocksView` as a `Block`: `docs/client-built.md`.

## The npm package

An app's page takes blocks' web code from npm, or a staging commit by its 40-hex pin; neither runs a build, the files
are the committed `web/dist`:

```sh
npm install @jirathip-dev/blocks@<version>     # pnpm add, bun add: the same spec
npm install github:jirathip-dev/blocks#<sha>   # a staging commit
```

```ts
import { choose, css, tiles, type Scheme } from "@jirathip-dev/blocks";
import { adopt, mount, render } from "@jirathip-dev/blocks/shell";
import "@jirathip-dev/blocks/blocks.css";

const dark = matchMedia("(prefers-color-scheme: dark)").matches;
const wear: Scheme = choose(localStorage.getItem("b:look"), dark, schemes);
style.textContent = tiles + css(wear);
```

- `@jirathip-dev/blocks`: the core (generated types, the evaluator, `tree`, `gate`), `choose` (the owner's
  named scheme when on offer, else the device's default) and the one CSS writer: `css(scheme)` for one scheme,
  `css({ light, dark }, { space, motion })` for the crate's `theme::css` text, `tiles` for the default style.
- `@jirathip-dev/blocks/shell`: the HTML renderer and shell (`web/dist/blocks.js`): `mount`, `adopt`, `render`.
- `web/test/consume.test.ts` packs the root, installs it into an empty project and type-checks these imports.

## The Swift package

The root `Package.swift` ships `Blocks` (the generated types, `JSONValue`, op `apply`, `Replica`: the ADR's Swift
`Mirror`, renamed so it does not shadow Swift's own) and `BlocksUI` (`BlocksView`, `.appBlocks` for an app's own
kinds, `.blockStyle`). An app pins a release tag: `.package(url: "https://github.com/jirathip-dev/blocks", exact:
"<tag>")`.

An app block is built from public pieces: `BlockNode` and `BlockStack` (blocks inside it), `ActButton` with a `Source`
(a tap or action), `MenuItems` (acts as menu buttons), `RelativeValue` (a text redrawn each minute), the `card`
environment entry's `CardContext`, `Refreshing` (pull to refresh) and `LayoutTransition.entering`. An app with its own
`Look`, `Palette` or `look` entry keeps them: its own names shadow BlocksUI's, and `.blocksLook(Look(palette:
Palette(...), tiles: nil))` hands BlocksUI the app's colours with no dot grid and no build-up. A menu screen stays the
app's own: its rows (an account, settings groups) are no core kind.

## Releases

- Each merge into `main` runs the `release` pipeline (`pipelines/release.toml`) at that commit: the tag rule
  (`scripts/release.sh`), `compat`, the desktop checks, the egui demo and the scan perf budget. A failed step
  publishes nothing.
- The tag is `v<SCHEMA_VERSION>.<n>`: `SCHEMA_VERSION` from `crates/blocks/src/lib.rs`, `<n>` counting that
  version's earlier tags from 0. A commit is tagged once.
- The tag is the version: `v<S>.<n>` needs the workspace `version` in `Cargo.toml` and `package.json`'s `version` at
  `<S>.<n>.0`, bumped together in the commit that is released; else `release.sh` tags nothing and fails, naming the
  version it wanted and each file's. The `package` gate fails a PR whose two versions disagree.
- Then the run waits for the owner's run card: the owner approves the tag. The approved `tag` step
  (`scripts/release.sh --tag`) tags the commit in the forge and publishes nothing; the mirror push carries the tag to
  GitLab.
- GitLab CI publishes it: the `release` job in `.gitlab-ci.yml` runs only on tag pipelines. It runs
  `scripts/publish.sh --check` on the tag, then `scripts/publish.sh`: `npm publish --access public` (the committed
  `web/dist`, no rebuild) through npm's trusted publisher, then `cargo publish` of `blocks` and `blocks-cli` with a
  short-lived token crates.io's trusted publishing gives for the job's ID token. No registry token is stored anywhere.
  A version already on a registry is skipped with a log line. `blocks-desk`, `blocks-desktop` and `blocks-site` are
  not published.
- A failed or partial publish is run again by retrying the GitLab tag pipeline's `release` job: what is published
  already is skipped. Rerunning the local release run does not tag a tagged commit again.
- Each package holds only its files: the npm tarball `package.json`, `README.md`, `LICENSE` and `web/dist`'s listed
  files; each crate its `Cargo.toml`, `src/`, `README.md` and `LICENSE` (blocks-cli also its `templates/`). The lists
  are `ci/package/*.txt`; the `package` gate packs all three on every PR and fails on a file outside or missing from
  its list, and runs publint and attw (`--profile esm-only`) on the tarball.
- Before moving its pin, an app reads the tags between its pinned commit and the new one
  (`git tag -l 'v*' -n99`). Each tag's message opens with a "For apps" section: every `For apps:` line of the
  commits merged since the previous tag, so an app owner reads only that. Below it, each commit's subject.
- A PR that touches a path in `ci/for-apps.paths` (the schema, the wire, a generated builder or type, the look)
  carries a `For apps:` line in its body; CI fails it without one (`scripts/for-apps.sh`).

## 3.0

3.0 is wire version 3 (`docs/architecture/kinds-merge/`). Six kinds fold into four:

- `chart` takes `plot`, `boxplot` and `heat`: `chart: "plot"`, `"box"` and `"heat"`.
- `text` takes `prose`: `parts` and `streaming`.
- `nav` takes `sidebar`: a side nav by default, a bar with `variant`.
- `choice` takes `chips`: `name` and `multi`, an optional `action`.
- `steps` keeps only the stepper: progress bars are rows with a `bar`.
- `images` and `media` stay two kinds.

An old name still reads and draws through 3.x, and `blocks check` warns with what to write (`lint/old-kind`); 4.0
retires them. A client that asks for version 2 gets each block under its 2.x name.

Rust callers change one line in four places: `Choice::new` loses its `action` argument; `Chart::new` is
`Named::new`; `Sidebar`, `Prose` and `Chips` are `Nav`, `Text` and `Choice`; the old `Nav::new` takes a label and
groups.

A single pick under a `name` (a `choice` that was `chips`) is sent as a string, not a list, on every renderer; an
empty multi pick is an empty list. An app on the web, React or the desktop that read a single `chips` pick as a list
reads a string at 3.0.

## Registry setup (the owner, once)

The owner adds a GitLab trusted publisher on each registry, for the GitLab project `guyjrt/blocks` and the CI file
`.gitlab-ci.yml`, no environment: on crates.io for `blocks` and for `blocks-cli` (each crate's Settings → Trusted
Publishing), on npm for `@jirathip-dev/blocks` (the package's Settings → Trusted Publisher → GitLab CI/CD).

`v2.1` was tagged before this and is not published; the first published version is `v2.2`.

The `v2.x` tags were re-cut at new commits when blocks' history was scrubbed before the GitLab mirror went public
(`docs/release-history-rewrite.md`): a SwiftPM app whose `Package.resolved` pins a `v2.x` revision runs
`swift package update`. npm and crates.io consumers are unaffected: the published packages do not change. Once the
project is public, the `release` job adds `--provenance` to `npm publish` (only when `$CI_PROJECT_VISIBILITY` is
`public`, so a private mirror still publishes).

## Compatibility

The `compat` pipeline (`scripts/compat.sh`) runs at each PR head. It takes the last tag of this `SCHEMA_VERSION`
and of the one before, and runs that tag's crate and TS protocol tests on today's `fixtures/protocol`, one case per
row of the versioning table (`docs/schema.md`): `unknown-kind`, `unknown-field`, `unknown-word`, `unknown-op`,
`version-before`, `version-app`, `version-server`. A version with no tag yet is skipped.

`sh scripts/release.test.sh` checks the tag rule, the version refusal and the notes in a scratch git repo;
`sh scripts/publish.test.sh` checks the tag→version rule, the mismatch refusal, the crates.io token exchange and the
already-published no-op with stand-in `npm`, `cargo` and `curl`; `sh scripts/for-apps.test.sh` checks
the For apps rule.
