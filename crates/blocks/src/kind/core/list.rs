use crate::gesture::{Dir, Nudge, Rules, Word};
use crate::kind::sample::{stack, text};
use crate::kind::{Block, Gesture, Label, LaneState, Link, More, Round, RoundLane, Row, Shown, Tap};

listed! { 3: List(List) = "list" }

kind! {
    /// A list of rows; `across` lays them side by side as a scrolling top row of avatar tiles, each its figure over its title.
    pub struct List {
        id: Option<String>,
        rows: Vec<Block>,
        reorder: Option<Gesture>,
        empty: Option<String>,
        across: Option<bool>,
        #[serde(rename = "more")]
        next: Option<More>,
    }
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
