use std::borrow::Cow;
use std::collections::BTreeMap;
use std::io::Read;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use blocks_core::{
    Action, Answer, Block, Bye, Frame, Have, Hello, Mirror, Outdated, Screen, Shown, Stat, Sync, Toast, Tone, Why,
    SCHEMA_VERSION,
};
use blocks_server::{ActionError, Caller, Chunk, Config, Encoding, Hub, ScreenError, ScreenSource, StreamRequest};

#[derive(Clone, Debug)]
pub(crate) struct TestCaller {
    id: String,
    scope: String,
    max_streams: usize,
}

impl TestCaller {
    pub(crate) fn new(id: &str) -> Self {
        Self {
            id: id.into(),
            scope: String::new(),
            max_streams: 4,
        }
    }

    fn scoped(id: &str, scope: &str) -> Self {
        Self {
            id: id.into(),
            scope: scope.into(),
            max_streams: 4,
        }
    }

    fn with_limit(mut self, max_streams: usize) -> Self {
        self.max_streams = max_streams;
        self
    }
}

impl Caller for TestCaller {
    fn device_id(&self) -> &str {
        &self.id
    }

    fn scope(&self, _screen: &str) -> Cow<'_, str> {
        Cow::Borrowed(&self.scope)
    }

    fn max_streams(&self) -> usize {
        self.max_streams
    }
}

pub(crate) struct TestSource {
    values: Mutex<BTreeMap<String, i64>>,
    builds: AtomicUsize,
    opened: Mutex<Vec<(String, String)>>,
    closed: Mutex<Vec<(String, String)>>,
}

impl TestSource {
    pub(crate) fn new() -> Self {
        Self {
            values: Mutex::new(BTreeMap::new()),
            builds: AtomicUsize::new(0),
            opened: Mutex::new(Vec::new()),
            closed: Mutex::new(Vec::new()),
        }
    }

    pub(crate) fn set(&self, screen: &str, val: i64) {
        self.values.lock().expect("lock").insert(screen.into(), val);
    }

    fn build_count(&self) -> usize {
        self.builds.load(Ordering::SeqCst)
    }
}

pub(crate) fn counter_block(screen: &str, val: i64) -> Block {
    Block::Screen(Box::new(Screen::new().id("root").title(screen).blocks(
        vec![Block::Stat(Box::new(
                Stat::new()
                    .id("counter")
                    .label("count")
                    .value(Shown::Number(val.into())),
            ))],
    )))
}

impl ScreenSource for TestSource {
    type Context = TestCaller;

    fn build(&self, _ctx: &Self::Context, screen: &str) -> Result<Block, ScreenError> {
        self.builds.fetch_add(1, Ordering::SeqCst);
        match screen {
            "/unauth" => Err(ScreenError::Unauthorized),
            "/forbid" => Err(ScreenError::Forbidden),
            "/missing" => Err(ScreenError::NotFound),
            "/boom" => Err(ScreenError::Internal("db down".into())),
            _ => {
                let val = self
                    .values
                    .lock()
                    .expect("lock")
                    .get(screen)
                    .copied()
                    .unwrap_or_default();
                Ok(counter_block(screen, val))
            }
        }
    }

    fn act(&self, _ctx: &Self::Context, action: Action) -> Result<Answer, ActionError> {
        match action.action.as_str() {
            "bad" => Err(ActionError::BadRequest("bad input".into())),
            "unauth" => Err(ActionError::Unauthorized("sign in".into())),
            "forbid" => Err(ActionError::Forbidden("no access".into())),
            "missing" => Err(ActionError::NotFound("gone".into())),
            "conflict" => Err(ActionError::Conflict("stale".into())),
            "refused" => Err(ActionError::Refused(Box::new(
                Toast::new("quota reached").tone(Tone::Bad),
            ))),
            "boom" => Err(ActionError::Internal("oops".into())),
            "inc" => {
                let mut map = self.values.lock().expect("lock");
                let entry = map.entry(action.screen).or_insert(0);
                *entry += 1;
                let count = *entry;
                Ok(Answer {
                    toast: Some(Toast::new(format!("count={count}")).tone(Tone::Ok)),
                    ..Answer::default()
                })
            }
            _ => Ok(Answer {
                open: Some(action.screen),
                ..Answer::default()
            }),
        }
    }

