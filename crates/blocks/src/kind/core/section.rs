use serde::{Deserialize, Serialize};

use crate::gesture::{Dir, Nudge, Rules, Word};
use crate::kind::sample::text;
use crate::kind::{Block, Fit, Gesture, SectionColumn, SectionFold};

listed! { 2: Section(Section) = "section" }

words!(SectionEdge { End, Start });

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

kind! {
    /// A titled group of blocks; with `fold`, its header folds it and the app keeps whether it is open; with `columns`, its blocks sit side by side; with `side` (`true` or "end", or "start") a screen's own section sits in a column beside the main one (web, React and HTML), which folds to a rail with its header drawn upright when every section there is shut, and with `drawer` leaves the page at phone widths for a drawer its labelled button opens.
    pub struct Section {
        id: Option<String>,
        header: Option<String>,
        footer: Option<String>,
        blocks: Vec<Block>,
        side: Option<SectionSide>,
        drawer: Option<String>,
        fold: Option<SectionFold>,
        columns: Option<bool>,
        column: Option<SectionColumn>,
        stretch: Option<Gesture>,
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
            Section::new(panes()).id("columns").header("Panes").columns(true),
        )),
    ]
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
        let sided = matches!(self.side, Some(SectionSide::Flag(true) | SectionSide::Edge(SectionEdge::Start | SectionEdge::End)));
        if self.drawer.is_some() && !sided {
            return Some("drawer is set on a section that is not a side section".into());
        }
        if self.fold.is_some() && bare {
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
