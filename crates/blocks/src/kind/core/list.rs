use serde::{Deserialize, Serialize};

use crate::gesture::{Dir, Nudge, Rules, Word};
use crate::kind::sample::{stack, text};
use crate::kind::{
    Act, Block, Density, EmptyState, Fit, Gesture, Label, LaneState, Link, More, Round, RoundLane, Row, RowRail,
    Shown, Tap, Tone, Toned,
};

listed! { 3: List(List) = "list" }

words!(ListStyle { Feed, Pairs, Sources });

kind! {
    /// A list of rows; `across` lays them side by side as a scrolling top row of avatar tiles, each its figure over its title; `style: "feed"` draws its rows in time order down one vertical rail as activity entries, `density: "compact"` tightening them for busy streams, and `more` ends the rail with a control that loads earlier entries; `style: "pairs"` draws its rows as one entity's label/value details (each row's title the label; its value, badge, button and tap the value) in `columns` (1 to 3, default 2) hairlined columns on a wide screen and compact label/value rows on a phone; `style: "sources"` draws its rows as a hairlined numbered list of cited sources (the row's place from 1 in a round pill, its `title`, its `subtitle` as the domain, path or line range, its `body` as a two-line snippet and its `tap` as the link) whose entry `n` a text's citation `cite: n` points at; `virtualize` draws only the rows in view (on by itself past 200 rows, never for `across`).
    pub struct List {
        id: Option<String>,
        rows: Vec<Block>,
        reorder: Option<Gesture>,
        empty: Option<EmptyState>,
        across: Option<bool>,
        style: Option<ListStyle>,
        density: Option<Density>,
        columns: Option<u8>,
        #[serde(rename = "more")]
        next: Option<More>,
        virtualize: Option<bool>,
    }
}

mod feed;
mod pairs;

impl Fit for List {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|l| {
        if l.style == Some(ListStyle::Sources) {
            return l.rows.iter().find_map(|b| match b {
                Block::Row(r) if r.title.trim().is_empty() => Some("a source with no title".into()),
                Block::Row(_) => None,
                _ => Some("a block other than a `row` in a sources list".into()),
            });
        }
        if l.style == Some(ListStyle::Pairs) || l.columns.is_some() {
            return pairs::unfit(l);
        }
        if l.style != Some(ListStyle::Feed) {
            return None;
        }
        l.rows.iter().find_map(|b| match b {
            Block::Row(r) if r.id.as_deref().is_none_or(str::is_empty) => {
                Some(format!("a feed entry with no id: {}", r.title))
            }
            Block::Row(r) if r.title.is_empty() => Some(format!("feed entry {}: no title", r.id.as_deref().unwrap_or_default())),
            Block::Row(_) => None,
            _ => Some("a block other than a `row` in a feed".into()),
        })
    });
}

const STEPS: [(&str, Dir, bool); 4] = [
    ("Move up", Dir::Up, false),
    ("Move down", Dir::Down, false),
    ("Move to top", Dir::Up, true),
    ("Move to bottom", Dir::Down, true),
];

fn moved(order: &[String], id: &str, to: usize) -> Option<Vec<String>> {
    let mut ids = order.to_vec();
    let from = ids.iter().position(|i| i == id)?;
    let it = ids.remove(from);
    ids.insert(to.min(ids.len()), it);
    Some(ids)
}

impl List {
    fn order(&self) -> Vec<String> {
        self.rows.iter().filter_map(Block::id).map(String::from).collect()
    }

    fn row(&self, id: &str) -> Option<&super::Row> {
        self.rows.iter().find_map(|b| match b {
            Block::Row(r) if r.id.as_deref() == Some(id) => Some(&**r),
            _ => None,
        })
    }
}

impl Rules for List {
    type Grab = String;
    type Reach = i64;
    type Change = Vec<String>;

    fn word(&self, grab: &String) -> Option<Word> {
        let handled = self.row(grab).is_some_and(|r| r.handle == Some(true));
        (self.reorder.is_some() && handled).then_some(Word::Reorder)
    }

    fn start(&self, grab: &String) -> Option<Vec<String>> {
        self.word(grab).map(|_| self.order())
    }

    fn candidate(&self, grab: &String, reach: &i64) -> Option<Vec<String>> {
        let order = self.start(grab)?;
        let from = i64::try_from(order.iter().position(|i| i == grab)?).ok()?;
        moved(&order, grab, usize::try_from(from.saturating_add(*reach).max(0)).ok()?)
    }

    fn nudge(&self, grab: &String, from: &Vec<String>, by: Nudge) -> Option<Vec<String>> {
        self.word(grab)?;
        let at = from.iter().position(|i| i == grab)?;
        let last = from.len().checked_sub(1)?;
        let to = match (by.dir, by.big) {
            (Dir::Up, _) if at == 0 => return None,
            (Dir::Down, _) if at == last => return None,
            (Dir::Up, true) => 0,
            (Dir::Up, false) => at - 1,
            (Dir::Down, true) => last,
            (Dir::Down, false) => at + 1,
            (Dir::Left | Dir::Right, _) => return None,
        };
        moved(from, grab, to)
    }

