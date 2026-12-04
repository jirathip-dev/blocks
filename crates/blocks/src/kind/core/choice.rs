use crate::kind::{Block, ChoiceDefault, ChoiceOption, Fields, Other};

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
    ]
}
