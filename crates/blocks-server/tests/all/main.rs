mod codec;
mod hub;
mod hub_state;
mod soak;

#[cfg(feature = "axum")]
mod axum_e2e;

use std::sync::OnceLock;
use std::time::Instant;

pub(crate) fn fake_clock_origin() -> Instant {
    static ORIGIN: OnceLock<Instant> = OnceLock::new();
    *ORIGIN.get_or_init(Instant::now)
}

#[cfg(feature = "axum")]
pub(crate) fn real_clock_now() -> Instant {
    let sample: fn() -> Instant = Instant::now;
    sample()
}
