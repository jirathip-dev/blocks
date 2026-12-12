use crate::kind::sample::stack;
use crate::kind::{Accessory, Message, Role, Act, Bar, Block, Chip, Figure, Fit, Label, Round, RowStyle, RowTick, Shown, Tap, Tone, Toned};

listed! { 4: Row(Row) = "row" }

kind! {
    /// One row of a list; `key` (an issue ID) leads its title in muted text, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`; `current` marks the row whose page is in view, drawn highlighted; `tick` draws a checkbox before its title; `badges` wrap in a line of chips under its subtitle, each tap running its own `tap`, not the row's; `peek` is the preview a long press or right-click lifts above its `menu`, a tap on it running `tap`.
    pub struct Row {
        id: Option<String>,
        key: Option<String>,
        tick: Option<RowTick>,
        #[serde(default)]
        title: String,
        subtitle: Option<Toned>,
        badge: Option<Label>,
        badges: Option<Vec<Chip>>,
        figure: Option<Figure>,
        value: Option<Shown>,
        accessory: Option<Accessory>,
        swipe: Option<Vec<Act>>,
        tap: Option<Tap>,
        menu: Option<Vec<Act>>,
        indent: Option<u8>,
        style: Option<RowStyle>,
        button: Option<Act>,
        handle: Option<bool>,
        lifted: Option<bool>,
        changed: Option<bool>,
        sticky: Option<bool>,
        rounds: Option<Vec<Round>>,
        bar: Option<Bar>,
        current: Option<bool>,
        peek: Option<Vec<Block>>,
    }
}

impl Fit for Row {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|r| {
        let hits = match &r.subtitle {
            Some(Toned::Label(l)) => l.unfit_hits(),
            _ => None,
        };
        hits.or_else(|| Chip::unfit_all(r.badges.as_ref()))
    });
}

pub(super) fn build() -> Row {
    Row::new("Build")
        .id("build")
        .subtitle(Toned::Text("green".into()))
        .value(Shown::Text("2m".into()))
}

fn backlog() -> Row {
    let blocker = |text: &str, to: &str| Chip {
        text: text.into(),
        glyph: Some("⛓".into()),
        tap: Some(Tap {
            url: Some(format!("https://tracker.example/{to}")),
            ..Tap::default()
        }),
        ..Chip::default()
    };
    let tagged = |text: &str, color: &str| Chip {
        text: text.into(),
        color: Some(color.into()),
        tap: Some(Tap {
            action: Some(format!("filter-{text}")),
            ..Tap::default()
        }),
        ..Chip::default()
    };
    Row::new("Checkout fails on a saved card")
        .id("chips")
        .key("#52")
        .subtitle(Toned::Text("opened 2d ago".into()))
        .badges(vec![
            blocker("#49", "shop/49"),
            blocker("shop-api#12", "shop-api/12"),
            tagged("bug", "#d73a4a"),
            tagged("ui", "#5319e7"),
        ])
        .tap(Tap {
            action: Some("open-issue".into()),
            ..Tap::default()
        })
}

pub(super) fn sample() -> Vec<Block> {
    let passed = Label {
        text: Shown::Text("passed".into()),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let ready = Label {
        text: Shown::Text("ready".into()),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let act = |label: &str, action: &str| Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    };
    let tick = RowTick {
        checked: Some(true),
        action: Some("tick-doc".into()),
        ..RowTick::default()
    };
    let doc = Row::new("Technical")
        .id("tick")
        .tick(tick)
        .subtitle(Toned::Text("spec.pdf, site-plan.pdf".into()))
        .badge(ready)
        .button(act("Attach", "attach-doc"))
        .menu(vec![act("Rename", "rename-doc"), act("Remove", "remove-doc")]);
    let said = |id: &str, name: &str, text: &str| {
        let m = Message::new(Role::Agent, name).id(id).blocks(vec![super::super::sample::text(&format!("{id}-t"), text)]);
        Block::Message(Box::new(m))
    };
    let menu = ["Mark unread", "Pin", "Rename", "Hide"].map(|l| act(l, &format!("{}-crit", l.to_lowercase().replace(' ', "-"))));
    let crit = Row::new("Design crit")
        .id("peek")
        .figure(stack(&["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"]))
        .value(Shown::Text("9:41".into()))
        .tap(Tap {
            action: Some("open-crit".into()),
            ..Tap::default()
        })
        .menu(menu.to_vec())
        .peek(vec![
            said("crit-1", "Ana", "Pushed the new header."),
            said("crit-2", "Ben", "Looks good on the phone."),
        ]);
    let snippet = Label {
        text: Shown::Text(
            "🚗 Cafe\u{301} note: got the driveway quote from Somchai today, it covers the drive, the gate and the drainage along the side path".into(),
        ),
        hits: Some(vec![[42, 49], [22, 30], [22, 27], [31, 36]]),
        ..Label::default()
    };
    let hit = Row::new("Somchai").id("hit").subtitle(Toned::Label(snippet)).value(Shown::Text("2m".into()));
    vec![
        Block::Row(Box::new(build().key("#686").badge(passed))),
        Block::Row(Box::new(doc)),
        Block::Row(Box::new(crit)),
        Block::Row(Box::new(hit)),
        Block::Row(Box::new(backlog())),
    ]
}