    fn on_open(&self, scope: &str, screen: &str) {
        self.opened.lock().expect("lock").push((scope.into(), screen.into()));
    }

    fn on_close(&self, scope: &str, screen: &str) {
        self.closed.lock().expect("lock").push((scope.into(), screen.into()));
    }
}

#[derive(Debug)]
pub(crate) struct SseEvent {
    pub(crate) id: Option<String>,
    pub(crate) event: Option<String>,
    pub(crate) data: String,
}

pub(crate) fn parse_sse_events(raw: &str) -> Vec<SseEvent> {
    let mut out = Vec::new();
    for block in raw.split("\n\n") {
        let block = block.trim_matches('\n');
        if block.is_empty() || block.starts_with(':') {
            continue;
        }
        let mut id = None;
        let mut event = None;
        let mut data_lines = Vec::new();
        for line in block.lines() {
            if let Some(v) = line.strip_prefix("id: ") {
                id = Some(v.to_owned());
            } else if let Some(v) = line.strip_prefix("event: ") {
                event = Some(v.to_owned());
            } else if let Some(v) = line.strip_prefix("data: ") {
                data_lines.push(v);
            }
        }
        if !data_lines.is_empty() {
            out.push(SseEvent {
                id,
                event,
                data: data_lines.join("\n"),
            });
        }
    }
    out
}

pub(crate) fn config_with_epoch(epoch: &str) -> Config {
    Config {
        epoch: epoch.into(),
        ..Config::default()
    }
}

pub(crate) fn sync_open(
    hub: &Hub<TestCaller>,
    src: &TestSource,
    caller: &TestCaller,
    sid: &str,
    screen: &str,
    rev: Option<u64>,
    now: std::time::Instant,
) -> blocks_core::Synced {
    hub.sync(
        src,
        caller,
        sid,
        Sync {
            open: vec![Have { k: screen.into(), rev }],
            close: vec![],
        },
        now,
    )
    .expect("sync")
}

pub(crate) fn mirror_with_screen(screen: &str, synced: blocks_core::Synced) -> Mirror {
    let mut mirror = Mirror::default();
    mirror.open(screen);
    let sent = mirror.have();
    mirror.synced(&sent, synced);
    mirror
}

#[test]
fn open_screen_tracking_and_50ms_non_resetting_batch_window() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep1"));
    let src = TestSource::new();
    src.set("/home", 1);
    src.set("/other", 10);

    let caller = TestCaller::new("dev-1");
    let mut conn = hub
        .connect(caller.clone(), StreamRequest::default(), t0)
        .expect("connect");
    let sid = conn.stream.sid().to_owned();
    let Chunk::Bytes(hello_bytes) = conn.stream.poll_chunk(t0) else {
        panic!("expected hello chunk");
    };
    let events = parse_sse_events(&String::from_utf8(hello_bytes).expect("utf8"));
    assert_eq!(events.len(), 1);
    assert_eq!(events[0].event.as_deref(), Some("hello"));
    assert_eq!(events[0].id.as_deref(), Some(format!("ep1:{sid}:0").as_str()));
    let hello: Hello = serde_json::from_str(&events[0].data).expect("hello json");
    assert_eq!(hello.v, SCHEMA_VERSION);

    let synced = sync_open(&hub, &src, &caller, &sid, "/home", None, t0);
    assert_eq!(synced.keys[0].rev, Some(1));
    assert_eq!(src.build_count(), 1);
    assert_eq!(hub.open_screens(), vec![(String::new(), "/home".into())]);
    assert_eq!(src.opened.lock().expect("lock").len(), 1);
    let mut mirror = mirror_with_screen("/home", synced);

    for step in 0..10_u64 {
        src.set("/home", i64::try_from(step + 2).expect("i64"));
        hub.invalidate("", "/home", t0 + Duration::from_millis(step * 4));
        hub.invalidate("", "/unopened", t0 + Duration::from_millis(step * 4));
    }
    assert_eq!(
        hub.flush_dirty(&src, t0 + Duration::from_millis(49)),
        Some(t0 + Duration::from_millis(50))
    );
    assert_eq!(src.build_count(), 1);
    assert_eq!(hub.flush_dirty(&src, t0 + Duration::from_millis(50)), None);
    assert_eq!(src.build_count(), 2);

    let Chunk::Bytes(frame_bytes) = conn.stream.poll_chunk(t0 + Duration::from_millis(50)) else {
        panic!("expected batched frame");
    };
    let evs = parse_sse_events(&String::from_utf8(frame_bytes).expect("utf8"));
    assert_eq!(evs.len(), 1);
    assert_eq!(evs[0].event, None);
    assert_eq!(evs[0].id.as_deref(), Some(format!("ep1:{sid}:1").as_str()));
    let frame: Frame = serde_json::from_str(&evs[0].data).expect("frame json");
    assert_eq!((frame.from, frame.rev), (Some(1), 2));
    mirror.frame(frame);
    assert_eq!(mirror.screen("/home"), Some(&counter_block("/home", 11)));
}

