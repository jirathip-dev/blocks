# Consuming blocks: releases

- Each merge into `main` runs the `release` pipeline (`pipelines/release.toml`) at that commit: the tag rule
  (`scripts/release.sh`), `compat`, the desktop checks, the egui demo and the scan perf budget. A failed step
  publishes nothing.
- The tag is `v<SCHEMA_VERSION>.<n>`: `SCHEMA_VERSION` from `crates/blocks/src/lib.rs`, `<n>` counting that
  version's earlier tags from 0. A commit is tagged once.
- The tag is the version: `v<S>.<n>` needs the workspace `version` in `Cargo.toml`, the exact internal pins in
  `[workspace.dependencies]` (`blocks`, `blocks-macros`) and `package.json`'s `version` at `<S>.<n>.0`, bumped together
  in the commit that is released; else `release.sh` tags nothing and fails, naming the version it wanted and what
  disagreed. The `package` gate fails a PR whose versions disagree.
- Then the run waits for the owner's run card: the owner approves the tag. The approved `tag` step
  (`scripts/release.sh --tag`) tags the commit in the forge and publishes nothing; the mirror push carries the tag to
  GitLab.
- GitLab CI publishes it via two tag-only jobs in `.gitlab-ci.yml`, each running `scripts/publish.sh --check` first:
  - `release-npm` runs on a GitLab-hosted runner (required for npm Trusted Publishing + provenance) and calls
    `scripts/publish.sh --npm`: `npm publish --access public` (with `--provenance` on public projects, publishing the
    committed `web/dist` with no rebuild) through npm Trusted Publishing.
  - `release-crates` runs on the `mini` shell runner (`tags: [mini]`, alongside `deploy-site` on `staging`, using the
    host's `rustup`) and calls `scripts/publish.sh --crates`: `cargo publish` of `blocks-macros`, `blocks`,
    `blocks-desktop` and `blocks-cli` (in dependency order) with a short-lived token crates.io Trusted Publishing gives
    for the job's ID token.
  No registry token is stored anywhere. A version already on a registry is skipped with a log line. `blocks-desk` and
  `blocks-site` are not published.
- A failed or partial publish is run again by retrying either `release-npm` or `release-crates` in the GitLab tag
  pipeline: what is published already is skipped. Rerunning the local release run does not tag a tagged commit again.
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
`sh scripts/publish.test.sh` checks the tag→version rule, the mismatch refusal, the crates.io token exchange and the
already-published no-op with stand-in `npm`, `cargo` and `curl`; `sh scripts/for-apps.test.sh` checks
the For apps rule.
