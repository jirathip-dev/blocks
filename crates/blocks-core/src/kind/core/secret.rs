use crate::kind::{Block, Fields, Settled, Tone};

listed! { 9: Secret(Secret) = "secret" }

kind! {
    /// A secret's input: its value is never sent back.
    pub struct Secret {
        id: Option<String>,
        name: String,
        action: String,
        label: Option<String>,
        placeholder: Option<String>,
        set: Option<bool>,
        values: Option<Fields>,
        settled: Option<Settled>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let settled = Settled { text: "Linear connected".into(), tone: Some(Tone::Ok), reopen: Some("manage".into()) };
    vec![
        Block::Secret(Box::new(
            Secret::new("token", "save-token").id("token").label("API token"),
        )),
        Block::Secret(Box::new(
            Secret::new("linear", "save-token")
                .id("linear")
                .label("Linear key")
                .set(true)
                .settled(settled),
        )),
    ]
}
