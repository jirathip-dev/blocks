use serde::{Deserialize, Serialize};
use serde_json::Number;

use crate::gesture::{Dir, Nudge, Rules, Word};
use super::boxplot::Boxplot;
use super::heat::Heat;
use super::plot::Plot;
use crate::kind::{Block, BuilderCtor, BuilderSpec, Era, Fallback, Fields, Fit, Gesture, Held, Tap, Tone};

listed! { 30: Chart(Chart) = "chart" }

words!(ChartKind {
    Bar,
    Stacked,
    Line,
    Combo,
    Donut
});
words!(ChartFormat {
    Count,
    Money,
    Percent
});
words!(SeriesMark { Bar, Line });

wire! {
    /// One named series of a chart: a value per x, its tone, a combo's mark, a dashed line, a move's step and `fixed`.
    pub struct Series {
        name: String,
        values: Vec<Number>,
        tone: Option<Tone>,
        #[serde(rename = "as")]
        mark: Option<SeriesMark>,
        dash: Option<bool>,
        step: Option<Number>,
        fixed: Option<bool>,
    }
}

kind! {
    /// A chart of named series over x values: bar, stacked, line, combo or donut; `move` drags a point's value.
    pub struct Named {
        id: Option<String>,
        title: String,
        chart: ChartKind,
        x: Vec<String>,
        series: Vec<Series>,
        era: Option<Era>,
        format: Option<ChartFormat>,
        currency: Option<String>,
        lang: Option<String>,
        selected: Option<String>,
        empty: Option<String>,
        tap: Option<Tap>,
        #[serde(rename = "move")]
        moves: Option<Gesture>,
    }
}

/// What a point's move gives: its series' name, its x as the chart wrote it, and its new value.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct PointMove {
    pub series: String,
    pub at: String,
    pub y: Number,
}

/// What a chart's move grabs: one point, by its series' name and its x.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct PointGrab {
    pub series: String,
    pub at: String,
}

/// A reach in whole steps of the grabbed series; up is more.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct PointReach {
    pub steps: i32,
}

const EN: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const TH: [&str; 12] = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
];

fn prefix(currency: Option<&str>) -> String {
    currency.map_or_else(String::new, |c| super::table::sign(c).map_or_else(|| format!("{c} "), Into::into))
}

fn group(v: f64, tenths: bool) -> String {
    let scaled = (v * if tenths { 10.0 } else { 1.0 }).round();
    let whole = if tenths { (scaled / 10.0).trunc() } else { scaled };
    let digits = format!("{whole:.0}");
    let mut out = String::new();
    for (i, c) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i).is_multiple_of(3) {
            out.push(',');
        }
        out.push(c);
    }
    let tenth = scaled - whole * 10.0;
    if tenths && tenth > 0.0 {
        out.push_str(&format!(".{tenth:.0}"));
    }
    out
}

pub(super) fn nice(v: f64) -> f64 {
    if v <= 0.0 {
        return 1.0;
    }
    let p = 10f64.powf(v.log10().floor());
    let r = v / p;
    p * [1.0, 2.0, 2.5, 5.0].into_iter().find(|m| r <= *m).unwrap_or(10.0)
}

pub(super) fn decimals(x: f64) -> i32 {
    (0..6)
        .find(|d| {
            let v = x * 10f64.powi(*d);
            (v - (v + 0.5).floor()).abs() < 1e-6
        })
        .unwrap_or(6)
}

pub(super) fn fixed(v: f64, d: i32) -> String {
    let p = 10f64.powi(d);
    let n = (v * p + 0.5).floor();
    let whole = (n / p).floor();
    let digits = format!("{whole}");
    let mut out = String::new();
    for (i, c) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i).is_multiple_of(3) {
            out.push(',');
        }
        out.push(c);
    }
    if d > 0 {
        let width = usize::try_from(d).unwrap_or(0);
        out.push_str(&format!(".{:0>width$}", format!("{}", n - whole * p)));
    }
    out
}