#[test]
fn closed_screen_stays_idle_until_reopened_and_fresh_reopen_skips_build() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep1b"));
    let src = TestSource::new();
    src.set("/home", 1);

    let caller = TestCaller::new("dev-1");
    let mut conn = hub
        .connect(caller.clone(), StreamRequest::default(), t0)
        .expect("connect");
    let sid = conn.stream.sid().to_owned();
    let _ = conn.stream.poll_chunk(t0);
    let _ = sync_open(&hub, &src, &caller, &sid, "/home", None, t0);
    assert_eq!(src.build_count(), 1);

    hub.sync(
        &src,
        &caller,
        &sid,
        Sync {
            open: vec![],
            close: vec!["/home".into()],
        },
        t0 + Duration::from_millis(60),
    )
    .expect("close");
    assert_eq!(hub.open_screens(), Vec::<(String, String)>::new());
    assert_eq!(src.closed.lock().expect("lock").len(), 1);

    src.set("/home", 99);
    hub.invalidate("", "/home", t0 + Duration::from_millis(70));
    assert_eq!(hub.flush_dirty(&src, t0 + Duration::from_secs(1)), None);
    assert_eq!(src.build_count(), 1);

    let reopened = sync_open(&hub, &src, &caller, &sid, "/home", Some(1), t0 + Duration::from_secs(2));
    assert_eq!(src.build_count(), 2);
    assert_eq!(reopened.keys[0].rev, Some(2));
    assert!(reopened.keys[0].ops.is_some());

    let fresh = sync_open(&hub, &src, &caller, &sid, "/home", Some(2), t0 + Duration::from_secs(3));
    assert_eq!(src.build_count(), 2);
    assert_eq!(fresh.keys[0].rev, Some(2));
    assert!(fresh.keys[0].ops.is_none());
    assert!(fresh.keys[0].screen.is_none());
}

#[test]
fn same_key_deltas_coalesce_and_heartbeat_fires_at_15s() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep2"));
    let src = TestSource::new();
    src.set("/s", 1);
    let caller = TestCaller::new("dev-1");
    let mut conn = hub
        .connect(caller.clone(), StreamRequest::default(), t0)
        .expect("connect");
    let sid = conn.stream.sid().to_owned();
    let _ = conn.stream.poll_chunk(t0);

    let synced = sync_open(&hub, &src, &caller, &sid, "/s", None, t0);
    let mut mirror = mirror_with_screen("/s", synced);

    hub.publish("", "/s", &counter_block("/s", 2), t0 + Duration::from_millis(10));
    hub.publish("", "/s", &counter_block("/s", 3), t0 + Duration::from_millis(20));

    let Chunk::Bytes(bytes) = conn.stream.poll_chunk(t0 + Duration::from_millis(20)) else {
        panic!("expected coalesced bytes");
    };
    let evs = parse_sse_events(&String::from_utf8(bytes).expect("utf8"));
    assert_eq!(evs.len(), 1);
    let frame: Frame = serde_json::from_str(&evs[0].data).expect("frame");
    assert_eq!((frame.from, frame.rev), (Some(1), 3));
    mirror.frame(frame);
    assert_eq!(mirror.screen("/s"), Some(&counter_block("/s", 3)));

    let Chunk::Wait(deadline) = conn.stream.poll_chunk(t0 + Duration::from_secs(10)) else {
        panic!("expected wait before heartbeat");
    };
    assert_eq!(deadline, t0 + Duration::from_millis(20) + Duration::from_secs(15));

    let Chunk::Bytes(ping) = conn.stream.poll_chunk(deadline) else {
        panic!("expected heartbeat");
    };
    assert_eq!(String::from_utf8(ping).expect("utf8"), ": ping\n\n");
}

