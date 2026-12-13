# blocks-server: caller usage sketches

Sketched first so the API is shaped around its two real callers (`cooee` and `drover`) and a minimal outside app.

## 1. `cooee` (axum feature)

`cooee` deletes `crates/cooee-server/src/live.rs` (~540 lines), `routes/stream.rs` (~80 lines), and `screens/action.rs`
(~25 lines). Its auth extractors (`Paired`, `Asking`), `Hub`, pairing handover, and screen builders stay in `cooee`.

```rust
use std::borrow::Cow;
use std::sync::Arc;
use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use blocks::{Action, Answer, Block};
use blocks_server::{ActionError, Caller, Config, Hub, ScreenError};
use blocks_server::axum::{AsyncScreenSource, Routes, router};

#[derive(Clone)]
pub(crate) enum Who {
    Device(cooee_core::Device),
    Asking { claim: String, data: std::path::PathBuf },
}

impl Caller for Who {
    fn device_id(&self) -> &str {
        match self {
            Self::Device(d) => &d.id,
            Self::Asking { claim, .. } => claim,
        }
    }

    fn scope(&self, _screen: &str) -> Cow<'_, str> {
        match self {
            Self::Device(_) => Cow::Borrowed(""),
            Self::Asking { claim, .. } => Cow::Owned(format!("claim-{claim}")),
        }
    }

    fn max_streams(&self) -> usize {
        match self {
            Self::Device(_) => 4,
            Self::Asking { .. } => 1,
        }
    }
}

impl FromRequestParts<AppState> for Who {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &AppState) -> Result<Self, Self::Rejection> {
        // Reuses cooee's existing Paired / Asking extractors; returns 401 if neither matches.
        extract_who(parts, state).await
    }
}

pub(crate) struct CooeeScreens {
    app: AppState,
    watchers: std::sync::Mutex<std::collections::HashMap<(String, String), tokio::task::JoinHandle<()>>>,
}

impl AsyncScreenSource for CooeeScreens {
    type Context = Who;

    async fn build(&self, who: &Who, screen: &str) -> Result<Block, ScreenError> {
        let app = self.app.clone();
        let who = who.clone();
        let screen = screen.to_owned();
        tokio::task::spawn_blocking(move || crate::screens::build(&app, &who, &screen))
            .await
            .map_err(|e| ScreenError::Internal(e.to_string()))?
    }

    async fn act(&self, who: &Who, action: Action) -> Result<Answer, ActionError> {
        let answer = crate::screens::act(&self.app, who, &action).await?;
        if action.action == "more" {
            self.app.blocks.invalidate("", &action.screen, std::time::Instant::now());
        }
        Ok(answer)
    }

    fn on_open(&self, scope: &str, screen: &str) {
        // Subscribe to cooee's broadcast channel only while this screen has >= 1 live viewer.
        // The tiny task forwards wakeups into `blocks.invalidate(scope, screen, Instant::now())`.
        self.spawn_watcher(scope, screen);
    }

    fn on_close(&self, scope: &str, screen: &str) {
        if let Some(task) = self.watchers.lock().unwrap_or_else(|e| e.into_inner()).remove(&(scope.into(), screen.into())) {
            task.abort();
        }
    }
}
```

Wiring into `cooee`'s existing axum `Router<AppState>`:

```rust
let blocks = Hub::<Who>::new(Config::default());
let screens = Arc::new(CooeeScreens::new(app.clone()));

// Existing pairing flow calls:
//   app.blocks.handover(&claim_id);

let routes = Routes {
    stream: "/stream",
    sync: "/stream/{sid}",
    action: "/screens/action",
};

let app_router = Router::new()
    .merge(blocks_server::axum::router(blocks, screens, routes))
    .merge(other_cooee_routes())
    .with_state(app);
```

