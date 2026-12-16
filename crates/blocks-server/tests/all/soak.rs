use std::sync::atomic::{AtomicI64, AtomicUsize, Ordering};
use std::time::Duration;

use blocks_core::{Action, Answer, Block, Frame, Have, Mirror, Screen, Shown, Stat, Sync};
use blocks_server::{ActionError, Caller, Chunk, Config, Hub, ScreenError, ScreenSource, StreamRequest};

#[derive(Clone)]
struct SoakCaller(String);

impl Caller for SoakCaller {
    fn device_id(&self) -> &str {
        &self.0
    }
}

struct SoakSource {
    val: AtomicI64,
    builds: AtomicUsize,
}

impl ScreenSource for SoakSource {
    type Context = SoakCaller;

    fn build(&self, _ctx: &Self::Context, screen: &str) -> Result<Block, ScreenError> {
        self.builds.fetch_add(1, Ordering::Relaxed);
        let n = self.val.load(Ordering::Relaxed);
        Ok(Block::Screen(Box::new(Screen::new().id("root").title(screen).blocks(
            vec![Block::Stat(Box::new(
                Stat::new().id("n").label("n").value(Shown::Number(n.into())),
            ))],
        ))))
    }

    fn act(&self, _ctx: &Self::Context, _action: Action) -> Result<Answer, ActionError> {
        Ok(Answer::default())
    }
}

fn extract_frames(raw: &str) -> Vec<Frame> {
    let mut frames = Vec::new();
    for block in raw.split("\n\n") {
        let mut is_named = false;
        let mut data = None;
        for line in block.lines() {
            if line.starts_with("event: ") {
                is_named = true;
            } else if let Some(d) = line.strip_prefix("data: ") {
                data = Some(d);
            }
        }
        if let (false, Some(d)) = (is_named, data) {
            frames.push(serde_json::from_str::<Frame>(d).expect("frame"));
        }
    }
    frames
}

fn run_burst_soak(hub: &std::sync::Arc<Hub<SoakCaller>>, src: &SoakSource, now: &mut std::time::Instant) {
    let caller = SoakCaller("dev-soak".into());
    let mut conn = hub
        .connect(caller.clone(), StreamRequest::default(), *now)
        .expect("connect");
    let sid = conn.stream.sid().to_owned();
    let _ = conn.stream.poll_chunk(*now);
    let synced = hub
        .sync(
            src,
            &caller,
            &sid,
            Sync {
                open: vec![Have {
                    k: "/soak".into(),
                    rev: None,
                }],
                close: vec![],
            },
            *now,
        )
        .expect("sync");
    let mut mirror = Mirror::default();
    mirror.open("/soak");
    let sent = mirror.have();
    mirror.synced(&sent, synced);

    for burst in 1..=10_000_i64 {
        src.val.store(burst, Ordering::Relaxed);
        hub.invalidate("", "/soak", *now);
        hub.invalidate("", "/soak", *now + Duration::from_millis(10));
        *now += Duration::from_millis(50);
        let _ = hub.flush_dirty(src, *now);
        if let Chunk::Bytes(bytes) = conn.stream.poll_chunk(*now) {
            let text = String::from_utf8(bytes).expect("utf8");
            for frame in extract_frames(&text) {
                mirror.frame(frame);
            }
        }
    }
    assert_eq!(
        mirror.have().iter().find(|h| h.k == "/soak").and_then(|h| h.rev),
        Some(10_001)
    );
    assert_eq!(src.builds.load(Ordering::Relaxed), 10_001);
}

fn run_churn_resume_soak(
    hub: &std::sync::Arc<Hub<SoakCaller>>,
    src: &SoakSource,
    now: &mut std::time::Instant,
) -> (String, String) {
    let mut first = None;
    for cycle in 0..500_usize {
        let dev = SoakCaller(format!("dev-{cycle}"));
        let mut c = hub
            .connect(dev.clone(), StreamRequest::default(), *now)
            .expect("churn connect");
        let s = c.stream.sid().to_owned();
        let _ = c.stream.poll_chunk(*now);
        hub.sync(
            src,
            &dev,
            &s,
            Sync {
                open: vec![Have {
                    k: format!("/ephemeral/{cycle}"),
                    rev: None,
                }],
                close: vec![],
            },
            *now,
        )
        .expect("churn sync");
        drop(c);

        *now += Duration::from_secs(1);
        let resumed = hub
            .connect(
                dev,
                StreamRequest {
                    last_event_id: Some(&format!("soak:{s}:0")),
                    ..StreamRequest::default()
                },
                *now,
            )
            .expect("churn resume");
        assert!(resumed.resumed);
        if first.is_none() {
            first = Some((format!("dev-{cycle}"), resumed.stream.sid().to_owned()));
        }
        drop(resumed);
    }
    first.expect("first cycle")
}

#[test]
fn soak_10000_bursts_and_500_connect_disconnect_resume_cycles_stay_bounded() {
    let mut now = crate::fake_clock_origin();
    let hub = Hub::<SoakCaller>::new(Config {
        epoch: "soak".into(),
        ..Config::default()
    });
    let src = SoakSource {
        val: AtomicI64::new(0),
        builds: AtomicUsize::new(0),
    };

    run_burst_soak(&hub, &src, &mut now);
    let (first_dev, first_sid) = run_churn_resume_soak(&hub, &src, &mut now);

    now += Duration::from_secs(400);
    let _ = hub.due_rebuilds(now);
    assert_eq!(hub.open_screens(), Vec::<(String, String)>::new());

    let after_ttl = hub
        .connect(
            SoakCaller(first_dev.clone()),
            StreamRequest {
                last_event_id: Some(&format!("soak:{first_sid}:0")),
                ..StreamRequest::default()
            },
            now,
        )
        .expect("after ttl");
    assert!(!after_ttl.resumed);
    let sid_after = after_ttl.stream.sid().to_owned();

    let builds_before = src.builds.load(Ordering::Relaxed);
    hub.sync(
        &src,
        &SoakCaller(first_dev),
        &sid_after,
        Sync {
            open: vec![Have {
                k: "/soak".into(),
                rev: Some(10_001),
            }],
            close: vec![],
        },
        now,
    )
    .expect("after ttl sync");
    assert_eq!(src.builds.load(Ordering::Relaxed), builds_before + 1);
}
