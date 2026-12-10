use serde::{Deserialize, Serialize};

use crate::kind::{Activity, Block, Part, Span, Tap, Text, Tool, ToolState};

listed! { 35: Message(Message) = "message" }

words!(Role { Agent, Owner, System });

wire! {
    /// A message's attachment: its name and what opens it; with `src` it is an image, drawn small.
    pub struct Attachment {
        name: String,
        tap: Tap,
        src: Option<String>,
    }
}

kind! {
    /// One message of a conversation: who said it, what was said as blocks, its attachments and what its speaker is doing now.
    pub struct Message {
        id: Option<String>,
        role: Role,
        name: String,
        avatar: Option<String>,
        time: Option<String>,
        blocks: Option<Vec<Block>>,
        files: Option<Vec<Attachment>>,
        activity: Option<Activity>,
    }
}

fn said(id: &str, text: &str) -> Block {
    let spans = vec![Span {
        text: text.into(),
        ..Span::default()
    }];
    Block::Text(Box::new(Text::new().parts(vec![Part::Para { spans }]).id(id)))
}

pub(super) fn sample() -> Vec<Block> {
    let file = |name: &str, image: bool| Attachment {
        name: name.into(),
        tap: Tap {
            url: Some(format!("media/{name}")),
            ..Tap::default()
        },
        src: image.then(|| format!("media/{name}")),
    };
    let read = Tool::new("Read", ToolState::Done)
        .id("chat-read")
        .summary("patch.rs, 238 lines")
        .body("use std::fmt;");
    let doing = Activity {
        phrase: "Reading both files".into(),
        since: "2026-01-01T09:00:00Z".into(),
    };
    vec![
        Block::Message(Box::new(
        Message::new(Role::Agent, "Scout")
            .id("chat")
            .avatar("media/sample.svg")
            .time("14:32")
            .blocks(vec![
                said("chat-a", "Reading both files."),
                Block::Tool(Box::new(read)),
                Block::Text(Box::new(Text::new().parts(vec![]).id("chat-b").streaming(true))),
            ])
            .files(vec![
                file("page.svg", false),
                file("sample.svg", true),
            ]),
        )),
        Block::Message(Box::new(
            Message::new(Role::Agent, "Scout")
                .id("activity")
                .avatar("media/sample.svg")
                .activity(doing),
        )),
    ]
}
