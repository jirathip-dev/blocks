use crate::kind::{Block, Settled, Tone};

listed! { 10: Run(Run) = "run" }

kind! {
    /// A command the owner approves to run.
    pub struct Run {
        id: Option<String>,
        action: String,
        command: String,
        sha: String,
        dir: Option<String>,
        touches: Option<String>,
        until: Option<String>,
        settled: Option<Settled>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let settled = Settled { text: "ran, exit 0".into(), tone: Some(Tone::Ok), reopen: Some("show output".into()) };
    vec![
        Block::Run(Box::new(
            Run::new("approve", "cargo test", "4f2a9c1").id("run").dir("crates"),
        )),
        Block::Run(Box::new(
            Run::new("approve", "cargo test", "4f2a9c1")
                .id("ran")
                .dir("crates")
                .settled(settled),
        )),
    ]
}
