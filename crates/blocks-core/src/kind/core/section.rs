use serde::{Deserialize, Serialize};

use crate::gesture::{Dir, Nudge, Rules, Word};
use crate::kind::sample::text;
use crate::kind::{
    Act, BackdropLayer, BackdropFrames, BackdropItem, BackdropLand, BackdropLook, BackdropSpot, Block, Card, Facing, Hero,
    HeroLayout, Toward, CardMove, Fit, Gesture, List, SectionColumn, SectionFold, Tap, Tool, ToolKind, ToolState,
    TraceItem, TraceItemState,
};

listed! { 2: Section(Section) = "section" }

words!(SectionEdge { End, Start });
words!(SectionLook { Default, Trace });
words!(SectionFrame { Inset, Window, Phone });
words!(SectionAnchor { Start, End });
words!(SectionPhone { Stack, Tabs });

mod device;

/// Which side a side section sits on: `true` or "end" the end (right) side, "start" the start (left) side.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum SectionSide {
    Flag(bool),
    Edge(SectionEdge),
}

impl From<bool> for SectionSide {
    fn from(b: bool) -> Self {
        Self::Flag(b)
    }
}

impl From<SectionEdge> for SectionSide {
    fn from(e: SectionEdge) -> Self {
        Self::Edge(e)
    }
}

/// A `columns` section's layout: `true` (or "stack") stacks its blocks under 720 px, "tabs" shows one there under a chip row of their headers.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum SectionColumns {
    Flag(bool),
    Phone(SectionPhone),
}

impl SectionColumns {
    /// Whether a section's `columns` value lays its blocks out as columns.
    #[must_use]
    pub fn on(v: Option<&serde_json::Value>) -> bool {
        v.and_then(|v| Self::deserialize(v).ok()).is_some_and(|c| c != Self::Flag(false))
    }
}

impl From<bool> for SectionColumns {
    fn from(b: bool) -> Self {
        Self::Flag(b)
    }
}

impl From<SectionPhone> for SectionColumns {
    fn from(p: SectionPhone) -> Self {
        Self::Phone(p)
    }
}

wire! {
    /// A start column's footer pinned to its bottom: the `profile` button at the start and one round `quick` action at the end.
    pub struct SectionFoot {
        profile: Act,
        quick: Act,
    }
}

kind! {
    /// A titled group of blocks; `frame` (`"inset"`) wraps its blocks in a subtle nested surface container, `"window"` draws them as a product's screen in a laptop window (a title bar with red, amber and green dots and the `header` centred, one line) and `"phone"` in a 340 × 680 px phone (bezel, notch, the `header` under it) whose screen scrolls inside, each a region named by its `header` (keep it under 60 characters) that holds its blocks as a screen of their own; in a `columns` section the window fills its lane while the phone keeps its width, a `first` one comes first when the columns stack, and `anchor: "end"` opens its scroll at the last block, as a chat does; with `fold`, its header folds it and the app keeps whether it is open; with `look: "trace"`, it draws a compact collapsible vertical trace rail whose summary is derived from its steps when `header` is omitted; with `columns`, its blocks sit side by side, and stack under 720 px unless it is `"tabs"`, which there shows one of its sections (each with an id and a header) under a chip row of their headers: `pane` names the shown one (else the first), and a tap sends `fold` with `tab` the picked id for the app to send back as `pane`; with `side` (`true` or "end", or "start") a screen's own section sits in a column beside the main one (web, React and HTML), which folds to a rail with its header drawn upright when every section there is shut, and with `drawer` leaves the page at phone widths for a drawer its labelled button opens, else it is a tab there named by `tab` (else its header); a side section's `bar` is a top row of round glass icon actions with no title and its `foot` a footer pinned to the column's bottom, and its current row is a soft pill; with `move` it is a board: its sections are lanes side by side, each with its header, its count and its cards (its lists' card rows), and a card drags to another lane or steps there by keys or named actions, sending a `CardMove`; with `backdrop` (not on a side section or a board), images fill its box behind its blocks, face the pointer, drift on scroll and may land on another block.
    pub struct Section {
        id: Option<String>,
        header: Option<String>,
        footer: Option<String>,
        blocks: Vec<Block>,
        frame: Option<SectionFrame>,
        first: Option<bool>,
        anchor: Option<SectionAnchor>,
        side: Option<SectionSide>,
        drawer: Option<String>,
        tab: Option<String>,
        bar: Option<Vec<Act>>,
        foot: Option<SectionFoot>,
        fold: Option<SectionFold>,
        look: Option<SectionLook>,
        columns: Option<SectionColumns>,
        pane: Option<String>,
        column: Option<SectionColumn>,
        stretch: Option<Gesture>,
        #[serde(rename = "move")]
        moves: Option<Gesture>,
        backdrop: Option<BackdropLayer>,
    }
}

