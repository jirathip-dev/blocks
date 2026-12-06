use crate::kind::{Block, ChoiceDefault, ChoiceOption, Fields, Other, Tap};

listed! { 6: Choice(Choice) = "choice" }

kind! {
    /// A question with options, as buttons or as a grid of pictures, one of them selected; a free answer and a default.
    pub struct Choice {
        id: Option<String>,
        action: String,
        question: Option<String>,
        recommended: Option<String>,
        selected: Option<String>,
        options: Vec<ChoiceOption>,
        other: Option<Other>,
        default: Option<ChoiceDefault>,
        values: Option<Fields>,
    }
}

impl Choice {
    /// Whether it is drawn as tiles: an option carries a picture.
    #[must_use]
    pub fn tiled(&self) -> bool {
        self.options.iter().any(|o| o.src.is_some())
    }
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
    let apps = vec![
        app("mail", "Mail", url("https://mail.example.com")),
        app("files", "Files", url("https://files.example.com")),
        app("calendar", "Calendar", url("https://calendar.example.com")),
        icon("people", "People"),
    ];
    vec![
        Block::Choice(Box::new(
            Choice::new("answer", vec![option]).id("ask").question("Merge it?"),
        )),
        Block::Choice(Box::new(
            Choice::new("set-icon", icons)
                .id("icon")
                .question("App icon")
                .selected("dark"),
        )),
        Block::Choice(Box::new(Choice::new("open-app", apps).id("apps").question("Apps"))),
    ]
}