pub(super) fn whole(f: f64) -> Number {
    format!("{f}")
        .parse::<i64>()
        .map_or_else(|_| Number::from_f64(f).unwrap_or_else(|| 0.into()), Into::into)
}

impl Named {
    /// Why the chart is unfit to send: over 5 series, a donut of other than one, or a `move` on a stacked or donut chart.
    #[must_use]
    pub fn unfit(&self) -> Option<String> {
        let n = self.series.len();
        if n > 5 {
            return Some(format!("a chart of {n} series: at most 5"));
        }
        if self.moves.is_some() && matches!(self.chart, ChartKind::Stacked | ChartKind::Donut) {
            return Some("a stacked or donut chart with move: a segment has no value of its own".into());
        }
        (self.chart == ChartKind::Donut && n > 1).then(|| format!("a donut of {n} series: one, over its slices"))
    }

    /// Whether a series is drawn as a line.
    #[must_use]
    pub fn is_line(&self, s: &Series) -> bool {
        self.chart == ChartKind::Line || (self.chart == ChartKind::Combo && s.mark == Some(SeriesMark::Line))
    }

    fn line_axis(&self) -> (f64, f64) {
        let all = self.series.iter().flat_map(|s| s.values.iter().filter_map(Number::as_f64));
        let (lo, hi) = all.fold((f64::MAX, f64::MIN), |(l, h), v| (l.min(v), h.max(v)));
        if lo > hi {
            return (0.0, 1.0);
        }
        let step = nice(if hi > lo {
            (hi - lo) / 2.0
        } else {
            hi.abs().max(1.0) / 2.0
        });
        let lo = (lo / step).floor() * step;
        let mut top = ((hi / step).ceil() * step).max(lo + step);
        if ((top - lo) / step).round() % 2.0 > 0.5 {
            top += step;
        }
        (lo, top)
    }

    /// The value axis, bottom and top: a line's spans its values, the others include zero and any negative values.
    #[must_use]
    pub fn axis(&self) -> (f64, f64) {
        if self.chart == ChartKind::Line {
            return self.line_axis();
        }
        let at = |s: &Series, i: usize| s.values.get(i).and_then(Number::as_f64);
        let stacked = self.chart != ChartKind::Bar;
        let (min, max) = (0..self.x.len()).fold((0.0_f64, 0.0_f64), |(lo, hi), i| {
            let bars = self.series.iter().filter(|s| !self.is_line(s)).filter_map(|s| at(s, i));
            let (b_min, b_max) = if stacked {
                bars.fold((0.0_f64, 0.0_f64), |(n, p), v| if v < 0.0 { (n + v, p) } else { (n, p + v) })
            } else {
                bars.fold((0.0_f64, 0.0_f64), |(n, p), v| (n.min(v), p.max(v)))
            };
            let (l_min, l_max) = self
                .series
                .iter()
                .filter(|s| self.is_line(s))
                .filter_map(|s| at(s, i))
                .fold((b_min, b_max), |(n, p), v| (n.min(v), p.max(v)));
            (lo.min(l_min), hi.max(l_max))
        });
        if min >= 0.0 {
            return (0.0, nice(max * 1.04));
        }
        let (lo_raw, hi_raw) = (min * 1.04, max * 1.04);
        let step = nice((hi_raw - lo_raw) / 4.0);
        let mut lo = (lo_raw / step).floor() * step;
        let mut hi = (hi_raw / step).ceil() * step;
        if ((hi - lo) / step).round() % 2.0 > 0.5 {
            if max > 0.0 {
                hi += step;
            } else {
                lo -= step;
            }
        }
        (lo, hi)
    }

