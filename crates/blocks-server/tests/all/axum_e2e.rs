use std::borrow::Cow;
use std::collections::BTreeMap;
use std::future::Future;
use std::io::Write;
use std::net::SocketAddr;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use axum::http::StatusCode;
use blocks_core::{
    Action, Answer, Block, Frame, Have, Hello, Outdated, Screen, Shown, Stat, Sync as WireSync, Synced, Toast, Tone,
};
use blocks_server::axum::{router, AsyncScreenSource, Routes, SyncSource};
use blocks_server::{ActionError, Caller, Config, Hub, ScreenError, ScreenSource};
use brotli::DecompressorWriter;
use flate2::write::GzDecoder;
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::{TcpListener, TcpStream};

fn screen_block(name: &str, val: &str) -> Block {
    Block::Screen(Box::new(Screen::new().id("root").title(name).blocks(vec![
        Block::Stat(Box::new(
            Stat::new().id("val").label("val").value(Shown::Text(val.to_owned())),
        )),
    ])))
}

#[derive(Clone)]
struct AppState {
    tenant: String,
}

#[derive(Clone)]
struct HttpCaller {
    device: String,
    scope: String,
}

impl Caller for HttpCaller {
    fn scope(&self, _screen: &str) -> Cow<'_, str> {
        Cow::Borrowed(&self.scope)
    }

    fn device_id(&self) -> &str {
        &self.device
    }
}

impl FromRequestParts<AppState> for HttpCaller {
    type Rejection = StatusCode;

    fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> impl Future<Output = Result<Self, Self::Rejection>> + Send {
        let device = parts
            .headers
            .get("x-device")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("d1")
            .to_owned();
        std::future::ready(Ok(Self {
            device,
            scope: state.tenant.clone(),
        }))
    }
}

struct DemoSource {
    values: Mutex<BTreeMap<String, String>>,
    builds: AtomicUsize,
}

impl DemoSource {
    fn new(initial: &str) -> Self {
        let mut values = BTreeMap::new();
        values.insert("home".to_owned(), initial.to_owned());
        Self {
            values: Mutex::new(values),
            builds: AtomicUsize::new(0),
        }
    }

    fn set(&self, screen: &str, val: &str) {
        self.values
            .lock()
            .expect("lock")
            .insert(screen.to_owned(), val.to_owned());
    }
}

impl AsyncScreenSource for DemoSource {
    type Context = HttpCaller;

    fn build(&self, _ctx: &Self::Context, screen: &str) -> impl Future<Output = Result<Block, ScreenError>> + Send {
        self.builds.fetch_add(1, Ordering::SeqCst);
        let res = self
            .values
            .lock()
            .expect("lock")
            .get(screen)
            .map(|val| screen_block(screen, val))
            .ok_or(ScreenError::NotFound);
        std::future::ready(res)
    }

    fn act(&self, _ctx: &Self::Context, action: Action) -> impl Future<Output = Result<Answer, ActionError>> + Send {
        if action.action == "refuse" {
            return std::future::ready(Err(ActionError::Refused(Box::new(Toast::new("nope").tone(Tone::Bad)))));
        }
        std::future::ready(Ok(Answer {
            toast: Some(Toast::new(format!("ran:{}", action.action)).tone(Tone::Ok)),
            ..Answer::default()
        }))
    }
}

struct SyncDemoSource {
    value: Mutex<String>,
    on_drop: Mutex<Option<tokio::sync::oneshot::Sender<()>>>,
}

impl Drop for SyncDemoSource {
    fn drop(&mut self) {
        if let Some(tx) = self.on_drop.lock().expect("lock").take() {
            tx.send(()).ok();
        }
    }
}

impl ScreenSource for SyncDemoSource {
    type Context = HttpCaller;

    fn build(&self, _ctx: &Self::Context, screen: &str) -> Result<Block, ScreenError> {
        if screen != "home" {
            return Err(ScreenError::NotFound);
        }
        Ok(screen_block(screen, &self.value.lock().expect("lock")))
    }

