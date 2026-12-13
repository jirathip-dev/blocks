# Writing an extension package

A package that adds kinds, islands or styles to blocks exports one `Extensions` value per renderer. An app merges each
package's into its own and hands the result to the renderer once. The reasons are in
`docs/architecture/extensions/adr.md`.

## The manifest

| Rule | Why |
|---|---|
| depend on `blocks` (and `blocks-desktop`) with `default-features = false`, naming each feature you use | Cargo unions features over the whole graph: one package that turns a feature on turns it on for the app |
| keep your own `default` empty; put each renderer behind its own feature (`desktop = ["dep:blocks-desktop"]`) | a server and a wasm app link the names and no toolkit |
| never turn on `schema`; `testing` only under `[dev-dependencies]`; `input` only if you read sent values | `schema` is codegen's and brings `schemars`; `testing` is for tests |
| no transport, clock or process in a bundle | a bundle is names and views; what talks to a network is the app's code |

`blocks` itself has `default = []`, so `default-features = false` is the same build today and stays safe if a default
is ever added. Check your package with `cargo build --no-default-features --target wasm32-unknown-unknown`.

```toml
[dependencies]
blocks = { version = "3", default-features = false }
blocks-desktop = { version = "3", default-features = false, optional = true }

[features]
default = []
desktop = ["dep:blocks-desktop"]
```

## Rust: the names, for every build

```rust
use blocks::{Extensions, Refused};

pub fn extensions() -> Result<Extensions, Refused> {
    Extensions::new().kind("candles")
}
```

An app's server and tests merge it and check against the merged names:

```rust
let ext = Extensions::new().kind("herd")?.and(charts::extensions()?)?;
assert_eq!(built.check(&ext.kinds()), []);
```

## Rust: the desktop views, behind `desktop`

```rust
use blocks_desktop::Extensions;

pub fn extensions() -> Result<Extensions, blocks::Refused> {
    let ext = Extensions::new()
        .kind("candles", candles::draw)?
        .island("x-depth", || Box::new(Depth::default()))?;
    Ok(ext.wrap("card", glow::wrap))
}
```

```rust
let ext = Extensions::new().kind("herd", herd::draw)?.and(charts::desktop::extensions()?)?;
let kit = Kit::new(look).extensions(ext);
assert_eq!(built.check(&kit.names().kinds()), []);
```

## What is refused

A kind with a core kind's name is `Refused::Core`. A kind or an island two bundles name is `Refused::Twice`: no package
replaces another's view. A wrap is a style, so the later one wins: merge the app's own bundle last.

The look (`Kit::new(look)`), the art and the pictures stay the app's: a package does not give them.

`Kit::kind`, `Kit::island` and `Kit::wrap` still work through 3.x, deprecated, and go at 4.0.
