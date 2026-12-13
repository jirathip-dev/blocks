# blocks-server: wire and Rust data shapes

## 1. Wire protocol

All JSON payloads reuse `crates/blocks/src/wire.rs` unchanged (`SCHEMA_VERSION = 3`).

### Stream open: `GET /stream`

Request inputs read by `blocks-server`:
- Query `?v=<u8>` (takes precedence) or `Accept: application/vnd.blocks+json;v=<u8>` -> negotiated via `blocks::MediaType::pick`. Out-of-window version returns `406 Not Acceptable` with `Outdated::to_string()`.
- `Accept-Encoding` -> negotiated via `Encoding::negotiate` (RFC 9110 q-values; tie-break `br > gzip > identity`, or `zstd > br > gzip > identity` if `zstd` is enabled).
- `Last-Event-ID` -> optional `<epoch>:<sid>:<seq>` for resume.

Response headers:
```http
HTTP/1.1 200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-store
X-Accel-Buffering: no
Vary: Accept-Encoding
Content-Encoding: br    # or gzip; omitted when identity
```

### SSE events (inside the continuous compressed byte stream)

| Event | SSE framing | Payload type | Notes |
|---|---|---|---|
| Hello | `retry: 2000\nid: <epoch>:<sid>:0\nevent: hello\ndata: <json>\n\n` | `blocks::Hello` | Always first; `v`, `sid`, `epoch`, `keys` (`max_keys_per_stream`) |
| Frame | `id: <epoch>:<sid>:<seq>\ndata: <json>\n\n` | `blocks::Frame` | Default `"message"` event; `<seq>` monotonic per stream from 1; coalesced per 50 ms window |
| Heartbeat | `: ping\n\n` | none | Sent after `config.heartbeat` (15 s) with no event written; flushed through compressor |
| Bye | `event: bye\ndata: <json>\n\n` | `blocks::Bye` | Terminal (`evicted`, `unpaired`, `handover`); no `id:`; followed by compressor `finish()` and EOF |

`Last-Event-ID` grammar: `<epoch>:<sid>:<seq>` where `<epoch>` and `<sid>` contain no `:` and `<seq>` is `u64`.
- Resume succeeds iff `epoch == hub.epoch`, `old_sid` is in `Detached` (within `resume_ttl` = 30 s) or `Live`, and the
  stored `device_id` equals the authenticated caller's `device_id`.
- On resume: `hello` is followed immediately in the same flush by one coalesced `Frame` per open key that advanced
  since `<seq>` (ring deltas via `Shelf::state`, or whole `screen` if the ring or 64-entry `sent_log` overflowed).
  Any inherited key that became `IdleStale` while detached is marked immediately due for rebuild so its delta follows
  without waiting a full batch window.
- Any invalid, expired, or mismatched `Last-Event-ID` falls back silently to a fresh connect (`hello` only).

### Key sync: `POST /stream/{sid}`

- Request: `Content-Type: application/json`, body `blocks::Sync { open: Vec<Have>, close: Vec<String> }`.
- Reply:
  - `200 OK`, body `blocks::Synced { keys: Vec<KeyState> }` (current `rev` only, ring `ops`, whole `screen`, or `gone`: `401 | 403 | 404 | 429 | 500`).
  - `400 Bad Request` on malformed JSON.
  - `404 Not Found` if `sid` is unknown or belongs to a different `device_id` (signals client to reconnect).

### Action: `POST /action` (path configurable via `Routes::action`)

- Request:
  - `Content-Type: application/json` (or absent): parsed as `blocks::Action`.
  - `Content-Type: application/x-www-form-urlencoded`: parsed via `blocks::Action::from_form`.
  - Body larger than `config.max_action_bytes` (default 1 MiB) -> `413 Payload Too Large` before parsing.
- Reply:
  - Success: `200 OK`, `Content-Type: <media>`, body `media.write(&Answer)`.
  - Failure: status per `ActionError`, `Content-Type: <media>`, body `media.write(&Answer { toast: Some(toast), .. })`
    so web (`web/src/shell/source.ts`) and Swift clients render the refusal toast directly.

## 2. Core Rust types (`blocks_server`)

