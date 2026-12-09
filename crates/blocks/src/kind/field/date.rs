use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, Era, Lang, Locale};

field! {
    /// A calendar day, sent as an ISO date (`2026-12-09`): the platform's own date picker, the day drawn in the screen's date style; `today` starts an empty one on the screen's today.
    pub struct DateField {
        value: Option<String>,
        min: Option<String>,
        max: Option<String>,
        today: Option<bool>,
    }
}

impl DateField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "button";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[("day", "Pick a day", "เลือกวัน")];

    /// The day it starts on: `value`, else with `today` the locale's today.
    #[must_use]
    pub fn start<'a>(&'a self, locale: &'a Locale) -> Option<&'a str> {
        let today = locale.today.as_deref().filter(|_| self.today == Some(true));
        self.value.as_deref().or(today)
    }

    /// Whether `day` is a real ISO day from `min` to `max`.
    #[must_use]
    pub fn fits(&self, day: &str) -> bool {
        crate::kind::day(day).is_some()
            && self.min.as_deref().is_none_or(|m| day >= m)
            && self.max.as_deref().is_none_or(|m| day <= m)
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
}

#[cfg(feature = "input")]
impl crate::kind::Sends for DateField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        let day = crate::kind::sent::day(sent).ok()?;
        (!self.fits(&day)).then_some(crate::kind::Misfit::Range)
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::day(sent).ok();
    }
}

reads!(DateField: day => [String]);
