use serde::{Deserialize, Serialize};

use crate::gesture::{Dir, Nudge, Rules, Word};
use crate::kind::{Act, Block, Fit, Form, Gesture, Label, List, Row, SectionFold, Submit, Tap, TextField, Tone};

listed! { 33: Timeline(Timeline) = "timeline" }

words!(TimelineFold { One, Many });

wire! {
    /// The labelled aside column drawn after the track titles; each row's `aside` badge sits in it.
    pub struct TimeAside {
        label: String,
    }
}

kind! {
    /// Rows of bars on a day axis from `from` to `to` (ISO days); `today` marks a day (else the screen's `locale.today`, else the device's day); `move`, `stretch` and `draw` each send a `DaySpan`. With `aside`, a labelled badge column sits after the track titles and tapping a row's badge opens its `detail` blocks in place; with `fold: "one"`, opening a parent track closes any other open parent and reports its id in state.
    pub struct Timeline {
        id: Option<String>,
        title: Option<String>,
        from: String,
        to: String,
        today: Option<String>,
        off: Option<Vec<String>>,
        aside: Option<TimeAside>,
        fold: Option<TimelineFold>,
        tracks: Vec<TimeRow>,
        empty: Option<String>,
        #[serde(rename = "move")]
        moves: Option<Gesture>,
        stretch: Option<Gesture>,
        draw: Option<Gesture>,
    }
}

wire! {
    /// One row of a timeline: its title, optional `flags`, `actions` (at most six buttons plus an optional menu), `aside` badge, folded `detail` blocks or child tracks kept open with `fold`, per-track gestures, and bars.
    pub struct TimeRow {
        id: String,
        title: String,
        subtitle: Option<String>,
        flags: Option<Vec<Label>>,
        aside: Option<Label>,
        detail: Option<Vec<Block>>,
        children: Option<Vec<TimeRow>>,
        fold: Option<SectionFold>,
        actions: Option<Vec<Act>>,
        #[serde(rename = "move")]
        moves: Option<Gesture>,
        stretch: Option<Gesture>,
        draw: Option<Gesture>,
        bars: Vec<TimeBar>,
        tap: Option<Tap>,
    }
}

words!(
    SeriesHue {
        Blue,
        Teal,
        Green,
        Olive,
        Amber,
        Orange,
        Red,
        Rose,
        Purple,
        Indigo,
        Brown,
        Slate,
    }
);

/// A categorical series colour: a palette index (modulo twelve) or one of the twelve named hues.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum SeriesColour {
    Index(u8),
    Name(SeriesHue),
}

/// One categorical colour for a bar, or several stacked into bands when the bar belongs to multiple groups.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum BarSeries {
    One(SeriesColour),
    Stack(Vec<SeriesColour>),
}

impl SeriesHue {
    /// The twelve named hues, in palette order.
    pub const ALL: [Self; 12] = [
        Self::Blue,
        Self::Teal,
        Self::Green,
        Self::Olive,
        Self::Amber,
        Self::Orange,
        Self::Red,
        Self::Rose,
        Self::Purple,
        Self::Indigo,
        Self::Brown,
        Self::Slate,
    ];

    /// The hue's name as sent: `teal`.
    #[must_use]
    pub fn name(&self) -> String {
        match serde_json::to_value(self) {
            Ok(serde_json::Value::String(s)) => s,
            _ => String::new(),
        }
    }

    /// The hue's palette slot from `0` to `11`, or `None` for an unknown name.
    #[must_use]
    pub const fn index(&self) -> Option<usize> {
        match self {
            Self::Blue => Some(0),
            Self::Teal => Some(1),
            Self::Green => Some(2),
            Self::Olive => Some(3),
            Self::Amber => Some(4),
            Self::Orange => Some(5),
            Self::Red => Some(6),
            Self::Rose => Some(7),
            Self::Purple => Some(8),
            Self::Indigo => Some(9),
            Self::Brown => Some(10),
            Self::Slate => Some(11),
            Self::Other(_) => None,
        }
    }
}

impl SeriesColour {
    /// The palette slot from `0` to `11`, wrapping indices modulo twelve.
    #[must_use]
    pub fn index(&self) -> Option<usize> {
        match self {
            Self::Index(i) => Some(usize::from(*i) % 12),
            Self::Name(h) => h.index(),
        }
    }
}

