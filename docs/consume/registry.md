# Consuming blocks: registry setup (the owner, once)

The owner adds a GitLab trusted publisher on each registry, for the GitLab project `guyjrt/blocks` and the CI file
`.gitlab-ci.yml`, no environment: on crates.io for `blocks-macros`, `blocks-core`, `blocks-html`, `blocks-guard`,
`blocks`, `blocks-desktop` and `blocks-cli` (each crate's Settings → Trusted Publishing), on npm for
`@jirathip-dev/blocks` (the package's Settings → Trusted Publisher → GitLab CI/CD). A new crate's Settings page exists
only once the crate does (`blocks-macros`, `blocks-desktop`, and, from #1088, `blocks-core`, `blocks-html` and
`blocks-guard`), so its first version is published by hand, with no token step in CI, after which `scripts/publish.sh`
skips a version that is already there.

`v2.1` was tagged before this and is not published; the first published version is `v2.2`.

The `v2.x` tags were re-cut at new commits when blocks' history was scrubbed before the GitLab mirror went public
(`docs/release-history-rewrite.md`): a SwiftPM app whose `Package.resolved` pins a `v2.x` revision runs
`swift package update`. npm and crates.io consumers are unaffected: the published packages do not change. Once the
project is public, the `release` job adds `--provenance` to `npm publish` (only when `$CI_PROJECT_VISIBILITY` is
`public`, so a private mirror still publishes).
