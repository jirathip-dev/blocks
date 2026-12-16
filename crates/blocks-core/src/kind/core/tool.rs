use serde::{Deserialize, Serialize};

use crate::kind::{Block, Diff, Settled, Tap, Tone};

listed! { 36: Tool(Tool) = "tool" }

words!(ToolState { Running, Done, Failed });
words!(ToolKind { Tool, Thought, Source, Plan });
words!(TraceItemState { Todo, Running, Done, Failed });

wire! {
    /// One checklist entry of a plan trace step.
    pub struct TraceItem {
        label: String,
        state: TraceItemState,
    }
}

kind! {
    /// One tool call or trace step (`thought`, `tool`, `source`, `plan`): its name, a one-line summary, its state, optional timing/tap/plan items/highlighted lines, and a body and blocks shown when it is opened.
    pub struct Tool {
        id: Option<String>,
        name: String,
        state: ToolState,
        kind: Option<ToolKind>,
        summary: Option<String>,
        body: Option<String>,
        blocks: Option<Vec<Block>>,
        settled: Option<Settled>,
        since: Option<String>,
        duration_ms: Option<u64>,
        tap: Option<Tap>,
        items: Option<Vec<TraceItem>>,
        highlight: Option<Vec<u32>>,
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