    /// The y-axis ticks as `(fraction, value)` pairs from bottom to top, including zero when the axis crosses it.
    #[must_use]
    pub fn y_ticks(lo: f64, hi: f64) -> Vec<(f64, f64)> {
        let mid = lo.midpoint(hi);
        let mid = if mid.abs() < 1e-12 { 0.0 } else { mid };
        let mut out = vec![(0.0, lo), (0.5, mid), (1.0, hi)];
        if lo < 0.0 && hi > 0.0 {
            let z = -lo / (hi - lo);
            if (z - 0.5).abs() > 0.05 {
                out.push((z, 0.0));
                out.sort_by(|a, b| a.0.total_cmp(&b.0));
            }
        }
        out
    }

    fn point(&self, grab: &PointGrab) -> Option<(&Series, f64)> {
        let i = self.x.iter().position(|x| *x == grab.at)?;
        let s = self.series.iter().find(|s| s.name == grab.series)?;
        Some((s, s.values.get(i)?.as_f64()?))
    }

    /// The step a series' point moves by: its `step`, else what the format shows.
    #[must_use]
    pub fn step(&self, s: &Series) -> f64 {
        s.step.as_ref().and_then(Number::as_f64).filter(|v| *v > 0.0).unwrap_or(match self.format {
            Some(ChartFormat::Money) => 100_000.0,
            Some(ChartFormat::Percent) => 0.1,
            _ => 1.0,
        })
    }

    /// What a money chart writes before a value: the currency's sign (`THB` is ฿), else its code and a space.
    #[must_use]
    pub fn money(&self) -> String {
        prefix(self.currency.as_deref())
    }

    /// How a chart writes a value in its format and currency: ฿1.4M, ฿950K, 12.5%, 1,200; a missing one is a dash.
    #[must_use]
    pub fn written(v: Option<f64>, format: Option<&ChartFormat>, currency: Option<&str>) -> String {
        let Some(v) = v else { return "—".into() };
        let (sign, a, m) = (if v < 0.0 { "-" } else { "" }, v.abs(), prefix(currency));
        let body = match format {
            Some(ChartFormat::Money) if a >= 1e6 => format!("{m}{}M", group(a / 1e6, true)),
            Some(ChartFormat::Money) if a >= 1e3 => format!("{m}{}K", group(a / 1e3, false)),
            Some(ChartFormat::Money) => format!("{m}{}", group(a, false)),
            Some(ChartFormat::Percent) => format!("{}%", group(a, true)),
            _ => group(a, false),
        };
        format!("{sign}{body}")
    }

    /// How a chart labels an x: a `YYYY-MM` is its month in Thai or English and its year in the era, two digits when short.
    #[must_use]
    pub fn month(x: &str, long: bool, thai: bool, era: Option<&Era>) -> String {
        let shaped = x.len() == 7
            && x.char_indices()
                .all(|(i, c)| if i == 4 { c == '-' } else { c.is_ascii_digit() });
        let year = x.get(..4).and_then(|y| y.parse::<u32>().ok());
        let month = x.get(5..).and_then(|m| m.parse::<usize>().ok());
        let names = if thai { TH } else { EN };
        let name = month.and_then(|m| names.get(m.checked_sub(1)?));
        match (year, name) {
            (Some(y), Some(n)) if shaped => {
                let y = y + if era == Some(&Era::Be) { 543 } else { 0 };
                if long {
                    format!("{n} {y}")
                } else {
                    format!("{n} {:02}", y % 100)
                }
            }
            _ => x.into(),
        }
    }

    /// A donut's slices from its first series, largest first; past five, the rest fold into one mute `Other (n)`.
    #[must_use]
    pub fn slices(&self) -> Vec<(String, f64, Option<Tone>)> {
        let s = self.series.first();
        let mut parts: Vec<(String, f64, Option<Tone>)> = self
            .x
            .iter()
            .enumerate()
            .map(|(i, x)| (x.clone(), s.and_then(|s| s.values.get(i)?.as_f64()).unwrap_or(0.0), None))
            .collect();
        parts.sort_by(|a, b| b.1.total_cmp(&a.1));
        if parts.len() > 5 {
            let rest = parts.split_off(4);
            let other = if self.lang.as_deref() == Some("th") {
                "อื่นๆ"
            } else {
                "Other"
            };
            parts.push((
                format!("{other} ({})", rest.len()),
                rest.iter().map(|p| p.1).sum(),
                Some(Tone::Mute),
            ));
        }
        parts
    }