What `cooee` gains immediately:
- Continuous brotli / gzip compression on `GET /stream` (axum's built-in `Sse` sent uncompressed frames).
- 50 ms coalesced op batching across bursts and `Last-Event-ID` reconnect replay.
- ~640 lines of custom `Shelf`/`Tap`/`Frames`/eviction/idle-sweep plumbing deleted.

## 2. `drover` (core only, no axum, no tokio in `crates/api`)

`drover`'s `crates/server/src/conn.rs` accepts sockets on its 2-worker tokio pool and hands blocking `std::net::TcpStream`
jobs to synchronous `crates/api`. `drover` depends on `blocks-server` with `default-features = true` (no `axum` feature)
and replaces `serve/devstream.rs` and `serve/sse.rs`.

```rust
use std::borrow::Cow;
use std::io::Write;
use std::net::TcpStream;
use std::time::{Duration, Instant};
use blocks::{Action, Answer, Block};
use blocks_server::{ActionError, Caller, Chunk, Hub, ScreenError, ScreenSource, StreamRequest};

#[derive(Clone)]
struct Device {
    who: String,
    label: Option<String>,
    paired: bool,
}

impl Caller for Device {
    fn device_id(&self) -> &str {
        &self.who
    }

    fn scope(&self, _screen: &str) -> Cow<'_, str> {
        Cow::Borrowed(if self.paired { "paired" } else { "public" })
    }
}

struct DroverScreens<'a> {
    server: &'a Server<'a>,
    ctx: &'a Ctx,
}

impl ScreenSource for DroverScreens<'_> {
    type Context = Device;

    fn build(&self, dev: &Device, screen: &str) -> Result<Block, ScreenError> {
        let (path, query) = screen.split_once('?').unwrap_or((screen, ""));
        if path.starts_with("/screens/lanes/") && !dev.paired {
            return Err(ScreenError::Unauthorized);
        }
        self.server.build_screen_block(self.ctx, dev, path, query)
    }

    fn act(&self, dev: &Device, action: Action) -> Result<Answer, ActionError> {
        if !dev.paired {
            return Err(ActionError::Unauthorized("pair this device first".into()));
        }
        let answer = self.server.perform(self.ctx, dev, &action)?;
        self.server.blocks.invalidate_where(|_, _| true, Instant::now());
        Ok(answer)
    }
}
```

Serving `GET /stream`, `POST /stream/{sid}`, and `POST /action` on drover's blocking HTTP handler:

```rust
// GET /stream — blocking handler thread owns the TcpStream.
fn device_stream(&self, s: &mut TcpStream, head: &str, query_v: Option<u8>) -> std::io::Result<()> {
    let dev = self.caller(head);
    let req = StreamRequest {
        accept: header(head, "accept"),
        query_v,
        accept_encoding: header(head, "accept-encoding"),
        last_event_id: header(head, "last-event-id"),
    };
    let mut conn = match self.blocks.connect(dev, req, Instant::now()) {
        Ok(c) => c,
        Err(outdated) => return write_http(s, 406, "text/plain", outdated.to_string().as_bytes()),
    };

    write!(
        s,
        "HTTP/1.1 200 OK\r\nContent-Type: text/event-stream; charset=utf-8\r\n\
         Cache-Control: no-store\r\nX-Accel-Buffering: no\r\nVary: Accept-Encoding\r\n"
    )?;
    if let Some(enc) = conn.encoding.header_value() {
        write!(s, "Content-Encoding: {enc}\r\n")?;
    }
    write!(s, "Connection: close\r\n\r\n")?;

    loop {
        match conn.stream.wait_chunk(Instant::now(), Duration::from_millis(500)) {
            Chunk::Bytes(bytes) => {
                if !write_all_with_timeout(s, &bytes) || hung_up(s) {
                    return Ok(()); // Drop moves stream to Detached for 30 s resume.
                }
            }
            Chunk::Wait(_) => {
                if hung_up(s) {
                    return Ok(());
                }
            }
            Chunk::End(final_bytes) => {
                let _ = write_all_with_timeout(s, &final_bytes);
                return Ok(());
            }
        }
    }
}

// POST /stream/{sid}
fn stream_sync(&self, ctx: &Ctx, head: &str, sid: &str, body: &[u8]) -> Res {
    let dev = self.caller(head);
    let Ok(sync) = serde_json::from_slice::<blocks::Sync>(body) else {
        return line("400 Bad Request", "invalid Sync payload");
    };
    let source = DroverScreens { server: self, ctx };
    match self.blocks.sync(&source, &dev, sid, sync, Instant::now()) {
        Some(synced) => json_res("200 OK", &synced),
        None => line("404 Not Found", "no such stream"),
    }
}

// POST /action
fn action(&self, ctx: &Ctx, head: &str, body: &[u8]) -> Res {
    let dev = self.caller(head);
    let source = DroverScreens { server: self, ctx };
    let r = self.blocks.handle_action_bytes(
        &source,
        &dev,
        header(head, "content-type"),
        header(head, "accept"),
        body,
    );
    raw_res(r.status, &r.content_type, r.body)
}

// Background publisher thread (existing drover publisher loop)
fn publisher_tick(&self, ctx: &Ctx) -> Option<Instant> {
    let source = DroverScreens { server: self, ctx };
    self.blocks.flush_dirty(&source, Instant::now())
}
```

Notice how `drover`'s `crates/api` stays 100% synchronous, never imports `tokio` or `axum`, and gets brotli + gzip
continuous stream compression, 50 ms batching, open-screen-only diffing, and `Last-Event-ID` resume from the same
core `cooee` uses.

## 3. Minimal external axum app (sync `ScreenSource`)

An outside app whose state is an in-memory store or SQLite connection (sync) does not have to write async boilerplate:

```rust
let hub = Hub::<User>::new(Config::default());
let source = Arc::new(blocks_server::axum::SyncSource(Arc::new(MySyncScreens::new(db))));

let app = axum::Router::new()
    .merge(blocks_server::axum::router(hub.clone(), source, Routes::default()))
    .with_state(app_state);
```

`SyncSource` wraps `build` and `act` in `tokio::task::spawn_blocking` automatically.
