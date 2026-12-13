# ADR: `blocks-server` crate for SSE screen streaming (#1063)

## Summary

Decision: a new blocks-server crate with a runtime-free core (open-screen tracking, 50 ms op batching, Last-Event-ID
resume, 15 s heartbeats, continuous brotli or gzip compression, and action handling) and an optional axum feature
providing a ready-made router and async screen source; the blocks crate itself stays transport-free, checked in CI.
Slices: four, in one PR: streaming codec and SSE framing; hub, batching, resume and actions; axum router and driver;
dependency allow-list, transport-free CI gate, and the README rewording.
Open questions: (1) ship pure-Rust brotli plus gzip only, or also add C-backed zstd? (2) approve the five direct dependencies and brotli's BSD-3-Clause license exception?

## The question

Every server-rendered Blocks app currently hand-writes the same ~500 lines of SSE server plumbing: stream lifecycle,
per-device limits, `blocks::Shelf` management, open-screen tracking, batching/pacing, heartbeats, continuous stream
compression, and action POST decoding. How should `crates/blocks-server` factor this into a framework-free core and
an optional `axum` layer so both `cooee` (axum + tokio) and `drover` (blocking HTTP on `std::net::TcpStream` in
`crates/api`) adopt it without dragging transport into the `blocks` crate?

## What exists

- `crates/blocks` already owns the pure protocol types and state machines: `Shelf` (per-key JSON + 16-delta / 64 KiB
  ring), `diff`, `Mirror`, `Hello`, `Frame`, `Bye`, `Why`, `Sync`, `Synced`, `Have`, `KeyState`, `Action`, `Answer`,
  `MediaType::pick` / `write` / `read`, and `Action::from_form`.
- `web/src/stream.ts` connects to `GET /stream?v=3`, handles `hello`, `message`, and `bye`, calls `POST /stream/{sid}`
  with `Sync`, and merges frames idempotently via `Mirror`. `web/src/shell/source.ts` posts `Action` to `/action` and
  reads non-2xx responses as `Answer { toast }`.
- `cooee` (`crates/cooee-server/src/live.rs`, `routes/stream.rs`, `screens/action.rs`) implements the server half over
  axum's uncompressed `Sse` with 50 ms pacing, 4 streams/device, 16 keys/stream, 1 MiB unsent cap, and 300 s idle
  shelves.
- `drover` (`crates/api/src/serve/devstream.rs`, `sse.rs`, `hub.rs`) implements the same protocol synchronously on
  `TcpStream` + `Condvar`, with one long-lived `GzEncoder<Vec<u8>>` per SSE stream flushed per message.
- `README.md`, `deny.toml`, and `.drover/arch.toml` currently forbid `tokio` and HTTP workspace-wide.

## Options

**1. Runtime model for the core**

| Option | For | Against |
|---|---|---|
| A. Runtime-free, clock-injected core (`std` + `blocks` + codec); `tokio` only in `axum` feature | `drover`'s sync `crates/api` adopts core directly with zero `tokio`; core tests run deterministically in microseconds with fake `Instant`; works under any runtime (`tokio`, `smol`, blocking threads) | `axum` feature defines `AsyncScreenSource` alongside sync `ScreenSource` |
| B. `tokio`-based core (async everywhere) | Single async `ScreenSource` trait | Forces `tokio` into `drover/crates/api` and any non-tokio host; core loses sans-IO determinism and clock ban |
| C. `core::future::Future` trait in core, no runtime dep | Single async trait without `tokio` | Still forces sync callers like `drover` to wrap sync builders in futures and run an executor |

**2. Compression codecs**

| Option | For | Against |
|---|---|---|
| A. Pure-Rust `brotli` (`br`) + `flate2` (`gzip`) in core; `zstd` deferred or optional feature | Zero C toolchain across all 4 CI targets (`linux`/`macos`/`windows`); supported by every browser and Apple `URLSession`; `flate2` is already used by both callers; low bounded per-stream RAM (~320 KiB at quality 4, `lgwin = 18`) | Does not negotiate `zstd` unless enabled later |
| B. `zstd` (`gyscos/zstd-rs`) + `flate2` (`gzip`) in core | Very fast streaming flush (`ZSTD_flushStream`) | Pulls in C `libzstd` (`zstd-sys`, `cc` build dep, `BSD-3-Clause AND BSD-2-Clause`); older Safari / some proxies lack `zstd` |
| C. `brotli` + `zstd` + `flate2` all in core | Covers every encoding | Carries both pure-Rust brotli and C `libzstd` in every build |

