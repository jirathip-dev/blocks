use serde::{Deserialize, Serialize};

use crate::kind::{Block, Fallback, Fit};

listed! { 41: Gauge(Gauge) = "gauge" }

wire! {
    /// A named point on the scale, 0 to 100: the value reaches it at `at`.
    pub struct GaugeMark {
        label: String,
        at: u8,
    }
}

wire! {
    /// A small gauge beside the main one: how full its face is, 0 to 100, and the figure it shows.
    pub struct GaugeSide {
        label: String,
        value: Option<u8>,
        text: Option<String>,
        sub: Option<String>,
    }
}

kind! {
    /// One value from 0 to 100 on a face, with its number, named marks and small gauges beside it.
    pub struct Gauge {
        id: Option<String>,
        title: String,
        value: Option<u8>,
        marks: Option<Vec<GaugeMark>>,
        sides: Option<Vec<GaugeSide>>,
        empty: Option<String>,
    }
}

const EMPTY: &str = "No data yet";

fn over(v: u8) -> Option<String> {
    (v > 100).then(|| format!("a value of {v}: a gauge runs 0 to 100"))
}

impl GaugeSide {
    /// The figure beside the small face: its `text`, else its value, else a dash.
    #[must_use]
    pub fn figure(&self) -> String {
        self.text
            .clone()
            .or_else(|| self.value.map(|v| v.min(100).to_string()))
            .unwrap_or_else(|| "–".into())
    }

    /// What the small face says in words, its figure then its `sub`: `64 ms, +6`.
    #[must_use]
    pub fn reading(&self) -> String {
        let sub = self.sub.as_deref().filter(|s| !s.is_empty());
        sub.map_or_else(|| self.figure(), |s| format!("{}, {s}", self.figure()))
    }
}

impl Gauge {
    /// At most this many marks.
    pub const MARKS: usize = 5;
    /// At most this many side gauges.
    pub const SIDES: usize = 3;

    /// The mark the value has reached: the one with the highest `at` not over it.
    #[must_use]
    pub fn mark(&self) -> Option<&GaugeMark> {
        let v = self.value?;
        self.marks.iter().flatten().filter(|m| m.at <= v).max_by_key(|m| m.at)
    }

    /// How full the face is, 0 to 1; `None` with no value.
    #[must_use]
    pub fn fraction(&self) -> Option<f64> {
        self.value.map(|v| f64::from(v.min(100)) / 100.0)
    }

    /// The number the face shows: the value, or a dash with none.
    #[must_use]
    pub fn number(&self) -> String {
        self.value.map_or_else(|| "–".into(), |v| v.min(100).to_string())
    }

    /// What the face says in words, `82, SEND`; `None` with no value.
    #[must_use]
    pub fn reading(&self) -> Option<String> {
        self.value?;
        Some(self.mark().map_or_else(|| self.number(), |m| format!("{}, {}", self.number(), m.label)))
    }

    /// The text it shows with no value.
    #[must_use]
    pub fn empty_text(&self) -> &str {
        self.empty.as_deref().filter(|s| !s.is_empty()).unwrap_or(EMPTY)
    }

    /// Why the gauge is unfit to send: a value over 100, marks that do not rise, an empty label, or too many marks or sides.
    #[must_use]
    pub fn unfit(&self) -> Option<String> {
        let marks = self.marks.as_deref().unwrap_or_default();
        let sides = self.sides.as_deref().unwrap_or_default();
        let mut values = self.value.into_iter().chain(sides.iter().filter_map(|s| s.value)).chain(marks.iter().map(|m| m.at));
        let rise = marks.windows(2).find_map(|p| match p {
            [a, b] if b.at <= a.at => Some(format!("{} at {} is not above {} at {}: marks rise", b.label, b.at, a.label, a.at)),
            _ => None,
        });
        let unnamed = marks.iter().any(|m| m.label.is_empty()).then(|| "a mark with no label".to_string());
        let unnamed = unnamed.or_else(|| sides.iter().any(|s| s.label.is_empty()).then(|| "a side gauge with no label".into()));
        values
            .find_map(over)
            .or(rise)
            .or(unnamed)
            .or_else(|| (marks.len() > Self::MARKS).then(|| format!("{} marks: at most {}", marks.len(), Self::MARKS)))
            .or_else(|| (sides.len() > Self::SIDES).then(|| format!("{} side gauges: at most {}", sides.len(), Self::SIDES)))
    }

    /// What a client with no gauge draws: the title over the reading and each side's.
    #[must_use]
    pub fn fallback(&self) -> Fallback {
        let head = self.reading().unwrap_or_else(|| self.empty_text().into());
        let sides = self.sides.iter().flatten().map(|s| format!("{} {}", s.label, s.reading()));
        Fallback {
            title: self.title.clone(),
            subtitle: Some(std::iter::once(head).chain(sides).collect::<Vec<_>>().join(" · ")),
            tap: None,
        }
    }
}

fn mark(label: &str, at: u8) -> GaugeMark {
    GaugeMark { label: label.into(), at }
}

fn side(label: &str, value: Option<u8>, text: &str, sub: Option<&str>) -> GaugeSide {
    GaugeSide {
        label: label.into(),
        value,
        text: Some(text.into()),
        sub: sub.map(Into::into),
    }
}

fn marks() -> Vec<GaugeMark> {
    vec![mark("REST", 0), mark("TRAIN", 40), mark("SEND", 75)]
}

pub(super) fn sample() -> Vec<Block> {
    let ready = Gauge::new("Send-o-meter")
        .id("ready")
        .value(82)
        .marks(marks())
        .sides(vec![
            side("HRV", Some(72), "64 ms", Some("+6")),
            side("Sleep", Some(86), "7h 40", Some("92%")),
        ]);
    let bare = Gauge::new("Battery").id("battery").value(40);
    let none = Gauge::new("Readiness")
        .id("none")
        .marks(marks())
        .sides(vec![side("HRV", Some(64), "58 ms", None), side("Sleep", None, "Not worn", None)])
        .empty("Allow Apple Health to see your readiness");
    [ready, bare, none].into_iter().map(|g| Block::Gauge(Box::new(g))).collect()
}

impl Fit for Gauge {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}
