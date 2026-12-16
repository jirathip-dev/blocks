# Crate split: blocks-core, blocks-html, blocks-guard behind the blocks facade (#1088)

## Summary

Decision: the core contract moves to a new `blocks-core` crate. The HTML renderer (`site`, `web`) moves to `blocks-html`
and the guard tooling (`guard`, `catalog`, `model`, `testing`) moves to `blocks-guard`. Both depend on core only. `blocks`
re-exports all three with no opt-out features, so apps see no change. `codegen` stays in `blocks`, behind `schema` as today.
Our own crates depend only on what they use: the desktop and the server use core alone.
Slices: one PR in three ordered commits, each green: 1 carve out core and move desktop, desk and server onto it; 2 move html; 3 move guard.
Open questions: one. Three new crate names go to crates.io, and a new crate cannot use trusted publishing until it exists. Will you
publish the three names once by hand, or should the impl lane add a one-time token step? I recommend the hand publish.

The question, options, consequences and exact `arch.toml` lines are in [adr.md](adr.md).

## How the callers read

The callers come first. An app pinned to `blocks` changes nothing:

```toml
# cooee / drover / shed-desktop: Cargo.toml, unchanged
blocks = { version = "=3.5.0", features = ["testing"] }
```

```rust
use blocks::guard::{self, Finding, Severity};
use blocks::site::{fragment, Look};
use blocks::{Block, Built, Screen, SCHEMA_VERSION};
```

The workspace crates name the crate that owns the code they use:

```toml
# crates/blocks-desktop/Cargo.toml          (also blocks-desk and blocks-server)
blocks-core.workspace = true

# crates/blocks-cli/Cargo.toml
blocks-core.workspace = true
blocks-guard = { workspace = true, features = ["testing"] }

# site/Cargo.toml (package blocks-site)
blocks-core.workspace = true
blocks-html.workspace = true
```

```rust
// crates/blocks-desktop/src/stage.rs
use blocks_core::behave::{forms, lit, start, view};
use blocks_core::tree::{expect, Node};

// crates/blocks-cli/src/cmd/check.rs
use blocks_guard::guard::{self, Finding, Outcome, Severity};
use blocks_core::{layout, theme, Block};

// site/src/main.rs
use blocks_html::site::{self, Head, Live, Look, Site};
```

The facade's whole `lib.rs`:

```rust
pub use blocks_core::*;
pub use blocks_guard::{catalog, guard, model};
pub use blocks_html::{site, web};

#[cfg(feature = "testing")]
pub use blocks_guard::testing;

#[cfg(feature = "schema")]
pub mod codegen;
```

Inside the moved crates, a module keeps its path within its own crate. Only the reach into core changes:

```rust
// crates/blocks-html/src/site/kind/gauge.rs
use crate::site::write::{get, W};        // unchanged
use blocks_core::{Gauge, GaugeSide};     // was crate::{Gauge, GaugeSide}
```

## The crate graph

```mermaid
flowchart BT
  macros[blocks-macros<br/>proc-macro] -.input feature.-> core
  core[blocks-core<br/>kind expr gesture built extensions wire patch diff shelf mirror<br/>behave tree theme layout route input SCHEMA_VERSION]
  html[blocks-html<br/>site web dist/] --> core
  guard[blocks-guard<br/>guard catalog model testing] --> core
  facade[blocks<br/>re-exports + codegen behind schema + bin blocks-codegen] --> core
  facade --> html
  facade --> guard
  desktop[blocks-desktop] --> core
  desk[blocks-desk] --> core
  desk --> desktop
  server[blocks-server] --> core
  cli[blocks-cli] --> core
  cli --> guard
  bsite[blocks-site] --> core
  bsite --> html
```

The arrows point from the user to the crate it uses. `blocks-html` and `blocks-guard` have no edge between them: no file
under `site/` or `web.rs` names guard, catalog or model today, and no guard file names site. Core names none of them, apart
from one string in `kind/syntax.rs`. The graph is acyclic as the code stands; nothing has to be untangled first.

## Data shapes: the manifests

| Crate | Path | Publish | Features | Normal deps |
|---|---|---|---|---|
| `blocks-core` | `crates/blocks-core` | yes | `schema = ["dep:schemars"]`, `input = ["dep:blocks-macros"]` | serde, serde_json, schemars?, blocks-macros? |
| `blocks-html` | `crates/blocks-html` | yes | none | blocks-core, serde_json |
| `blocks-guard` | `crates/blocks-guard` | yes | `testing = []` | blocks-core, serde, serde_json |
| `blocks` | `crates/blocks` | yes | `schema = ["blocks-core/schema", "dep:schemars"]`, `input = ["blocks-core/input"]`, `testing = ["blocks-guard/testing"]` | blocks-core, blocks-html, blocks-guard; schemars, serde and serde_json only for codegen |

Each new crate copies `blocks`' `[package]` workspace keys, `include`, `readme` and `[lints] workspace = true`.
The root `Cargo.toml` adds `blocks-core`, `blocks-html` and `blocks-guard` to `[workspace.dependencies]`, each pinned
`version = "=3.4.0"` with its path, like `blocks` and `blocks-macros`. It drops the `blocks` entry, which no member uses after the move.

## Module boundaries

| Module(s) | Crate | May call |
|---|---|---|
| expr, gesture, kind, extensions, built, wire, patch, diff, shelf, mirror, behave, tree, theme, layout, route, input | blocks-core | each other, by today's `arch.toml` layers |
| site, web | blocks-html | blocks-core: kind, built, behave, tree, theme |
| guard, catalog, model, testing | blocks-guard | blocks-core: expr, kind, built, behave, tree, wire, patch, theme, layout |
| codegen, `bin/codegen.rs` | blocks (`schema` only) | all three crates |
| blocks-desktop, blocks-desk, blocks-server | | blocks-core only |
| blocks-cli | | blocks-core, blocks-guard |
| blocks-site | | blocks-core, blocks-html |

The `layer` rules inside core keep working as they do. Cargo now holds the coarse line between the crates. Three `arch.toml` bans keep
the desktop, desk and server manifests off html, guard and the facade (adr.md, last section).

Core items that html, guard or codegen use but today hold `pub(crate)` become `pub` with `#[doc(hidden)]`. A path through
a private module (`crate::kind::Gauge`) is written through the root re-export instead (`blocks_core::Gauge`).

## State

Nothing here holds state at run time, so there is no statechart. The only order is the commit order in adr.md's slices.

## The compile-time check

The test is the AC's own: touch a guard file and a site file, then `cargo check -p blocks-desktop`. The method is in
adr.md, and the numbers go in the PR body's `## Perf` section.