const STEP: i64 = 16;
const BIG: i64 = 64;
const STEPS: [(&str, Dir); 2] = [("Wider", Dir::Right), ("Narrower", Dir::Left)];

pub(super) fn sample() -> Vec<Block> {
    let folds = |id: &str, header: &str, open: bool| {
        Block::Section(Box::new(
            Section::new(vec![text(&format!("{id}-note"), "Quiet")])
                .id(id)
                .header(header)
                .fold(SectionFold { open }),
        ))
    };
    vec![
        Block::Section(Box::new(
            Section::new(vec![text("today-note", "Quiet")])
                .id("today")
                .header("Today"),
        )),
        folds("fold-open", "Working", true),
        folds("fold-shut", "Needs approval", false),
        Block::Section(Box::new(
            Section::new(vec![Block::Section(Box::new(
                Section::new(vec![text("nested-generator-note", "Diesel, 5 kVA")])
                    .id("nested-generator")
                    .header("1. Generator · L100307"),
            ))])
            .id("nested")
            .header("Equipment · 2"),
        )),
        Block::Section(Box::new(
            Section::new(panes()).id("columns").header("Panes").columns(true),
        )),
        tabs(),
        board(),
        trace(),
        trace_live(),
        backdrop(),
    ]
    .into_iter()
    .chain(device::sample())
    .collect()
}

