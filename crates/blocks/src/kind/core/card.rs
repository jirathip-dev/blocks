use crate::kind::{Act, Block, CardKind, Fold, Label, Popover, Row, Shown, Stat, Tap, Time, Tone, Toned};

listed! { 5: Card(Card) = "card" }

kind! {
    /// A card: an ask, a run, a config or a proposal; `dot` leads its title, `avatars` sit at its end, `badges` wrap beneath it, `tone: "bad"` washes its surface and border, and `divider` separates header from blocks.
    pub struct Card {
        id: Option<String>,
        kind: Option<CardKind>,
        tone: Option<Tone>,
        color: Option<String>,
        dot: Option<Tone>,
        title: Option<String>,
        subtitle: Option<Toned>,
        meta: Option<Shown>,
        badge: Option<Label>,
        badges: Option<Vec<Label>>,
        avatars: Option<Vec<String>>,
        divider: Option<bool>,
        buttons: Option<Vec<Block>>,
        tap: Option<Tap>,
        push: Option<bool>,
        blocks: Option<Vec<Block>>,
        menu: Option<Vec<Act>>,
        fold: Option<Fold>,
    }
}

fn card() -> Card {
    let at = |since: Option<&str>, until: Option<&str>, label: &str| Time {
        since: since.map(Into::into),
        until: until.map(Into::into),
        label: Some(label.into()),
    };
    let ago = |label: &str| at(Some("2026-11-09T09:35:00Z"), None, label);
    let left = |label: &str| at(None, Some("2026-11-09T09:53:00Z"), label);
    let timed = Row::new("Review")
        .id("card-row")
        .subtitle(Toned::Label(Label {
            text: left("decides in {rel}").into(),
            tone: None,
            ..Label::default()
        }))
        .value(ago("{} ago"))
        .badge(Label {
            text: Shown::Text("blocked".into()),
            tone: Some(Tone::Bad),
            ..Label::default()
        });
    Card::new()
        .id("card")
        .kind(CardKind::Ask)
        .dot(Tone::Info)
        .title("q1")
        .subtitle("waiting")
        .meta(ago("as of {} ago"))
        .badge(Label {
            text: left("lapses in {rel}").into(),
            tone: Some(Tone::Warn),
            ..Label::default()
        })
        .badges(vec![
            Label {
                text: "Quoted".into(),
                tone: Some(Tone::Info),
                ..Label::default()
            },
            Label {
                text: "CR-2611-09".into(),
                mono: Some(true),
                ..Label::default()
            },
            Label {
                text: "SC".into(),
                tone: Some(Tone::Ok),
                glyph: Some("✓".into()),
                ..Label::default()
            },
        ])
        .avatars(vec!["JK".into(), "AL".into()])
        .blocks(vec![
            Block::Row(Box::new(timed)),
            Block::Stat(Box::new(Stat::new().id("card-up").label("up").value(ago("{}")))),
        ])
}

fn docs() -> Card {
    let doc = |text: &str, done: bool| Label {
        text: text.into(),
        tone: Some(if done { Tone::Ok } else { Tone::Mute }),
        ..Label::default()
    };
    Card::new()
        .id("docs")
        .title("Siam Steel Co.")
        .subtitle("RFQ-2611-14")
        .badges(vec![
            Label {
                text: "Docs 2/4".into(),
                tone: Some(Tone::Warn),
                popover: Some(Popover {
                    title: Some("Docs".into()),
                    items: vec![
                        doc("Quotation", true),
                        doc("Company certificate", true),
                        doc("Purchase order", false),
                        doc("Tax invoice", false),
                    ],
                }),
                ..Label::default()
            },
            Label {
                text: "Quoted".into(),
                tone: Some(Tone::Info),
                ..Label::default()
            },
        ])
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Card(Box::new(card())), Block::Card(Box::new(docs()))]
}
