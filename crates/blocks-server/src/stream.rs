use std::collections::BTreeMap;
use std::sync::{Arc, Condvar, Mutex, PoisonError};
use std::time::{Duration, Instant};

use blocks_core::{Bye, Frame, Hello, MediaType, Outdated, Why, SCHEMA_VERSION};

use crate::codec::{Encoding, StreamEncoder};
use crate::config::Config;
use crate::hub::Hub;
use crate::resume::{format_event_id, Key, SentLog};
use crate::source::Caller;

pub(crate) type WakeHook = Arc<dyn Fn() + Send + Sync>;
pub(crate) type OpenKeys = BTreeMap<Key, Option<u64>>;

/// Request headers and query parameters extracted when opening `GET /stream`.
#[derive(Clone, Copy, Debug, Default)]
pub struct StreamRequest<'a> {
    pub accept: Option<&'a str>,
    pub query_v: Option<u8>,
    pub accept_encoding: Option<&'a str>,
    pub last_event_id: Option<&'a str>,
}

impl StreamRequest<'_> {
    pub(crate) fn negotiate_media(self) -> Result<MediaType, Outdated> {
        if let Some(v) = self.query_v {
            MediaType::pick(&format!("application/vnd.blocks+json;v={v}"))
        } else {
            MediaType::pick(self.accept.unwrap_or_default())
        }
    }
}

/// Result of `Hub::connect`.
pub struct Connected<C: Caller + 'static> {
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

pub(crate) enum QueuedFrame {
    Delta {
        key: Key,
        rev: u64,
        frame: Arc<str>,
    },
    Built {
        key: Key,
        rev: u64,
        frame: Frame,
        bytes: usize,
    },
}

impl QueuedFrame {
    pub(crate) fn byte_len(&self) -> usize {
        match self {
            Self::Delta { frame, .. } => frame.len(),
            Self::Built { bytes, .. } => *bytes,
        }
    }

    fn key(&self) -> &Key {
        match self {
            Self::Delta { key, .. } | Self::Built { key, .. } => key,
        }
    }
}

pub(crate) struct StreamState {
    pub(crate) pending_hello: Option<Hello>,
    pub(crate) queue: Vec<QueuedFrame>,
    pub(crate) unsent_bytes: usize,
    pub(crate) closing: Option<Why>,
    pub(crate) open_keys: OpenKeys,
    pub(crate) sent_log: SentLog,
    pub(crate) waker: Option<WakeHook>,
}

impl StreamState {
    pub(crate) fn new(hello: Hello, open_keys: OpenKeys, sent_log: SentLog) -> Self {
        Self {
            pending_hello: Some(hello),
            queue: Vec::new(),
            unsent_bytes: 0,
            closing: None,
            open_keys,
            sent_log,
            waker: None,
        }
    }

    pub(crate) fn has_work(&self) -> bool {
        self.pending_hello.is_some() || !self.queue.is_empty() || self.closing.is_some()
    }

    pub(crate) fn push_frame(&mut self, frame: QueuedFrame, max_unsent_bytes: usize) -> bool {
        if self.closing.is_some() {
            return false;
        }
        self.unsent_bytes = self.unsent_bytes.saturating_add(frame.byte_len());
        if self.unsent_bytes > max_unsent_bytes {
            self.queue.clear();
            self.unsent_bytes = 0;
            self.closing = Some(Why::Evicted);
            return true;
        }
        self.queue.push(frame);
        false
    }

    pub(crate) fn push_all(&mut self, frames: Vec<QueuedFrame>, max_unsent_bytes: usize) -> bool {
        for frame in frames {
            if self.push_frame(frame, max_unsent_bytes) {
                return true;
            }
        }
        false
    }
}

pub(crate) struct StreamSlot {
    pub(crate) state: Mutex<StreamState>,
    pub(crate) wake_cv: Condvar,
}

impl StreamSlot {
    pub(crate) fn new(state: StreamState) -> Arc<Self> {
        Arc::new(Self {
            state: Mutex::new(state),
            wake_cv: Condvar::new(),
        })
    }

    pub(crate) fn lock_state(&self) -> std::sync::MutexGuard<'_, StreamState> {
        self.state.lock().unwrap_or_else(PoisonError::into_inner)
    }

    pub(crate) fn can_attach(&self, key: &Key, max_keys: usize) -> bool {
        let st = self.lock_state();
        st.open_keys.contains_key(key) || st.open_keys.len() < max_keys
    }

    pub(crate) fn mark_closing(&self, why: Why) -> (OpenKeys, SentLog, Option<WakeHook>) {
        let mut st = self.lock_state();
        st.closing = Some(why);
        st.queue.clear();
        st.unsent_bytes = 0;
        (
            std::mem::take(&mut st.open_keys),
            std::mem::take(&mut st.sent_log),
            st.waker.clone(),
        )
    }

    pub(crate) fn take_detached(&self) -> (bool, OpenKeys, SentLog) {
        let mut st = self.lock_state();
        (
            st.closing.is_some(),
            std::mem::take(&mut st.open_keys),
            std::mem::take(&mut st.sent_log),
        )
    }

    pub(crate) fn notify_locked(&self, waker: Option<&(dyn Fn() + Send + Sync)>) {
        self.wake_cv.notify_all();
        if let Some(w) = waker {
            w();
        }
    }
}

