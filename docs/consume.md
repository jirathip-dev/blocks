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

SwiftPM pins `exact:` on the tag (`exact: "2.2.0"`). An app that needs a commit on blocks' `staging` before it is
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

## Releases

- Each merge into `main` runs the `release` pipeline (`.drover/pipelines/release.toml`) at that commit: the tag rule
  (`scripts/release.sh`), `compat`, the desktop checks, the egui demo and the scan perf budget. A failed step
  publishes nothing.
- The tag is `v<SCHEMA_VERSION>.<n>`: `SCHEMA_VERSION` from `crates/blocks/src/lib.rs`, `<n>` counting that
  version's earlier tags from 0. A commit is tagged once.
- The tag is the version: `v<S>.<n>` needs the workspace `version` in `Cargo.toml` and `package.json`'s `version` at
  `<S>.<n>.0`, bumped together in the commit that is released; else `release.sh` tags nothing and fails, naming the
  version it wanted and each file's. The `package` gate fails a PR whose two versions disagree.
- Then the run waits for the owner's run card. The approved `publish` step (`scripts/release.sh --publish`) tags the
  commit in the forge (the mirror push carries the tag) and publishes the tagged files: `npm publish --access public`
  (the committed `web/dist`, no rebuild), then `cargo publish` of `blocks` and `blocks-cli` (`scripts/publish.sh`),
  with the `NPM_TOKEN` and `CARGO_REGISTRY_TOKEN` secrets. A version already on a registry is skipped with a log
  line. `blocks-desk`, `blocks-desktop` and `blocks-site` are not published.
- A failed or partial publish is run again by rerunning the release run: a tagged commit is not tagged again, and
  what is published already is skipped.
- Each package holds only its files: the npm tarball `package.json`, `README.md`, `LICENSE` and `web/dist`'s listed
  files; each crate its `Cargo.toml`, `src/`, `README.md` and `LICENSE` (blocks-cli also its `templates/`). The lists
  are `ci/package/*.txt`; the `package` gate packs all three on every PR and fails on a file outside or missing from
  its list, and runs publint and attw (`--profile esm-only`) on the tarball.
- Before moving its pin, an app reads the tags between its pinned commit and the new one
  (`git tag -l 'v*' -n99`). Each tag's message opens with a "For apps" section: every `For apps:` line of the
  commits merged since the previous tag, so an app owner reads only that. Below it, each commit's subject.
- A PR that touches a path in `ci/for-apps.paths` (the schema, the wire, a generated builder or type, the look)
  carries a `For apps:` line in its body; `ci.yml` fails it without one (`scripts/for-apps.sh`).

## Registry setup (the owner, once)

The `publish` step reads an npm automation token as `NPM_TOKEN` and a crates.io API token (scope `publish-update`
for `blocks` and `blocks-cli`) as `CARGO_REGISTRY_TOKEN`, each set as a drover secret of the `blocks` fleet.

`v2.1` was tagged before this and is not published; the first published version is `v2.2` (`2.2.0`).

## Compatibility

The `compat` pipeline (`scripts/compat.sh`) runs at each PR head. It takes the last tag of this `SCHEMA_VERSION`
and of the one before, and runs that tag's crate and TS protocol tests on today's `fixtures/protocol`, one case per
row of the versioning table (`docs/schema.md`): `unknown-kind`, `unknown-field`, `unknown-word`, `unknown-op`,
`version-before`, `version-app`, `version-server`. A version with no tag yet is skipped.

`sh scripts/release.test.sh` checks the tag rule, the version refusal and the notes in a scratch git repo;
`sh scripts/publish.test.sh` checks the tag→version rule, the mismatch refusal and the already-published no-op with
stand-in `npm`, `cargo` and `curl`; `sh scripts/for-apps.test.sh` checks
the For apps rule.
