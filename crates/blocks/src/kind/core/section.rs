use crate::kind::sample::text;
use crate::kind::{Block, SectionFold};

listed! { 2: Section(Section) = "section" }

kind! {
    /// A titled group of blocks; with `fold`, its header folds it and the app keeps whether it is open.
    pub struct Section {
        id: Option<String>,
        header: Option<String>,
        footer: Option<String>,
        blocks: Vec<Block>,
        side: Option<bool>,
        fold: Option<SectionFold>,
    }
}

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
    ]
}