#[test]
fn last_event_id_resume_replays_missed_deltas_and_rejects_foreign_device() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep3"));
    let src = TestSource::new();
    src.set("/chat", 1);
    let caller = TestCaller::new("dev-a");

    let mut c1 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("c1");
    let sid1 = c1.stream.sid().to_owned();
    let _ = c1.stream.poll_chunk(t0);
    let mut mirror = mirror_with_screen("/chat", sync_open(&hub, &src, &caller, &sid1, "/chat", None, t0));

    hub.publish("", "/chat", &counter_block("/chat", 2), t0 + Duration::from_secs(1));
    let Chunk::Bytes(rev2_chunk) = c1.stream.poll_chunk(t0 + Duration::from_secs(1)) else {
        panic!("expected rev 2 chunk");
    };
    let rev2_evs = parse_sse_events(&String::from_utf8(rev2_chunk).expect("utf8"));
    mirror.frame(serde_json::from_str(&rev2_evs[0].data).expect("rev2 frame"));
    let last_seen_id = rev2_evs[0].id.clone().expect("event id");
    assert_eq!(last_seen_id, format!("ep3:{sid1}:1"));

    drop(c1);
    assert_eq!(hub.open_screens(), Vec::<(String, String)>::new());
    hub.publish("", "/chat", &counter_block("/chat", 3), t0 + Duration::from_secs(2));
    hub.invalidate("", "/chat", t0 + Duration::from_secs(3));

    let req = StreamRequest {
        last_event_id: Some(&last_seen_id),
        ..StreamRequest::default()
    };
    let foreign = hub
        .connect(TestCaller::new("dev-other"), req, t0 + Duration::from_secs(5))
        .expect("foreign");
    assert!(!foreign.resumed);
    drop(foreign);

    let mut c2 = hub
        .connect(caller, req, t0 + Duration::from_secs(5))
        .expect("c2 resume");
    assert!(c2.resumed);
    let Chunk::Bytes(first_chunk) = c2.stream.poll_chunk(t0 + Duration::from_secs(5)) else {
        panic!("expected hello + replay");
    };
    let evs = parse_sse_events(&String::from_utf8(first_chunk).expect("utf8"));
    assert_eq!(evs.len(), 2);
    assert_eq!(evs[0].event.as_deref(), Some("hello"));
    let replay: Frame = serde_json::from_str(&evs[1].data).expect("replay frame");
    assert_eq!((replay.from, replay.rev), (Some(2), 3));
    mirror.frame(replay);
    assert_eq!(mirror.screen("/chat"), Some(&counter_block("/chat", 3)));

    let (due_immediately, _) = hub.due_rebuilds(t0 + Duration::from_secs(5));
    assert_eq!(due_immediately.len(), 1);
    assert_eq!(due_immediately[0].screen, "/chat");
}

