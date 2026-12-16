# Consuming blocks: releases

- Each merge into `main` runs the `release` pipeline (`pipelines/release.toml`) at that commit: the tag rule
  (`scripts/release.sh`), `compat`, the desktop checks, the egui demo and the scan perf budget. A failed step
  publishes nothing.
- The tag is `v<SCHEMA_VERSION>.<n>`: `SCHEMA_VERSION` from `crates/blocks-core/src/lib.rs`, `<n>` counting that
  version's earlier tags from 0. A commit is tagged once.
- The tag is the version: `v<S>.<n>` needs the workspace `version` in `Cargo.toml`, the exact internal pins in
  `[workspace.dependencies]` (`blocks`, `blocks-macros`) and `package.json`'s `version` at `<S>.<n>.0`, bumped together
  in the commit that is released; else `release.sh` tags nothing and fails, naming the version it wanted and what
  disagreed. The `package` gate fails a PR whose versions disagree.
- Then the run waits for the owner's run card: the owner approves the tag. The approved `tag` step
  (`scripts/release.sh --tag`) tags the commit in the forge and publishes nothing; the mirror push carries the tag to
  GitHub (and to GitLab, a push-only backup: a tag pushed there starts no publish job).
- drover then dispatches `.github/workflows/release.yml` on the GitHub mirror with the tag. Its two jobs check out the
  tag and run `scripts/publish.sh --check` first:
  - `release-npm` calls `scripts/publish.sh --npm`: `npm publish --access public` (publishing the committed `web/dist`
    with no rebuild) through npm Trusted Publishing, which adds provenance.
  - `release-crates` (`permissions: id-token: write`, no GitHub environment) gets a short-lived crates.io token from the
    sha-pinned `rust-lang/crates-io-auth-action` and calls `scripts/publish.sh --crates` with it as
    `CARGO_REGISTRY_TOKEN`: `cargo publish` of `blocks-macros`, `blocks-core`, `blocks-html`, `blocks-guard`, `blocks`,
    `blocks-desktop` and `blocks-cli` (in dependency order).
  No registry token is stored anywhere, as a GitHub secret or otherwise. A version already on a registry is skipped
  with a log line. `blocks-desk` and `blocks-site` are not published.
- crates.io Trusted Publishing needs, once, on each of `blocks`, `blocks-macros`, `blocks-core`, `blocks-html`,
  `blocks-guard`, `blocks-desktop` and `blocks-cli`, a GitHub publisher (a new crate only after the owner publishes its
  first version by hand): owner `jirathip-dev`, repository `blocks`, workflow `release.yml`, environment left empty.
  After the first green trusted publish the owner may turn on "require trusted publishing" for those crates.
- npm Trusted Publishing needs, once, on npmjs.com, a GitHub Actions trusted publisher on `@jirathip-dev/blocks`
  (package settings, "Trusted Publisher"): owner `jirathip-dev`, repository `blocks`, workflow `release.yml`,
  environment left empty. npm checks provenance against `package.json`'s `repository.url`, which must be
  `git+https://github.com/jirathip-dev/blocks.git`; `scripts/publish.sh --check` fails when it is not `git+` plus
  `Cargo.toml`'s `repository` plus `.git`.
- A failed or partial publish is run again with "Re-run failed jobs" on the `release` run in the GitHub mirror's
  Actions tab, or a new `workflow_dispatch` of `release.yml` with the same tag: what is published already is skipped.
  Rerunning the local release run does not tag a tagged commit again. npm publishes only from `release.yml`;
  `.gitlab-ci.yml`'s `release-crates` stays only as an explicit API-dispatch backup for crates.io (`RELEASE_TAG` set),
  never on a tag push.
- Each package holds only its files: the npm tarball `package.json`, `README.md`, `LICENSE` and `web/dist`'s listed
  files; each crate its `Cargo.toml`, `src/` and `LICENSE` (plus `README.md` on `blocks`, `blocks-desktop` and
  `blocks-cli`, and `templates/` on `blocks-cli`). The lists are `ci/package/*.txt`; the `package` gate checks every
  package on every PR, fails on a file outside or missing from its list, runs `cargo publish --dry-run` on all four
  crates so an unpublishable manifest fails before the tag, and runs publint and attw (`--profile esm-only`) on the
  tarball.
- Before moving its pin, an app reads the tags between its pinned commit and the new one
  (`git tag -l 'v*' -n99`). Each tag's message opens with a "For apps" section: every `For apps:` line of the
  commits merged since the previous tag, so an app owner reads only that. Below it, each commit's subject.
- A PR that touches a path in `ci/for-apps.paths` (the schema, the wire, a generated builder or type, the look)
  carries a `For apps:` line in its body; CI fails it without one (`scripts/for-apps.sh`).

## Its tests

`sh scripts/release.test.sh` checks the tag rule, the version refusal and the notes in a scratch git repo;
`sh scripts/publish.test.sh` checks the tag→version rule, the mismatch and repository refusals, the auth action's token, the backup's
crates.io token exchange and the already-published no-op with stand-in `npm`, `cargo` and `curl`; `sh scripts/for-apps.test.sh` checks
the For apps rule.
