use std::collections::{BTreeMap, VecDeque};
use std::time::{Duration, Instant};

pub(crate) const MAX_SENT_LOG: usize = 64;

#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) struct Key {
    pub(crate) scope: String,
    pub(crate) screen: String,
}

impl Key {
    pub(crate) fn new(scope: impl Into<String>, screen: impl Into<String>) -> Self {
        Self {
            scope: scope.into(),
            screen: screen.into(),
        }
    }
}

pub(crate) fn format_event_id(epoch: &str, sid: &str, seq: u64) -> String {
    format!("{epoch}:{sid}:{seq}")
}

pub(crate) fn parse_event_id(raw: &str) -> Option<(&str, &str, u64)> {
    let mut parts = raw.trim().split(':');
    let epoch = parts.next()?;
    let sid = parts.next()?;
    let seq_str = parts.next()?;
    if parts.next().is_some() || epoch.is_empty() || sid.is_empty() {
        return None;
    }
    let seq = seq_str.parse::<u64>().ok()?;
    Some((epoch, sid, seq))
}

#[derive(Clone, Debug)]
struct SentEntry {
    seq: u64,
    key: Key,
    rev: u64,
}

#[derive(Default, Debug)]
pub(crate) struct SentLog {
    entries: VecDeque<SentEntry>,
    evicted_through: u64,
}

impl SentLog {
    pub(crate) fn push(&mut self, seq: u64, key: Key, rev: u64, open_keys: &mut BTreeMap<Key, Option<u64>>) {
        self.entries.push_back(SentEntry { seq, key, rev });
        while self.entries.len() > MAX_SENT_LOG {
            if let Some(old) = self.entries.pop_front() {
                self.evicted_through = old.seq;
                if let Some(base) = open_keys.get_mut(&old.key) {
                    *base = Some(old.rev);
                }
            }
        }
    }

    pub(crate) fn rev_at(&self, key: &Key, base: Option<u64>, last_seq: u64) -> Option<u64> {
        if last_seq < self.evicted_through {
            return None;
        }
        let mut rev = base;
        for entry in &self.entries {
            if entry.seq <= last_seq && entry.key == *key {
                rev = Some(entry.rev);
            }
        }
        rev
    }
}

#[derive(Debug)]
pub(crate) struct DetachedRecord {
    pub(crate) device_id: String,
    pub(crate) open_keys: BTreeMap<Key, Option<u64>>,
    pub(crate) sent_log: SentLog,
    pub(crate) detached_at: Instant,
}

#[derive(Default, Debug)]
pub(crate) struct DetachedTable {
    records: BTreeMap<String, DetachedRecord>,
}

impl DetachedTable {
    pub(crate) fn insert(&mut self, sid: String, record: DetachedRecord) {
        self.records.insert(sid, record);
    }

    pub(crate) fn take_matching(
        &mut self,
        sid: &str,
        device_id: &str,
        now: Instant,
        ttl: Duration,
    ) -> Option<DetachedRecord> {
        let matches = self
            .records
            .get(sid)
            .is_some_and(|rec| rec.device_id == device_id && now.saturating_duration_since(rec.detached_at) < ttl);
        if matches {
            self.records.remove(sid)
        } else {
            None
        }
    }

    pub(crate) fn remove_device(&mut self, device_id: &str) {
        self.records.retain(|_, rec| rec.device_id != device_id);
    }

    pub(crate) fn sweep(&mut self, now: Instant, ttl: Duration) {
        self.records
            .retain(|_, rec| now.saturating_duration_since(rec.detached_at) < ttl);
    }

    pub(crate) fn clear(&mut self) {
        self.records.clear();
    }
}

pub(crate) struct ResumeSource {
    pub(crate) open_keys: BTreeMap<Key, Option<u64>>,
    pub(crate) sent_log: SentLog,
    pub(crate) last_seq: u64,
    pub(crate) handed_over_sid: Option<String>,
}

pub(crate) fn queue_replay_if_needed(
    shelf: &blocks_core::Shelf<Key>,
    key: &Key,
    have_rev: Option<u64>,
    replay: &mut Vec<crate::stream::QueuedFrame>,
) {
    let Ok(ks) = shelf.state(key, &key.screen, have_rev) else {
        return;
    };
    if ks.gone.is_some() {
        return;
    }
    if ks.ops.is_some() || ks.screen.is_some() {
        let frame = blocks_core::Frame {
            k: key.screen.clone(),
            from: if ks.ops.is_some() { have_rev } else { None },
            rev: ks.rev.unwrap_or(1),
            ops: ks.ops,
            screen: ks.screen,
        };
        let bytes = serde_json::to_string(&frame).map_or(0, |s| s.len());
        replay.push(crate::stream::QueuedFrame::Built {
            key: key.clone(),
            rev: frame.rev,
            frame,
            bytes,
        });
    }
}