#[test]
fn last_event_id_live_handover_and_expired_resume() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep3b"));
    let src = TestSource::new();
    let caller = TestCaller::new("dev-a");

    let mut c1 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("c1");
    let sid1 = c1.stream.sid().to_owned();
    let _ = c1.stream.poll_chunk(t0);
    let _ = sync_open(&hub, &src, &caller, &sid1, "/chat", None, t0);

    let live_id = format!("ep3b:{sid1}:0");
    let mut c2 = hub
        .connect(
            caller.clone(),
            StreamRequest {
                last_event_id: Some(&live_id),
                ..StreamRequest::default()
            },
            t0 + Duration::from_secs(1),
        )
        .expect("live handover");
    assert!(c2.resumed);

    let Chunk::End(bye_bytes) = c1.stream.poll_chunk(t0 + Duration::from_secs(1)) else {
        panic!("expected handover bye on old live stream");
    };
    let bye_evs = parse_sse_events(&String::from_utf8(bye_bytes).expect("utf8"));
    assert_eq!(bye_evs[0].event.as_deref(), Some("bye"));
    let bye: Bye = serde_json::from_str(&bye_evs[0].data).expect("bye");
    assert_eq!(bye.why, Why::Handover);

    let sid2 = c2.stream.sid().to_owned();
    let _ = c2.stream.poll_chunk(t0 + Duration::from_secs(1));
    drop(c2);

    let expired = hub
        .connect(
            caller,
            StreamRequest {
                last_event_id: Some(&format!("ep3b:{sid2}:0")),
                ..StreamRequest::default()
            },
            t0 + Duration::from_secs(40),
        )
        .expect("expired");
    assert!(!expired.resumed);
}

#[test]
fn sent_log_overflow_falls_back_to_whole_screen_on_resume() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep4"));
    let src = TestSource::new();
    let caller = TestCaller::new("dev-1");
    let mut c1 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("c1");
    let sid1 = c1.stream.sid().to_owned();
    let _ = c1.stream.poll_chunk(t0);
    let _ = sync_open(&hub, &src, &caller, &sid1, "/k", None, t0);

    for i in 1..=70_i64 {
        let now = t0 + Duration::from_millis(u64::try_from(i).expect("u64"));
        hub.publish("", "/k", &counter_block("/k", i), now);
        let _ = c1.stream.poll_chunk(now);
    }
    drop(c1);

    let mut c2 = hub
        .connect(
            caller,
            StreamRequest {
                last_event_id: Some(&format!("ep4:{sid1}:1")),
                ..StreamRequest::default()
            },
            t0 + Duration::from_secs(1),
        )
        .expect("resume overflow");
    assert!(c2.resumed);
    let Chunk::Bytes(bytes) = c2.stream.poll_chunk(t0 + Duration::from_secs(1)) else {
        panic!("expected hello + whole screen");
    };
    let evs = parse_sse_events(&String::from_utf8(bytes).expect("utf8"));
    assert_eq!(evs.len(), 2);
    let frame: Frame = serde_json::from_str(&evs[1].data).expect("frame");
    assert_eq!(frame.from, None);
    assert!(frame.screen.is_some());
}

#[test]
fn device_limit_evicts_oldest_without_detached_resume() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep5"));
    let caller = TestCaller::new("dev-1").with_limit(2);

    let mut s1 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("s1");
    let sid1 = s1.stream.sid().to_owned();
    let _ = s1.stream.poll_chunk(t0);
    let mut s2 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("s2");
    let _ = s2.stream.poll_chunk(t0);
    let mut s3 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("s3");
    let _ = s3.stream.poll_chunk(t0);

    let Chunk::End(evict_bytes) = s1.stream.poll_chunk(t0) else {
        panic!("expected s1 evicted");
    };
    let bye: Bye =
        serde_json::from_str(&parse_sse_events(&String::from_utf8(evict_bytes).expect("utf8"))[0].data).expect("bye");
    assert_eq!(bye.why, Why::Evicted);
    drop(s1);

    let try_resume = hub
        .connect(
            caller,
            StreamRequest {
                last_event_id: Some(&format!("ep5:{sid1}:0")),
                ..StreamRequest::default()
            },
            t0 + Duration::from_secs(1),
        )
        .expect("cannot resume evicted");
    assert!(!try_resume.resumed);
}