    fn act(&self, _ctx: &Self::Context, action: Action) -> Result<Answer, ActionError> {
        Ok(Answer {
            toast: Some(Toast::new(format!("sync:{}", action.action)).tone(Tone::Ok)),
            ..Answer::default()
        })
    }
}

struct ServerHandle {
    addr: SocketAddr,
    abort: tokio::task::AbortHandle,
}

impl Drop for ServerHandle {
    fn drop(&mut self) {
        self.abort.abort();
    }
}

async fn spawn_server(app: axum::Router) -> ServerHandle {
    let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
    let addr = listener.local_addr().expect("local_addr");
    let task = tokio::spawn(async move {
        axum::serve(listener, app).await.ok();
    });
    ServerHandle {
        addr,
        abort: task.abort_handle(),
    }
}

struct HttpHead {
    status: u16,
    headers: BTreeMap<String, String>,
}

async fn read_head(reader: &mut BufReader<TcpStream>) -> HttpHead {
    let mut status_line = String::new();
    reader.read_line(&mut status_line).await.expect("status line");
    let status = status_line
        .split_whitespace()
        .nth(1)
        .expect("status code")
        .parse::<u16>()
        .expect("u16");
    let mut headers = BTreeMap::new();
    loop {
        let mut line = String::new();
        reader.read_line(&mut line).await.expect("header line");
        if line == "\r\n" || line == "\n" || line.is_empty() {
            break;
        }
        if let Some((k, v)) = line.split_once(':') {
            headers.insert(k.trim().to_ascii_lowercase(), v.trim().to_owned());
        }
    }
    HttpHead { status, headers }
}

async fn http_request(
    addr: SocketAddr,
    method: &str,
    path: &str,
    extra_headers: &[(&str, &str)],
    body: &[u8],
) -> (HttpHead, Vec<u8>) {
    let mut stream = TcpStream::connect(addr).await.expect("connect");
    let mut raw = format!("{method} {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n");
    for (k, v) in extra_headers {
        raw.push_str(&format!("{k}: {v}\r\n"));
    }
    if !body.is_empty() || method == "POST" {
        raw.push_str(&format!("Content-Length: {}\r\n", body.len()));
    }
    raw.push_str("\r\n");
    stream.write_all(raw.as_bytes()).await.expect("write head");
    stream.write_all(body).await.expect("write body");
    stream.flush().await.expect("flush");

    let mut reader = BufReader::new(stream);
    let head = read_head(&mut reader).await;
    let mut out = Vec::new();
    if head
        .headers
        .get("transfer-encoding")
        .is_some_and(|v| v.to_ascii_lowercase().contains("chunked"))
    {
        while let Some(chunk) = read_chunked_piece(&mut reader).await {
            out.extend_from_slice(&chunk);
        }
    } else {
        reader.read_to_end(&mut out).await.expect("read body");
    }
    (head, out)
}

async fn open_sse(addr: SocketAddr, path: &str, extra_headers: &[(&str, &str)]) -> (HttpHead, BufReader<TcpStream>) {
    let mut stream = TcpStream::connect(addr).await.expect("connect");
    let mut raw = format!("GET {path} HTTP/1.1\r\nHost: localhost\r\n");
    for (k, v) in extra_headers {
        raw.push_str(&format!("{k}: {v}\r\n"));
    }
    raw.push_str("\r\n");
    stream.write_all(raw.as_bytes()).await.expect("write");
    stream.flush().await.expect("flush");
    let mut reader = BufReader::new(stream);
    let head = read_head(&mut reader).await;
    (head, reader)
}

async fn read_chunked_piece(reader: &mut BufReader<TcpStream>) -> Option<Vec<u8>> {
    let mut size_line = String::new();
    let n = reader.read_line(&mut size_line).await.expect("chunk size");
    if n == 0 {
        return None;
    }
    let hex = size_line.trim().split(';').next().unwrap_or_default();
    let len = usize::from_str_radix(hex, 16).expect("chunk hex");
    if len == 0 {
        let mut tail = String::new();
        reader.read_line(&mut tail).await.ok();
        return None;
    }
    let mut buf = vec![0_u8; len];
    reader.read_exact(&mut buf).await.expect("chunk body");
    let mut crlf = [0_u8; 2];
    reader.read_exact(&mut crlf).await.expect("chunk crlf");
    Some(buf)
}