Note: pure-Rust `ruzstd` has no push-based `io::Write::flush()` streaming encoder today, so streaming `zstd` requires
C-backed `zstd`.

**3. `Last-Event-ID` resume strategy**

| Option | For | Against |
|---|---|---|
| A. Per-stream `id: <epoch>:<sid>:<seq>` + 30 s `Detached` metadata record + bounded 64-entry `sent_log` | Zero changes to `Hello`/`Frame` schema (`SCHEMA_VERSION` stays 3); replays missed `Shelf` deltas right after `hello` on reconnect; 100% compatible with existing `web/src/stream.ts` (`Mirror` deduplicates if client also sends `Sync`); bounded memory (<4 KiB per detached stream) | Reconnects after >30 s or >64 missed frames fall back to whole-screen or `Sync` (safe, just slower) |
| B. Stateless `Last-Event-ID` encoding every open `(key, rev)` in the ID header | No `Detached` table on server | Header grows unbounded with 16 URL-encoded paths; leaks path names into proxy logs; hits HTTP header limits |
| C. Require `POST /stream/{sid}` `Sync` only; ignore `Last-Event-ID` | Simpler server | Fails the `Last-Event-ID` resume requirement; always pays an extra HTTP round-trip on reconnect |

**4. Auth / caller extraction in the `axum` feature**

| Option | For | Against |
|---|---|---|
| A. App's `Context: Caller + FromRequestParts<S>` | Zero auth framework imposed; works with `cooee`'s `Paired`/`Asking` and any JWT/cookie/session extractor; preserves the app's `Router<S>` state | App writes one ~10-line `FromRequestParts` impl |
| B. Callback closure `Fn(&HeaderMap) -> Result<C, StatusCode>` | No trait impl | Cannot access async extractors, cookies, or `AppState` cleanly |

## Decision

Options **1A**, **2A** (open question 1 on `zstd`), **3A**, and **4A**. In nine parts:

1. **Two layers, one crate (`crates/blocks-server`)**:
   - **Core** (default features, zero web framework, zero async runtime): `codec` (negotiation + continuous
     `StreamEncoder`), `config`, `error`, `source` (`Caller`, `ScreenSource`), `resume`, `hub` (`Hub<C>`), `stream`
     (`Stream`, `Chunk`), `action`.
   - **Optional `axum` feature** (`features = ["axum"]`): `axum::AsyncScreenSource`, `axum::SyncSource<S>`,
     `axum::Routes`, and `axum::router(hub, source, routes)` plus a leak-free background batching driver tied to the
     router's lifetime via an `Arc` drop guard.
2. **Scope and caller identity (`Caller`)**:
   - Apps keep their own auth, routing, and data. `Caller` supplies only `device_id()`, `scope(screen)` (empty or
     shared tag to share one `Shelf` and one diff across viewers; user/claim id to isolate private screens), and
     `max_streams()` (default 4).
   - `Hub<C>` holds an `Arc<C>` per open screen while >=1 live stream views it (dropped when the last viewer closes),
     so background batch rebuilds pass the typed `&C` to `ScreenSource::build` without an external lookup table.
3. **Speed goal — 50 ms op batching**:
   - Marking an open key dirty via `hub.invalidate*` sets `dirty_since = now` ONLY if not already set (non-resetting
     timer). `hub.due_rebuilds(now)` yields the key once `now >= dirty_since + config.batch_window` (default **50 ms**).
   - A burst of N mutations inside 50 ms produces **one** `build`, **one** `blocks::diff`, **one** `Shelf::put`, and
     **one** `Frame` SSE event; continuous streams flush steadily at ~20 Hz without starvation.
   - If multiple `Delta`s for the same key queue on a `Stream` before flush (e.g., direct `hub.publish` calls), `Stream`
     coalesces consecutive `(a -> b, ops1)` + `(b -> c, ops2)` into one `(a -> c, ops1 ++ ops2)` `Frame`, or collapses
     to the latest whole-screen `Frame`. All keys due on the same tick share one compressor `flush()`.