```rust
use std::borrow::Cow;
use std::sync::Arc;
use std::time::{Duration, Instant};
use blocks::{Action, Answer, Block, Hello, MediaType, Outdated, Sync, Synced, Toast, Why};

/// Authenticated caller identity reduced to the three facts the hub needs.
pub trait Caller: Send + Sync {
    fn device_id(&self) -> &str;
    fn scope(&self, _screen: &str) -> Cow<'_, str> {
        Cow::Borrowed("")
    }
    fn max_streams(&self) -> usize {
        4
    }
}

/// Sync screen builder and action handler implemented by core callers (and wrapped by `SyncSource` for axum).
pub trait ScreenSource: Send + Sync {
    type Context: Caller;
    fn build(&self, ctx: &Self::Context, screen: &str) -> Result<Block, ScreenError>;
    fn act(&self, ctx: &Self::Context, action: Action) -> Result<Answer, ActionError>;
    fn on_open(&self, _scope: &str, _screen: &str) {}
    fn on_close(&self, _scope: &str, _screen: &str) {}
}

/// Failure when building a screen; maps to `KeyState.gone`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ScreenError {
    Unauthorized,       // 401
    Forbidden,          // 403
    NotFound,           // 404
    Internal(String),   // 500
}

/// Failure when handling an action; maps to HTTP status + JSON `Answer { toast }`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ActionError {
    BadRequest(String),    // 400
    Unauthorized(String),  // 401
    Forbidden(String),     // 403
    NotFound(String),      // 404
    Conflict(String),      // 409
    Refused(Box<Toast>),   // 422
    Internal(String),      // 500
}

/// Tunable limits and cadences; `Config::default()` carries the production defaults.
#[derive(Clone, Debug)]
pub struct Config {
    pub epoch: String,               // unique process epoch token
    pub batch_window: Duration,      // 50 ms
    pub heartbeat: Duration,         // 15 s
    pub retry: Duration,             // 2 s (SSE `retry:` line)
    pub max_keys_per_stream: usize,  // 16
    pub max_unsent_bytes: usize,     // 1 MiB
    pub resume_ttl: Duration,        // 30 s
    pub idle_shelf_ttl: Duration,    // 300 s
    pub max_action_bytes: usize,     // 1 MiB
}

/// Negotiated HTTP content encoding for one SSE stream.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Encoding {
    Brotli,
    Gzip,
    Identity,
}

impl Encoding {
    pub fn negotiate(accept_encoding: Option<&str>) -> Self;
    pub fn header_value(self) -> Option<&'static str>;
}

/// One long-lived streaming compressor + SSE text framer; sans-IO.
pub struct StreamEncoder { /* private */ }

impl StreamEncoder {
    pub fn new(encoding: Encoding) -> Self;
    pub fn push_retry(&mut self, retry: Duration) -> Result<(), CodecError>;
    pub fn push_event(&mut self, id: Option<&str>, event: Option<&str>, data: &str) -> Result<(), CodecError>;
    pub fn push_heartbeat(&mut self) -> Result<(), CodecError>;
    pub fn flush(&mut self) -> Result<Vec<u8>, CodecError>;
    pub fn finish(self) -> Result<Vec<u8>, CodecError>;
}

/// Request headers/query extracted by the host when opening `GET /stream`.
#[derive(Clone, Copy, Debug, Default)]
pub struct StreamRequest<'a> {
    pub accept: Option<&'a str>,
    pub query_v: Option<u8>,
    pub accept_encoding: Option<&'a str>,
    pub last_event_id: Option<&'a str>,
}

/// Result of `Hub::connect`.
pub struct Connected<C: Caller> {
    pub media: MediaType,
    pub encoding: Encoding,
    pub hello: Hello,
    pub resumed: bool,
    pub stream: Stream<C>,
}

/// One poll step of a `Stream`.
#[derive(Debug, PartialEq, Eq)]
pub enum Chunk {
    Bytes(Vec<u8>),
    Wait(Instant),
    End(Vec<u8>),
}

/// Encoded reply for `POST /action`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ActionResponse {
    pub status: u16,
    pub content_type: String,
    pub body: Vec<u8>,
}

/// Shared coordinator for streams, open shelves, 50 ms batching, and resume state.
pub struct Hub<C: Caller> { /* private */ }

impl<C: Caller + 'static> Hub<C> {
    pub fn new(config: Config) -> Arc<Self>;
    pub fn connect(self: &Arc<Self>, caller: C, req: StreamRequest<'_>, now: Instant) -> Result<Connected<C>, Outdated>;

    // Sync helpers (build/act outside hub lock)
    pub fn sync<S: ScreenSource<Context = C>>(
        &self, source: &S, ctx: &C, sid: &str, sync: Sync, now: Instant,
    ) -> Option<Synced>;
    pub fn flush_dirty<S: ScreenSource<Context = C>>(&self, source: &S, now: Instant) -> Option<Instant>;
    pub fn handle_action_bytes<S: ScreenSource<Context = C>>(
        &self, source: &S, ctx: &C, content_type: Option<&str>, accept: Option<&str>, body: &[u8],
    ) -> ActionResponse;

    // Split async-friendly primitives (used by the `axum` feature or custom async hosts)
    pub fn sync_plan(&self, ctx: &C, sid: &str, sync: Sync, now: Instant) -> Option<SyncPlan<C>>;
    pub fn sync_finish(&self, plan: SyncPlan<C>, built: Vec<(String, Result<Block, ScreenError>)>, now: Instant) -> Synced;
    pub fn due_rebuilds(&self, now: Instant) -> (Vec<Rebuild<C>>, Option<Instant>);
    pub fn publish(&self, scope: &str, screen: &str, block: &Block, now: Instant);

    // Invalidation & lifecycle controls
    pub fn invalidate(&self, scope: &str, screen: &str, now: Instant);
    pub fn invalidate_screen(&self, screen: &str, now: Instant);
    pub fn invalidate_where(&self, pred: impl Fn(&str, &str) -> bool, now: Instant);
    pub fn open_screens(&self) -> Vec<(String, String)>;
    pub fn handover(&self, device_id: &str);
    pub fn close_device(&self, device_id: &str, why: Why);
    pub fn shutdown(&self);
    pub fn set_dirty_waker(&self, waker: Arc<dyn Fn() + Send + Sync>);
}

/// One client's SSE stream. Dropping it moves the stream to `Detached` unless already ended with `Bye`.
pub struct Stream<C: Caller> { /* private */ }

impl<C: Caller + 'static> Stream<C> {
    pub fn sid(&self) -> &str;
    /// Non-blocking poll: drains queued frames (coalescing per key), or emits heartbeat, or returns `Wait(deadline)`.
    pub fn poll_chunk(&mut self, now: Instant) -> Chunk;
    /// Blocking wait (for sync callers like drover): blocks on `Condvar` until a chunk is ready or `max_wait` elapses.
    pub fn wait_chunk(&mut self, now: Instant, max_wait: Duration) -> Chunk;
    /// Registers an external wake hook (e.g. `tokio::sync::Notify::notify_one`) for async hosts.
    pub fn set_waker(&mut self, waker: Arc<dyn Fn() + Send + Sync>);
}
```