struct SharedBuf(Arc<Mutex<Vec<u8>>>);

impl Write for SharedBuf {
    fn write(&mut self, buf: &[u8]) -> std::io::Result<usize> {
        self.0.lock().expect("lock").extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> std::io::Result<()> {
        Ok(())
    }
}

enum Decoder {
    Identity(Arc<Mutex<Vec<u8>>>),
    Brotli(Box<DecompressorWriter<SharedBuf>>, Arc<Mutex<Vec<u8>>>),
    Gzip(Box<GzDecoder<SharedBuf>>, Arc<Mutex<Vec<u8>>>),
}

impl Decoder {
    fn new(enc: Option<&str>) -> Self {
        let buf = Arc::new(Mutex::new(Vec::new()));
        match enc {
            Some("br") => Self::Brotli(
                Box::new(DecompressorWriter::new(SharedBuf(Arc::clone(&buf)), 4096)),
                buf,
            ),
            Some("gzip") => Self::Gzip(Box::new(GzDecoder::new(SharedBuf(Arc::clone(&buf)))), buf),
            _ => Self::Identity(buf),
        }
    }

    fn push(&mut self, data: &[u8]) {
        match self {
            Self::Identity(buf) => buf.lock().expect("lock").extend_from_slice(data),
            Self::Brotli(w, _) => {
                w.write_all(data).expect("br write");
                w.flush().expect("br flush");
            }
            Self::Gzip(w, _) => {
                w.write_all(data).expect("gz write");
                w.flush().expect("gz flush");
            }
        }
    }

    fn take_event(&self) -> Option<String> {
        let (Self::Identity(b) | Self::Brotli(_, b) | Self::Gzip(_, b)) = self;
        let mut guard = b.lock().expect("lock");
        let pos = guard.windows(2).position(|w| w == b"\n\n")?;
        let ev: Vec<u8> = guard.drain(..pos + 2).collect();
        Some(String::from_utf8(ev).expect("utf8"))
    }
}

async fn next_sse_event(reader: &mut BufReader<TcpStream>, decoder: &mut Decoder) -> Option<String> {
    if let Some(ev) = decoder.take_event() {
        return Some(ev);
    }
    loop {
        let chunk = tokio::time::timeout(Duration::from_secs(3), read_chunked_piece(reader))
            .await
            .expect("sse chunk timeout")?;
        decoder.push(&chunk);
        if let Some(ev) = decoder.take_event() {
            return Some(ev);
        }
    }
}

fn event_field<'a>(raw: &'a str, key: &str) -> Option<&'a str> {
    raw.lines().find_map(|line| line.strip_prefix(key).map(str::trim))
}

async fn post_sync_home(addr: SocketAddr, sid: &str, device: &str) -> Synced {
    let body = serde_json::to_vec(&WireSync {
        open: vec![Have {
            k: "home".into(),
            rev: None,
        }],
        close: vec![],
    })
    .expect("sync json");
    let (head, bytes) = http_request(
        addr,
        "POST",
        &format!("/stream/{sid}"),
        &[("Content-Type", "application/json"), ("X-Device", device)],
        &body,
    )
    .await;
    assert_eq!(head.status, 200);
    serde_json::from_slice(&bytes).expect("synced")
}

fn cfg_epoch(epoch: &str) -> Config {
    Config {
        epoch: epoch.to_owned(),
        ..Config::default()
    }
}

