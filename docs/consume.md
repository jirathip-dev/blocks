# Consuming blocks

An app pins a release: the tag `v<S>.<n>` is version `<S>.<n>.0` on npm, crates.io and SwiftPM, with a test in the
app that the pins agree. Each area has its own page:

| Area | What it holds |
|---|---|
| [Install and pin](consume/install.md) | the pins, a staging commit, screens built in the app's own Rust |
| [The npm package](consume/npm.md) | the web code from npm, its imports and the CSS writer |
| [The Swift package](consume/swift.md) | `Blocks` and `BlocksUI`, and the public pieces of an app block |
| [Releases](consume/releases.md) | the release pipeline, the tag rule, publishing, the For apps notes |
| [Registry setup](consume/registry.md) | the trusted publishers the owner adds once, and the re-cut `v2.x` tags |
| [Compatibility](consume/compat.md) | the `compat` pipeline against the last tags; what changes at 3.0 |
