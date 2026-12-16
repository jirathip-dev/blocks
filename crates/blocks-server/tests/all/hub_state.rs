use std::sync::{Arc, Mutex};
use std::time::Duration;

use blocks_core::{Bye, Frame, Have, Sync, Why};
use blocks_server::{Chunk, Config, Hub, StreamRequest};

use crate::hub::{
    config_with_epoch, counter_block, mirror_with_screen, parse_sse_events, sync_open, TestCaller, TestSource,
};

struct OpenedScreen {
    hub: Arc<Hub<TestCaller>>,
    src: TestSource,
    caller: TestCaller,
    conn: blocks_server::Connected<TestCaller>,
    sid: String,
    mirror: blocks_core::Mirror,
}

impl OpenedScreen {
    fn open(epoch: &str, screen: &str, t0: std::time::Instant) -> Self {
        let hub = Hub::<TestCaller>::new(config_with_epoch(epoch));
        let src = TestSource::new();
        src.set(screen, 1);
        let caller = TestCaller::new("dev-1");
        let mut conn = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("conn");
        let sid = conn.stream.sid().to_owned();
        let _ = conn.stream.poll_chunk(t0);
        let mirror = mirror_with_screen(screen, sync_open(&hub, &src, &caller, &sid, screen, None, t0));
        Self {
            hub,
            src,
            caller,
            conn,
            sid,
            mirror,
        }
    }
}

#[test]
fn invalidation_during_build_is_not_erased_by_publish() {
    let t0 = crate::fake_clock_origin();
    let mut env = OpenedScreen::open("ep9a", "/home", t0);

    env.hub.invalidate("", "/home", t0);
    let (rebuilds, _) = env.hub.due_rebuilds(t0 + Duration::from_millis(50));
    assert_eq!(rebuilds.len(), 1);

    env.src.set("/home", 3);
    env.hub.invalidate("", "/home", t0 + Duration::from_millis(55));
    env.hub
        .publish("", "/home", &counter_block("/home", 2), t0 + Duration::from_millis(60));
    assert_eq!(env.hub.next_due(), Some(t0 + Duration::from_millis(105)));

    let (rebuilds2, _) = env.hub.due_rebuilds(t0 + Duration::from_millis(105));
    assert_eq!(rebuilds2.len(), 1);
    env.hub
        .publish("", "/home", &counter_block("/home", 3), t0 + Duration::from_millis(105));
    assert_eq!(env.hub.next_due(), None);

    let Chunk::Bytes(bytes) = env.conn.stream.poll_chunk(t0 + Duration::from_millis(105)) else {
        panic!("expected delta frame");
    };
    for ev in parse_sse_events(&String::from_utf8(bytes).expect("utf8")) {
        env.mirror.frame(serde_json::from_str(&ev.data).expect("frame"));
    }
    assert_eq!(env.mirror.screen("/home"), Some(&counter_block("/home", 3)));
}

#[test]
fn invalidation_during_sync_build_is_not_erased_by_sync_finish() {
    let t0 = crate::fake_clock_origin();
    let mut env = OpenedScreen::open("ep9b", "/home", t0);

    let close = Sync {
        open: vec![],
        close: vec!["/home".into()],
    };
    let _ = env
        .hub
        .sync(&env.src, &env.caller, &env.sid, close, t0 + Duration::from_millis(200))
        .expect("close");
    env.hub.invalidate("", "/home", t0 + Duration::from_millis(205));
    let reopen = Sync {
        open: vec![Have {
            k: "/home".into(),
            rev: Some(1),
        }],
        close: vec![],
    };
    let plan = env
        .hub
        .sync_plan(&env.caller, &env.sid, reopen, t0 + Duration::from_millis(210))
        .expect("plan");
    assert_eq!(plan.to_build(), &["/home".to_owned()]);

    env.src.set("/home", 4);
    env.hub.invalidate("", "/home", t0 + Duration::from_millis(215));
    let _ = env.hub.sync_finish(
        plan,
        vec![("/home".into(), Ok(counter_block("/home", 1)))],
        t0 + Duration::from_millis(220),
    );
    assert_eq!(env.hub.next_due(), Some(t0 + Duration::from_millis(270)));
    assert_eq!(env.hub.flush_dirty(&env.src, t0 + Duration::from_millis(270)), None);
    let Chunk::Bytes(sync_bytes) = env.conn.stream.poll_chunk(t0 + Duration::from_millis(270)) else {
        panic!("expected post-sync_finish rebuild delta");
    };
    let evs = parse_sse_events(&String::from_utf8(sync_bytes).expect("utf8"));
    assert_eq!(evs.len(), 1);
    env.mirror.frame(serde_json::from_str(&evs[0].data).expect("frame"));
    assert_eq!(env.mirror.screen("/home"), Some(&counter_block("/home", 4)));
}