#[tokio::test]
async fn sse_brotli_batching_and_shutdown() {
    let hub = Hub::new(cfg_epoch("ep-br"));
    let src = Arc::new(DemoSource::new("v0"));
    let app = router(Arc::clone(&hub), Arc::clone(&src), Routes::default()).with_state(AppState {
        tenant: "global".into(),
    });
    let srv = spawn_server(app).await;

    let (head, mut reader) = open_sse(
        srv.addr,
        "/stream?v=3",
        &[("Accept-Encoding", "br"), ("X-Device", "d1")],
    )
    .await;
    assert_eq!(head.status, 200);
    assert_eq!(
        head.headers.get("content-type").map(String::as_str),
        Some("text/event-stream; charset=utf-8")
    );
    assert_eq!(head.headers.get("cache-control").map(String::as_str), Some("no-store"));
    assert_eq!(head.headers.get("x-accel-buffering").map(String::as_str), Some("no"));
    assert_eq!(head.headers.get("vary").map(String::as_str), Some("Accept-Encoding"));
    assert_eq!(head.headers.get("content-encoding").map(String::as_str), Some("br"));

    let mut dec = Decoder::new(Some("br"));
    let hello_ev = next_sse_event(&mut reader, &mut dec).await.expect("hello");
    assert_eq!(event_field(&hello_ev, "event:"), Some("hello"));
    let hello: Hello = serde_json::from_str(event_field(&hello_ev, "data:").expect("data")).expect("hello json");
    assert_eq!(hello.epoch, "ep-br");

    let synced = post_sync_home(srv.addr, &hello.sid, "d1").await;
    assert_eq!(synced.keys.len(), 1);
    assert_eq!(synced.keys[0].rev, Some(1));

    let builds_before = src.builds.load(Ordering::SeqCst);
    for i in 1_u32..=5 {
        src.set("home", &format!("v{i}"));
        hub.invalidate("global", "home", crate::real_clock_now());
    }

    let delta_ev = next_sse_event(&mut reader, &mut dec).await.expect("delta");
    assert_eq!(event_field(&delta_ev, "event:"), None);
    let frame: Frame = serde_json::from_str(event_field(&delta_ev, "data:").expect("data")).expect("frame");
    assert_eq!(frame.k, "home");
    assert_eq!(frame.rev, 2);
    assert_eq!(src.builds.load(Ordering::SeqCst) - builds_before, 1);

    hub.shutdown();
    let bye_ev = next_sse_event(&mut reader, &mut dec).await.expect("bye");
    assert_eq!(event_field(&bye_ev, "event:"), Some("bye"));
    assert!(next_sse_event(&mut reader, &mut dec).await.is_none());
}

#[tokio::test]
async fn sse_gzip_continuous_stream() {
    let hub = Hub::new(cfg_epoch("ep-gz"));
    let src = Arc::new(DemoSource::new("a0"));
    let app = router(Arc::clone(&hub), Arc::clone(&src), Routes::default()).with_state(AppState {
        tenant: "global".into(),
    });
    let srv = spawn_server(app).await;

    let (head, mut reader) = open_sse(srv.addr, "/stream", &[("Accept-Encoding", "gzip")]).await;
    assert_eq!(head.status, 200);
    assert_eq!(head.headers.get("content-encoding").map(String::as_str), Some("gzip"));

    let mut dec = Decoder::new(Some("gzip"));
    let hello_ev = next_sse_event(&mut reader, &mut dec).await.expect("hello");
    let hello: Hello = serde_json::from_str(event_field(&hello_ev, "data:").expect("data")).expect("hello");

    let _ = post_sync_home(srv.addr, &hello.sid, "d1").await;
    src.set("home", "a1");
    hub.invalidate("global", "home", crate::real_clock_now());
    let delta_ev = next_sse_event(&mut reader, &mut dec).await.expect("delta");
    assert_eq!(event_field(&delta_ev, "event:"), None);

    hub.shutdown();
    let bye_ev = next_sse_event(&mut reader, &mut dec).await.expect("bye");
    assert_eq!(event_field(&bye_ev, "event:"), Some("bye"));
}