/// One client's SSE stream; dropping it moves the stream to `Detached` unless already ended with `Bye`.
pub struct Stream<C: Caller + 'static> {
    sid: String,
    media: MediaType,
    config: Config,
    hub: Arc<Hub<C>>,
    slot: Arc<StreamSlot>,
    encoder: Option<StreamEncoder>,
    seq: u64,
    last_activity: Instant,
}

impl<C: Caller + 'static> Stream<C> {
    pub(crate) fn new(
        sid: String,
        media: MediaType,
        encoding: Encoding,
        config: Config,
        hub: Arc<Hub<C>>,
        slot: Arc<StreamSlot>,
        now: Instant,
    ) -> Self {
        Self {
            sid,
            media,
            config,
            hub,
            slot,
            encoder: Some(StreamEncoder::new(encoding)),
            seq: 0,
            last_activity: now,
        }
    }

    /// Server-assigned stream identifier.
    pub fn sid(&self) -> &str {
        &self.sid
    }

    /// Non-blocking poll: drains queued frames (coalescing per key), emits heartbeat, or returns `Wait(deadline)`.
    pub fn poll_chunk(&mut self, now: Instant) -> Chunk {
        self.hub.note_clock(now);
        if self.encoder.is_none() {
            return Chunk::End(Vec::new());
        }

        let (hello, queued, closing) = {
            let mut st = self.slot.lock_state();
            let hello = st.pending_hello.take();
            let queued = std::mem::take(&mut st.queue);
            st.unsent_bytes = 0;
            let closing = st.closing;
            (hello, queued, closing)
        };

        if let Some(hello) = hello {
            return self.emit_hello(&hello, queued, closing, now);
        }
        if let Some(why) = closing {
            return self.emit_bye(why);
        }
        if !queued.is_empty() {
            return self.emit_frames(queued, now);
        }

        let deadline = self.last_activity + self.config.heartbeat;
        if now >= deadline {
            return self.emit_heartbeat(now);
        }
        Chunk::Wait(deadline)
    }

    /// Blocking wait on a condition variable until a chunk is ready or `max_wait` elapses.
    pub fn wait_chunk(&mut self, now: Instant, max_wait: Duration) -> Chunk {
        let first = self.poll_chunk(now);
        let Chunk::Wait(deadline) = first else {
            return first;
        };
        let remaining = deadline.saturating_duration_since(now);
        let wait = remaining.min(max_wait);
        if wait.is_zero() {
            return Chunk::Wait(deadline);
        }

        let (ready, timed_out) = {
            let guard = self.slot.lock_state();
            if guard.has_work() {
                (true, false)
            } else {
                let (guard, res) = self
                    .slot
                    .wake_cv
                    .wait_timeout(guard, wait)
                    .unwrap_or_else(PoisonError::into_inner);
                (guard.has_work(), res.timed_out())
            }
        };

        if ready {
            self.poll_chunk(now)
        } else if timed_out && wait >= remaining {
            self.poll_chunk(deadline)
        } else {
            Chunk::Wait(deadline)
        }
    }

    /// Registers an external wake hook invoked whenever new data or close state arrives.
    pub fn set_waker(&mut self, waker: Arc<dyn Fn() + Send + Sync>) {
        let mut st = self.slot.lock_state();
        st.waker = Some(waker);
    }

    fn emit_hello(&mut self, hello: &Hello, queued: Vec<QueuedFrame>, closing: Option<Why>, now: Instant) -> Chunk {
        let Some(enc) = self.encoder.as_mut() else {
            return Chunk::End(Vec::new());
        };
        let retry_ok = enc.push_retry(self.config.retry).is_ok();
        let ev_ok = if let Ok(json) = serde_json::to_string(hello) {
            let id = format_event_id(&self.config.epoch, &self.sid, 0);
            enc.push_event(Some(&id), Some("hello"), &json).is_ok()
        } else {
            true
        };
        if !retry_ok || !ev_ok {
            self.encoder = None;
            return Chunk::End(Vec::new());
        }
        let mut recorded = Vec::new();
        self.write_queued(queued, &mut recorded);
        self.record_sent(recorded);
        if let Some(why) = closing {
            return self.emit_bye(why);
        }
        self.flush_bytes(now)
    }

    fn emit_frames(&mut self, queued: Vec<QueuedFrame>, now: Instant) -> Chunk {
        let mut recorded = Vec::new();
        self.write_queued(queued, &mut recorded);
        self.record_sent(recorded);
        self.flush_bytes(now)
    }

    fn emit_heartbeat(&mut self, now: Instant) -> Chunk {
        if let Some(enc) = self.encoder.as_mut() {
            if enc.push_heartbeat().is_err() {
                self.encoder = None;
                return Chunk::End(Vec::new());
            }
        }
        self.flush_bytes(now)
    }

    fn emit_bye(&mut self, why: Why) -> Chunk {
        let Some(mut enc) = self.encoder.take() else {
            return Chunk::End(Vec::new());
        };
        if let Ok(json) = serde_json::to_string(&Bye { why }) {
            if enc.push_event(None, Some("bye"), &json).is_err() {
                return Chunk::End(Vec::new());
            }
        }
        let bytes = enc.finish().unwrap_or_default();
        Chunk::End(bytes)
    }

    fn flush_bytes(&mut self, now: Instant) -> Chunk {
        self.last_activity = now;
        let Some(enc) = self.encoder.as_mut() else {
            return Chunk::End(Vec::new());
        };
        if let Ok(bytes) = enc.flush() {
            Chunk::Bytes(bytes)
        } else {
            self.encoder = None;
            Chunk::End(Vec::new())
        }
    }

    fn write_queued(&mut self, queued: Vec<QueuedFrame>, recorded: &mut Vec<(u64, Key, u64)>) {
        if queued.is_empty() {
            return;
        }
        let groups = group_by_key(queued);
        for (key, items) in groups {
            self.write_group(&key, items, recorded);
        }
    }

    fn write_group(&mut self, key: &Key, mut items: Vec<QueuedFrame>, recorded: &mut Vec<(u64, Key, u64)>) {
        if items.len() == 1 && self.media.v >= SCHEMA_VERSION {
            if let Some(single) = items.pop() {
                match single {
                    QueuedFrame::Delta { rev, frame, .. } => {
                        self.push_sse_frame(key, rev, &frame, recorded);
                    }
                    QueuedFrame::Built { rev, frame, .. } => {
                        if let Ok(json) = serde_json::to_string(&frame) {
                            self.push_sse_frame(key, rev, &json, recorded);
                        }
                    }
                }
            }
            return;
        }

        let frames = coalesce_frames(items);
        for frame in frames {
            if let Some(json) = serialize_frame(self.media, &frame) {
                self.push_sse_frame(key, frame.rev, &json, recorded);
            }
        }
    }

    fn push_sse_frame(&mut self, key: &Key, rev: u64, json: &str, recorded: &mut Vec<(u64, Key, u64)>) {
        self.seq = self.seq.saturating_add(1);
        let id = format_event_id(&self.config.epoch, &self.sid, self.seq);
        if let Some(enc) = self.encoder.as_mut() {
            if enc.push_event(Some(&id), None, json).is_err() {
                self.encoder = None;
                return;
            }
        }
        recorded.push((self.seq, key.clone(), rev));
    }

    fn record_sent(&self, recorded: Vec<(u64, Key, u64)>) {
        if recorded.is_empty() {
            return;
        }
        let mut st = self.slot.lock_state();
        let StreamState {
            open_keys, sent_log, ..
        } = &mut *st;
        for (seq, key, rev) in recorded {
            sent_log.push(seq, key, rev, open_keys);
        }
    }
}

