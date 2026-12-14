use serde::{Deserialize, Serialize};

use crate::kind::{Act, Block, ChoiceDefault, ChoiceOption, Confirm, Fields, Fit, Other, Settled, Tap, Tone};

listed! { 6: Choice(Choice) = "choice" }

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

kind! {
    /// Options to pick from: buttons that send an answer, a grid of pictures, or chips kept under a name; with `across: true`, a chip row stays on one horizontally scrolling line with edge fades on overflow.
    pub struct Choice {
        id: Option<String>,
        name: Option<String>,
        multi: Option<bool>,
        across: Option<bool>,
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
        self.options.iter().any(|o| o.src.is_some())
    }

    fn unfit(&self) -> Option<String> {
        let multi = self.multi == Some(true);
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
        let chips = self.name.is_some() && !self.tiled();
        let extra = |o: &ChoiceOption| o.tone.is_some() || o.acts.is_some();
        (!chips && self.options.iter().any(extra)).then(|| "an option's `tone` or `acts` outside chips (a `name` and no `src`)".into())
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
    .chain([phases(), tabs()])
    .collect()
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

fn chips() -> [Block; 2] {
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
    ]
}