#[tokio::test]
async fn last_event_id_reconnect_over_http() {
    let hub = Hub::new(cfg_epoch("ep-res"));
    let src = Arc::new(DemoSource::new("r0"));
    let app = router(Arc::clone(&hub), Arc::clone(&src), Routes::default()).with_state(AppState {
        tenant: "global".into(),
    });
    let srv = spawn_server(app).await;

    let (h1, mut r1) = open_sse(
        srv.addr,
        "/stream",
        &[("Accept-Encoding", "identity"), ("X-Device", "d1")],
    )
    .await;
    assert_eq!(h1.status, 200);
    let mut dec1 = Decoder::new(None);
    let hello_ev = next_sse_event(&mut r1, &mut dec1).await.expect("hello");
    let hello: Hello = serde_json::from_str(event_field(&hello_ev, "data:").expect("data")).expect("hello");
    let _ = post_sync_home(srv.addr, &hello.sid, "d1").await;

    hub.publish("global", "home", &screen_block("home", "r1"), crate::real_clock_now());
    let ev1 = next_sse_event(&mut r1, &mut dec1).await.expect("ev1");
    let last_id = event_field(&ev1, "id:").expect("id").to_owned();

    drop(r1);
    hub.publish("global", "home", &screen_block("home", "r2"), crate::real_clock_now());

    let (h2, mut r2) = open_sse(
        srv.addr,
        "/stream",
        &[
            ("Accept-Encoding", "identity"),
            ("X-Device", "d1"),
            ("Last-Event-ID", &last_id),
        ],
    )
    .await;
    assert_eq!(h2.status, 200);
    let mut dec2 = Decoder::new(None);
    let hello2 = next_sse_event(&mut r2, &mut dec2).await.expect("hello2");
    assert_eq!(event_field(&hello2, "event:"), Some("hello"));
    let replay_ev = next_sse_event(&mut r2, &mut dec2).await.expect("replay");
    assert_eq!(event_field(&replay_ev, "event:"), None);
    let frame: Frame = serde_json::from_str(event_field(&replay_ev, "data:").expect("data")).expect("frame");
    assert_eq!(frame.rev, 3);
}

#[tokio::test]
async fn sync_error_paths_and_outdated_version() {
    let hub = Hub::new(cfg_epoch("ep-err"));
    let src = Arc::new(DemoSource::new("e0"));
    let app = router(Arc::clone(&hub), Arc::clone(&src), Routes::default()).with_state(AppState {
        tenant: "global".into(),
    });
    let srv = spawn_server(app).await;

    let (h_old, b_old) = http_request(srv.addr, "GET", "/stream?v=1", &[], b"").await;
    assert_eq!(h_old.status, 406);
    assert_eq!(String::from_utf8(b_old).expect("utf8"), Outdated::App.to_string());

    let (h1, mut r1) = open_sse(srv.addr, "/stream", &[("X-Device", "d1")]).await;
    assert_eq!(h1.status, 200);
    let mut dec = Decoder::new(None);
    let hello_ev = next_sse_event(&mut r1, &mut dec).await.expect("hello");
    let hello: Hello = serde_json::from_str(event_field(&hello_ev, "data:").expect("data")).expect("hello");

    let (h_bad, _) = http_request(
        srv.addr,
        "POST",
        &format!("/stream/{}", hello.sid),
        &[("Content-Type", "application/json"), ("X-Device", "d1")],
        b"{not json",
    )
    .await;
    assert_eq!(h_bad.status, 400);

    let valid = serde_json::to_vec(&WireSync {
        open: vec![],
        close: vec![],
    })
    .expect("sync");
    let (h_miss, _) = http_request(
        srv.addr,
        "POST",
        "/stream/unknown",
        &[("Content-Type", "application/json"), ("X-Device", "d1")],
        &valid,
    )
    .await;
    assert_eq!(h_miss.status, 404);

    let (h_foreign, _) = http_request(
        srv.addr,
        "POST",
        &format!("/stream/{}", hello.sid),
        &[("Content-Type", "application/json"), ("X-Device", "d2")],
        &valid,
    )
    .await;
    assert_eq!(h_foreign.status, 404);
}

