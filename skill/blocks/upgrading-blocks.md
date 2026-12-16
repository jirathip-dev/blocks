---
description: move an app's pins to a new release and apply `upgrade.md`
---

# Upgrading blocks in an app

Move an app from its pinned blocks release to a target one, in this order.

1. Read the current pins. Rust: the `blocks` package in `Cargo.lock` (its line in `Cargo.toml`). npm: `@jirathip-dev/blocks`
   in `package.json`, resolved in `package-lock.json`. SwiftPM: the `blocks` pin in `Package.resolved` (its
   `.package` line in `Package.swift`). A pin by commit counts as the version its lock file resolved. `blocks skill`
   warns when they differ from the CLI's version.
2. Pick the target: the release to move to, by default the newest. Install the CLI of that release first
   (`cargo install blocks-cli --version <target> --locked`), so `blocks check` judges by its rules.
3. Move every pin to the target in lockstep, in one change: Cargo (`cargo update -p blocks --precise <target>` after
   the `Cargo.toml` line), npm (`npm install @jirathip-dev/blocks@<target>`), SwiftPM (the `Package.swift` line, then
   `swift package update blocks`). Every part of an app speaks one `SCHEMA_VERSION`; never leave one behind.
4. Apply the entries of `upgrade.md` after the old pin up to the target, oldest to newest: for each breaking change,
   run its pattern over the app's Rust, TS, Swift and screen JSON (`grep -rnE '<pattern>' <src>`) and rewrite each
   hit as it says. A later entry assumes the earlier ones are done.
5. Build and test the app, then run `blocks check` and fix every finding it reports with the rule's fix in
   `rules.md`. Done when the build, the tests and `blocks check` pass and no pattern of the applied entries finds
   anything.
