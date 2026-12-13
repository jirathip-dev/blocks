use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, Era, Lang, Locale};

field! {
    /// A calendar day, sent as an ISO date (`2026-12-09`): the platform's own date picker, the day drawn in the screen's date style; `today` starts an empty one on the screen's today. With `range` it picks a first and a last day, sent as an ISO interval (`2026-12-09/2026-12-12`).
    pub struct DateField {
        value: Option<String>,
        min: Option<String>,
        max: Option<String>,
        today: Option<bool>,
        range: Option<bool>,
    }
}

impl DateField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "button";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[("day", "Pick a day", "เลือกวัน"), ("to", "to", "ถึง")];

    /// The day it starts on: `value`, else with `today` the locale's today.
    #[must_use]
    pub fn start<'a>(&'a self, locale: &'a Locale) -> Option<&'a str> {
        let today = locale.today.as_deref().filter(|_| self.today == Some(true));
        self.value.as_deref().or(today)
    }

    /// Whether `day` is a real ISO day from `min` to `max`; with `range`, an ISO interval of two such days, the first not after the last.
    #[must_use]
    pub fn fits(&self, day: &str) -> bool {
        let one = |d: &str| {
            crate::kind::day(d).is_some()
                && self.min.as_deref().is_none_or(|m| d >= m)
                && self.max.as_deref().is_none_or(|m| d <= m)
        };
        match (self.range == Some(true), Self::ends(day)) {
            (true, Some((a, b))) => one(a) && one(b) && a <= b,
            (false, None) => one(day),
            _ => false,
        }
    }

    /// An ISO interval's first and last day: `2026-12-09/2026-12-12`.
    #[must_use]
    pub fn ends(range: &str) -> Option<(&str, &str)> {
        range.split_once('/')
    }

    /// `day` in the locale's date style, as a table's date column writes it: `9 Dec 2026`, a Buddhist-Era year with `era: "be"`.
    #[must_use]
    pub fn shown(day: &str, locale: &Locale) -> String {
        crate::kind::date(day, locale.era == Some(Era::Be), locale.lang == Some(Lang::Th))
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        DateField::new("visit")
            .label("Inspected on")
            .value("2026-12-09")
            .min("2026-01-01")
            .max("2026-12-31")
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample_range() -> Self {
        DateField::new("off")
            .label("Days off")
            .value("2026-12-24/2026-12-26")
            .min("2026-01-01")
            .max("2026-12-31")
            .range(true)
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for DateField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        let day = crate::kind::sent::day(sent).ok()?;
        let shape = (self.range == Some(true)) != Self::ends(&day).is_some();
        let misfit = if shape {
            crate::kind::Misfit::Shape
        } else {
            crate::kind::Misfit::Range
        };
        (!self.fits(&day)).then_some(misfit)
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::day(sent).ok();
    }
}

reads!(DateField: day => [String]);
