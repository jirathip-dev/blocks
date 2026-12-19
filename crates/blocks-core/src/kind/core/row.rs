use serde::{Deserialize, Serialize};

use crate::kind::sample::stack;
use crate::kind::{
    Accessory, Act, Bar, Block, Chip, Figure, Fit, Label, Message, Muted, Role, Round, RowRail, RowStyle, RowTick,
    Shown, Swatch, Tap, Tone, Toned,
};

listed! { 4: Row(Row) = "row" }

wire! {
    /// Who did a feed entry: a name, with an avatar image or an icon; with neither, its initial in a circle.
    pub struct RowActor {
        name: String,
        avatar: Option<String>,
        icon: Option<String>,
    }
}

kind! {
    /// One row of a list; `key` (an issue ID) leads its title in muted text, `meta` adds up to two more muted lines under the subtitle, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`; `current` marks the row whose page is in view, drawn highlighted; `unread` draws one accent dot at its trailing edge; `tick` draws a checkbox before its title; `badges` wrap in a line of chips under its subtitle, each tap running its own `tap`, not the row's; `buttons` draws up to three acts as buttons, at the row's end on a wide screen and under its subtitle on a phone, folding into its ⋯ menu when they do not fit; `peek` is the preview a long press or right-click lifts above its `menu`, a tap on it running `tap`; `rail` adds a leading label (such as a day number and weekday) `cells` lays one or two child rows side by side at wide widths and stacked on a phone; `muted` lists a row that cannot be picked, drawn in the muted tone with its own tap; in a list styled `feed` the row is one entry on its rail: a `tone` dot (or a ringed `icon`), its `actor`, `time`, `body` text and `detail` blocks behind a disclosure named `detail_label`, shown at first with `open`.
    pub struct Row {
        id: Option<String>,
        key: Option<String>,
        rail: Option<RowRail>,
        tick: Option<RowTick>,
        #[serde(default)]
        title: String,
        subtitle: Option<Toned>,
        meta: Option<Vec<Toned>>,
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
        buttons: Option<Vec<Act>>,
        buttons_joined: Option<bool>,
        unread: Option<bool>,
        handle: Option<bool>,
        lifted: Option<bool>,
        changed: Option<bool>,
        sticky: Option<bool>,
        rounds: Option<Vec<Round>>,
        bar: Option<Bar>,
        current: Option<bool>,
        peek: Option<Vec<Block>>,
        cells: Option<Vec<Block>>,
        time: Option<Shown>,
        actor: Option<RowActor>,
        tone: Option<Tone>,
        icon: Option<String>,
        body: Option<String>,
        detail: Option<Vec<Block>>,
        detail_label: Option<String>,
        open: Option<bool>,
        muted: Option<Muted>,
    }
}

impl Row {
    #[doc(hidden)]
    pub fn holds_acts(o: &crate::kind::Fields, key: &str) -> bool {
        key == "buttons" && o.get("type").and_then(serde_json::Value::as_str) == Some("row")
    }

    #[doc(hidden)]
    pub fn holds_blocks(o: &crate::kind::Fields, key: &str) -> bool {
        key != "detail" || o.get("type").and_then(serde_json::Value::as_str) == Some("row")
    }

    pub(crate) fn stray(o: &crate::kind::Fields) -> Option<String> {
        let v = o.get("cells").filter(|v| !v.is_null())?;
        let Some(cells) = v.as_array() else {
            return Some("`cells` must be a list of rows".into());
        };
        if cells.is_empty() || cells.len() > 2 {
            return Some("`cells` must hold one or two rows".into());
        }
        if o.get("rounds").is_some_and(|x| !x.is_null()) {
            return Some("both `cells` and `rounds`".into());
        }
        if o.get("swipe").is_some_and(|x| !x.is_null()) {
            return Some("both `cells` and `swipe`".into());
        }
        if o.get("tap").is_some_and(|x| !x.is_null()) {
            return Some("both `cells` and `tap`".into());
        }
        if cells
            .iter()
            .any(|c| c.get("type").and_then(serde_json::Value::as_str) != Some("row"))
        {
            return Some("a block other than a `row` in `cells`".into());
        }
        if cells.iter().any(|c| {
            c.get("cells").is_some_and(|x| !x.is_null()) || c.get("rail").is_some_and(|x| !x.is_null())
        }) {
            return Some("a cell row may not hold `cells` or `rail`".into());
        }
        None
    }
}

