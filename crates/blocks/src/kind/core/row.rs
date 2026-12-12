use crate::kind::{Accessory, Act, Bar, Block, Figure, Fit, Label, Round, RowStyle, RowTick, Shown, Tap, Tone, Toned};

listed! { 4: Row(Row) = "row" }

kind! {
    /// One row of a list; `key` (an issue ID) leads its title in muted text, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`; `current` marks the row whose page is in view, drawn highlighted; `tick` draws a checkbox before its title.
    pub struct Row {
        id: Option<String>,
        key: Option<String>,
        tick: Option<RowTick>,
        #[serde(default)]
        title: String,
        subtitle: Option<Toned>,
        badge: Option<Label>,
        figure: Option<Figure>,
        value: Option<Shown>,
        accessory: Option<Accessory>,
        swipe: Option<Vec<Act>>,
        tap: Option<Tap>,
        menu: Option<Vec<Act>>,
        indent: Option<u8>,
        style: Option<RowStyle>,
        button: Option<Act>,
        handle: Option<bool>,
        lifted: Option<bool>,
        changed: Option<bool>,
        sticky: Option<bool>,
        rounds: Option<Vec<Round>>,
        bar: Option<Bar>,
        current: Option<bool>,
    }
}

impl Fit for Row {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|r| match &r.subtitle {
        Some(Toned::Label(l)) => l.unfit_hits(),
        _ => None,
    });
}

pub(super) fn build() -> Row {
    Row::new("Build")
        .id("build")
        .subtitle(Toned::Text("green".into()))
        .value(Shown::Text("2m".into()))
}

pub(super) fn sample() -> Vec<Block> {
    let passed = Label {
        text: Shown::Text("passed".into()),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let ready = Label {
        text: Shown::Text("ready".into()),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let act = |label: &str, action: &str| Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    };
    let tick = RowTick {
        checked: Some(true),
        action: Some("tick-doc".into()),
        ..RowTick::default()
    };
    let doc = Row::new("Technical")
        .id("tick")
        .tick(tick)
        .subtitle(Toned::Text("spec.pdf, site-plan.pdf".into()))
        .badge(ready)
        .button(act("Attach", "attach-doc"))
        .menu(vec![act("Rename", "rename-doc"), act("Remove", "remove-doc")]);
    let snippet = Label {
        text: Shown::Text(
            "🚗 Cafe\u{301} note: got the driveway quote from Somchai today, it covers the drive, the gate and the drainage along the side path".into(),
        ),
        hits: Some(vec![[42, 49], [22, 30], [22, 27], [31, 36]]),
        ..Label::default()
    };
    let hit = Row::new("Somchai").id("hit").subtitle(Toned::Label(snippet)).value(Shown::Text("2m".into()));
    vec![
        Block::Row(Box::new(build().key("#686").badge(passed))),
        Block::Row(Box::new(doc)),
        Block::Row(Box::new(hit)),
    ]
}