#[test]
fn live_handover_does_not_fire_duplicate_on_open() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep10"));
    let src = TestSource::new();
    let opened = Arc::new(Mutex::new(Vec::<(String, String)>::new()));
    let closed = Arc::new(Mutex::new(Vec::<(String, String)>::new()));
    let opened_hook = Arc::clone(&opened);
    let closed_hook = Arc::clone(&closed);
    hub.set_screen_hooks(
        Arc::new(move |s, k| opened_hook.lock().expect("lock").push((s.into(), k.into()))),
        Arc::new(move |s, k| closed_hook.lock().expect("lock").push((s.into(), k.into()))),
    );

    let caller = TestCaller::new("dev-a");
    let mut c1 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("c1");
    let sid1 = c1.stream.sid().to_owned();
    let _ = c1.stream.poll_chunk(t0);
    let _ = sync_open(&hub, &src, &caller, &sid1, "/chat", None, t0);
    assert_eq!(*opened.lock().expect("lock"), vec![(String::new(), "/chat".into())]);
    assert!(closed.lock().expect("lock").is_empty());

    let c2 = hub
        .connect(
            caller.clone(),
            StreamRequest {
                last_event_id: Some(&format!("ep10:{sid1}:0")),
                ..StreamRequest::default()
            },
            t0 + Duration::from_secs(1),
        )
        .expect("c2");
    let sid2 = c2.stream.sid().to_owned();
    assert!(c2.resumed);
    assert_eq!(*opened.lock().expect("lock"), vec![(String::new(), "/chat".into())]);
    assert!(closed.lock().expect("lock").is_empty());
    assert_eq!(hub.open_screens(), vec![(String::new(), "/chat".into())]);

    drop(c1);
    assert!(closed.lock().expect("lock").is_empty());
    drop(c2);
    assert_eq!(*closed.lock().expect("lock"), vec![(String::new(), "/chat".into())]);

    let _c3 = hub
        .connect(
            caller,
            StreamRequest {
                last_event_id: Some(&format!("ep10:{sid2}:0")),
                ..StreamRequest::default()
            },
            t0 + Duration::from_secs(2),
        )
        .expect("c3");
    assert_eq!(opened.lock().expect("lock").len(), 2);
}

fn connect_resume(
    hub: &Arc<Hub<TestCaller>>,
    caller: &TestCaller,
    last_id: &str,
    now: std::time::Instant,
) -> blocks_server::Connected<TestCaller> {
    hub.connect(
        caller.clone(),
        StreamRequest {
            last_event_id: Some(last_id),
            ..StreamRequest::default()
        },
        now,
    )
    .expect("resume connect")
}