    fn steps(&self, grab: &String) -> Vec<(String, Nudge)> {
        let Some(start) = self.start(grab) else { return vec![] };
        let all = STEPS
            .iter()
            .map(|(name, dir, big)| ((*name).to_string(), Nudge { dir: *dir, big: *big }));
        all.filter(|(_, n)| self.nudge(grab, &start, *n).is_some()).collect()
    }

    fn says(&self, grab: &String, change: &Vec<String>) -> String {
        let title = self.row(grab).map_or(grab.as_str(), |r| r.title.as_str());
        let at = change.iter().position(|i| i == grab).map_or(0, |i| i + 1);
        format!("{title}, {at} of {}", change.len())
    }
}

pub(super) fn sample() -> Vec<Block> {
    let past = Round {
        id: "r1".into(),
        name: "impl".into(),
        state: LaneState::Done,
        summary: Some("pushed".into()),
        tap: Some(Tap {
            url: Some("/runs/1".into()),
            ..Tap::default()
        }),
        ..Round::default()
    };
    let now = Round {
        id: "r2".into(),
        name: "review 1".into(),
        state: LaneState::Needs,
        summary: Some("one finding".into()),
        lane: Some(RoundLane {
            name: Some("rev-1".into()),
            lines: Some(vec!["reading the diff".into()]),
            ..RoundLane::default()
        }),
        blocks: Some(vec![text("finding", "Fix the test")]),
        links: Some(vec![Link {
            label: "verdict".into(),
            tap: Tap {
                url: Some("/verdict".into()),
                ..Tap::default()
            },
        }]),
        ..Round::default()
    };
    let row = super::row::build().id("row").rounds(vec![past, now]);
    vec![
        Block::List(Box::new(
            List::new(vec![Block::Row(Box::new(row))])
                .id("rows")
                .empty("No rows yet."),
        )),
        Block::List(Box::new(
            List::new(top_row().into_iter().map(|r| Block::Row(Box::new(r))).collect::<Vec<_>>())
                .id("across")
                .across(true),
        )),
        Block::List(Box::new(
            List::new(paired_rows().into_iter().map(|r| Block::Row(Box::new(r))).collect::<Vec<_>>())
                .id("paired"),
        )),
        Block::List(Box::new(feed::history())),
        Block::List(Box::new(feed::stream())),
        Block::List(Box::new(pairs::sample())),
    ]
}

fn paired_rows() -> [Row; 2] {
    let badge = |text: &str, tone: Tone| Label {
        text: Shown::Text(text.into()),
        tone: Some(tone),
        ..Label::default()
    };
    let tap = |action: &str| Tap {
        action: Some(action.into()),
        ..Tap::default()
    };
    let act = |label: &str, action: &str| Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    };
    let day = |id: &str, num: &str, dow: &str, cells: Vec<Row>| {
        Row::new(format!("{num} {dow}"))
            .id(id)
            .rail(RowRail {
                label: num.into(),
                sub: Some(dow.into()),
            })
            .cells(cells.into_iter().map(|r| Block::Row(Box::new(r))).collect::<Vec<_>>())
    };
    [
        day(
            "d-12",
            "12",
            "Thu",
            vec![
                Row::new("Request")
                    .id("d-12-req")
                    .subtitle(Toned::Text("Pour slab, 40 bags".into()))
                    .badge(badge("approved", Tone::Ok))
                    .tap(tap("open-req-12")),
                Row::new("Report")
                    .id("d-12-rep")
                    .subtitle(Toned::Text("Poured 38 bags, 2 left".into()))
                    .badge(badge("filed", Tone::Info))
                    .button(act("Review", "review-rep-12"))
                    .tap(tap("open-rep-12")),
            ],
        ),
        day(
            "d-13",
            "13",
            "Fri",
            vec![
                Row::new("Request")
                    .id("d-13-req")
                    .subtitle(Toned::Text("Rebar delivery, 2 tons".into()))
                    .badge(badge("pending", Tone::Warn))
                    .button(act("Approve", "approve-req-13"))
                    .tap(tap("open-req-13")),
                Row::new("Report")
                    .id("d-13-rep")
                    .subtitle(Toned::Text("Not filed yet".into()))
                    .button(act("File", "file-rep-13")),
            ],
        ),
    ]
}

fn top_row() -> [Row; 6] {
    let tile = |id: &str, title: &str, names: &[&str]| {
        let tap = Tap {
            action: Some(format!("open-{id}")),
            ..Tap::default()
        };
        Row::new(title).id(id).figure(stack(names)).tap(tap)
    };
    let mut nori = stack(&["Nori"]);
    if let Some(p) = nori.avatars.iter_mut().flatten().next() {
        p.arriving = Some(true);
    }
    let unread = Label {
        text: Shown::Text("2".into()),
        ..Label::default()
    };
    [
        tile("t-nori", "Nori", &[]).figure(nori),
        tile("t-ana", "Ana", &["Ana"]).badge(unread),
        tile("t-crit", "Design crit", &["Ana", "Ben", "Chai"]),
        tile("t-ben", "Ben", &["Ben"]),
        tile("t-launch", "Launch team", &["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"]),
        tile("t-lunch", "Lunch plans", &["Ana", "Ben"]),
    ]
}
