use crate::kind::sample::text;
use super::{SectionAnchor, SectionFrame};
use crate::kind::{Block, Composer, List, Message, Role, Row, Section, SectionColumn, Tool, ToolState};

fn said(id: &str, role: Role, name: &str, blocks: Vec<Block>) -> Block {
    Block::Message(Box::new(Message::new(role, name).id(id).blocks(blocks)))
}

fn you(id: &str, words: &str) -> Block {
    said(id, Role::Owner, "You", vec![text(&format!("{id}-t"), words)])
}

fn pip(id: &str, blocks: Vec<Block>) -> Block {
    said(id, Role::Agent, "Pip", blocks)
}

fn rows(id: &str, rows: &[(&str, &str)]) -> Block {
    let row = |(n, (title, subtitle)): (usize, &(&str, &str))| {
        let r = Row::new(*title).id(format!("{id}-{n}"));
        Block::Row(Box::new(if subtitle.is_empty() { r } else { r.subtitle(*subtitle) }))
    };
    Block::List(Box::new(List::new(rows.iter().enumerate().map(row).collect::<Vec<_>>()).id(id)))
}

fn away(k: &str) -> Vec<Block> {
    vec![
        text(&format!("{k}-h"), "**While you were away**"),
        rows(
            &format!("{k}-l"),
            &[
                ("Flights held", "14–21 March, waiting for your OK"),
                ("Two cabins picked", "each under 3 hours' drive"),
                ("Three dinners", "vegetarian mains, tables for two"),
            ],
        ),
    ]
}

fn say(id: &str) -> Block {
    Block::Composer(Box::new(Composer::new("send").id(id).placeholder("Message")))
}

fn lane(id: &str, header: Option<&str>, fill: u32, blocks: Vec<Block>) -> Block {
    let column = SectionColumn {
        fill: Some(fill),
        ..SectionColumn::default()
    };
    let s = Section::new(blocks).id(id).column(column);
    Block::Section(Box::new(match header {
        Some(h) => s.header(h),
        None => s,
    }))
}

fn mac() -> Section {
    let tool = |id: &str, name: &str, state: ToolState, summary: &str| {
        Block::Tool(Box::new(Tool::new(name, state).id(id).summary(summary)))
    };
    let chat = vec![
        you("mac-ask", "Plan our Tassie trip for March?"),
        pip(
            "mac-work",
            vec![
                tool("mac-w0", "flights", ToolState::Done, "Hobart, 14–21 March"),
                tool("mac-w1", "stays", ToolState::Done, "cabins near Cradle Mountain"),
                tool("mac-w2", "food", ToolState::Running, "vegetarian dinners"),
            ],
        ),
        pip("mac-sum", away("mac-sum")),
        say("mac-say"),
    ];
    let side = vec![
        text("mac-plan-h", "**Runs on**"),
        rows("mac-plan", &[("Your AI plan", "the one you already pay for")]),
        text("mac-mem-h", "**Pip remembers**"),
        rows(
            "mac-mem",
            &[
                ("No drives over 3 hours", ""),
                ("Sam is vegetarian", ""),
                ("Kept on this Mac", "never in someone else's cloud"),
            ],
        ),
    ];
    let panes = Section::new(vec![
        lane("mac-chat", None, 3, chat),
        lane("mac-side", Some("Pip on this Mac"), 2, side),
    ])
    .id("mac-panes")
    .columns(true);
    Section::new(vec![Block::Section(Box::new(panes))])
        .id("window")
        .header("cooee")
        .frame(SectionFrame::Window)
}

fn phone() -> Section {
    let note = said(
        "ph-away",
        Role::System,
        "cooee",
        vec![text("ph-away-t", "You're away. Pip keeps going.")],
    );
    let chat = vec![
        you("ph-ask", "Plan our Tassie trip for March?"),
        pip("ph-nod", vec![text("ph-nod-t", "Ooh, Tassie! Leave it with me.")]),
        pip(
            "ph-recall",
            vec![text(
                "ph-recall-t",
                "Noted from last time: no drives over 3 hours, and Sam is vegetarian.",
            )],
        ),
        note,
        pip("ph-sum", away("ph-sum")),
        say("ph-say"),
    ];
    Section::new(chat)
        .id("phone")
        .header("cooee")
        .frame(SectionFrame::Phone)
        .first(true)
        .anchor(SectionAnchor::End)
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Section(Box::new(mac())), Block::Section(Box::new(phone()))]
}