#[test]
fn resume_detached_before_replay_delivery_replays_delta_on_next_reconnect() {
    let t0 = crate::fake_clock_origin();
    let hub = Hub::<TestCaller>::new(config_with_epoch("ep11"));
    let src = TestSource::new();
    src.set("/chat", 1);
    let caller = TestCaller::new("dev-a");

    let mut c1 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("c1");
    let sid1 = c1.stream.sid().to_owned();
    let _ = c1.stream.poll_chunk(t0);
    let synced = sync_open(&hub, &src, &caller, &sid1, "/chat", None, t0);
    let mut mirror = mirror_with_screen("/chat", synced);

    let t1 = t0 + Duration::from_secs(1);
    hub.publish("", "/chat", &counter_block("/chat", 2), t1);
    let Chunk::Bytes(b2) = c1.stream.poll_chunk(t1) else {
        panic!("expected rev 2");
    };
    let ev2 = parse_sse_events(&String::from_utf8(b2).expect("utf8"));
    mirror.frame(serde_json::from_str(&ev2[0].data).expect("rev 2 frame"));
    drop(c1);

    hub.publish("", "/chat", &counter_block("/chat", 3), t0 + Duration::from_secs(2));
    let c2 = connect_resume(&hub, &caller, &format!("ep11:{sid1}:1"), t0 + Duration::from_secs(3));
    let sid2 = c2.stream.sid().to_owned();
    assert!(c2.resumed);
    drop(c2);

    let mut c3 = connect_resume(&hub, &caller, &format!("ep11:{sid2}:0"), t0 + Duration::from_secs(4));
    let sid3 = c3.stream.sid().to_owned();
    assert!(c3.resumed);
    let Chunk::Bytes(b3) = c3.stream.poll_chunk(t0 + Duration::from_secs(4)) else {
        panic!("expected hello + replayed delta");
    };
    let ev3 = parse_sse_events(&String::from_utf8(b3).expect("utf8"));
    assert_eq!(ev3.len(), 2);
    let replay: Frame = serde_json::from_str(&ev3[1].data).expect("replay frame");
    assert_eq!((replay.from, replay.rev), (Some(2), 3));
    mirror.frame(replay);
    assert_eq!(mirror.screen("/chat"), Some(&counter_block("/chat", 3)));
    drop(c3);

    let mut c4 = connect_resume(&hub, &caller, &format!("ep11:{sid3}:1"), t0 + Duration::from_secs(5));
    let Chunk::Bytes(b4) = c4.stream.poll_chunk(t0 + Duration::from_secs(5)) else {
        panic!("expected hello only");
    };
    assert_eq!(parse_sse_events(&String::from_utf8(b4).expect("utf8")).len(), 1);
}

#[test]
fn resume_replay_overflow_evicts_stream_without_leaking_open_screen() {
    let t0 = crate::fake_clock_origin();
    let cfg = Config {
        epoch: "ep12".into(),
        max_unsent_bytes: 32,
        ..Config::default()
    };
    let hub = Hub::<TestCaller>::new(cfg);
    let src = TestSource::new();
    src.set("/chat", 1);
    let opened = Arc::new(Mutex::new(0_usize));
    let closed = Arc::new(Mutex::new(0_usize));
    let o = Arc::clone(&opened);
    let c = Arc::clone(&closed);
    hub.set_screen_hooks(
        Arc::new(move |_, _| *o.lock().expect("lock") += 1),
        Arc::new(move |_, _| *c.lock().expect("lock") += 1),
    );

    let caller = TestCaller::new("dev-a");
    let mut c1 = hub.connect(caller.clone(), StreamRequest::default(), t0).expect("c1");
    let sid1 = c1.stream.sid().to_owned();
    let _ = c1.stream.poll_chunk(t0);
    let _ = sync_open(&hub, &src, &caller, &sid1, "/chat", None, t0);
    drop(c1);

    hub.publish("", "/chat", &counter_block("/chat", 2), t0 + Duration::from_secs(1));
    let mut c2 = hub
        .connect(
            caller.clone(),
            StreamRequest {
                last_event_id: Some(&format!("ep12:{sid1}:0")),
                ..StreamRequest::default()
            },
            t0 + Duration::from_secs(2),
        )
        .expect("c2");
    assert_eq!(hub.open_screens(), Vec::<(String, String)>::new());
    assert!(hub
        .sync(
            &src,
            &caller,
            c2.stream.sid(),
            Sync::default(),
            t0 + Duration::from_secs(2)
        )
        .is_none());
    assert_eq!(*opened.lock().expect("lock"), *closed.lock().expect("lock"));
    let Chunk::End(bytes) = c2.stream.poll_chunk(t0 + Duration::from_secs(2)) else {
        panic!("expected hello + bye(evicted)");
    };
    let evs = parse_sse_events(&String::from_utf8(bytes).expect("utf8"));
    assert_eq!(evs.len(), 2);
    let bye: Bye = serde_json::from_str(&evs[1].data).expect("bye");
    assert_eq!(bye.why, Why::Evicted);
}
