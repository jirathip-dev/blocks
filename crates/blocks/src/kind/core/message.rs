use serde::{Deserialize, Serialize};

use crate::kind::{
    Act, Activity, Block, Fit, List, ListStyle, Part, Reaction, Row, Section, SectionFold, SeriesColour, Span, Tap, Text,
    Tone, Toned, Tool, ToolState,
};

listed! { 35: Message(Message) = "message" }

words!(Role { Agent, Owner, System });

words!(MessageLook { Default, Group });

wire! {
    /// A message's attachment: its name and what opens it; with `src` it is an image, drawn small.
    pub struct Attachment {
        name: String,
        tap: Tap,
        src: Option<String>,
    }
}

kind! {
    /// One message of a conversation: who said it, what was said as blocks, its attachments, what its speaker is doing now and its reactions; a tap or a chip sends `react` with `values.emoji` and `values.on`, and `menu` holds its long-press acts. A `system` message is a centred labelled divider that `tap` opens. `look: "group"` draws a group chat: the sender's name in `color` (else a colour from the name) above the bubble and a small face once per run; `arriving` fades its avatar in once, and `mood` moves it to show how the speaker feels.
    pub struct Message {
        id: Option<String>,
        role: Role,
        name: String,
        avatar: Option<String>,
        arriving: Option<bool>,
        mood: Option<crate::kind::Mood>,
        time: Option<String>,
        blocks: Option<Vec<Block>>,
        files: Option<Vec<Attachment>>,
        activity: Option<Activity>,
        reactions: Option<Vec<Reaction>>,
        react: Option<String>,
        menu: Option<Vec<Act>>,
        tap: Option<Tap>,
        look: Option<MessageLook>,
        color: Option<SeriesColour>,
    }
}

impl Message {
    /// The sender's palette slot from `0` to `11`: `color`'s, else the sum of the name's code points modulo twelve.
    #[must_use]
    pub fn hue(&self) -> usize {
        self.color.as_ref().and_then(SeriesColour::index).unwrap_or_else(|| slot(&self.name))
    }

    fn unfit(&self) -> Option<String> {
        let mut seen = std::collections::BTreeSet::new();
        let all = self.reactions.iter().flatten();
        all.map(|r| r.emoji.as_str())
            .find(|e| !seen.insert(*e))
            .map(|e| format!("two reactions with the emoji {e}"))
    }
}

