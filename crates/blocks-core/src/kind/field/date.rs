use serde::{Deserialize, Serialize};

use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, Era, Lang, Locale};

field! {
    /// A calendar day, sent as an ISO date (`2026-12-09`): the platform's own date picker, the day drawn in the screen's date style; `today` starts an empty one on the screen's today. With `range` it picks a first and a last day, sent as an ISO interval (`2026-12-09/2026-12-12`), from a popover of two months side by side on a wide screen and one on a phone; `presets` adds quick picks beside it, each built-in one counted from the screen's today.
    pub struct DateField {
        value: Option<String>,
        min: Option<String>,
        max: Option<String>,
        today: Option<bool>,
        range: Option<bool>,
        presets: Option<Vec<DatePreset>>,
    }
}

words!(DatePresetToken {
    Today,
    Yesterday,
    #[serde(rename = "last-7-days")]
    Last7Days,
    #[serde(rename = "last-30-days")]
    Last30Days,
    ThisMonth,
    LastMonth,
    ThisQuarter,
});

wire! {
    /// An app's own range preset: its `label`, and the ISO day or interval (`2026-10-01/2026-12-31`) it picks.
    pub struct CustomPreset {
        label: String,
        value: String,
    }
}

/// A quick pick beside a range calendar: a built-in token, or an app's own label and interval.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum DatePreset {
    Token(DatePresetToken),
    Custom(CustomPreset),
}

impl From<DatePresetToken> for DatePreset {
    fn from(t: DatePresetToken) -> Self {
        Self::Token(t)
    }
}

impl From<CustomPreset> for DatePreset {
    fn from(c: CustomPreset) -> Self {
        Self::Custom(c)
    }
}

impl DatePresetToken {
    /// The key of the word that names it; `None` for an unknown token.
    #[must_use]
    pub fn word(&self) -> Option<&'static str> {
        Some(match self {
            Self::Today => "dpToday",
            Self::Yesterday => "dpYesterday",
            Self::Last7Days => "dpLast7",
            Self::Last30Days => "dpLast30",
            Self::ThisMonth => "dpThisMonth",
            Self::LastMonth => "dpLastMonth",
            Self::ThisQuarter => "dpThisQuarter",
            Self::Other(_) => return None,
        })
    }

    fn days(&self, today: i64) -> Option<(i64, i64)> {
        let (y, m, _) = crate::kind::civil(today);
        let first = |y: i64, m: i64| crate::kind::day(&format!("{y:04}-{m:02}-01"));
        Some(match self {
            Self::Today => (today, today),
            Self::Yesterday => (today - 1, today - 1),
            Self::Last7Days => (today - 6, today),
            Self::Last30Days => (today - 29, today),
            Self::ThisMonth => (first(y, m)?, today),
            Self::LastMonth => {
                let start = if m == 1 { first(y - 1, 12)? } else { first(y, m - 1)? };
                (start, first(y, m)? - 1)
            }
            Self::ThisQuarter => (first(y, (m - 1) / 3 * 3 + 1)?, today),
            Self::Other(_) => return None,
        })
    }
}

impl DatePreset {
    /// The first and last ISO day it picks, held inside `min..=max`: a built-in one counted from `today` (no `today`, none), an app's own as written; `None` when it falls wholly outside them or does not read.
    #[must_use]
    pub fn resolve(&self, today: Option<&str>, min: Option<&str>, max: Option<&str>) -> Option<(String, String)> {
        let (a, b) = match self {
            Self::Token(t) => t.days(crate::kind::day(today?)?)?,
            Self::Custom(c) => {
                let (a, b) = DateField::ends(&c.value).unwrap_or((&c.value, &c.value));
                (crate::kind::day(a)?, crate::kind::day(b)?)
            }
        };
        let lo = min.and_then(crate::kind::day).map_or(a, |m| a.max(m));
        let hi = max.and_then(crate::kind::day).map_or(b, |m| b.min(m));
        let iso = |n: i64| {
            let (y, m, d) = crate::kind::civil(n);
            format!("{y:04}-{m:02}-{d:02}")
        };
        (lo <= hi).then(|| (iso(lo), iso(hi)))
    }

