# Contributing

## Build

You need the Rust toolchain `rust-toolchain.toml` pins, node 24 (`.nvmrc`) and, for the web gates, WebKit. The Swift
package needs a macOS host with Xcode.

```sh
cargo build --locked
npm --prefix web ci
```

## Test

```sh
cargo test -p blocks          # one crate; pick the crate you changed
npm --prefix web test         # the web renderer's tests
just swift                    # the Swift package (macOS)
just sim 2000                 # random op sequences through Rust, TS and Swift
```

Generated files (the schema, its sample, the TS and Swift types, `skill/`) are never edited by hand: change the Rust
types, then run `just gen`.

A merge never conflicts on the generated web build (`web/dist/*.js`, `web/dist/*.css`, `web/src/gen/scoped.css`):
`.gitattributes` gives them the `generated` merge driver, which keeps your side, and `scripts/gen.sh` sets it up
(`git config merge.generated.driver true`, once per clone). After merging `staging` into your branch, run `just gen`
and commit what it writes; the gen gate fails while a generated file is not what `scripts/gen.sh` writes.

## The gates

`./.gatekeeper/run check` (or `just check`) runs every gate CI runs; `./.gatekeeper/run list` names them and `--gate
<id>` reruns one. [docs/ci.md](docs/ci.md) says what each covers. `.drover/rules.md` lists every rule and the check
that enforces it: no comments beyond the allowed ones, no `unwrap` or `as` casts in non-test Rust, no transport, no
dependency outside the allow-list ([docs/deps.md](docs/deps.md)).

## How a PR is checked

A PR goes to `staging`, never `main`. At each head, CI runs the full gate set and the `compat` pipeline (the last
release against today's fixtures); a reviewer then checks the diff against the issue it closes. A PR that changes the
schema, the wire, a builder or the look carries a `For apps` line in its body saying what an app must do. Wire
changes follow the versioning rule in [docs/schema.md](docs/schema.md). Releases are cut from `main`
([docs/consume.md](docs/consume.md)).

## Reporting a vulnerability

Not in a public issue: see [SECURITY.md](SECURITY.md).
