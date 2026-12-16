use super::{Num, Word};
use crate::expr::Expr;
use crate::kind::Check;

field! {
    /// A number typed between a − and a + button: `min` and `max` bound it (their button greys out at the end), `step` (default 1) is one press or arrow key (Shift for ten), `precision` fixes its decimal places, `prefix` and `suffix` draw a unit inside the frame; it clamps on blur and sends a JSON number. `disabled` greys it out (as does `enabled` false), `read_only` keeps it readable but still, `required` marks it.
    pub struct NumberField {
        value: Option<Num>,
        min: Option<Num>,
        max: Option<Num>,
        step: Option<Num>,
        precision: Option<u8>,
        prefix: Option<String>,
        suffix: Option<String>,
        placeholder: Option<String>,
        disabled: Option<bool>,
        read_only: Option<bool>,
        required: Option<bool>,
    }
}

impl NumberField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "spinbutton";

    /// The most decimal places `precision` keeps.
    pub const PLACES: u8 = 6;

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("numDec", "Decrease {label}", "ลด {label}"),
        ("numInc", "Increase {label}", "เพิ่ม {label}"),
    ];

    /// One press or arrow key: `step` when above zero, else 1.
    #[must_use]
    pub fn stride(&self) -> f64 {
        self.step.as_ref().map(Num::get).filter(|s| *s > 0.0).unwrap_or(1.0)
    }

    /// `n` held between `min` and `max`, then rounded to `precision` places.
    #[must_use]
    pub fn clamp(&self, n: f64) -> f64 {
        let lo = self.min.as_ref().map_or(f64::NEG_INFINITY, Num::get);
        let hi = self.max.as_ref().map_or(f64::INFINITY, Num::get).max(lo);
        let held = n.clamp(lo, hi);
        match self.precision {
            Some(p) => {
                let k = 10f64.powi(i32::from(p.min(Self::PLACES)));
                (held * k).round() / k
            }
            None => held,
        }
    }

    /// `n` stepped `times` strides (negative steps down), then clamped.
    #[must_use]
    pub fn stepped(&self, n: f64, times: f64) -> f64 {
        self.clamp(n + self.stride() * times)
    }

    /// `n` as its box shows it: `precision` places, else only the places it needs.
    #[must_use]
    pub fn shown(&self, n: f64) -> String {
        match self.precision {
            Some(p) => format!("{n:.*}", usize::from(p.min(Self::PLACES))),
            None => super::SliderField::number(n),
        }
    }

    /// Whether its − (`up` false) or + button can still move `n`.
    #[must_use]
    pub fn can(&self, n: f64, up: bool) -> bool {
        let end = if up { &self.max } else { &self.min };
        !self.still() && end.as_ref().is_none_or(|e| if up { n < e.get() } else { n > e.get() })
    }

    /// Whether it takes no edit: `disabled` or `read_only`.
    #[must_use]
    pub fn still(&self) -> bool {
        self.disabled == Some(true) || self.read_only == Some(true)
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        NumberField::new("runs")
            .label("Concurrent runs")
            .value(4)
            .min(1)
            .max(16)
            .suffix("runs")
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for NumberField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        let n = match crate::kind::sent::number(sent) {
            Ok(n) => n,
            Err(m) => return Some(m),
        };
        if self.precision == Some(0) && n.fract() != 0.0 {
            return Some(crate::kind::Misfit::Whole);
        }
        let lo = self.min.as_ref().is_some_and(|m| n < m.get());
        let hi = self.max.as_ref().is_some_and(|m| n > m.get());
        (lo || hi).then_some(crate::kind::Misfit::Range)
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::count(sent).map(Num);
    }
}

reads!(NumberField: numbers);
