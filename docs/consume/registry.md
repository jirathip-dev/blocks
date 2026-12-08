# Consuming blocks: registry setup (the owner, once)

The owner adds a GitLab trusted publisher on each registry, for the GitLab project `guyjrt/blocks` and the CI file
`.gitlab-ci.yml`, no environment: on crates.io for `blocks-macros`, `blocks` and `blocks-cli` (each crate's Settings
→ Trusted Publishing), on npm for `@jirathip-dev/blocks` (the package's Settings → Trusted Publisher → GitLab CI/CD).
`blocks-macros` is published first, since `blocks` depends on it; its Settings page exists only once the crate does,
so its first version is published by hand, after which `scripts/publish.sh` skips a version that is already there.

`v2.1` was tagged before this and is not published; the first published version is `v2.2`.

The `v2.x` tags were re-cut at new commits when blocks' history was scrubbed before the GitLab mirror went public
(`docs/release-history-rewrite.md`): a SwiftPM app whose `Package.resolved` pins a `v2.x` revision runs
`swift package update`. npm and crates.io consumers are unaffected: the published packages do not change. Once the
project is public, the `release` job adds `--provenance` to `npm publish` (only when `$CI_PROJECT_VISIBILITY` is
`public`, so a private mirror still publishes).