    /// A value at its series' step precision: ฿1.35M for a 50K step, where the chart shows ฿1.4M.
    #[must_use]
    pub fn shown(&self, s: &Series, v: f64) -> String {
        let (a, step) = (v.abs(), self.step(s));
        let body = match self.format {
            Some(ChartFormat::Money) if a >= 1e6 => format!("{}{}M", self.money(), fixed(a / 1e6, decimals(step / 1e6).max(1))),
            Some(ChartFormat::Money) if a >= 1e3 => format!("{}{}K", self.money(), fixed(a / 1e3, decimals(step / 1e3))),
            Some(ChartFormat::Money) => format!("{}{}", self.money(), fixed(a, decimals(step))),
            Some(ChartFormat::Percent) => format!("{}%", fixed(a, decimals(step))),
            _ => fixed(a, decimals(step)),
        };
        format!("{}{body}", if v < 0.0 { "-" } else { "" })
    }

    fn moved(&self, grab: &PointGrab, from: f64, by: i32) -> Option<PointMove> {
        let (s, _) = self.point(grab)?;
        let (step, (lo, hi)) = (self.step(s), self.axis());
        let k = ((from / step + 0.5).floor() + f64::from(by))
            .clamp((lo / step - 1e-9).ceil(), (hi / step + 1e-9).floor());
        let p = 10f64.powi(decimals(step));
        Some(PointMove {
            series: grab.series.clone(),
            at: grab.at.clone(),
            y: whole((k * step * p + 0.5).floor() / p),
        })
    }
}

impl Rules for Named {
    type Grab = PointGrab;
    type Reach = PointReach;
    type Change = PointMove;

    fn word(&self, grab: &PointGrab) -> Option<Word> {
        let (s, _) = self.point(grab)?;
        let takes = matches!(self.chart, ChartKind::Line | ChartKind::Bar | ChartKind::Combo);
        (takes && self.moves.is_some() && s.fixed != Some(true)).then_some(Word::Move)
    }

    fn start(&self, grab: &PointGrab) -> Option<PointMove> {
        self.word(grab)?;
        let (s, _) = self.point(grab)?;
        let i = self.x.iter().position(|x| *x == grab.at)?;
        Some(PointMove {
            series: grab.series.clone(),
            at: grab.at.clone(),
            y: s.values.get(i)?.clone(),
        })
    }

    fn candidate(&self, grab: &PointGrab, reach: &PointReach) -> Option<PointMove> {
        let start = self.start(grab)?;
        if reach.steps == 0 {
            return Some(start);
        }
        self.moved(grab, start.y.as_f64()?, reach.steps)
    }

    fn nudge(&self, grab: &PointGrab, from: &PointMove, by: Nudge) -> Option<PointMove> {
        self.word(grab)?;
        let k = if by.big { 10 } else { 1 };
        let next = match by.dir {
            Dir::Up => self.moved(grab, from.y.as_f64()?, k),
            Dir::Down => self.moved(grab, from.y.as_f64()?, -k),
            Dir::Left | Dir::Right => None,
        }?;
        (next.y.as_f64() != from.y.as_f64()).then_some(next)
    }

    fn steps(&self, grab: &PointGrab) -> Vec<(String, Nudge)> {
        let Some(start) = self.start(grab) else { return vec![] };
        [("Raise", Dir::Up), ("Lower", Dir::Down)]
            .into_iter()
            .map(|(name, dir)| (name.to_string(), Nudge { dir, big: false }))
            .filter(|(_, n)| self.nudge(grab, &start, *n).is_some())
            .collect()
    }

