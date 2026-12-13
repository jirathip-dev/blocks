# blocks-server: module boundaries and statecharts

## 1. Who may call whom

| Module | Holds | May call | Never |
|---|---|---|---|
| `blocks` (existing crate) | `Block`, `Shelf`, `diff`, `Mirror`, `wire::*` | `serde`, `serde_json` | `blocks-server`, `tokio`, `axum`, `http`, `flate2`, `brotli`, `std::net`, clocks |
| `blocks_server::codec` | `Encoding::negotiate`, continuous `br`/`gzip`/`identity` `StreamEncoder`, SSE text framing | `flate2`, `brotli` | `hub`, `stream`, `axum`, `tokio`, `std::net`, clocks |
| `blocks_server::config`, `error`, `source` | `Config`, `ScreenError`, `ActionError`, `Caller`, `ScreenSource` | `blocks::{Action, Answer, Block, Toast}` | `codec`, `hub`, `axum`, `tokio`, clocks |
| `blocks_server::resume` | `Last-Event-ID` parser/formatter, `Detached` records, 64-entry `sent_log`, TTL sweep | `blocks::wire` | `codec`, `axum`, `tokio`, clocks |
| `blocks_server::hub` | `Hub<C>`, open-screen refcounts, `Shelf` cache, 50 ms dirty window, per-device stream limits | `blocks::{Shelf, wire}`, `config`, `error`, `source`, `resume`, `stream` | `axum`, `tokio`, `std::net`, `Instant::now` |
| `blocks_server::stream` | `Stream<C>`, bounded 1 MiB queue, same-key delta coalescing, 15 s heartbeat, `Condvar` + wake hook | `blocks::wire`, `codec`, `hub` | `axum`, `tokio`, `std::net`, `Instant::now` |
| `blocks_server::action` | JSON + form `Action` decoding, size cap, `MediaType::write` for `Answer` and `ActionError` | `blocks::{Action, Answer, MediaType}`, `config`, `error`, `source` | `codec`, `hub`, `axum`, `tokio`, clocks |
| `blocks_server::axum` (`feature = "axum"`) | `AsyncScreenSource`, `SyncSource`, `Routes`, `router(...)`, streaming compressed `Body`, drop-guarded 50 ms driver | `blocks_server` core, `axum`, `tokio`, `futures_core`, `Instant::now` | `flate2`/`brotli` directly, `std::net`, `Shelf` directly |

## 2. What enforces it

- **Transport-free `blocks` & runtime-free core**: `.gatekeeper/gates/no-transport.toml` runs `cargo tree --locked` on
  both `blocks --all-features` (forbidding `tokio`, `axum`, `hyper`, `http`, `reqwest`, `flate2`, `brotli`, `zstd`)
  and `blocks-server --no-default-features` (forbidding `tokio`, `axum`, `hyper`, `http`, `reqwest`).
- **Layering and bans**: `.drover/arch.toml` enforces `server-codec <- server-core <- server-axum`, restricts `tokio`,
  `axum`, and `Instant::now` to `crates/blocks-server/src/axum/**`, restricts `flate2` and `brotli` to `codec.rs`, and
  keeps `std::net` banned across every crate in the workspace.
- **No unsafe, no panics, strict lints**: `crates/blocks-server/Cargo.toml` inherits `[lints] workspace = true`
  (`unsafe_code = "forbid"`, `unwrap_used = "deny"`, `indexing_slicing = "deny"`, pedantic clippy).
- **Memory bound**: a soak test in `crates/blocks-server/tests/` drives 10,000 bursts and 500 connect/disconnect/resume
  cycles on a fake clock and asserts `Detached` records, idle shelves, `sent_log`, and per-stream queues stay bounded.

## 3. Statechart: one SSE stream's life

```mermaid
stateDiagram-v2
    [*] --> Negotiating: GET /stream
    Negotiating --> Rejected: Outdated media (406) or auth fails (401)
    Negotiating --> Resuming: Last-Event-ID matches epoch + device_id + Detached/Live
    Negotiating --> Connecting: no Last-Event-ID, or stale / foreign / expired

    Connecting --> Live: push hello (id epoch:sid:0) + flush
    Resuming --> Live: inherit open keys; push hello + missed Shelf frames + flush

    state Live {
        [*] --> Idle
        Idle --> Flushing: Sync opens key / dirty key hits 50 ms window
        Flushing --> Idle: coalesce same-key deltas, assign seq, compress + flush
        Idle --> Pinging: 15 s without outbound event
        Pinging --> Idle: write ": ping" + compress + flush
    }

    Live --> Closing: device limit exceeded (Evicted) / unsent > 1 MiB (Evicted) / Unpaired / Handover / shutdown
    Closing --> Closed: write event bye + encoder.finish() + EOF

    Live --> Detached: socket EOF / write error / Stream dropped
    Detached --> Resuming: reconnect within 30 s resume_ttl with matching Last-Event-ID
    Detached --> Closed: 30 s resume_ttl expires, or device Unpaired / Handover

    Rejected --> [*]
    Closed --> [*]
```

Notes on invariants:
- `Closing` never enters `Detached`: an evicted, unpaired, or handed-over stream cannot be resurrected by `Last-Event-ID`.
- Entering `Detached` immediately drops the stream from every open key's `holders`, so unviewed screens stop diffing
  even during the 30 s resume grace window.
- If a second `GET /stream` arrives with `Last-Event-ID` naming a stream still in `Live` (old socket has not yet seen
  EOF), the old stream transitions to `Closing(Handover)` and the new stream inherits its open keys cleanly.
- If a resumed stream inherits a key in `IdleStale`, that key enters `OpenDirty` immediately due (`dirty_since = now - batch_window`)
  and wakes the rebuild driver so the client gets the fresh delta right after `hello`.

## 4. Statechart: one screen key (`(scope, screen)`)

```mermaid
stateDiagram-v2
    [*] --> Absent
    Absent --> OpenClean: first live stream opens via Sync (on_open, build, Shelf::put)

    OpenClean --> OpenDirty: invalidate() [arms non-resetting 50 ms timer]
    OpenDirty --> OpenDirty: further invalidate() [timer unchanged]
    OpenDirty --> OpenClean: 50 ms elapsed -> build + diff + Shelf::put + fan out to holders

    OpenClean --> IdleFresh: last live stream closes or detaches (on_close, idle_since = now)
    OpenDirty --> IdleStale: last live stream closes or detaches (on_close, cancel timer, stale = true)

    IdleFresh --> IdleStale: invalidate() [O(1) flag only: no build, no diff]
    IdleStale --> IdleStale: invalidate() [no-op]

    IdleFresh --> OpenClean: live stream opens within 300 s (on_open, serve from Shelf)
    IdleStale --> OpenClean: live stream opens within 300 s (on_open, rebuild once, Shelf::put)

    IdleFresh --> Absent: 300 s idle_shelf_ttl expires (drop Shelf)
    IdleStale --> Absent: 300 s idle_shelf_ttl expires (drop Shelf)
```

This guarantees the open-screen speed goal structurally: `build` and `diff` occur ONLY on transitions into `OpenClean`
when at least one `Live` stream holds the key.