impl<C: Caller + 'static> Drop for Stream<C> {
    fn drop(&mut self) {
        self.hub.detach_stream(&self.sid);
    }
}

fn group_by_key(queued: Vec<QueuedFrame>) -> Vec<(Key, Vec<QueuedFrame>)> {
    let mut order: Vec<Key> = Vec::new();
    let mut buckets: BTreeMap<Key, Vec<QueuedFrame>> = BTreeMap::new();
    for item in queued {
        let key = item.key().clone();
        buckets
            .entry(key.clone())
            .or_insert_with(|| {
                order.push(key);
                Vec::new()
            })
            .push(item);
    }
    let mut out = Vec::with_capacity(order.len());
    for key in order {
        if let Some(items) = buckets.remove(&key) {
            out.push((key, items));
        }
    }
    out
}

fn coalesce_frames(items: Vec<QueuedFrame>) -> Vec<Frame> {
    let mut acc: Vec<Frame> = Vec::new();
    for item in items {
        let Some(mut next) = into_frame(item) else {
            continue;
        };
        if next.screen.is_some() {
            acc.clear();
            acc.push(next);
            continue;
        }
        if let Some(prev) = acc.last_mut() {
            if next.from == Some(prev.rev) {
                if let (Some(prev_ops), Some(next_ops)) = (&mut prev.ops, &mut next.ops) {
                    prev_ops.append(next_ops);
                    prev.rev = next.rev;
                    continue;
                }
            }
        }
        acc.push(next);
    }
    acc
}

fn into_frame(item: QueuedFrame) -> Option<Frame> {
    match item {
        QueuedFrame::Delta { frame, .. } => serde_json::from_str::<Frame>(&frame).ok(),
        QueuedFrame::Built { frame, .. } => Some(frame),
    }
}

fn serialize_frame(media: MediaType, frame: &Frame) -> Option<String> {
    if media.v >= SCHEMA_VERSION {
        serde_json::to_string(frame).ok()
    } else {
        media.write(frame).ok().and_then(|bytes| String::from_utf8(bytes).ok())
    }
}