impl BarSeries {
    /// The resolved palette slots (`0` to `11`) in display order; empty when no colour resolves.
    #[must_use]
    pub fn indices(&self) -> Vec<usize> {
        match self {
            Self::One(c) => c.index().into_iter().collect(),
            Self::Stack(cs) => cs.iter().filter_map(SeriesColour::index).collect(),
        }
    }
}

impl From<u8> for SeriesColour {
    fn from(i: u8) -> Self {
        Self::Index(i)
    }
}

impl From<SeriesHue> for SeriesColour {
    fn from(h: SeriesHue) -> Self {
        Self::Name(h)
    }
}

impl From<SeriesColour> for BarSeries {
    fn from(c: SeriesColour) -> Self {
        Self::One(c)
    }
}

impl From<u8> for BarSeries {
    fn from(i: u8) -> Self {
        Self::One(SeriesColour::Index(i))
    }
}

impl From<SeriesHue> for BarSeries {
    fn from(h: SeriesHue) -> Self {
        Self::One(SeriesColour::Name(h))
    }
}

impl From<Vec<SeriesColour>> for BarSeries {
    fn from(cs: Vec<SeriesColour>) -> Self {
        Self::Stack(cs)
    }
}

wire! {
    /// A bar from `start` to `end`, both ISO days and both drawn; `series` colours it categorically and `fixed` takes no gesture.
    pub struct TimeBar {
        id: String,
        start: String,
        end: String,
        label: Option<String>,
        tone: Option<Tone>,
        series: Option<BarSeries>,
        progress: Option<u8>,
        fixed: Option<bool>,
        tap: Option<Tap>,
    }
}

wire! {
    /// What a move, a stretch or a draw gives: the bar's `id` for the first two, the `row` for a draw.
    pub struct DaySpan {
        id: Option<String>,
        row: Option<String>,
        start: String,
        end: String,
    }
}

/// The part of a bar a grab holds: its body moves it, an end stretches it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BarPart {
    Body,
    Start,
    End,
}

/// What a timeline's gesture grabs: a bar's part, or a row to draw on.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum BarGrab {
    Bar { bar: String, part: BarPart },
    Row { row: String },
}

/// A reach in whole days; a draw's starts at `from`, else at the row's first free day.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Days {
    pub days: i64,
    #[serde(default)]
    pub from: Option<String>,
}

const MONTHS: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

#[doc(hidden)]
pub fn civil(n: i64) -> (i64, i64, i64) {
    let z = n + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + i64::from(m <= 2), m, d)
}

#[doc(hidden)]
pub fn day(s: &str) -> Option<i64> {
    let mut it = s.splitn(3, '-').map(str::parse::<i64>);
    let (y, m, d) = (it.next()?.ok()?, it.next()?.ok()?, it.next()?.ok()?);
    let yy = if m <= 2 { y - 1 } else { y };
    let era = yy.div_euclid(400);
    let yoe = yy - era * 400;
    let doy = (153 * ((m + 9) % 12) + 2) / 5 + d - 1;
    let n = era * 146_097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719_468;
    (iso(n) == s).then_some(n)
}

fn iso(n: i64) -> String {
    let (y, m, d) = civil(n);
    format!("{y:04}-{m:02}-{d:02}")
}

fn short(n: i64) -> String {
    let (_, m, d) = civil(n);
    let month = usize::try_from(m - 1).ok().and_then(|i| MONTHS.get(i)).unwrap_or(&"");
    format!("{d} {month}")
}

#[doc(hidden)]
pub fn words(start: &str, end: &str) -> String {
    let (Some(a), Some(b)) = (day(start), day(end)) else {
        return format!("{start} to {end}");
    };
    let k = b - a + 1;
    let at = if a == b {
        short(a)
    } else {
        format!("{} to {}", short(a), short(b))
    };
    format!("{at}, {k} {}", if k == 1 { "day" } else { "days" })
}

const STEPS: [(&str, &str, Dir, bool); 8] = [
    ("body", "One day earlier", Dir::Left, false),
    ("body", "One day later", Dir::Right, false),
    ("body", "One week earlier", Dir::Left, true),
    ("body", "One week later", Dir::Right, true),
    ("start", "Start one day earlier", Dir::Left, false),
    ("start", "Start one day later", Dir::Right, false),
    ("end", "End one day earlier", Dir::Left, false),
    ("end", "End one day later", Dir::Right, false),
];