#[tokio::test]
async fn action_json_and_form_on_custom_routes() {
    let hub = Hub::new(cfg_epoch("ep-act"));
    let src = Arc::new(DemoSource::new("v0"));
    let routes = Routes {
        stream: "/screens/stream",
        sync: "/screens/stream/{sid}",
        action: "/screens/action",
    };
    let app = router(Arc::clone(&hub), Arc::clone(&src), routes).with_state(AppState {
        tenant: "team-a".into(),
    });
    let srv = spawn_server(app).await;

    let (h_json, b_json) = http_request(
        srv.addr,
        "POST",
        "/screens/action",
        &[("Content-Type", "application/json")],
        br#"{"screen":"home","action":"save"}"#,
    )
    .await;
    assert_eq!(h_json.status, 200);
    let ans_json: Answer = serde_json::from_slice(&b_json).expect("ans json");
    assert_eq!(ans_json.toast.expect("toast").title, "ran:save");

    let (h_form, b_form) = http_request(
        srv.addr,
        "POST",
        "/screens/action",
        &[("Content-Type", "application/x-www-form-urlencoded")],
        b"_screen=home&_action=refresh",
    )
    .await;
    assert_eq!(h_form.status, 200);
    let ans_form: Answer = serde_json::from_slice(&b_form).expect("ans form");
    assert_eq!(ans_form.toast.expect("toast").title, "ran:refresh");
}

#[tokio::test]
async fn action_refused_and_oversized_return_toast_errors() {
    let cfg = Config {
        epoch: "ep-act-err".into(),
        max_action_bytes: 96,
        ..Config::default()
    };
    let hub = Hub::new(cfg);
    let src = Arc::new(DemoSource::new("v0"));
    let app = router(Arc::clone(&hub), Arc::clone(&src), Routes::default()).with_state(AppState {
        tenant: "team-a".into(),
    });
    let srv = spawn_server(app).await;

    let (h_ref, b_ref) = http_request(
        srv.addr,
        "POST",
        "/action",
        &[("Content-Type", "application/json")],
        br#"{"screen":"home","action":"refuse"}"#,
    )
    .await;
    assert_eq!(h_ref.status, 422);
    let ans_ref: Answer = serde_json::from_slice(&b_ref).expect("ans ref");
    assert_eq!(ans_ref.toast.expect("toast").title, "nope");

    let big = format!(r#"{{"screen":"home","action":"{}"}}"#, "x".repeat(120));
    let (h_big, b_big) = http_request(
        srv.addr,
        "POST",
        "/action",
        &[("Content-Type", "application/json")],
        big.as_bytes(),
    )
    .await;
    assert_eq!(h_big.status, 413);
    let ans_big: Answer = serde_json::from_slice(&b_big).expect("ans big");
    assert!(ans_big.toast.is_some());
}

#[tokio::test]
async fn sync_source_adapter_and_drop_guard() {
    let hub = Hub::new(cfg_epoch("ep-sync"));
    let (dropped_tx, dropped_rx) = tokio::sync::oneshot::channel();
    let inner = Arc::new(SyncDemoSource {
        value: Mutex::new("hello-sync".into()),
        on_drop: Mutex::new(Some(dropped_tx)),
    });
    let adapted = Arc::new(SyncSource(inner));
    let app = router(Arc::clone(&hub), adapted, Routes::default()).with_state(AppState {
        tenant: "global".into(),
    });
    let srv = spawn_server(app).await;

    let (h1, mut r1) = open_sse(srv.addr, "/stream", &[]).await;
    assert_eq!(h1.status, 200);
    let mut dec = Decoder::new(None);
    let hello_ev = next_sse_event(&mut r1, &mut dec).await.expect("hello");
    let hello: Hello = serde_json::from_str(event_field(&hello_ev, "data:").expect("data")).expect("hello");
    let synced = post_sync_home(srv.addr, &hello.sid, "d1").await;
    assert_eq!(synced.keys[0].rev, Some(1));

    let (ah, ab) = http_request(
        srv.addr,
        "POST",
        "/action",
        &[("Content-Type", "application/json")],
        br#"{"screen":"home","action":"ping"}"#,
    )
    .await;
    assert_eq!(ah.status, 200);
    let ans: Answer = serde_json::from_slice(&ab).expect("ans");
    assert_eq!(ans.toast.expect("toast").title, "sync:ping");

    drop(r1);
    drop(srv);
    tokio::time::timeout(Duration::from_secs(2), dropped_rx)
        .await
        .expect("drop timeout")
        .expect("source dropped");
}