type Bird = (u8, u8, u8, Option<(u8, u8)>, Option<(&'static str, u8)>);

const FLOCK: [Bird; 22] = [
    (8, 18, 30, Some((10, 12)), None),
    (17, 57, 95, Some((13, 87)), Some(("mac", 16))),
    (24, 30, 55, Some((30, 18)), None),
    (12, 80, 70, None, None),
    (5, 45, 20, None, None),
    (27, 84, 40, Some((24, 76)), None),
    (36, 14, 15, None, None),
    (47, 9, 35, Some((52, 10)), None),
    (58, 15, 10, None, None),
    (66, 8, 45, Some((76, 14)), None),
    (78, 22, 80, Some((86, 22)), Some(("phone", 50))),
    (90, 12, 25, None, None),
    (95, 40, 50, Some((92, 74)), None),
    (84, 48, 90, Some((70, 84)), Some(("mac", 78))),
    (75, 74, 35, None, None),
    (88, 85, 60, Some((84, 92)), None),
    (62, 88, 20, None, None),
    (46, 82, 50, Some((50, 80)), None),
    (35, 93, 15, None, None),
    (3, 94, 25, None, None),
    (97, 70, 15, None, None),
    (20, 6, 20, None, None),
];

pub(crate) fn flock(n: usize) -> BackdropLayer {
    let frames = BackdropFrames::new("/media/bird.svg")
        .faces(Facing::Right)
        .looks(vec![BackdropLook::new(Toward::Up, "/media/bird-up.svg")])
        .blink("/media/bird-blink.svg");
    let items = FLOCK.iter().take(n).map(|&(x, y, depth, compact, land)| {
        let item = BackdropItem::new(frames.clone(), BackdropSpot::new(x, y), depth);
        let item = match compact {
            Some((cx, cy)) => item.compact(BackdropSpot::new(cx, cy)),
            None => item,
        };
        match land {
            Some((on, at)) => item.land(BackdropLand::new(on, at)),
            None => item,
        }
    });
    BackdropLayer::new("A flock of birds", items.collect())
}

fn backdrop() -> Block {
    let device = |id: &str, title: &str| Block::Card(Box::new(Card::new().id(id).title(title)));
    let copy = Hero::new("cooee")
        .id("backdrop-copy")
        .layout(HeroLayout::Center)
        .subtitle("Talk to your crew, right where the work happens.");
    let hero = Section::new(vec![Block::Hero(Box::new(copy))])
        .id("backdrop-hero")
        .backdrop(flock(FLOCK.len()));
    let stage = Section::new(vec![device("mac", "Mac"), device("phone", "Phone")])
        .id("backdrop-stage")
        .columns(true);
    Block::Section(Box::new(
        Section::new(vec![Block::Section(Box::new(hero)), Block::Section(Box::new(stage))]).id("backdrop"),
    ))
}

fn trace() -> Block {
    let thought = Tool::new("Thought", ToolState::Done)
        .id("trace-thought")
        .kind(ToolKind::Thought)
        .duration_ms(4200_u64)
        .body("Checked the retry budget and verified the handler timeout before editing.");
    let edit = Tool::new("Edit", ToolState::Done)
        .id("trace-edit")
        .summary("src/retry.rs")
        .duration_ms(810_u64)
        .body("fn backoff(attempt: u32) -> Duration {\n    Duration::from_millis(250_u64.saturating_mul(1_u64 << attempt.min(6)))\n}\n")
        .highlight(vec![2]);
    let src = Tool::new("Retry policy RFC", ToolState::Done)
        .id("trace-src")
        .kind(ToolKind::Source)
        .summary("docs/retry.md")
        .tap(Tap {
            url: Some("https://blocks.dev/docs/retry".into()),
            ..Tap::default()
        });
    let plan = Tool::new("Plan", ToolState::Done)
        .id("trace-plan")
        .kind(ToolKind::Plan)
        .items(vec![
            TraceItem {
                label: "Update retry backoff".into(),
                state: TraceItemState::Done,
            },
            TraceItem {
                label: "Run unit tests".into(),
                state: TraceItemState::Done,
            },
        ]);
    Block::Section(Box::new(
        Section::new(vec![
            Block::Tool(Box::new(thought)),
            Block::Tool(Box::new(edit)),
            Block::Tool(Box::new(src)),
            Block::Tool(Box::new(plan)),
        ])
        .id("trace")
        .look(SectionLook::Trace)
        .fold(SectionFold { open: true }),
    ))
}

fn trace_live() -> Block {
    let thought = Tool::new("Thinking", ToolState::Running)
        .id("trace-live-thought")
        .kind(ToolKind::Thought)
        .since("2026-01-01T09:00:00Z");
    let read = Tool::new("Read", ToolState::Done)
        .id("trace-live-read")
        .summary("src/retry.rs");
    Block::Section(Box::new(
        Section::new(vec![Block::Tool(Box::new(thought)), Block::Tool(Box::new(read))])
            .id("trace-live")
            .look(SectionLook::Trace)
            .fold(SectionFold { open: false }),
    ))
}

fn board() -> Block {
    let card = |id: &str, title: &str, sub: &str| Block::Card(Box::new(Card::new().id(id).title(title).subtitle(sub)));
    let lane = |id: &str, header: &str, cards: Vec<Block>| {
        let list = List::new(cards).id(format!("{id}-cards")).empty("No cards");
        Block::Section(Box::new(Section::new(vec![Block::List(Box::new(list))]).id(id).header(header)))
    };
    Block::Section(Box::new(
        Section::new(vec![
            lane(
                "todo",
                "To do",
                vec![card("c1", "Quote for Siam Steel", "RFQ-2611-14"), card("c2", "Call back Ann", "today")],
            ),
            lane("doing", "Doing", vec![card("c3", "Site survey", "Bang Na")]),
            lane("done", "Done", vec![]),
        ])
        .id("board")
        .header("Deals")
        .moves(Gesture {
            action: "move-card".into(),
            name: "to".into(),
            enabled: None,
        }),
    ))
}

fn tabs() -> Block {
    let pane = |id: &str, header: &str| {
        Block::Section(Box::new(
            Section::new(vec![text(&format!("{id}-note"), header)]).id(id).header(header),
        ))
    };
    Block::Section(Box::new(
        Section::new(vec![pane("tabs-seats", "Seats"), pane("tabs-needs", "Requirements")])
            .id("tabs")
            .header("Crew")
            .columns(SectionPhone::Tabs),
    ))
}

fn panes() -> Vec<Block> {
    let pane = |id: &str, header: &str, column: SectionColumn| {
        Section::new(vec![text(&format!("{id}-note"), "Quiet")])
            .id(id)
            .header(header)
            .column(column)
    };
    let fixed = |width| SectionColumn {
        width: Some(width),
        ..SectionColumn::default()
    };
    let editor = SectionColumn {
        min: Some(280),
        max: Some(900),
        ..fixed(500)
    };
    let doc = SectionColumn {
        min: Some(320),
        ..SectionColumn::default()
    };
    [
        pane("pane-form", "Form", fixed(300)).fold(SectionFold { open: false }),
        pane("pane-doc", "Document", doc),
        pane("pane-editor", "Editor", editor).fold(SectionFold { open: true }),
    ]
    .into_iter()
    .map(|s| Block::Section(Box::new(s)))
    .collect()
}

impl Section {
    fn unfit(&self) -> Option<String> {
        let bare = self.header.as_deref().is_none_or(str::is_empty);
        let trace = self.look == Some(SectionLook::Trace);
        let sided = matches!(self.side, Some(SectionSide::Flag(true) | SectionSide::Edge(SectionEdge::Start | SectionEdge::End)));
        let device = matches!(self.frame, Some(SectionFrame::Window | SectionFrame::Phone));
        if device && self.header.as_deref().is_none_or(|h| h.trim().is_empty()) {
            return Some("a window or phone section with a blank header".into());
        }
        if let Some(b) = &self.backdrop {
            if sided || self.moves.is_some() {
                return Some("a backdrop on a side section or a board".into());
            }
            if let Some(why) = b.unfit() {
                return Some(why);
            }
        }
        if self.pane.is_some() && self.columns != Some(SectionColumns::Phone(SectionPhone::Tabs)) {
            return Some("pane is set on a section whose columns are not \"tabs\"".into());
        }
        if self.drawer.is_some() && !sided {
            return Some("drawer is set on a section that is not a side section".into());
        }
        if self.fold.is_some() && bare && !trace {
            return Some("fold is set on a section with no header to tap".into());
        }
        let width = self.column.as_ref().and_then(|c| c.width);
        if self.stretch.is_some() && width.is_none() {
            return Some("stretch is set on a section with no column width to start from".into());
        }
        let c = self.column.as_ref()?;
        let (min, max) = c.min.zip(c.max)?;
        (min > max).then(|| format!("a column from {min} px up to {max} px"))
    }

    fn fit(&self, w: i64) -> u32 {
        let c = self.column.as_ref();
        let lo = c.and_then(|c| c.min).unwrap_or(0);
        let hi = c.and_then(|c| c.max).unwrap_or(u32::MAX).max(lo);
        u32::try_from(w.clamp(i64::from(lo), i64::from(hi))).unwrap_or(lo)
    }
}

impl Fit for Section {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

const STAGES: [(&str, Dir, bool); 4] = [
    ("Move to previous stage", Dir::Left, false),
    ("Move to next stage", Dir::Right, false),
    ("Move to first stage", Dir::Left, true),
    ("Move to last stage", Dir::Right, true),
];

impl Section {
    /// A board's lanes: its sections that have an id.
    pub fn lanes(&self) -> Vec<&Section> {
        self.blocks
            .iter()
            .filter_map(|b| match b {
                Block::Section(s) if s.id.is_some() => Some(&**s),
                _ => None,
            })
            .collect()
    }

    /// A lane's cards: its own card blocks and its lists' card rows, in order.
    pub fn cards(&self) -> Vec<&Card> {
        let rows = self.blocks.iter().flat_map(|b| match b {
            Block::List(l) => l.rows.iter().collect(),
            b => vec![b],
        });
        rows.filter_map(|b| match b {
            Block::Card(c) if c.id.is_some() => Some(&**c),
            _ => None,
        })
        .collect()
    }
}

/// A board's move rules over a section with `move`: a grab is a card id, a reach a number of lanes.
pub struct Board<'a>(pub &'a Section);

impl Board<'_> {
    fn lane(&self, card: &str) -> Option<usize> {
        let lanes = self.0.lanes();
        lanes.iter().position(|l| l.cards().iter().any(|c| c.id.as_deref() == Some(card)))
    }

    fn to(&self, card: &str, at: usize) -> Option<CardMove> {
        let lanes = self.0.lanes();
        let lane = lanes.get(at)?.id.clone()?;
        Some(CardMove { card: card.into(), lane })
    }

    fn at(&self, change: &CardMove) -> Option<usize> {
        self.0.lanes().iter().position(|l| l.id.as_ref() == Some(&change.lane))
    }
}

impl Rules for Board<'_> {
    type Grab = String;
    type Reach = i64;
    type Change = CardMove;

    fn word(&self, grab: &String) -> Option<Word> {
        (self.0.moves.is_some() && self.lane(grab).is_some()).then_some(Word::Move)
    }

    fn start(&self, grab: &String) -> Option<CardMove> {
        self.word(grab)?;
        self.to(grab, self.lane(grab)?)
    }

    fn candidate(&self, grab: &String, reach: &i64) -> Option<CardMove> {
        let from = i64::try_from(self.lane(grab)?).ok()?;
        let last = i64::try_from(self.0.lanes().len().checked_sub(1)?).ok()?;
        self.word(grab)?;
        self.to(grab, usize::try_from(from.saturating_add(*reach).clamp(0, last)).ok()?)
    }

    fn nudge(&self, grab: &String, from: &CardMove, by: Nudge) -> Option<CardMove> {
        self.word(grab)?;
        let at = self.at(from)?;
        let last = self.0.lanes().len().checked_sub(1)?;
        let to = match (by.dir, by.big) {
            (Dir::Left, _) if at == 0 => return None,
            (Dir::Right, _) if at == last => return None,
            (Dir::Left, true) => 0,
            (Dir::Left, false) => at - 1,
            (Dir::Right, true) => last,
            (Dir::Right, false) => at + 1,
            (Dir::Up | Dir::Down, _) => return None,
        };
        self.to(grab, to)
    }

    fn steps(&self, grab: &String) -> Vec<(String, Nudge)> {
        let Some(start) = self.start(grab) else { return vec![] };
        let all = STAGES
            .iter()
            .map(|(name, dir, big)| ((*name).to_string(), Nudge { dir: *dir, big: *big }));
        all.filter(|(_, n)| self.nudge(grab, &start, *n).is_some()).collect()
    }

    fn says(&self, grab: &String, change: &CardMove) -> String {
        let lanes = self.0.lanes();
        let at = self.at(change).unwrap_or_default();
        let lane = lanes.get(at).map_or(change.lane.as_str(), |l| l.header.as_deref().unwrap_or(&change.lane));
        let card = lanes.iter().flat_map(|l| l.cards()).find(|c| c.id.as_ref() == Some(grab));
        let title = card.and_then(|c| c.title.as_deref()).unwrap_or(grab);
        format!("{title}, {lane}, {} of {}", at + 1, lanes.len())
    }
}

