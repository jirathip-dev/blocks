use serde::{Deserialize, Serialize};

use crate::kind::sample::field;
use crate::kind::{Act, Block, CardKind, Chip, Fit, Fold, Label, Popover, Row, Shown, Stat, Tap, Time, Tone, Toned};

listed! { 5: Card(Card) = "card" }

words!(ButtonsAt { Footer, Header });

kind! {
    /// A card: an ask, a run, a config or a proposal; `dot` leads its title, `avatars` sit at its end, `badges` wrap beneath it as chips, each tap running its own `tap`, not the card's, `tone: "bad"` washes its surface and border, `divider` separates header from blocks, `buttons_at: "header"` places `buttons` beside the title (wrapping under it on phones; default `"footer"`), and a `front` block (a `media` picture) makes it two-sided: the front drawn alone in the card's border at its own size with an Edit control that turns the card over to the rest of the card at that size, whose Done control turns it back (a cross-fade under reduced motion).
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
        badges: Option<Vec<Chip>>,
        avatars: Option<Vec<String>>,
        divider: Option<bool>,
        buttons: Option<Vec<Block>>,
        buttons_at: Option<ButtonsAt>,
        buttons_joined: Option<bool>,
        tap: Option<Tap>,
        push: Option<bool>,
        blocks: Option<Vec<Block>>,
        menu: Option<Vec<Act>>,
        fold: Option<Fold>,
        front: Option<Box<Block>>,
    }
}

impl Fit for Card {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|c| {
        let turns = c.front.is_some() && c.fold.is_some();
        Chip::unfit_all(c.badges.as_ref()).or_else(|| turns.then(|| "a `front` on a card with a `fold`".into()))
    });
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
        .badges(card_badges())
        .avatars(vec!["JK".into(), "AL".into()])
        .blocks(vec![
            Block::Row(Box::new(timed)),
            Block::Stat(Box::new(Stat::new().id("card-up").label("up").value(ago("{}")))),
        ])
}

fn card_badges() -> Vec<Chip> {
    vec![
        Chip {
            text: "Quoted".into(),
            tone: Some(Tone::Info),
            ..Chip::default()
        },
        Chip {
            text: "CR-2611-09".into(),
            mono: Some(true),
            ..Chip::default()
        },
        Chip {
            text: "SC".into(),
            tone: Some(Tone::Ok),
            glyph: Some("✓".into()),
            ..Chip::default()
        },
        Chip {
            text: "bug".into(),
            color: Some("#d73a4a".into()),
            tap: Some(Tap {
                action: Some("filter-label".into()),
                ..Tap::default()
            }),
            ..Chip::default()
        },
    ]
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
            Chip {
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
                ..Chip::default()
            },
            Chip {
                text: "Quoted".into(),
                tone: Some(Tone::Info),
                ..Chip::default()
            },
        ])
}

fn joined() -> Card {
    let btn = |id: &str, label: &str, act: &str, pressed: bool| {
        let b = crate::kind::Button::new(label).id(id).action(act);
        Block::Button(Box::new(if pressed { b.pressed(true) } else { b }))
    };
    let gbtn = |id: &str, label: &str, act: &str, pressed: bool| {
        let b = crate::kind::Button::new(label).id(id).action(act).group("view");
        Block::Button(Box::new(if pressed { b.pressed(true) } else { b }))
    };
    let span = |text: &str| crate::kind::Span {
        text: text.into(),
        ..crate::kind::Span::default()
    };
    let prose = crate::kind::Text::new().id("hint").parts(vec![crate::kind::Part::Para {
        spans: vec![
            span("Press "),
            crate::kind::Span {
                kbd: Some(vec!["mod".into(), "K".into()]),
                ..span("")
            },
            span(" to open the command palette."),
        ],
    }]);
    Card::new()
        .id("joined")
        .title("Activity window")
        .blocks(vec![
            Block::Text(Box::new(prose)),
            gbtn("v-split", "Split", "view-split", true),
            gbtn("v-preview", "Preview", "view-preview", false),
            gbtn("v-code", "Code", "view-code", false),
        ])
        .buttons(vec![
            btn("w-day", "Day", "win-day", true),
            btn("w-week", "Week", "win-week", false),
            btn("w-month", "Month", "win-month", false),
        ])
        .buttons_joined(true)
}

fn turned() -> Card {
    let picture = crate::kind::Media::new("/media/hero-paper.svg", "Mira Tan's name card", 640_u32, 420_u32).id("name-card-picture");
    let fields = vec![field("name", "Name"), field("role", "Role")];
    let form = crate::kind::Form::new(fields).id("name-card-form").action("save-card");
    Card::new()
        .id("name-card")
        .title("Name card")
        .front(Block::Media(Box::new(picture)))
        .blocks(vec![Block::Form(Box::new(form))])
}

pub(super) fn sample() -> Vec<Block> {
    vec![
        Block::Card(Box::new(card())),
        Block::Card(Box::new(docs())),
        Block::Card(Box::new(joined())),
        Block::Card(Box::new(turned())),
    ]
}
