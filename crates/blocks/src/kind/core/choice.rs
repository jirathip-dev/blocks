use serde::{Deserialize, Serialize};

use crate::kind::{Block, ChoiceDefault, ChoiceOption, Fields, Fit, Other, Settled, Tap};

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
    /// Options to pick from: buttons that send an answer, a grid of pictures, or chips kept under a name.
    pub struct Choice {
        id: Option<String>,
        name: Option<String>,
        multi: Option<bool>,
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
        (multi && (self.other.is_some() || self.default.is_some())).then(|| "`multi` with `other` or `default`".into())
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
    .collect()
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