impl Rules for Section {
    type Grab = String;
    type Reach = i64;
    type Change = u32;

    fn word(&self, grab: &String) -> Option<Word> {
        let sized = self.column.as_ref().is_some_and(|c| c.width.is_some());
        (self.stretch.is_some() && sized && self.id.as_ref() == Some(grab)).then_some(Word::Stretch)
    }

    fn start(&self, grab: &String) -> Option<u32> {
        self.word(grab)?;
        self.column.as_ref()?.width
    }

    fn candidate(&self, grab: &String, reach: &i64) -> Option<u32> {
        let from = self.start(grab)?;
        Some(self.fit(i64::from(from).saturating_add(*reach)))
    }

    fn nudge(&self, grab: &String, from: &u32, by: Nudge) -> Option<u32> {
        self.word(grab)?;
        let step = if by.big { BIG } else { STEP };
        let d = match by.dir {
            Dir::Right => step,
            Dir::Left => -step,
            Dir::Up | Dir::Down => return None,
        };
        let to = self.fit(i64::from(*from) + d);
        (to != *from).then_some(to)
    }

    fn steps(&self, grab: &String) -> Vec<(String, Nudge)> {
        let Some(start) = self.start(grab) else { return vec![] };
        let all = STEPS
            .iter()
            .map(|(name, dir)| ((*name).to_string(), Nudge { dir: *dir, big: false }));
        all.filter(|(_, n)| self.nudge(grab, &start, *n).is_some()).collect()
    }

    fn says(&self, grab: &String, change: &u32) -> String {
        format!("{}, {change} px", self.header.as_deref().unwrap_or(grab))
    }
}