    /// Its label in the locale's language: the token's word, else the app's own.
    #[must_use]
    pub fn label<'a>(&'a self, locale: &'a Locale) -> &'a str {
        match self {
            Self::Token(t) => t.word().map_or("", |k| locale.word(k)),
            Self::Custom(c) => &c.label,
        }
    }
}

impl DateField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "button";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("day", "Pick a day", "เลือกวัน"),
        ("to", "to", "ถึง"),
        ("dpToday", "Today", "วันนี้"),
        ("dpYesterday", "Yesterday", "เมื่อวาน"),
        ("dpLast7", "Last 7 days", "7 วันที่ผ่านมา"),
        ("dpLast30", "Last 30 days", "30 วันที่ผ่านมา"),
        ("dpThisMonth", "This month", "เดือนนี้"),
        ("dpLastMonth", "Last month", "เดือนที่แล้ว"),
        ("dpThisQuarter", "This quarter", "ไตรมาสนี้"),
        ("dtPrev", "Previous month", "เดือนก่อนหน้า"),
        ("dtNext", "Next month", "เดือนถัดไป"),
        ("dtDone", "Done", "เสร็จสิ้น"),
        ("dtClear", "Clear", "ล้าง"),
        ("dtDays", "{n} days", "{n} วัน"),
        ("dtWeek", "Su Mo Tu We Th Fr Sa", "อา จ อ พ พฤ ศ ส"),
    ];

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

    /// The ISO first day of the month holding `day`, moved `by` months.
    #[must_use]
    pub fn month(day: &str, by: i64) -> Option<String> {
        let (y, m, _) = crate::kind::civil(crate::kind::day(day)?);
        let at = y * 12 + m - 1 + by;
        Some(format!("{:04}-{:02}-01", at.div_euclid(12), at.rem_euclid(12) + 1))
    }

    /// The days of the month starting on `first` as ISO days, after one `None` for each weekday before it, Sunday first.
    #[must_use]
    pub fn grid(first: &str) -> Vec<Option<String>> {
        let Some(start) = crate::kind::day(first) else {
            return vec![];
        };
        let (_, m, _) = crate::kind::civil(start);
        let lead = (start + 4).rem_euclid(7);
        let days = (start..).take_while(|n| crate::kind::civil(*n).1 == m).map(|n| {
            let (y, m, d) = crate::kind::civil(n);
            Some(format!("{y:04}-{m:02}-{d:02}"))
        });
        (0..lead).map(|_| None).chain(days).collect()
    }

    /// The days from `a` to `b`, both counted; 0 when either does not read.
    #[must_use]
    pub fn span(a: &str, b: &str) -> i64 {
        crate::kind::day(a)
            .zip(crate::kind::day(b))
            .map_or(0, |(a, b)| b - a + 1)
    }

    /// The heading of the month starting on `first`: `Dec 2026` in the locale's date style.
    #[must_use]
    pub fn heading(first: &str, locale: &Locale) -> String {
        let all = Self::shown(first, locale);
        all.split_once(' ').map_or(all.clone(), |(_, rest)| rest.to_owned())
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
    #[doc(hidden)]
    pub fn sample_range() -> Self {
        DateField::new("off")
            .label("Days off")
            .value("2026-12-24/2026-12-26")
            .min("2026-01-01")
            .max("2026-12-31")
            .range(true)
    }

    #[cfg(feature = "schema")]
    #[doc(hidden)]
    pub fn sample_presets() -> Self {
        let quarter = CustomPreset {
            label: "Q4 sprint".into(),
            value: "2026-10-01/2026-12-31".into(),
        };
        DateField::new("runs")
            .label("Run history")
            .value("2026-12-08/2026-12-14")
            .range(true)
            .presets(vec![
                DatePresetToken::Today.into(),
                DatePresetToken::Last7Days.into(),
                DatePresetToken::Last30Days.into(),
                DatePresetToken::ThisMonth.into(),
                quarter.into(),
            ])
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
