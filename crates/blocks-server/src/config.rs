use std::collections::hash_map::RandomState;
use std::hash::BuildHasher;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

static EPOCH_COUNTER: AtomicU64 = AtomicU64::new(1);

/// Tunable limits and cadences; `Config::default()` carries the production defaults.
#[derive(Clone, Debug)]
pub struct Config {
    pub epoch: String,
    pub batch_window: Duration,
    pub heartbeat: Duration,
    pub retry: Duration,
    pub max_keys_per_stream: usize,
    pub max_unsent_bytes: usize,
    pub resume_ttl: Duration,
    pub idle_shelf_ttl: Duration,
    pub max_action_bytes: usize,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            epoch: next_epoch(),
            batch_window: Duration::from_millis(50),
            heartbeat: Duration::from_secs(15),
            retry: Duration::from_secs(2),
            max_keys_per_stream: 16,
            max_unsent_bytes: 1024 * 1024,
            resume_ttl: Duration::from_secs(30),
            idle_shelf_ttl: Duration::from_secs(300),
            max_action_bytes: 1024 * 1024,
        }
    }
}

fn next_epoch() -> String {
    let seq = EPOCH_COUNTER.fetch_add(1, Ordering::Relaxed);
    let hash = RandomState::new().hash_one(seq);
    format!("e{hash:016x}")
}
