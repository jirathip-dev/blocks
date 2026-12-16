use super::Word;
use crate::expr::Expr;
use crate::kind::Check;

field! {
    /// A time of day, sent as 24-hour `HH:MM`: the platform's own time picker, with optional `min`, `max` and `step` in minutes.
    pub struct TimeField {
        value: Option<String>,
        min: Option<String>,
        max: Option<String>,
        step: Option<u32>,
    }
}

impl TimeField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "button";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[("time", "Pick a time", "เลือกเวลา")];

    /// Minutes since midnight for a 24-hour `HH:MM` string; `None` when malformed or out of `00:00..=23:59`.
    #[must_use]
    pub fn minutes(time: &str) -> Option<u16> {
        let &[h1, h2, b':', m1, m2] = time.as_bytes() else {
            return None;
        };
        let digit = |b: u8| b.checked_sub(b'0').filter(|&d| d < 10).map(u16::from);
        let hour = digit(h1)? * 10 + digit(h2)?;
        let min = digit(m1)? * 10 + digit(m2)?;
        (hour < 24 && min < 60).then_some(hour * 60 + min)
    }

    /// Whether `time` is a 24-hour `HH:MM` from `min` to `max`, on `step` minutes from `min` (else midnight).
    #[must_use]
    pub fn fits(&self, time: &str) -> bool {
        let Some(at) = Self::minutes(time) else {
            return false;
        };
        let min = self.min.as_deref().and_then(Self::minutes);
        let max = self.max.as_deref().and_then(Self::minutes);
        if min.is_some_and(|lo| at < lo) || max.is_some_and(|hi| at > hi) {
            return false;
        }
        match self.step {
            Some(s) if s > 1 => {
                let base = min.unwrap_or(0);
                at.checked_sub(base).is_some_and(|d| u32::from(d).is_multiple_of(s))
            }
            _ => true,
        }
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        TimeField::new("start")
            .label("Start time")
            .value("08:00")
            .min("06:00")
            .max("22:00")
            .step(15u32)
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for TimeField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        let time = crate::kind::sent::time(sent).ok()?;
        (!self.fits(&time)).then_some(crate::kind::Misfit::Range)
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::time(sent).ok();
    }
}

reads!(TimeField: time => [String]);
