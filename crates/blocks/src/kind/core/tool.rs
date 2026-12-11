use serde::{Deserialize, Serialize};

use crate::kind::{Block, Diff, Settled, Tone};

listed! { 36: Tool(Tool) = "tool" }

words!(ToolState { Running, Done, Failed });

kind! {
    /// One tool call: its name, a one-line summary, its state, and a body and blocks shown when it is opened.
    pub struct Tool {
        id: Option<String>,
        name: String,
        state: ToolState,
        summary: Option<String>,
        body: Option<String>,
        blocks: Option<Vec<Block>>,
        settled: Option<Settled>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let diff = Diff::between("src/run.rs", "fn main() {}\n", "fn main() { warm(); }\n").id("tool-edit-diff");
    vec![
        Block::Tool(Box::new(
            Tool::new("Test", ToolState::Running)
                .id("tool")
                .summary("cargo test -p blocks"),
        )),
        Block::Tool(Box::new(
            Tool::new("Edit", ToolState::Done)
                .id("tool-edit")
                .summary("src/run.rs")
                .body("The file has been updated.")
                .blocks(vec![Block::Diff(Box::new(diff.clone()))]),
        )),
        Block::Tool(Box::new(
            Tool::new("Edit", ToolState::Done)
                .id("edited")
                .summary("src/run.rs")
                .body("The file has been updated.")
                .blocks(vec![Block::Diff(Box::new(diff.id("edited-diff")))])
                .settled(Settled { text: "edited src/run.rs".into(), tone: Some(Tone::Ok), reopen: Some("show diff".into()) }),
        )),
    ]
}