4. **Speed goal — stream only open screens**:
   - Every `KeyEntry` tracks live holder stream ids. Calling `invalidate*` on a key with 0 live holders does **not**
     build, diff, or serialize; it flips `stale = true` in O(1) so a later open within `idle_shelf_ttl` (300 s)
     rebuilds before answering `Sync` instead of serving stale JSON.
   - `on_open(scope, screen)` fires on the `0 -> 1` live-holder transition and `on_close(scope, screen)` on `1 -> 0`,
     allowing apps like `cooee` to subscribe to internal event channels only while a screen is open.
5. **Speed goal — continuous stream compression**:
   - `Encoding::negotiate(Accept-Encoding)` parses RFC 9110 q-values (ignoring `q=0`) and picks the highest-q coding
     with tie-break `br > gzip > identity` (or `zstd > br > gzip > identity` if `zstd` is enabled).
   - `StreamEncoder` owns one compressor per SSE connection for its full lifetime: `brotli::CompressorWriter` at
     quality 4, `lgwin = 18` (~320 KiB fixed window; `BROTLI_OPERATION_FLUSH` per batch, `BROTLI_OPERATION_FINISH` on
     `Bye`), or `flate2::write::GzEncoder` (`Compression::default()`, `Z_SYNC_FLUSH` per batch, trailer on `Bye`).
   - Both `drover` (raw HTTP/1.1 body) and `axum` (`Body::from_stream` with `Content-Encoding` header — bypassing
     axum's uncompressed `Sse` wrapper) emit the exact same continuous compressed stream. JSON ops stay readable text
     inside the compressed stream; no binary wire format.
6. **Wire protocol and `Last-Event-ID` resume**:
   - Keeps `blocks`'s existing `SCHEMA_VERSION = 3` wire types (`Hello`, `Frame`, `Bye`, `Sync`, `Synced`, `Action`,
     `Answer`) with zero breaking changes.
   - SSE framing: `id: <epoch>:<sid>:0` on `event: hello` (plus `retry: 2000`); `id: <epoch>:<sid>:<seq>` on `Frame`
     events (default `"message"` event name); `event: bye` with no `id:`; `: ping\n\n` heartbeat after 15 s of silence.
   - When a live stream disconnects without `Bye`, `Hub` releases its active holds and retains a lightweight `Detached`
     record (`sid`, `device_id`, open keys, bounded 64-entry `sent_log`) for `resume_ttl` (30 s). A reconnect with a
     matching `Last-Event-ID` and `device_id` re-attaches those keys and writes missed deltas (via `Shelf::state`) or
     whole screens right after `hello`. Stale, expired, or foreign-device `Last-Event-ID`s silently fall back to a
     fresh connect.
   - One-version-behind clients (`media.v < SCHEMA_VERSION`) get downgraded frames via `MediaType::write`; current
     clients write `Delta.frame` (`Arc<str>`) directly with zero re-serialization.
7. **Action POST -> `Answer` path**:
   - Accepts `application/json` (default) or `application/x-www-form-urlencoded` (`Action::from_form`), enforces
     `max_action_bytes` (1 MiB) before parsing, negotiates `MediaType` from `Accept`, calls `act`, and serializes
     `Answer` with `MediaType::write`. `ActionError` maps cleanly to `4xx`/`5xx` JSON `Answer { toast }` so web and
     Swift shells render the refusal toast directly.
8. **Host interface without a framework**:
   - Core never touches `std::net` or a wall clock. `Hub` and `Stream` take `Instant` from the host.
   - Blocking callers (`drover`) drive a stream with `stream.wait_chunk(now, max_wait)` (backed by `Condvar`) and a
     publisher loop with `hub.flush_dirty(&source, now)`.
   - Async callers (`axum`) attach a `tokio::sync::Notify` wake hook to `Stream` and `Hub` and call non-blocking
     `stream.poll_chunk(now)` and `hub.due_rebuilds(now)`.