fn find_track<'a>(tracks: &'a [TimeRow], id: &str) -> Option<&'a TimeRow> {
    for r in tracks {
        if r.id == id {
            return Some(r);
        }
        if let Some(found) = r.children.as_deref().and_then(|c| find_track(c, id)) {
            return Some(found);
        }
    }
    None
}

fn find_bar<'a>(tracks: &'a [TimeRow], id: &str) -> Option<(&'a TimeRow, &'a TimeBar)> {
    for r in tracks {
        if let Some(b) = r.bars.iter().find(|b| b.id == id) {
            return Some((r, b));
        }
        if let Some(found) = r.children.as_deref().and_then(|c| find_bar(c, id)) {
            return Some(found);
        }
    }
    None
}

fn unfit_tracks(tracks: &[TimeRow]) -> Option<String> {
    for r in tracks {
        if let Some(acts) = &r.actions {
            let menus = acts.iter().filter(|a| a.menu.as_deref().is_some_and(|m| !m.is_empty())).count();
            let buttons = acts.len() - menus;
            if buttons > 6 {
                return Some("a timeline track takes at most six action buttons".into());
            }
            if menus > 1 {
                return Some("a timeline track takes at most one action menu".into());
            }
        }
        if let Some(why) = r.children.as_deref().and_then(unfit_tracks) {
            return Some(why);
        }
    }
    None
}

impl Fit for Timeline {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|t| unfit_tracks(&t.tracks));
}

impl Timeline {
    fn range(&self) -> Option<(i64, i64)> {
        Some((day(&self.from)?, day(&self.to)?))
    }

    #[doc(hidden)]
    pub fn today_day(&self, locale: &crate::kind::Locale) -> Option<i64> {
        let (from, to) = self.range()?;
        let raw = self.today.as_deref().or(locale.today.as_deref())?;
        day(raw).filter(|d| (from..=to).contains(d))
    }

    fn track(&self, id: &str) -> Option<&TimeRow> {
        find_track(&self.tracks, id)
    }

    fn bar(&self, id: &str) -> Option<(&TimeRow, &TimeBar)> {
        find_bar(&self.tracks, id)
    }

    fn first_free(&self, r: &TimeRow) -> Option<i64> {
        let (from, to) = self.range()?;
        (from..=to).find(|d| !r.bars.iter().any(|b| covers(b, *d, *d)))
    }

    fn fits(&self, grab: &BarGrab, a: i64, b: i64) -> Option<DaySpan> {
        let (from, to) = self.range()?;
        let span = |id: Option<&str>, row: Option<&str>| DaySpan {
            id: id.map(Into::into),
            row: row.map(Into::into),
            start: iso(a),
            end: iso(b),
        };
        match grab {
            BarGrab::Bar { bar, .. } => {
                let (r, x) = self.bar(bar)?;
                let (s, e) = (day(&x.start)?, day(&x.end)?);
                let past = (a != s && a < from) || (b != e && b > to);
                let onto = r
                    .bars
                    .iter()
                    .any(|o| o.id != x.id && o.fixed == Some(true) && covers(o, a, b));
                (!past && !onto && a <= b).then(|| span(Some(bar), None))
            }
            BarGrab::Row { row } => {
                let r = self.track(row)?;
                let free = !r.bars.iter().any(|o| covers(o, a, b));
                (free && a >= from && b <= to && a <= b).then(|| span(None, Some(row)))
            }
        }
    }

    fn edit(&self, grab: &BarGrab, from: &DaySpan, by: i64) -> Option<DaySpan> {
        let (a, b) = (day(&from.start)?, day(&from.end)?);
        match grab {
            BarGrab::Bar {
                part: BarPart::Body, ..
            } => self.fits(grab, a + by, b + by),
            BarGrab::Bar {
                part: BarPart::Start, ..
            } => self.fits(grab, (a + by).min(b), b),
            BarGrab::Bar { part: BarPart::End, .. } => self.fits(grab, a, (b + by).max(a)),
            BarGrab::Row { .. } if by >= 0 => self.fits(grab, a, a + by),
            BarGrab::Row { .. } => self.fits(grab, a + by, a),
        }
    }
}

fn covers(b: &TimeBar, a: i64, z: i64) -> bool {
    day(&b.start).zip(day(&b.end)).is_some_and(|(s, e)| s <= z && e >= a)
}

impl Rules for Timeline {
    type Grab = BarGrab;
    type Reach = Days;
    type Change = DaySpan;