#[test]
fn max_keys_and_unsent_backpressure_enforce_caps() {
    let t0 = crate::fake_clock_origin();
    let cfg = Config {
        epoch: "ep5b".into(),
        max_keys_per_stream: 2,
        max_unsent_bytes: 256,
        ..Config::default()
    };
    let hub = Hub::<TestCaller>::new(cfg);
    let src = TestSource::new();
    let caller = TestCaller::new("dev-1");

    let mut conn = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("conn");
    let sid = conn.stream.sid().to_owned();
    let _ = conn.stream.poll_chunk(t0);

    let synced = hub
        .sync(
            &src,
            &caller,
            &sid,
            Sync {
                open: ["/a", "/b", "/c"]
                    .into_iter()
                    .map(|k| Have { k: k.into(), rev: None })
                    .collect(),
                close: vec![],
            },
            t0 + Duration::from_secs(1),
        )
        .expect("sync");
    assert_eq!(synced.keys[0].gone, None);
    assert_eq!(synced.keys[1].gone, None);
    assert_eq!(synced.keys[2].gone, Some(429));

    for i in 1..=20_i64 {
        hub.publish("", "/a", &counter_block("/a", i), t0 + Duration::from_secs(2));
    }
    let Chunk::End(bp_bytes) = conn.stream.poll_chunk(t0 + Duration::from_secs(2)) else {
        panic!("expected backpressure eviction");
    };
    let bp_bye: Bye =
        serde_json::from_str(&parse_sse_events(&String::from_utf8(bp_bytes).expect("utf8"))[0].data).expect("bye");
    assert_eq!(bp_bye.why, Why::Evicted);
}

#[test]
fn version_negotiation_and_screen_errors_map_to_expected_codes() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep6"));
    let src = TestSource::new();
    let caller = TestCaller::scoped("dev-1", "u1");
    let req_v = |v| StreamRequest {
        query_v: Some(v),
        ..StreamRequest::default()
    };

    assert_eq!(hub.connect(caller.clone(), req_v(1), t0).err(), Some(Outdated::App));
    assert_eq!(
        hub.connect(caller.clone(), req_v(SCHEMA_VERSION + 2), t0).err(),
        Some(Outdated::Server)
    );
    let conn = hub
        .connect(caller.clone(), req_v(SCHEMA_VERSION - 1), t0)
        .expect("connect prev");
    assert_eq!(conn.media.v, SCHEMA_VERSION - 1);

    let synced = hub
        .sync(
            &src,
            &caller,
            conn.stream.sid(),
            Sync {
                open: ["/unauth", "/forbid", "/missing", "/boom", "/ok"]
                    .into_iter()
                    .map(|k| Have { k: k.into(), rev: None })
                    .collect(),
                close: vec![],
            },
            t0,
        )
        .expect("sync");
    let codes: Vec<Option<u16>> = synced.keys.iter().map(|k| k.gone).collect();
    assert_eq!(codes, vec![Some(401), Some(403), Some(404), Some(500), None]);
}

#[test]
fn compressed_brotli_stream_delivers_hello_delta_and_bye() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep6b"));
    let src = TestSource::new();
    let caller = TestCaller::scoped("dev-1", "u1");

    let mut conn = hub
        .connect(
            caller.clone(),
            StreamRequest {
                query_v: Some(SCHEMA_VERSION - 1),
                accept_encoding: Some("gzip, br"),
                ..StreamRequest::default()
            },
            t0,
        )
        .expect("connect br");
    assert_eq!(conn.encoding, Encoding::Brotli);
    let _ = sync_open(&hub, &src, &caller, conn.stream.sid(), "/ok", None, t0);

    let mut wire = Vec::new();
    if let Chunk::Bytes(b) = conn.stream.poll_chunk(t0) {
        wire.extend_from_slice(&b);
    }
    hub.publish("u1", "/ok", &counter_block("/ok", 42), t0 + Duration::from_secs(1));
    if let Chunk::Bytes(b) = conn.stream.poll_chunk(t0 + Duration::from_secs(1)) {
        wire.extend_from_slice(&b);
    }
    hub.close_device("dev-1", Why::Unpaired);
    if let Chunk::End(b) = conn.stream.poll_chunk(t0 + Duration::from_secs(2)) {
        wire.extend_from_slice(&b);
    }

    let mut dec = brotli::Decompressor::new(wire.as_slice(), 4096);
    let mut text = String::new();
    dec.read_to_string(&mut text).expect("brotli stream");
    let evs = parse_sse_events(&text);
    assert_eq!(evs.len(), 3);
    assert_eq!(evs[0].event.as_deref(), Some("hello"));
    assert_eq!(evs[1].event, None);
    assert_eq!(evs[2].event.as_deref(), Some("bye"));
}

