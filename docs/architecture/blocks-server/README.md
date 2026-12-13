# blocks-server: SSE streaming crate for Blocks screens (#1063)

## Summary

Decision: a new blocks-server crate with a runtime-free core (open-screen tracking, 50 ms op batching, Last-Event-ID
resume, 15 s heartbeats, continuous brotli or gzip compression, and action handling) and an optional axum feature
providing a ready-made router and async screen source; the blocks crate itself stays transport-free, checked in CI.
Slices: four, in one PR: streaming codec and SSE framing; hub, batching, resume and actions; axum router and driver;
dependency allow-list, transport-free CI gate, and the README rewording.
Open questions: (1) ship pure-Rust brotli plus gzip only, or also add C-backed zstd? (2) approve the five direct dependencies and brotli's BSD-3-Clause license exception?

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: `cooee` via the `axum` feature, `drover` via the core only, and a minimal external app |
| `adr.md` | the question, options, decision, speed goals, slices, consequences, open questions, hot files, `arch.toml` lines |
| `shapes.md` | wire format (SSE events, `Last-Event-ID`, headers, sync, actions) and every public Rust type and trait |
| `boundaries.md` | module boundaries, CI enforcement of the transport-free rule, and statecharts for stream and screen lifecycles |

## The answer in one table

| The issue asks | Answer |
|---|---|
| Two layers | Default `blocks-server` core (no web framework, no async runtime: `std`, `blocks`, `flate2`, `brotli`); optional `axum` feature (`axum`, `tokio`, `futures-core`) |
| `ScreenSource` trait | Sync `ScreenSource` in core (`build`, `act`, optional `on_open`/`on_close`) with `type Context: Caller`; `axum` adds `AsyncScreenSource` plus `SyncSource<S>` adapter |
| Batch ops (~50 ms) | Per-open-key non-resetting 50 ms dirty window (one `build` + one `diff` + one `Shelf::put` per burst) plus same-key delta coalescing and single compressor flush per tick |
| Stream only open screens | Keys track live holder streams; invalidating an unheld key flips a `stale` bool only (zero build, diff or send); idle shelves expire after 300 s |
| Compression | One long-lived compressor per SSE stream, flushed per 50 ms batch: pure-Rust `br` (quality 4, lgwin 18) preferred, `gzip` fallback, `identity` otherwise (open question on `zstd`) |
| `Last-Event-ID` resume | Every `hello` (`:0`) and frame (`:<seq>`) carries `id: <epoch>:<sid>:<seq>`; dropped streams stay `Detached` for 30 s so reconnects replay missed `Shelf` deltas after `hello` without a second round-trip |
| Heartbeat cadence | `: ping\n\n` after 15 s of silence, flushed through the stream's compressor |
| Action POST -> `Answer` | `POST /action` (JSON or `application/x-www-form-urlencoded` via `Action::from_form`), size-capped (1 MiB), version-negotiated via `MediaType::write`; `ActionError` replies as `4xx`/`5xx` JSON `Answer` with a bad `Toast` |
| Host interface without a framework | Sans-IO `StreamEncoder` and clock-injected `Hub::connect`, `sync`, `flush_dirty`, `handle_action_bytes` and `Stream::poll_chunk(now)` / `wait_chunk` (`Condvar` for blocking loops like drover, notify hook for async) |
| Transport-free check for `blocks` | New `.gatekeeper/gates/no-transport.toml` (`cargo tree` on `blocks` and `blocks-server --no-default-features`) plus scoped `arch.toml` bans; `README.md` non-goal reworded for `blocks` only |

## The architecture in one picture

```
  drover (blocking TcpStream)                     cooee / external app (axum + tokio)
         │                                                      │
         │  ScreenSource (sync)                                 │  AsyncScreenSource + FromRequestParts
         │  poll_chunk / wait_chunk                             ▼
         │                                       blocks_server::axum (feature = "axum")
         │                                         routes: GET /stream, POST /stream/{sid}, POST /action
         │                                         driver: 50 ms tokio timer + Notify
         └──────────────────────┬───────────────────────────────┘
                                ▼
                  blocks_server (core, runtime-free, no HTTP framework)
                    Hub<C>       open-screen refcounts, per-device limits, 50 ms dirty window,
                                 30 s Detached resume table, 300 s idle Shelf cache
                    Stream       bounded unsent queue (1 MiB), coalesced frames, 15 s ping, Condvar/waker
                    action       JSON/form Action parse, size cap, MediaType::write Answer/Toast
                    codec        Accept-Encoding negotiation, continuous br/gzip StreamEncoder
                                │
                                ▼
                      blocks (pure, transport-free)
                        Shelf, diff, Frame, Hello, Bye, Sync, Synced, Action, Answer, MediaType
```

## What was read and measured

- `blocks` on `issue-1063`: `crates/blocks/src/{lib,wire,shelf,mirror}.rs`, `web/src/{stream.ts,shell/source.ts}`, `README.md`, `docs/schema/{stream,versioning}.md`, `docs/deps.md`, `Cargo.toml`, `deny.toml`, `.drover/{arch.toml,rules.md}`, `.gatekeeper/{config.toml,deps.toml,gates/no-egui.toml}`.
- `cooee` (`crates/cooee-server/src/{live.rs,routes/stream.rs,screens/{mod,action,chat,sessions}.rs}`, `Cargo.toml`): ~540 lines in `live.rs` + ~80 in `routes/stream.rs` + ~25 in `screens/action.rs` that collapse to a `Caller`/`AsyncScreenSource` impl and `blocks_server::axum::router(...)`. `cooee` already pins `axum 0.8`, `tokio 1`, `flate2 1`.
- `drover` (`crates/server/src/{conn.rs,wire.rs,router.rs}`, `crates/api/src/serve/{devstream.rs,sse.rs,hub.rs,screens/mod.rs}`, `Cargo.toml`): `crates/api` is synchronous (`std::net::TcpStream`, `Mutex`, `Condvar`) with no `tokio` dependency; `serve/sse.rs` keeps one `GzEncoder<Vec<u8>>` per SSE connection and flushes per message.
- Memory budget per stream: `flate2` gzip ~100 KiB; `brotli` at quality 4, `lgwin = 18` ~320 KiB; `Stream` unsent cap 1 MiB; `Detached` resume record (`sent_log` capped at 64 entries) <4 KiB. Every per-stream structure is strictly bounded.
- Size caps on existing shared files: `README.md` 66 of 70 lines, `.drover/rules.md` 30 of 30 lines. Both rewordings replace one line in place with zero line growth.