9. **Transport-free enforcement and `README.md` rewording**:
   - `crates/blocks` gains zero dependencies and stays 100% pure.
   - New `.gatekeeper/gates/no-transport.toml` runs `cargo tree` on both `blocks --all-features` (zero transport or
     compression) and `blocks-server --no-default-features` (zero `tokio`, `axum`, `hyper`, `http`).
   - `.drover/arch.toml` scopes `tokio`/`axum` bans to allow only `crates/blocks-server/src/axum/**` and keeps
     `std::net` banned in every crate (including `blocks-server`).
   - Rewordings for impl (replacing one line in place, zero line growth):
     - `README.md` line 55: `- No transport in blocks: the blocks crate links no tokio, HTTP or sockets (enforced by CI). blocks-server carries the SSE stream and optional axum router; blocks-cli fetches a pinned theme with git.`
     - `docs/deps.md` line 5: reword to scope "No transport" to the `blocks` crate.
     - `.drover/rules.md` line 10: reword to allow `tokio`/`axum` in `blocks-server/src/axum` while enforcing `no-transport` on `blocks`.

## Slices

One PR on this branch, in four slices; each leaves the tree green.

| Slice | What | Est. lines |
|---|---|---|
| S1 codec & types | `crates/blocks-server` scaffold (`Cargo.toml`, `config.rs`, `error.rs`, `source.rs`, `codec.rs`); `Accept-Encoding` parser, continuous `br`/`gzip`/`identity` `StreamEncoder`, SSE framing, unit tests verifying streaming flush decompression and q-values | ~350 |
| S2 hub, batching, resume & actions | `resume.rs`, `hub.rs`, `stream.rs`, `action.rs`; open-screen refcounts, 50 ms dirty window + delta coalescing, `Last-Event-ID` 30 s `Detached` resume, 15 s heartbeat, 1 MiB backpressure eviction, JSON/form action handler, deterministic fake-clock tests + soak test proving bounded memory over 10k frames and churned streams | ~650 |
| S3 `axum` feature | `axum/{mod,driver,routes}.rs`; `AsyncScreenSource`, `SyncSource`, `Routes`, `router(...)` with continuous compressed `Body::from_stream` and drop-guarded driver task; end-to-end tests against a real loopback `TcpListener` (brotli, gzip, `Last-Event-ID` resume, 50 ms batching, `/action` JSON + form, eviction, shutdown) | ~350 |
| S4 gates & docs | `.gatekeeper/gates/no-transport.toml`, `.gatekeeper/deps.toml` (5 new entries), `deny.toml` updates, `.drover/arch.toml` layers & bans, `README.md` / `docs/deps.md` / `.drover/rules.md` rewordings, `crates/blocks-server/README.md` | ~100 |

Follow-up issues in the caller repos (after `blocks-server` merges and publishes):
- `cooee`: adopt `blocks-server` (`features = ["axum"]`) and delete `live.rs`, `routes/stream.rs`, `screens/action.rs`.
- `drover`: adopt `blocks-server` (core only) in `crates/api` and delete `serve/devstream.rs` and `serve/sse.rs`.

## Consequences

- `blocks` stays pure and zero-transport; existing `blocks` users and wasm/Swift/desktop builds pay zero compile or
  dependency cost.
- `blocks-server` brings 2 direct dependencies to core (`flate2`, `brotli`) and 3 more behind `axum` (`axum`, `tokio`,
  `futures-core`). `deny.toml` drops the workspace-wide `tokio`/`hyper` ban in favor of the stricter per-crate
  `no-transport.toml` gate and `arch.toml` bans.
- Because `axum`'s `router` builds a `Body::from_stream` directly around `StreamEncoder`, apps running `tower-http`'s
  `CompressionLayer` globally should not double-compress `/stream` (a response that already carries `Content-Encoding`
  is skipped automatically by `tower-http`, and `Vary: Accept-Encoding` is already set).
- `web/src/stream.ts` works immediately without modification; if a future optimization wants to skip the post-`hello`
  `Sync` when `Last-Event-ID` resumed cleanly, that is an additive follow-up.
- `crates/blocks-server` publishes alongside `blocks` (`publish = true`, same workspace version), ready for external
  Rust apps as well as `cooee` and `drover`.

## Open questions

