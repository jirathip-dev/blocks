# blocks

An AI-native, cross-platform UI framework. Write one typed Rust Screen; the web (DOM and React), SwiftUI and a static
page draw it the same, and blocks-server streams only what changed. Its JSON Schema, TS and Swift types are generated
from the Rust ones ([docs/schema.md](docs/schema.md)). It ships the crates `blocks`, `blocks-server`, `blocks-cli`,
`blocks-desktop`, `blocks-desk` and `blocks-macros`, guards an agent cannot skip (`blocks check --render`, `blocks inventory`,
`blocks mcp`, [skill/blocks](skill/blocks/SKILL.md)) and nine looks. The site: [blocks-ui.pages.dev](https://blocks-ui.pages.dev).

## Two modes

- **A server-rendered app**: a Rust server builds each screen, `diff`s it against the last one and sends row ops over
  the device stream; the client `apply`s them and resumes the stream after a reconnect.
- **A client-built app**: the app builds its screens itself, with no server and no stream: TS builders in a route
  loader drawn by the React adapter, or the app's own Rust (wasm in a page, native on iOS) drawn by the HTML shell or
  SwiftUI ([docs/client-built.md](docs/client-built.md)). It uses the kinds, the generated types, the builders,
  check, `blocks.css` and the guard kit, and not shelf, mirror, the stream, wire versioning or site.

## Install

```sh
npm install @jirathip-dev/blocks
cargo add blocks
cargo install blocks-cli
```

SwiftPM: `.package(url: "https://github.com/jirathip-dev/blocks", exact: "<tag>")`. A release tag is
`v<SCHEMA_VERSION>.<n>`; how an app pins and upgrades: [docs/consume.md](docs/consume.md).

## Quick start

```rust
use blocks::{Block, Button, Screen, Shown, Stat};

let screen = Block::Screen(Box::new(Screen::new().id("meter").title("Meter").blocks(vec![
    Block::Stat(Box::new(Stat::new().id("count").label("sent").value(Shown::Number(0.into())))),
    Block::Button(Box::new(Button::new("Send one").id("send").action("send"))),
])));
let json = serde_json::to_string(&screen)?;
```

Hand that JSON to `mount` in a page or to `BlocksView` in SwiftUI; on the next change send `blocks::diff(&old, &new)`.
`demo/client` is the whole worked example. Check screens headlessly with `blocks check --shot`
([docs/guard.md](docs/guard.md)); an agent starts from the usage skill in [skill/blocks/SKILL.md](skill/blocks/SKILL.md).

## MCP server

`blocks mcp` exposes the binary's live catalog, schemas, theme tokens, guard rules, pattern search and `check_screen` over stdio JSON-RPC 2.0 (zero network access): Claude Code `claude mcp add blocks -- blocks mcp`; Cursor (`.cursor/mcp.json`) or ACP/shed `{"mcpServers":{"blocks":{"command":"blocks","args":["mcp"]}}}`; Codex (`~/.codex/config.toml`) `[mcp_servers.blocks]` with `command = "blocks"` and `args = ["mcp"]`. Full snippets: [skill/blocks/SKILL.md](skill/blocks/SKILL.md).

## Gates

`./.gatekeeper/run check` (or `just check`) runs every gate, the same command CI runs at each PR head. It needs only
Rust, node 24 and WebKit; `./.gatekeeper/run list` names the gates and `--gate <id>` reruns one. They cover format,
lint, the dependency list, the architecture layers, the tests, generated files, the guard, the web and React
contracts, the package contents, and the Swift package on macOS. What runs where: [docs/ci.md](docs/ci.md).
A seeded property test names a failing case by its seed; `BLOCKS_PROP_SEED=<seed>` reruns only that case.

## Non-goals

- No app imports: apps depend on blocks, never the other way.
- No transport in blocks: the blocks crate links no tokio, HTTP or sockets (enforced by CI). blocks-server carries the SSE stream and optional axum router; blocks-cli fetches a pinned theme with git.
- No named colour scheme or theme pack in the library: samples live under `examples/`; an app owns its own look.

## Used by

None public yet.

## More

The docs index: [docs/README.md](docs/README.md). Contributing: [CONTRIBUTING.md](CONTRIBUTING.md). Reporting a
vulnerability: [SECURITY.md](SECURITY.md). Licence: MIT, see [LICENSE](LICENSE).