    fn word(&self, grab: &BarGrab) -> Option<Word> {
        match grab {
            BarGrab::Bar { bar, part } => {
                let (r, x) = self.bar(bar).filter(|(_, x)| x.fixed != Some(true))?;
                day(&x.start).zip(day(&x.end))?;
                match part {
                    BarPart::Body => r.moves.as_ref().or(self.moves.as_ref()).map(|_| Word::Move),
                    BarPart::Start | BarPart::End => r.stretch.as_ref().or(self.stretch.as_ref()).map(|_| Word::Stretch),
                }
            }
            BarGrab::Row { row } => {
                let r = self.track(row)?;
                let draw = r.draw.as_ref().or(self.draw.as_ref());
                (draw.is_some() && self.first_free(r).is_some()).then_some(Word::Draw)
            }
        }
    }

    fn start(&self, grab: &BarGrab) -> Option<DaySpan> {
        self.word(grab)?;
        match grab {
            BarGrab::Bar { bar, .. } => self.bar(bar).map(|(_, x)| DaySpan {
                id: Some(x.id.clone()),
                row: None,
                start: x.start.clone(),
                end: x.end.clone(),
            }),
            BarGrab::Row { row } => {
                let d = iso(self.first_free(self.track(row)?)?);
                Some(DaySpan {
                    start: d.clone(),
                    end: d,
                    ..DaySpan::default()
                })
            }
        }
    }

    fn candidate(&self, grab: &BarGrab, reach: &Days) -> Option<DaySpan> {
        let mut base = self.start(grab)?;
        if let (BarGrab::Row { .. }, Some(f)) = (grab, &reach.from) {
            base.start.clone_from(f);
            base.end.clone_from(f);
        }
        self.edit(grab, &base, reach.days)
    }

    fn nudge(&self, grab: &BarGrab, from: &DaySpan, by: Nudge) -> Option<DaySpan> {
        let step: i64 = if by.big { 7 } else { 1 };
        let by = match by.dir {
            Dir::Left => -step,
            Dir::Right => step,
            Dir::Up | Dir::Down => return None,
        };
        let next = match grab {
            BarGrab::Row { .. } if from.row.is_none() => self.edit(grab, from, (by.abs() - 1).min(6)),
            BarGrab::Row { .. } => {
                let (a, b) = (day(&from.start)?, day(&from.end)?);
                self.fits(grab, a, (b + by).max(a))
            }
            BarGrab::Bar { .. } => self.edit(grab, from, by),
        }?;
        (next != *from).then_some(next)
    }

    fn steps(&self, grab: &BarGrab) -> Vec<(String, Nudge)> {
        let Some(start) = self.start(grab) else { return vec![] };
        let part = match grab {
            BarGrab::Bar {
                part: BarPart::Body, ..
            } => "body",
            BarGrab::Bar {
                part: BarPart::Start, ..
            } => "start",
            BarGrab::Bar { part: BarPart::End, .. } => "end",
            BarGrab::Row { .. } => {
                return vec![(
                    "Add a bar".into(),
                    Nudge {
                        dir: Dir::Right,
                        big: false,
                    },
                )]
            }
        };
        STEPS
            .iter()
            .filter(|(p, ..)| *p == part)
            .map(|(_, name, dir, big)| ((*name).to_string(), Nudge { dir: *dir, big: *big }))
            .filter(|(_, n)| self.nudge(grab, &start, *n).is_some())
            .collect()
    }

    fn says(&self, _: &BarGrab, change: &DaySpan) -> String {
        words(&change.start, &change.end)
    }
}

type SampleBar = (
    &'static str,
    &'static str,
    &'static str,
    &'static str,
    &'static str,
    Option<u8>,
    bool,
);