    fn says(&self, grab: &PointGrab, change: &PointMove) -> String {
        match (self.point(grab), change.y.as_f64()) {
            (Some((s, _)), Some(y)) => format!("{}: {}", s.name, self.shown(s, y)),
            _ => change.y.to_string(),
        }
    }
}

fn chart() -> Named {
    let months = ["2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06"];
    let series = |name: &str, values: [u32; 6]| Series {
        name: name.into(),
        values: values.map(|v| (v * 100_000).into()).to_vec(),
        ..Series::default()
    };
    let target = Series {
        tone: Some(Tone::Warn),
        mark: Some(SeriesMark::Line),
        ..series("Target", [110, 110, 120, 120, 120, 125])
    };
    Named::new(
        "Revenue and target",
        ChartKind::Combo,
        months.map(String::from).to_vec(),
        vec![series("Revenue", [111, 106, 129, 118, 122, 114]), target],
    )
    .id("revenue")
    .era(Era::Be)
    .format(ChartFormat::Money)
    .currency("THB")
    .selected("2024-03")
    .tap(Tap {
        action: Some("sales.month".into()),
        ..Tap::default()
    })
}

fn plan() -> Named {
    let months = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"];
    let series = |name: &str, values: [u32; 6]| Series {
        name: name.into(),
        values: values.map(|v| (v * 10_000).into()).to_vec(),
        ..Series::default()
    };
    let actual = Series {
        fixed: Some(true),
        ..series("Actual", [112, 108, 126, 0, 0, 0])
    };
    let target = Series {
        tone: Some(Tone::Warn),
        mark: Some(SeriesMark::Line),
        step: Some(50_000.into()),
        ..series("Target", [110, 110, 120, 120, 120, 125])
    };
    Named::new(
        "Revenue plan",
        ChartKind::Combo,
        months.map(String::from).to_vec(),
        vec![Series {
            values: actual.values.into_iter().take(3).collect(),
            ..actual
        }, target],
    )
    .id("targets")
    .format(ChartFormat::Money)
    .currency("USD")
    .moves(Gesture {
        action: "plan.target".into(),
        name: "point".into(),
        enabled: None,
    })
}

fn cash() -> Named {
    let months = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"];
    let series = |name: &str, values: [i32; 6]| Series {
        name: name.into(),
        values: values.map(|v| (v * 10_000).into()).to_vec(),
        ..Series::default()
    };
    let balance = Series {
        tone: Some(Tone::Bad),
        mark: Some(SeriesMark::Line),
        ..series("Balance", [25, 8, -18, -32, -14, 12])
    };
    Named::new(
        "Monthly cash flow",
        ChartKind::Combo,
        months.map(String::from).to_vec(),
        vec![series("Revenue", [82, 74, 62, 68, 88, 94]), balance],
    )
    .id("cash")
    .format(ChartFormat::Money)
    .currency("THB")
    .selected("2026-04")
}

pub(super) fn sample() -> Vec<Block> {
    let plot = super::plot::hang().id("plot");
    let boxes = super::boxplot::hands().id("box");
    let heat = super::heat::load().id("heat");
    [
        chart().into(),
        plan().into(),
        cash().into(),
        Chart::from(plot),
        boxes.into(),
        heat.into(),
    ]
    .map(|c| Block::Chart(Box::new(c)))
    .to_vec()
}

