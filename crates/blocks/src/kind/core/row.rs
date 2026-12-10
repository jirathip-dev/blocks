use crate::kind::{Accessory, Act, Bar, Block, Figure, Label, Round, RowStyle, Shown, Tap, Tone, Toned};

listed! { 4: Row(Row) = "row" }

kind! {
    /// One row of a list; `key` (an issue ID) leads its title in muted text, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`; `current` marks the row whose page is in view, drawn highlighted.
    pub struct Row {
        id: Option<String>,
        key: Option<String>,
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
    vec![Block::Row(Box::new(build().key("#686").badge(passed)))]
}