const SAMPLE: [(&str, &str, &str, &[SampleBar]); 8] = [
    (
        "j0",
        "St Anne's annexe",
        "Crew 3 · fit-out",
        &[("b01", "2026-11-23", "2026-12-04", "Fit-out", "", Some(80), false)],
    ),
    (
        "j1",
        "Riverside Tower A",
        "Crew 1",
        &[
            ("b11", "2026-12-01", "2026-12-04", "Formwork", "ok", Some(100), false),
            ("b12", "2026-12-07", "2026-12-09", "Pour", "", None, false),
            ("b13", "2026-12-14", "2026-12-22", "Cure", "info", None, false),
        ],
    ),
    (
        "j2",
        "Riverside Tower B",
        "Crew 2",
        &[
            ("b21", "2026-12-02", "2026-12-08", "Excavate", "", Some(60), false),
            ("b22", "2026-12-11", "2026-12-18", "Footings", "", None, false),
        ],
    ),
    (
        "j3",
        "Marlow Street flats",
        "Crew 3 · behind",
        &[
            ("b31", "2026-12-07", "2026-12-23", "Brickwork", "warn", Some(30), false),
            ("b32", "2026-12-28", "2026-12-28", "Inspect", "", None, false),
        ],
    ),
    (
        "j4",
        "Kingfisher school hall",
        "Crew 1 · finished",
        &[
            ("b41", "2026-12-01", "2026-12-03", "Roof", "ok", Some(100), true),
            ("b42", "2026-12-07", "2026-12-08", "Snag list", "", Some(100), true),
        ],
    ),
    (
        "j5",
        "Quayside car park",
        "Crew 4",
        &[
            (
                "b51",
                "2026-12-15",
                "2026-12-18",
                "Resurface · no permit",
                "bad",
                None,
                false,
            ),
            ("b52", "2026-12-21", "2026-12-22", "Lines", "", None, false),
        ],
    ),
    ("j6", "Old Mill conversion", "unassigned", &[]),
    (
        "j7",
        "Pier Road drainage",
        "Crew 2",
        &[
            ("b71", "2026-12-21", "2026-12-23", "Survey", "", None, false),
            ("b72", "2026-12-28", "2027-01-08", "Dig", "accent", None, false),
        ],
    ),
];

fn timeline() -> Block {
    let bar = |(id, start, end, label, tone, progress, fixed): &SampleBar| TimeBar {
        id: (*id).into(),
        start: (*start).into(),
        end: (*end).into(),
        label: Some((*label).into()),
        tone: serde_json::from_value(serde_json::Value::from(*tone))
            .ok()
            .filter(|_| !tone.is_empty()),
        series: None,
        progress: *progress,
        fixed: fixed.then_some(true),
        tap: None,
    };
    let tracks = SAMPLE.iter().map(|(id, title, subtitle, bars)| TimeRow {
        id: (*id).into(),
        title: (*title).into(),
        subtitle: Some((*subtitle).into()),
        bars: bars.iter().map(bar).collect(),
        ..TimeRow::default()
    });
    let off = ["05", "06", "10", "12", "13", "19", "20", "26", "27", "31"].map(|d| format!("2026-12-{d}"));
    let schedule = Gesture {
        action: "schedule".into(),
        name: "bar".into(),
        enabled: None,
    };
    Block::Timeline(Box::new(
        Timeline::new("2026-12-01", "2026-12-31", tracks.collect::<Vec<_>>())
            .id("plan")
            .title("Crews")
            .today("2026-12-08")
            .off(off.to_vec())
            .moves(schedule.clone())
            .stretch(schedule.clone())
            .draw(schedule),
    ))
}

fn sbar(
    id: &str,
    start: &str,
    end: &str,
    label: &str,
    series: BarSeries,
    progress: Option<u8>,
    fixed: bool,
) -> TimeBar {
    TimeBar {
        id: id.into(),
        start: start.into(),
        end: end.into(),
        label: Some(label.into()),
        tone: None,
        series: Some(series),
        progress,
        fixed: fixed.then_some(true),
        tap: None,
    }
}

fn srow(id: &str, title: &str, subtitle: &str, bars: Vec<TimeBar>) -> TimeRow {
    TimeRow {
        id: id.into(),
        title: title.into(),
        subtitle: Some(subtitle.into()),
        bars,
        ..TimeRow::default()
    }
}