#[test]
fn handle_action_bytes_accepts_json_form_and_enforces_limits() {
    let cfg = Config {
        epoch: "ep7".into(),
        max_action_bytes: 128,
        ..Config::default()
    };
    let hub = Hub::<TestCaller>::new(cfg);
    let src = TestSource::new();
    let caller = TestCaller::new("dev-1");

    let json_body = serde_json::to_vec(&Action {
        screen: "/home".into(),
        block: Some("btn".into()),
        action: "inc".into(),
        values: serde_json::Map::new(),
    })
    .expect("json");
    let ok_json = hub.handle_action_bytes(&src, &caller, Some("application/json"), None, &json_body);
    assert_eq!(ok_json.status, 200);
    let ans: Answer = serde_json::from_slice(&ok_json.body).expect("ans");
    assert_eq!(ans.toast.expect("toast").title, "count=1");

    let ok_form = hub.handle_action_bytes(
        &src,
        &caller,
        Some("application/x-www-form-urlencoded; charset=utf-8"),
        None,
        b"_screen=%2Fhome&_action=inc",
    );
    assert_eq!(ok_form.status, 200);
    let ans2: Answer = serde_json::from_slice(&ok_form.body).expect("ans2");
    assert_eq!(ans2.toast.expect("toast").title, "count=2");

    let huge = vec![b'a'; 200];
    let too_large = hub.handle_action_bytes(&src, &caller, Some("application/json"), None, &huge);
    assert_eq!(too_large.status, 413);
    let large_ans: Answer = serde_json::from_slice(&too_large.body).expect("413 ans");
    assert!(large_ans.toast.is_some());

    let outdated = hub.handle_action_bytes(
        &src,
        &caller,
        Some("application/json"),
        Some("application/vnd.blocks+json;v=1"),
        &json_body,
    );
    assert_eq!(outdated.status, 406);
}

#[test]
fn handle_action_bytes_maps_all_action_errors() {
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep7b"));
    let src = TestSource::new();
    let caller = TestCaller::new("dev-1");

    for (act_name, want_status) in [
        ("bad", 400_u16),
        ("unauth", 401),
        ("forbid", 403),
        ("missing", 404),
        ("conflict", 409),
        ("refused", 422),
        ("boom", 500),
    ] {
        let body = serde_json::to_vec(&Action {
            screen: "/home".into(),
            block: None,
            action: act_name.into(),
            values: serde_json::Map::new(),
        })
        .expect("body");
        let resp = hub.handle_action_bytes(&src, &caller, None, None, &body);
        assert_eq!(resp.status, want_status);
        let err_ans: Answer = serde_json::from_slice(&resp.body).expect("err ans");
        assert!(err_ans.toast.is_some());
    }
}

#[test]
fn wait_chunk_wakes_on_publish_from_another_thread() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep8"));
    let src = TestSource::new();
    let caller = TestCaller::new("dev-1");
    let mut conn = hub
        .connect(caller.clone(), StreamRequest::default(), t0)
        .expect("connect");
    let sid = conn.stream.sid().to_owned();
    let _ = conn.stream.poll_chunk(t0);
    hub.sync(
        &src,
        &caller,
        &sid,
        Sync {
            open: vec![Have {
                k: "/w".into(),
                rev: None,
            }],
            close: vec![],
        },
        t0,
    )
    .expect("sync");

    let hub_bg = Arc::clone(&hub);
    let ready = Arc::new(std::sync::Barrier::new(2));
    let ready_bg = Arc::clone(&ready);
    let handle = std::thread::spawn(move || {
        ready_bg.wait();
        hub_bg.publish("", "/w", &counter_block("/w", 7), t0 + Duration::from_millis(20));
    });

    ready.wait();
    let chunk = conn.stream.wait_chunk(t0, Duration::from_secs(2));
    handle.join().expect("join");
    let Chunk::Bytes(bytes) = chunk else {
        panic!("expected wake bytes");
    };
    let evs = parse_sse_events(&String::from_utf8(bytes).expect("utf8"));
    assert_eq!(evs.len(), 1);
}
