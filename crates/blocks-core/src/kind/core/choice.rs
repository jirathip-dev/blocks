use serde::{Deserialize, Serialize};

use crate::kind::{Act, Block, Confirm, Fields, Fit, Label, Muted, Settled, Tap, Tone};

listed! { 6: Choice(Choice) = "choice" }

words!(ChoiceStyle {
    #[serde(rename = "follow_up")]
    FollowUp
});
words!(ChoiceMode { Send, Fill });
words!(ChoiceLayout { Cards, Chips });

/// What is picked: one value, or several under `multi`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum Picked {
    One(String),
    Many(Vec<String>),
}

impl From<&str> for Picked {
    fn from(v: &str) -> Self {
        Self::One(v.into())
    }
}

impl From<Vec<String>> for Picked {
    fn from(v: Vec<String>) -> Self {
        Self::Many(v)
    }
}

wire! {
    /// One answer of a choice; `src` is its picture; a `tap` runs instead of the choice's action; a chip's `tone` colours it and its `acts` (at most 3) sit after its label; an `icon`, `subtitle` or `badge` draws it as a card; under `layout: chips` its `image` (a URL or `data:image/` URI) or `icon` leads its label; a chip `muted` is listed but cannot be picked.
    pub struct ChoiceOption {
        value: String,
        label: String,
        src: Option<String>,
        image: Option<String>,
        icon: Option<String>,
        subtitle: Option<String>,
        badge: Option<Label>,
        values: Option<Fields>,
        confirm: Option<Confirm>,
        tap: Option<Tap>,
        tone: Option<Tone>,
        acts: Option<Vec<Act>>,
        muted: Option<Muted>,
    }
}

wire! {
    /// A choice's free-text answer.
    pub struct Other {
        placeholder: Option<String>,
        r#for: Option<String>,
    }
}

wire! {
    /// The answer a choice takes by itself at `until`.
    pub struct ChoiceDefault {
        value: String,
        until: String,
        label: Option<String>,
    }
}

kind! {
    /// Options to pick from: buttons that send an answer, a grid of pictures, cards, chips kept under a name (`layout: chips` keeps them chips, each led by its option's `image` or `icon`), or `style: follow_up` prompts that `send` or `fill`; with `across: true`, a chip or prompt row stays on one horizontally scrolling line with edge fades on overflow.
    pub struct Choice {
        id: Option<String>,
        name: Option<String>,
        multi: Option<bool>,
        across: Option<bool>,
        style: Option<ChoiceStyle>,
        mode: Option<ChoiceMode>,
        layout: Option<ChoiceLayout>,
        action: Option<String>,
        question: Option<String>,
        recommended: Option<String>,
        selected: Option<Picked>,
        options: Vec<ChoiceOption>,
        other: Option<Other>,
        default: Option<ChoiceDefault>,
        values: Option<Fields>,
        settled: Option<Settled>,
    }
}

impl Choice {
    /// Whether it is drawn as tiles: an option carries a picture.
    #[must_use]
    pub fn tiled(&self) -> bool {
        self.layout != Some(ChoiceLayout::Chips) && self.options.iter().any(|o| o.src.is_some())
    }

    /// Whether it is drawn as follow-up prompts.
    #[must_use]
    pub fn follow_up(&self) -> bool {
        self.style == Some(ChoiceStyle::FollowUp)
    }

    /// Whether it is drawn as cards: `layout: cards`, or an option carries an icon, subtitle or badge.
    #[must_use]
    pub fn cards(&self) -> bool {
        let rich = |o: &ChoiceOption| o.icon.is_some() || o.subtitle.is_some() || o.badge.is_some();
        self.layout != Some(ChoiceLayout::Chips)
            && !self.follow_up()
            && !self.tiled()
            && (self.layout == Some(ChoiceLayout::Cards) || self.options.iter().any(rich))
    }

    fn unfit(&self) -> Option<String> {
        let multi = self.multi == Some(true);
        if self.follow_up() {
            return self.unfit_follow_up();
        }
        if self.layout == Some(ChoiceLayout::Chips) {
            let off = |o: &ChoiceOption| {
                o.src.is_some() || o.subtitle.is_some() || o.badge.is_some() || (o.image.is_some() && o.icon.is_some())
            };
            if self.name.is_none() || self.options.iter().any(off) {
                return Some(
                    "`layout: chips` with no `name`, or an option with a `src`, `subtitle`, `badge` or both `image` and `icon`"
                        .into(),
                );
            }
        } else if self.options.iter().any(|o| o.image.is_some()) {
            return Some("an option's `image` outside `layout: chips`".into());
        }
        if self.mode.is_some() {
            return Some("`mode` outside `style: follow_up`".into());
        }
        if self.layout.is_some() && self.tiled() {
            return Some("`layout: cards` with a picture (`src`)".into());
        }
        if self.tiled() && self.options.iter().any(|o| o.icon.is_some() || o.subtitle.is_some() || o.badge.is_some()) {
            return Some("an option's `icon`, `subtitle` or `badge` beside a picture (`src`)".into());
        }
        if self.action.is_none() && self.name.is_none() {
            return Some("a choice with neither `action` nor `name`".into());
        }
        if multi && self.name.is_none() {
            return Some("`multi` with no `name`".into());
        }
        if multi && (self.other.is_some() || self.default.is_some()) {
            return Some("`multi` with `other` or `default`".into());
        }
        if self.options.iter().any(|o| o.acts.as_ref().is_some_and(|a| a.len() > 3)) {
            return Some("an option with more than 3 `acts`".into());
        }
        let chips = self.name.is_some() && !self.tiled() && !self.cards();
        if let Some(why) = self.unfit_muted(chips) {
            return Some(why);
        }
        if !chips && self.options.iter().any(|o| o.acts.is_some()) {
            return Some("an option's `acts` outside chips (a `name`, no `src` and no card)".into());
        }
        let toned = chips || self.cards();
        (!toned && self.options.iter().any(|o| o.tone.is_some())).then(|| "an option's `tone` outside chips or cards".into())
    }