fn series_tracks_a() -> Vec<TimeRow> {
    vec![
        srow(
            "g0",
            "Site prep",
            "Earthworks",
            vec![
                sbar("s01", "2026-12-01", "2026-12-04", "Clear", 0u8.into(), Some(100), true),
                sbar("s02", "2026-12-07", "2026-12-10", "Grade", SeriesHue::Teal.into(), Some(70), false),
                sbar("s03", "2026-12-14", "2026-12-14", "Test", 2u8.into(), None, false),
            ],
        ),
        srow(
            "g1",
            "Structure",
            "Frame & core",
            vec![
                sbar("s11", "2026-12-02", "2026-12-08", "Footings", SeriesHue::Olive.into(), Some(60), false),
                sbar("s12", "2026-12-10", "2026-12-16", "Steel", 4u8.into(), None, false),
            ],
        ),
        srow(
            "g2",
            "Envelope",
            "Façade & roof",
            vec![
                sbar("s21", "2026-12-04", "2026-12-11", "Cladding", SeriesHue::Orange.into(), Some(40), false),
                sbar("s22", "2026-12-14", "2026-12-18", "Glazing", 6u8.into(), None, false),
            ],
        ),
        srow(
            "g3",
            "Services",
            "MEP",
            vec![
                sbar("s31", "2026-12-03", "2026-12-09", "HVAC", SeriesHue::Rose.into(), None, false),
                sbar("s32", "2026-12-11", "2026-12-17", "Electrical", 8u8.into(), Some(25), false),
            ],
        ),
    ]
}

fn series_tracks_b() -> Vec<TimeRow> {
    let all_trades = vec![
        SeriesHue::Green.into(),
        SeriesHue::Orange.into(),
        SeriesHue::Purple.into(),
        SeriesHue::Slate.into(),
    ];
    vec![
        srow(
            "g4",
            "Finishes",
            "Interior",
            vec![
                sbar("s41", "2026-12-07", "2026-12-11", "Drywall", SeriesHue::Indigo.into(), None, false),
                sbar("s42", "2026-12-14", "2026-12-17", "Joinery", 10u8.into(), None, false),
                sbar("s43", "2026-12-18", "2026-12-21", "Snag", SeriesHue::Slate.into(), None, false),
            ],
        ),
        srow(
            "g5",
            "Shared crews",
            "Multi-group",
            vec![
                sbar(
                    "s51",
                    "2026-12-01",
                    "2026-12-08",
                    "Core & MEP",
                    vec![SeriesHue::Blue.into(), SeriesHue::Rose.into()].into(),
                    Some(50),
                    false,
                ),
                sbar(
                    "s52",
                    "2026-12-10",
                    "2026-12-18",
                    "Commissioning",
                    vec![1u8.into(), 4u8.into(), 8u8.into()].into(),
                    None,
                    false,
                ),
            ],
        ),
        srow(
            "g6",
            "Handover",
            "All trades",
            vec![sbar(
                "s61",
                "2026-12-07",
                "2026-12-17",
                "Joint sign-off",
                all_trades.into(),
                None,
                true,
            )],
        ),
    ]
}

fn series_timeline() -> Block {
    let mut tracks = series_tracks_a();
    tracks.extend(series_tracks_b());
    let off = ["05", "06", "12", "13", "19", "20"].map(|d| format!("2026-12-{d}"));
    Block::Timeline(Box::new(
        Timeline::new("2026-12-01", "2026-12-21", tracks)
            .id("series")
            .title("Activity breakdown")
            .off(off.to_vec()),
    ))
}

fn doc_badge(text: &str, tone: Tone, glyph: &str) -> Label {
    Label {
        text: text.into(),
        tone: Some(tone),
        glyph: Some(glyph.into()),
        ..Label::default()
    }
}

fn doc_row(id: &str, title: &str, subtitle: &str, badge: Label, action: Option<String>) -> Block {
    let mut row = Row::new(title).id(id).subtitle(subtitle).badge(badge);
    if let Some(a) = action {
        row = row.button(Act {
            label: "Upload".into(),
            action: Some(a),
            ..Act::default()
        });
    }
    Block::Row(Box::new(row))
}

fn aside_detail(prefix: &str) -> Vec<Block> {
    let list = Block::List(Box::new(
        List::new(vec![
            doc_row(
                &format!("{prefix}-s2-med"),
                "Medical cert",
                "Expired 12 Nov",
                doc_badge("Expired", Tone::Bad, "✕"),
                Some(format!("upload-{prefix}-med")),
            ),
            doc_row(
                &format!("{prefix}-s2-id"),
                "Safety card",
                "Missing copy",
                doc_badge("Missing", Tone::Warn, "!"),
                Some(format!("upload-{prefix}-id")),
            ),
        ])
        .id(format!("{prefix}-s2-docs")),
    ));
    let form = Block::Form(Box::new(
        Form::new(vec![TextField::new(format!("{prefix}_record")).label("Record number").into()])
            .id(format!("{prefix}-s2-create"))
            .submit(Submit {
                label: "Create record".into(),
                action: format!("create-{prefix}-record"),
                ..Submit::default()
            }),
    ));
    vec![list, form]
}