impl Fit for Named {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

/// A chart: series over named x values, or with the word `plot`, `box` or `heat` a line plot, a box plot or a heat map.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(tag = "chart")]
pub enum Chart {
    #[serde(rename = "plot")]
    Plot(Plot),
    #[serde(rename = "box")]
    Box(Boxplot),
    #[serde(rename = "heat")]
    Heat(Heat),
    #[serde(untagged)]
    Named(Named),
}

impl<'de> Deserialize<'de> for Chart {
    fn deserialize<D: serde::Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        let mut v = serde_json::Value::deserialize(d)?;
        let word = v.as_object_mut().and_then(|o| match o.get("chart")?.as_str()? {
            w @ ("plot" | "box" | "heat") => {
                let w = w.to_owned();
                drop(o.remove("chart"));
                Some(w)
            }
            _ => None,
        });
        let read = match word.as_deref() {
            Some("plot") => serde_json::from_value(v).map(Self::Plot),
            Some("box") => serde_json::from_value(v).map(Self::Box),
            Some(_) => serde_json::from_value(v).map(Self::Heat),
            None => serde_json::from_value(v).map(Self::Named),
        };
        read.map_err(serde::de::Error::custom)
    }
}

impl From<Named> for Chart {
    fn from(c: Named) -> Self {
        Self::Named(c)
    }
}

impl From<Plot> for Chart {
    fn from(p: Plot) -> Self {
        Self::Plot(p)
    }
}

impl From<Boxplot> for Chart {
    fn from(b: Boxplot) -> Self {
        Self::Box(b)
    }
}

impl From<Heat> for Chart {
    fn from(h: Heat) -> Self {
        Self::Heat(h)
    }
}

fn titled(title: &str, tap: Option<&Tap>) -> Fallback {
    Fallback {
        title: if title.is_empty() { "chart".into() } else { title.into() },
        subtitle: None,
        tap: tap.cloned(),
    }
}

impl Chart {
    fn unfit(&self) -> Option<String> {
        match self {
            Self::Plot(p) => p.unfit(),
            Self::Box(b) => b.unfit(),
            Self::Heat(_) => None,
            Self::Named(c) => c.unfit(),
        }
    }

    fn fallback(&self) -> Fallback {
        match self {
            Self::Plot(p) => p.fallback(),
            Self::Box(b) => b.fallback(),
            Self::Heat(h) => titled(&h.title, h.tap.as_ref()),
            Self::Named(c) => titled(&c.title, c.tap.as_ref()),
        }
    }
}

impl Held for Chart {
    fn id(&self) -> Option<&str> {
        match self {
            Self::Plot(p) => p.id.as_deref(),
            Self::Box(b) => b.id.as_deref(),
            Self::Heat(h) => h.id.as_deref(),
            Self::Named(c) => c.id.as_deref(),
        }
    }

    fn more(&self) -> &Fields {
        match self {
            Self::Plot(p) => &p.more,
            Self::Box(b) => &b.more,
            Self::Heat(h) => &h.more,
            Self::Named(c) => &c.more,
        }
    }
}

impl Fit for Chart {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}

impl BuilderSpec for Chart {
    const PARAMS: &'static [(&'static str, &'static str)] = &[];
    const SETTERS: &'static [(&'static str, &'static str)] = &[];
    const CTORS: &'static [BuilderCtor] = &[
        BuilderCtor {
            variant: Some("Chart::Named"),
            rust_type: "Named",
            params: <Named as BuilderSpec>::PARAMS,
            setters: <Named as BuilderSpec>::SETTERS,
        },
        BuilderCtor {
            variant: Some("Chart::Plot"),
            rust_type: "Plot",
            params: <Plot as BuilderSpec>::PARAMS,
            setters: <Plot as BuilderSpec>::SETTERS,
        },
        BuilderCtor {
            variant: Some("Chart::Box"),
            rust_type: "Boxplot",
            params: <Boxplot as BuilderSpec>::PARAMS,
            setters: <Boxplot as BuilderSpec>::SETTERS,
        },
        BuilderCtor {
            variant: Some("Chart::Heat"),
            rust_type: "Heat",
            params: <Heat as BuilderSpec>::PARAMS,
            setters: <Heat as BuilderSpec>::SETTERS,
        },
    ];
}