## 3. Optional `axum` feature (`blocks_server::axum`)

```rust
use std::future::Future;
use std::sync::Arc;
use axum::extract::FromRequestParts;
use axum::Router;
use blocks::{Action, Answer, Block};
use crate::{ActionError, Caller, Hub, ScreenError, ScreenSource};

/// Async screen builder and action handler for axum/tokio callers.
pub trait AsyncScreenSource: Send + Sync + 'static {
    type Context: Caller + 'static;

    fn build(&self, ctx: &Self::Context, screen: &str) -> impl Future<Output = Result<Block, ScreenError>> + Send;
    fn act(&self, ctx: &Self::Context, action: Action) -> impl Future<Output = Result<Answer, ActionError>> + Send;
    fn on_open(&self, _scope: &str, _screen: &str) {}
    fn on_close(&self, _scope: &str, _screen: &str) {}
}

/// Runs any sync `ScreenSource` on `tokio::task::spawn_blocking`.
pub struct SyncSource<S>(pub Arc<S>);

/// Paths mounted by `router`. Defaults: `"/stream"`, `"/stream/{sid}"`, `"/action"`.
#[derive(Clone, Copy, Debug)]
pub struct Routes {
    pub stream: &'static str,
    pub sync: &'static str,
    pub action: &'static str,
}

/// Ready-made axum router serving compressed SSE streams, key sync, and actions,
/// with an internal 50 ms batching driver task aborted automatically when the router drops.
pub fn router<S, Src, C>(hub: Arc<Hub<C>>, source: Arc<Src>, routes: Routes) -> Router<S>
where
    S: Clone + Send + Sync + 'static,
    C: Caller + FromRequestParts<S> + 'static,
    Src: AsyncScreenSource<Context = C>;
```
