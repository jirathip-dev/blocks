use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::kind::{Act, Block, ComposerChip, Fields, Queued, SeriesColour, SeriesHue, Working};

listed! { 21: Composer(Composer) = "composer" }

words!(ComposerLook { Box, Pill });

kind! {
    /// A message box: its send action, its chips and the messages queued; each send, queue or steer carries `values.nonce`, a fresh random id a retry repeats. `look: "pill"` draws a glass pill of +, the field, `acts.mic` and `acts.call`, call turning into send once text is typed, and + opening `add`'s menu. `caret` tints the field's text caret a categorical series colour, as a thread's avatar is; left out, the caret keeps the theme's.
    pub struct Composer {
        id: Option<String>,
        action: String,
        label: Option<String>,
        placeholder: Option<String>,
        acts: Option<BTreeMap<String, String>>,
        chips: Option<Vec<ComposerChip>>,
        queued: Option<Vec<Queued>>,
        values: Option<Fields>,
        working: Option<Working>,
        look: Option<ComposerLook>,
        #[serde(rename = "add")]
        adds: Option<Act>,
        caret: Option<SeriesColour>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let acts = BTreeMap::from([("mic".into(), "dictate".into()), ("call".into(), "call".into())]);
    let item = |label: &str, action: &str| Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    };
    let add = Act {
        label: "More".into(),
        menu: Some(vec![item("Photo", "photo"), item("File", "file"), item("Poll", "poll")]),
        ..Act::default()
    };
    let pill = |id: &str| {
        Composer::new("say")
            .id(id)
            .placeholder("Message")
            .look(ComposerLook::Pill)
            .acts(acts.clone())
            .adds(add.clone())
    };
    let typed = Fields::from_iter([("text".into(), "Ship the fix tonight?".into())]);
    let mut busy = acts.clone();
    busy.extend([("queue".into(), "enqueue".into()), ("stop".into(), "stop".into())]);
    vec![
        Block::Composer(Box::new(
            Composer::new("say").id("say").placeholder("message the team"),
        )),
        Block::Composer(Box::new(pill("pill"))),
        Block::Composer(Box::new(pill("pill-typing").values(typed))),
        Block::Composer(Box::new(pill("pill-caret").caret(SeriesColour::Name(SeriesHue::Teal)))),
        Block::Composer(Box::new(
            pill("pill-working")
                .acts(busy)
                .chips(vec![ComposerChip {
                    name: "model".into(),
                    cur: Some("opus".into()),
                    all: vec!["opus".into(), "sonnet".into()],
                    icon: None,
                }])
                .queued(vec![Queued {
                    q: 1,
                    text: "then run the stage tests".into(),
                }])
                .working(Working {
                    since: "2026-01-01T00:00:00Z".into(),
                }),
        )),
    ]
}