    fn unfit_muted(&self, chips: bool) -> Option<String> {
        let picked = |v: &str| match &self.selected {
            Some(Picked::One(s)) => s == v,
            Some(Picked::Many(all)) => all.iter().any(|s| s == v),
            None => false,
        } || self.recommended.as_deref() == Some(v);
        let mut muted = self.options.iter().filter(|o| o.muted.is_some()).peekable();
        if muted.peek().is_some() && !chips {
            return Some("an option's `muted` outside chips (a `name`, no `src` and no card)".into());
        }
        muted
            .any(|o| o.tap.is_some() || o.acts.is_some() || picked(&o.value))
            .then(|| "a `muted` option with a `tap` or `acts`, or picked or recommended".into())
    }

    fn unfit_follow_up(&self) -> Option<String> {
        if self.multi == Some(true) || self.other.is_some() || self.default.is_some() {
            return Some("`style: follow_up` with `multi`, `other` or `default`".into());
        }
        if self.layout.is_some() || self.tiled() {
            return Some("`style: follow_up` with `layout` or a picture (`src`)".into());
        }
        if self.mode != Some(ChoiceMode::Fill) && self.action.is_none() {
            return Some("a `follow_up` that sends with no `action`".into());
        }
        let off = |o: &ChoiceOption| o.subtitle.is_some() || o.badge.is_some() || o.acts.is_some() || o.muted.is_some() || o.label.trim().is_empty();
        self.options.iter().any(off).then(|| "a follow-up prompt with an empty label, a `subtitle`, `badge`, `acts` or `muted`".into())
    }
}