impl Fit for Message {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

/// A name's palette slot from `0` to `11`: the sum of its code points modulo twelve.
#[must_use]
pub fn slot(name: &str) -> usize {
    let sum = name.chars().fold(0, |a, c| (a + u32::from(c) % 12) % 12);
    usize::try_from(sum).unwrap_or(0)
}

fn said(id: &str, text: &str) -> Block {
    let spans = vec![Span {
        text: text.into(),
        ..Span::default()
    }];
    Block::Text(Box::new(Text::new().parts(vec![Part::Para { spans }]).id(id)))
}

fn file(name: &str, image: bool) -> Attachment {
    Attachment {
        name: name.into(),
        tap: Tap {
            url: Some(format!("media/{name}")),
            ..Tap::default()
        },
        src: image.then(|| format!("media/{name}")),
    }
}

pub(super) fn sample() -> Vec<Block> {
    let read = Tool::new("Read", ToolState::Done)
        .id("chat-read")
        .summary("patch.rs, 238 lines")
        .body("use std::fmt;");
    let doing = Activity {
        phrase: "Reading both files".into(),
        since: "2026-01-01T09:00:00Z".into(),
        shimmer: None,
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
        Block::Message(Box::new(
            Message::new(Role::Agent, "Nori")
                .id("arriving")
                .arriving(true)
                .blocks(vec![said("arriving-a", "Hi, I just joined.")]),
        )),
        Block::Message(Box::new(
            Message::new(Role::Owner, "Me")
                .id("owner")
                .time("14:35")
                .blocks(vec![said("owner-a", "Looks good, attaching both files.")])
                .files(vec![
                    file("page.svg", false),
                    file("sample.svg", true),
                ]),
        )),
    ]
    .into_iter()
    .chain(wave())
    .chain([cited()])
    .collect()
}

fn cited() -> Block {
    let plain = |t: &str| Span {
        text: t.into(),
        ..Span::default()
    };
    let cite = |n: u32| Span {
        text: format!("[{n}]"),
        cite: Some(n),
        ..Span::default()
    };
    let source = |title: &str, at: &str, snippet: &str, url: &str| {
        Block::Row(Box::new(Row {
            subtitle: Some(Toned::Text(at.into())),
            body: Some(snippet.into()),
            tap: Some(Tap {
                url: Some(url.into()),
                ..Tap::default()
            }),
            ..Row::new(title)
        }))
    };
    let answer = Text::new().id("cited-answer").sources("cited-sources").parts(vec![
        Part::Para {
            spans: vec![
                plain("Streaming prose stays still because each block keeps top-only margins"),
                cite(1),
                plain(" and the caret never grows the line"),
                cite(2),
                plain("."),
            ],
        },
        Part::List {
            ordered: false,
            items: vec![vec![plain("Trace sources share the same index badge"), cite(3)]],
            depth: None,
            start: None,
        },
    ]);
    let sources = List::new(vec![
        source("Prose rhythm", "prose.rs:42–68", "Three knobs set size, leading and flow.", "https://blocks.dev/docs/prose"),
        source("Line-box-neutral caret", "prose.css:31–36", "The caret sits inside one line height.", "https://blocks.dev/docs/caret"),
        source("Trace source steps", "blocks.dev/trace", "Retrieval steps draw a numbered source badge.", "https://blocks.dev/trace"),
    ])
    .id("cited-sources")
    .style(ListStyle::Sources);
    let strip = Section::new(vec![Block::List(Box::new(sources))])
        .id("cited-strip")
        .header("3 sources")
        .fold(SectionFold { open: false });
    Block::Message(Box::new(
        Message::new(Role::Agent, "Pip")
            .id("cited")
            .time("14:20")
            .blocks(vec![Block::Text(Box::new(answer)), Block::Section(Box::new(strip))]),
    ))
}

fn wave() -> Vec<Block> {
    let act = |label: &str, action: &str, tone: Option<Tone>| Act {
        label: label.into(),
        action: Some(action.into()),
        tone,
        ..Act::default()
    };
    let reaction = |emoji: &str, count: u64, mine: bool| Reaction {
        emoji: emoji.into(),
        count,
        mine: mine.then_some(true),
    };
    let open = Tap {
        action: Some("open-summary".into()),
        ..Tap::default()
    };
    let working = Activity {
        phrase: "Mira and Scout are working…".into(),
        since: "2026-01-01T09:00:00Z".into(),
        shimmer: Some(true),
    };
    let group = |role: Role, name: &str, id: &str, text: &str| {
        Message::new(role, name)
            .id(id)
            .time("09:12")
            .look(MessageLook::Group)
            .blocks(vec![said(&format!("{id}-t"), text)])
    };
    let messages = vec![
        group(Role::Agent, "Mira", "reactions", "Can someone check 390 px before standup?")
            .color(SeriesColour::Index(7))
            .react("react")
            .reactions(vec![
                reaction("👍", 3, true),
                reaction("🎉", 2, false),
                reaction("👀", 1, false),
            ])
            .menu(vec![act("Reply", "reply", None), act("Copy", "copy", None)]),
        Message::new(Role::System, "Yesterday").id("day"),
        Message::new(Role::System, "Fresh start · earlier summarized")
            .id("divider")
            .tap(open)
            .menu(vec![
                act("Open summary", "summary", None),
                act("Forget this", "forget", Some(Tone::Bad)),
            ]),
        group(Role::Agent, "Mira", "group", "Morning! Clean tokens are up on staging.").color(SeriesColour::Index(7)),
        group(Role::Owner, "Me", "mine", "Checking 390 now."),
        Message::new(Role::System, "Mira and Scout")
            .id("working")
            .look(MessageLook::Group)
            .activity(working),
        trace_sample(),
    ];
    messages.into_iter().map(|m| Block::Message(Box::new(m))).collect()
}

fn trace_sample() -> Message {
    let tool = |id: &str, name: &str, state: ToolState, summary: &str| {
        Block::Tool(Box::new(Tool::new(name, state).id(id).summary(summary)))
    };
    let failed = Block::Tool(Box::new(
        Tool::new("Healthcheck", ToolState::Failed)
            .id("trace-fail")
            .summary("GET /readyz 503")
            .body("14:32:01 GET /readyz timeout=2000ms\n14:32:03 upstream=checkout-worker-04 status=503 reason=connection_refused_after_retry_budget_exhausted\n14:32:03 probe=readiness result=failed")
            .highlight(vec![2, 3]),
    ));
    let code = Block::Text(Box::new(
        Text::new()
            .id("trace-code")
            .parts(vec![
                Part::Code {
                    lang: Some("sh".into()),
                    text: "cargo test -p blocks".into(),
                    fold: None,
                    highlight: None,
                    first: None,
                    line: None,
                    mark: None,
                },
                Part::Code {
                    lang: Some("rust".into()),
                    text: "fn retry_delay(attempt: u32) -> Duration {\n    let capped_backoff_ms = 250_u64.saturating_mul(1_u64 << attempt.min(6));\n    Duration::from_millis(capped_backoff_ms.min(16_000))\n}".into(),
                    fold: None,
                    highlight: Some(vec![2, 3]),
                    first: None,
                    line: None,
                    mark: None,
                },
            ]),
    ));
    Message::new(Role::Agent, "Scout")
        .id("trace")
        .time("14:36")
        .blocks(vec![
            tool("trace-read", "Read", ToolState::Done, "src/retry.rs"),
            tool("trace-edit", "Edit", ToolState::Done, "src/retry.rs"),
            tool("trace-test", "Test", ToolState::Done, "cargo test"),
            failed,
            tool("trace-verify", "Verify", ToolState::Done, "status check"),
            code,
        ])
}
