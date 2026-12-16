# Consuming blocks: registry setup (the owner, once)

Releases run from the GitHub repo's `.github/workflows/release.yml` (`workflow_dispatch`), so each registry trusts
that workflow, with no environment:

- crates.io, on each crate `scripts/publish/crates.sh` publishes (`blocks-macros`, `blocks-core`, `blocks-html`,
  `blocks-guard`, `blocks`, `blocks-desktop`, `blocks-cli`): Settings → Trusted Publishing → Add → GitHub, owner
  `jirathip-dev`, repository `blocks`, workflow filename `release.yml`, environment left empty.
- npm, on `@jirathip-dev/blocks`: Settings → Trusted Publisher → GitHub Actions, organization or user `jirathip-dev`,
  repository `blocks`, workflow filename `release.yml`, environment left empty.

A crate's Settings page exists only once the crate does, so a new crate's first version is published by hand, with
the owner's own crates.io token (`cargo login`), before its trusted publisher can be added. The crates new since #1088
are `blocks-core`, `blocks-html` and `blocks-guard`; from a clean checkout of the first release tag that carries them,
in this order:

```sh
git checkout v3.4.1
cargo publish -p blocks-core --locked
cargo publish -p blocks-html --locked
cargo publish -p blocks-guard --locked
```

Then add each one's trusted publisher as above and rerun `release.yml` for the tag: `scripts/publish.sh` skips a
version that is already there and publishes the rest.

`v2.1` was tagged before this and is not published; the first published version is `v2.2`.

The `v2.x` tags were re-cut at new commits when blocks' history was scrubbed before the GitLab mirror went public
(`docs/release-history-rewrite.md`): a SwiftPM app whose `Package.resolved` pins a `v2.x` revision runs
`swift package update`. npm and crates.io consumers are unaffected: the published packages do not change.
