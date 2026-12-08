# Consuming blocks: install and pin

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