1. **`zstd` compression vs pure-Rust `br` + `gzip`.** Pure-Rust `brotli` + `flate2` covers every browser and Apple
   `URLSession` with zero C toolchain across all 4 CI targets. Streaming `zstd` flush requires C-backed `zstd`
   (`zstd-sys`, `BSD-3-Clause AND BSD-2-Clause`) because pure-Rust `ruzstd` has no streaming `flush()`. I recommend
   shipping pure-Rust `br` + `gzip` first (with `Encoding` ready to add an optional `zstd` feature later if measured
   savings warrant the C build). Confirm pure-Rust `br` + `gzip` is enough, or ask for `zstd` in S1.
2. **Dependencies and license exception.** Approving this ADR approves adding five direct dependencies to
   `.gatekeeper/deps.toml` (`flate2`, `brotli`; and `axum`, `tokio`, `futures-core` behind the `axum` feature), a
   `BSD-3-Clause` license exception for `brotli` in `deny.toml`, and the new `.gatekeeper/gates/no-transport.toml` gate.

## Hot files

No hot file is converted here; `crates/blocks-server/` is a new crate split into small single-purpose modules. The new
transport gate lands as its own file under the collected `.gatekeeper/gates/*.toml` directory. `README.md` (66/70 lines)
and `.drover/rules.md` (30/30 lines) each reword one existing line in place.

## The `arch.toml` lines

In the same PR, in `.drover/arch.toml`:

```toml
[[layer]]
name = "server-codec"
paths = ["crates/blocks-server/src/codec.rs"]
mods = ["crate::codec"]

[[layer]]
name = "server-core"
paths = [
    "crates/blocks-server/src/lib.rs",
    "crates/blocks-server/src/config.rs",
    "crates/blocks-server/src/error.rs",
    "crates/blocks-server/src/source.rs",
    "crates/blocks-server/src/resume.rs",
    "crates/blocks-server/src/hub.rs",
    "crates/blocks-server/src/stream.rs",
    "crates/blocks-server/src/action.rs",
]
mods = ["crate::config", "crate::error", "crate::source", "crate::resume", "crate::hub", "crate::stream", "crate::action", "blocks_server"]
may_use = ["server-codec", "kind", "wire", "shelf"]

[[layer]]
name = "server-axum"
paths = ["crates/blocks-server/src/axum/**"]
mods = ["crate::axum", "blocks_server::axum"]
may_use = ["server-core", "server-codec", "kind", "wire"]

# Update existing tokio ban: allow only blocks-server's Cargo.toml and axum module
[[ban]]
pattern = "tokio"
paths = ["crates/*/Cargo.toml", "crates/*/src/**", "site/Cargo.toml", "site/src/**"]
except = ["crates/blocks-server/Cargo.toml", "crates/blocks-server/src/axum/**"]
reason = "no async runtime in blocks or blocks-server core: tokio lives only behind blocks-server's axum feature"
comments = true

[[ban]]
pattern = "axum"
paths = ["crates/*/Cargo.toml", "crates/*/src/**", "site/Cargo.toml", "site/src/**"]
except = ["crates/blocks-server/Cargo.toml", "crates/blocks-server/src/axum/**"]
reason = "no web framework in blocks or blocks-server core: axum lives only behind blocks-server's axum feature"
comments = true

[[ban]]
pattern = "flate2"
paths = ["crates/*/src/**"]
except = ["crates/blocks-server/src/codec.rs"]
reason = "one module owns stream compression: the rest hand SSE text to codec::StreamEncoder"

[[ban]]
pattern = "brotli"
paths = ["crates/*/src/**"]
except = ["crates/blocks-server/src/codec.rs"]
reason = "one module owns stream compression: the rest hand SSE text to codec::StreamEncoder"

# Update existing Instant::now ban: add "crates/blocks-server/src/axum/**" to except
# Keep std::net ban unchanged (no exception for blocks-server: apps own sockets)
```

Plus in `deny.toml` (same PR): remove `tokio` and `hyper` from `[bans] deny` (enforced per-crate by the new
`.gatekeeper/gates/no-transport.toml`), keep `reqwest`, `eframe`, `winit`, `wgpu`, and add:

```toml
[[licenses.exceptions]]
crate = "brotli"
allow = ["BSD-3-Clause"]
```
