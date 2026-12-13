# extensions: how the callers read (#794)

Sketches, not code to copy. `charts` is a made-up extension package with one kind (`candles`), one island
(`x-depth`) and one style. The names are the ones `shapes.md` uses.

## Rust: a package

```toml
# charts/Cargo.toml
[dependencies]
blocks = { git = "…/blocks", rev = "<the pin>", default-features = false }
blocks-desktop = { git = "…/blocks", rev = "<the pin>", default-features = false, optional = true }

[features]
default = []                        # the names only: what a server, a wasm app and a test link
desktop = ["dep:blocks-desktop"]    # its egui views; a server never builds egui
```

```rust
// charts/src/lib.rs: every build has this half
use blocks::{Extensions, Refused};

pub fn extensions() -> Result<Extensions, Refused> {
    Extensions::new().kind("candles")
}

// charts/src/desktop.rs: behind `desktop`
use blocks_desktop::Extensions;

pub fn extensions() -> Result<Extensions, blocks::Refused> {
    let ext = Extensions::new().kind("candles", candles::draw)?.island("x-depth", || Box::new(Depth::default()))?;
    Ok(ext.wrap("card", glow::wrap))
}
```

## Rust: an app's server and its tests

```rust
let ext = Extensions::new().kind("herd")?.and(charts::extensions()?)?;   // the app's own kind, then each package

assert_eq!(built.check(&ext.kinds()), []);          // `check`, `guard::lint` and `gate` take the names as today
tree(&screen).gate(&ext.kinds());
```

A core kind's name, or one kind named by two bundles, is refused at the `?`: `Refused::Core { kind }`,
`Refused::Twice { name }`.

## Rust: a desktop app

```rust
use blocks_desktop::{Extensions, Kit};

let ext = Extensions::new().kind("herd", herd::draw)?.and(charts::desktop::extensions()?)?;
let kit = Kit::new(look).art(board).extensions(ext);    // the look and the art stay the app's; the bundle is the rest

stage.show(ui, &kit, now);
assert_eq!(built.check(&kit.names().kinds()), []);  // the same kinds its views were registered under
```

## Web: a package

```jsonc
// charts/package.json
"exports": { "./shell": "./dist/shell.js", "./react": "./dist/react.js", "./charts.css": "./dist/charts.css" },
"sideEffects": ["*.css"],
"peerDependencies": { "react": ">=19" }, "peerDependenciesMeta": { "react": { "optional": true } }
```

```ts
// charts/shell.ts
import type { Extensions } from "@jirathip-dev/blocks/shell";

export const charts: Extensions = {
  kinds: { candles },                                   // a core kind's name here does not compile
  islands: { "x-depth": Depth },                        // the element's class; importing this file defines nothing
  css: [new URL("./charts.css", import.meta.url).href],
};
```

## Web: an app's page

```ts
import { extend, mount } from "@jirathip-dev/blocks/shell";
import { charts } from "charts/shell";

mount({
  root: document.body,
  layout: LAYOUT,
  url,
  theme: board,                                         // the look stays the app's
  extensions: extend(charts, { kinds: { herd }, css: ["./app.css"] }),   // the app's CSS last: it wins
});
```

`mount` defines each island not yet defined, links each stylesheet and draws each kind. `extend` throws `Twice` for a
kind or an island named by two bundles. An island the app loads later stays out of the bundle: its script calls
`customElements.define` when it arrives, as today, and the fallback shows until then.

```ts
// React: the same word, components in place of HTML renderers
import { charts } from "charts/react";

<BlocksView screen={screen} onAction={send} extensions={extend(charts, { kinds: { herd: Herd } })} />
```

## SwiftUI: a package

```swift
import BlocksUI

public func extensions() throws(ExtensionsError) -> Extensions {
    try Extensions()
        .kind("candles") { AnyView(Candles(block: $0)) }
        .island("x-depth") { props, send in AnyView(Depth(props: props) { send("pick", ["price": .number($0)]) }) }
        .finishStyle(.surface, Glow())
}
```

## SwiftUI: an app

```swift
let extensions = try Charts.extensions().merging(Extensions().kind("herd") { AnyView(Herd(block: $0)) })

BlocksView(screen, source: source, act: send)
    .extensions(extensions)
    .appBlocks(art)                                 // `AppBlocks([:], figure:poster:)`: its art stays the app's, as `Kit::art`
    .blocksLook(look)
```

A snapshot test hands the same value over: `Snapshot(screen).extensions(extensions)`.

## What does not change

- A screen: `AppBlock`, `Island`, `state`, `show`, `checks` and `Tap::set` are built as today. Local behaviour is
  data in the screen, so there is nothing to register for it on any platform.
- The look: `Scheme`, `Style`, `Kit::new(look)`, `mount`'s `theme`, `schemes` and `look`, `.blocksLook`.
- Today's calls (`mount({ blocks, css })`, `kinds` and `islands` on `BlocksView`, `.appBlocks(views)`, `.islands`,
  `.blockStyle`, `.finishStyle`, `Kit::kind`, `Kit::island`, `Kit::wrap`): each still works through 3.x as one line
  over the bundle, marked deprecated, and goes at 4.0.