impl Fit for Row {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|r| {
        if r.rail.as_ref().is_some_and(|rail| rail.label.trim().is_empty()) {
            return Some("empty `rail.label`".into());
        }
        if r.meta.as_ref().is_some_and(|m| m.len() > 2) {
            return Some("more than two `meta` lines".into());
        }
        if r.buttons.as_ref().is_some_and(|b| b.len() > 3) {
            return Some("more than three `buttons`".into());
        }
        if r.button.is_some() && r.buttons.is_some() {
            return Some("both `button` and `buttons`".into());
        }
        if r.muted.is_some() && (r.tap.is_some() || r.current.is_some() || r.tick.is_some() || r.cells.is_some()) {
            return Some("a `muted` row with `tap`, `current`, `tick` or `cells`".into());
        }
        if let Some(why) = r.figure.as_ref().and_then(|f| f.swatch.as_ref()).and_then(Swatch::unfit) {
            return Some(why);
        }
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

fn act(label: &str, action: &str) -> Act {
    Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    }
}

fn doc() -> Row {
    let ready = Label {
        text: Shown::Text("ready".into()),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let tick = RowTick {
        checked: Some(true),
        action: Some("tick-doc".into()),
        ..RowTick::default()
    };
    Row::new("Technical")
        .id("tick")
        .tick(tick)
        .subtitle(Toned::Text("spec.pdf, site-plan.pdf".into()))
        .badge(ready)
        .button(act("Attach", "attach-doc"))
        .menu(vec![act("Rename", "rename-doc"), act("Remove", "remove-doc")])
}

fn crit() -> Row {
    let said = |id: &str, name: &str, text: &str| {
        let m = Message::new(Role::Agent, name)
            .id(id)
            .blocks(vec![super::super::sample::text(&format!("{id}-t"), text)]);
        Block::Message(Box::new(m))
    };
    let menu = ["Mark unread", "Pin", "Rename", "Hide"]
        .map(|l| act(l, &format!("{}-crit", l.to_lowercase().replace(' ', "-"))));
    Row::new("Design crit")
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
        ])
}

pub(super) fn sample() -> Vec<Block> {
    let passed = Label {
        text: Shown::Text("passed".into()),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let snippet = Label {
        text: Shown::Text(
            "🚗 Cafe\u{301} note: got the driveway quote from Somchai today, it covers the drive, the gate and the drainage along the side path".into(),
        ),
        hits: Some(vec![[42, 49], [22, 30], [22, 27], [31, 36]]),
        ..Label::default()
    };
    let hit = Row::new("Somchai").id("hit").subtitle(Toned::Label(snippet)).value(Shown::Text("2m".into()));
    let changed = Row::new("Safety briefing")
        .id("changed")
        .subtitle(Toned::Text("Overridden for this job".into()))
        .changed(true);
    let avatar = Row::new("Nori")
        .id("avatar")
        .figure(Figure {
            avatar: Some("media/sample.svg".into()),
            ..Figure::default()
        })
        .subtitle(Toned::Text("Sent a photo".into()))
        .value(Shown::Text("9:41".into()));
    let initials = Row::new("Jay Kim")
        .id("initials")
        .figure(Figure {
            avatar: Some("JK".into()),
            ..Figure::default()
        })
        .subtitle(Toned::Text("See you at noon".into()))
        .value(Shown::Text("9:12".into()));
    vec![
        Block::Row(Box::new(build().key("#686").badge(passed))),
        Block::Row(Box::new(doc())),
        Block::Row(Box::new(crit())),
        Block::Row(Box::new(hit)),
        Block::Row(Box::new(order())),
        Block::Row(Box::new(backlog())),
        Block::Row(Box::new(changed)),
        Block::Row(Box::new(avatar)),
        Block::Row(Box::new(initials)),
        Block::Row(Box::new(joined())),
        Block::Row(Box::new(signed_out())),
    ]
}

fn signed_out() -> Row {
    Row::new("Codex")
        .id("muted")
        .subtitle(Toned::Text("Signed out".into()))
        .muted(Muted {
            tap: Some(Tap {
                action: Some("sign-in-codex".into()),
                ..Tap::default()
            }),
        })
}

fn joined() -> Row {
    Row::new("Metrics range")
        .id("joined")
        .subtitle(Toned::Text("Rollup window".into()))
        .buttons(vec![
            Act {
                label: "Day".into(),
                action: Some("range-day".into()),
                pressed: Some(true),
                ..Act::default()
            },
            Act {
                label: "Week".into(),
                action: Some("range-week".into()),
                ..Act::default()
            },
            Act {
                label: "Month".into(),
                action: Some("range-month".into()),
                kbd: Some(vec!["M".into()]),
                ..Act::default()
            },
        ])
        .buttons_joined(true)
}

fn order() -> Row {
    let status = Label {
        text: Shown::Text("awaiting approval".into()),
        tone: Some(Tone::Warn),
        ..Label::default()
    };
    let copy = Act {
        label: "Copy".into(),
        tap: Some(Tap {
            copy: Some("PO-2291".into()),
            ..Tap::default()
        }),
        ..Act::default()
    };
    let sheet = Act {
        label: "Add to my sheet".into(),
        icon: Some("plus".into()),
        action: Some("sheet-po".into()),
        ..Act::default()
    };
    let cancel = Act {
        label: "Cancel order".into(),
        action: Some("cancel-po".into()),
        tone: Some(Tone::Bad),
        ..Act::default()
    };
    Row::new("PO-2291 Cement, 40 bags")
        .id("order")
        .subtitle(Toned::Label(status))
        .meta(vec![Toned::Text("Due 14 Dec".into()), Toned::Text("Siam Cement, Bang Na yard".into())])
        .value(Shown::Text("฿12,400".into()))
        .unread(true)
        .buttons(vec![copy, sheet, cancel])
}