fn bar_one(id: &str, start: &str, end: &str, label: &str, tone: Option<Tone>) -> TimeBar {
    TimeBar {
        id: id.into(),
        start: start.into(),
        end: end.into(),
        label: Some(label.into()),
        tone,
        ..TimeBar::default()
    }
}

pub(super) fn crew_timeline(id: &str, prefix: &str) -> Block {
    let closed_docs = Block::List(Box::new(
        List::new(vec![doc_row(
            &format!("{prefix}-s1-id"),
            "ID card",
            "Verified 02 Dec",
            doc_badge("Valid", Tone::Ok, "✓"),
            None,
        )])
        .id(format!("{prefix}-s1-docs")),
    ));
    let tracks = vec![
        TimeRow {
            id: "s1".into(),
            title: "Somchai K.".into(),
            subtitle: Some("Lead fitter".into()),
            aside: Some(doc_badge("5/5", Tone::Ok, "✓")),
            detail: Some(vec![closed_docs]),
            bars: vec![bar_one("a11", "2026-12-01", "2026-12-09", "Site A", Some(Tone::Ok))],
            ..TimeRow::default()
        },
        TimeRow {
            id: "s2".into(),
            title: "Nida P.".into(),
            subtitle: Some("Safety officer".into()),
            aside: Some(doc_badge("Missing 3 of 5 +1", Tone::Bad, "✕")),
            detail: Some(aside_detail(prefix)),
            fold: Some(SectionFold { open: true }),
            bars: vec![bar_one("a21", "2026-12-03", "2026-12-11", "Site A", Some(Tone::Warn))],
            ..TimeRow::default()
        },
        TimeRow {
            id: "s3".into(),
            title: "Anan S.".into(),
            subtitle: Some("Rigger".into()),
            aside: Some(doc_badge("4/5", Tone::Warn, "!")),
            bars: vec![bar_one("a31", "2026-12-05", "2026-12-14", "Site B", None)],
            ..TimeRow::default()
        },
    ];
    let off = ["05", "06", "12", "13"].map(|d| format!("2026-12-{d}"));
    Block::Timeline(Box::new(
        Timeline::new("2026-12-01", "2026-12-14", tracks)
            .id(id)
            .title("Crew docs")
            .aside(TimeAside { label: "Docs".into() })
            .off(off.to_vec()),
    ))
}

pub(super) fn sample() -> Vec<Block> {
    vec![
        timeline(),
        series_timeline(),
        crew_timeline("aside", "aside"),
        crate::kind::sample::fold_timeline(),
    ]
}

#[cfg(test)]
mod tests {
    use super::{day, iso, BarSeries, SeriesColour, SeriesHue};

    #[test]
    fn a_day_number_and_its_iso_day_turn_into_each_other() {
        for (s, n) in [
            ("1970-01-01", 0),
            ("2026-12-01", 20_788),
            ("2000-02-29", 11_016),
            ("1969-12-31", -1),
        ] {
            assert_eq!((day(s), iso(n)), (Some(n), s.to_string()));
        }
        for bad in ["2026-02-30", "2026-13-01", "26-12-01", "2026-12-1", "x"] {
            assert_eq!(day(bad), None, "{bad}");
        }
    }

    #[test]
    fn bar_series_parses_index_name_and_stack_and_wraps_indices() {
        let a: BarSeries = serde_json::from_str("0").unwrap();
        assert_eq!(a, BarSeries::One(SeriesColour::Index(0)));
        assert_eq!(a.indices(), vec![0]);

        let b: BarSeries = serde_json::from_str("\"teal\"").unwrap();
        assert_eq!(b, BarSeries::One(SeriesColour::Name(SeriesHue::Teal)));
        assert_eq!(b.indices(), vec![1]);

        let c: BarSeries = serde_json::from_str("14").unwrap();
        assert_eq!(c.indices(), vec![2]);

        let d: BarSeries = serde_json::from_str("[\"blue\", 5, \"unknown\", \"slate\"]").unwrap();
        assert_eq!(d.indices(), vec![0, 5, 11]);
        assert_eq!(
            serde_json::to_string(&d).unwrap(),
            "[\"blue\",5,\"unknown\",\"slate\"]"
        );
    }
}