impl Fit for Choice {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

pub(super) fn sample() -> Vec<Block> {
    let option = ChoiceOption {
        value: "yes".into(),
        label: "Yes".into(),
        ..ChoiceOption::default()
    };
    let icon = |value: &str, label: &str| ChoiceOption {
        value: value.into(),
        label: label.into(),
        src: Some(format!("/media/icon-{value}.png")),
        ..ChoiceOption::default()
    };
    let icons = vec![
        icon("default", "Default"),
        icon("dark", "Dark"),
        icon("sunset", "Sunset"),
    ];
    let app = |value: &str, label: &str, tap: Tap| ChoiceOption {
        tap: Some(tap),
        ..icon(value, label)
    };
    let url = |u: &str| Tap {
        url: Some(u.into()),
        ..Tap::default()
    };
    let picked = |v: &str| ChoiceOption {
        value: v.into(),
        label: format!("#{v}"),
        ..ChoiceOption::default()
    };
    let apps = vec![
        app("mail", "Mail", url("https://mail.example.com")),
        app("files", "Files", url("https://files.example.com")),
        app("calendar", "Calendar", url("https://calendar.example.com")),
        icon("people", "People"),
    ];
    vec![
        Block::Choice(Box::new(
            Choice::new(vec![option]).action("answer").id("ask").question("Merge it?"),
        )),
        Block::Choice(Box::new(
            Choice::new(icons)
                .action("set-icon")
                .id("icon")
                .question("App icon")
                .selected("dark"),
        )),
        Block::Choice(Box::new(Choice::new(apps).action("open-app").id("apps").question("Apps"))),
        Block::Choice(Box::new(
            Choice::new(vec![picked("1268"), picked("1270")])
                .action("pick")
                .id("picked")
                .question("Which issue next?")
                .selected("1268")
                .settled(Settled { text: "You picked #1268".into(), reopen: Some("change".into()), ..Settled::default() }),
        )),
    ]
    .into_iter()
    .chain(chips())
    .chain([phases(), tabs(), cards(), follow_up()])
    .collect()
}

fn cards() -> Block {
    let card = |v: &str, label: &str, icon: &str, subtitle: &str| ChoiceOption {
        value: v.into(),
        label: label.into(),
        icon: Some(icon.into()),
        subtitle: Some(subtitle.into()),
        ..ChoiceOption::default()
    };
    let fast = ChoiceOption {
        badge: Some(Label {
            text: "Fastest".into(),
            tone: Some(Tone::Ok),
            ..Label::default()
        }),
        ..card("patch", "Patch in place", "gear", "Change the one failing call and keep the API as it is.")
    };
    let options = vec![
        fast,
        card("refactor", "Refactor module", "grid", "Split the parser so the fix lands once for every caller."),
        ChoiceOption {
            tone: Some(Tone::Warn),
            ..card("revert", "Revert the change", "↺", "Back out the last merge and reopen the issue.")
        },
    ];
    Block::Choice(Box::new(
        Choice::new(options)
            .id("cards")
            .action("plan")
            .question("How should the agent fix it?")
            .recommended("refactor")
            .selected("refactor"),
    ))
}

fn follow_up() -> Block {
    let prompt = |label: &str, icon: Option<&str>| ChoiceOption {
        value: label.into(),
        label: label.into(),
        icon: icon.map(Into::into),
        ..ChoiceOption::default()
    };
    Block::Choice(Box::new(
        Choice::new(vec![prompt("Explain the diff", Some("search")), prompt("Run tests", Some("▶")), prompt("Compare options", None)])
            .id("follow-up")
            .style(ChoiceStyle::FollowUp)
            .action("ask"),
    ))
}

fn phases() -> Block {
    let phase = |v: &str, tone: Tone| ChoiceOption {
        value: v.to_lowercase(),
        label: v.into(),
        tone: Some(tone),
        ..ChoiceOption::default()
    };
    let all = vec![
        phase("Prospect", Tone::Info),
        phase("Budgetary", Tone::Warn),
        phase("Quoted", Tone::Accent),
        phase("Job", Tone::Ok),
        phase("Lost", Tone::Bad),
        phase("Finished", Tone::Mute),
    ];
    Block::Choice(Box::new(
        Choice::new(all)
            .id("phases")
            .name("phase")
            .multi(true)
            .action("filter")
            .selected(vec!["quoted".to_string(), "job".to_string()]),
    ))
}

fn tabs() -> Block {
    let act = |label: &str, icon: &str, action: &str, v: &str| Act {
        label: label.into(),
        icon: Some(icon.into()),
        action: Some(action.into()),
        values: Some(Fields::from_iter([("option".into(), v.into())])),
        ..Act::default()
    };
    let tab = |v: &str, label: &str, last: bool| {
        let delete = Act {
            confirm: Some(Confirm {
                title: format!("Delete {label}?"),
                ok: Some("Delete".into()),
                destructive: Some(true),
                ..Confirm::default()
            }),
            ..act("Delete", "×", "delete-option", v)
        };
        let star = if last { act("Final", "★", "unmark-final", v) } else { act("Mark final", "☆", "mark-final", v) };
        ChoiceOption {
            value: v.into(),
            label: label.into(),
            acts: Some(vec![star, act("Copy", "⧉", "copy-option", v), delete]),
            ..ChoiceOption::default()
        }
    };
    Block::Choice(Box::new(
        Choice::new(vec![tab("a", "Option A", false), tab("b", "Option B", true), tab("c", "Option C", false)])
            .id("tabs")
            .name("option")
            .action("open-option")
            .selected("a"),
    ))
}

fn chips() -> [Block; 4] {
    let chip = |v: &str| ChoiceOption {
        value: v.into(),
        label: v.into(),
        ..ChoiceOption::default()
    };
    [
        Block::Choice(Box::new(
            Choice::new(vec![chip("low"), chip("high")])
                .id("chips")
                .name("effort")
                .action("filter")
                .selected("low"),
        )),
        Block::Choice(Box::new(
            Choice::new(vec![chip("lint"), chip("test"), chip("bench")])
                .id("multi")
                .name("runs")
                .multi(true)
                .action("filter")
                .selected(vec!["lint".to_string(), "test".to_string()]),
        )),
        Block::Choice(Box::new(
            Choice::new(vec![
                ChoiceOption {
                    image: Some("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mOQz39NEmIY1TCqYfhqAACg0HkQHKvk/AAAAABJRU5ErkJggg==".into()),
                    ..chip("Scout")
                },
                ChoiceOption {
                    icon: Some("✦".into()),
                    ..chip("Mira")
                },
                chip("Any agent"),
            ])
            .id("chips-icon")
            .name("agent")
            .layout(ChoiceLayout::Chips)
            .action("pick-agent")
            .selected("Scout"),
        )),
        Block::Choice(Box::new(
            Choice::new(vec![
                chip("Claude"),
                ChoiceOption {
                    icon: Some("◎".into()),
                    muted: Some(Muted {
                        tap: Some(Tap {
                            action: Some("sign-in-codex".into()),
                            ..Tap::default()
                        }),
                    }),
                    ..chip("Codex")
                },
            ])
            .id("muted")
            .name("agent")
            .layout(ChoiceLayout::Chips)
            .action("pick-agent")
            .selected("Claude"),
        )),
    ]
}
