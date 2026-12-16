use serde::{Deserialize, Serialize};

use super::{Act, Tone};

/// Whether a figure's icon sits inside a tinted rounded-square tile: `false` draws it bare, `true` uses its state tone or a neutral tint, and a `Tone` overrides the tint.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum FigureTile {
    Flag(bool),
    Tone(Tone),
}

impl From<bool> for FigureTile {
    fn from(b: bool) -> Self {
        Self::Flag(b)
    }
}

impl From<Tone> for FigureTile {
    fn from(t: Tone) -> Self {
        Self::Tone(t)
    }
}

wire! {
    /// A structured empty state: optional icon tile (tinted by `tone`), headline `title`, muted `detail`, and optional `action` button.
    pub struct RichEmpty {
        icon: Option<String>,
        tone: Option<Tone>,
        title: String,
        detail: Option<String>,
        action: Option<Act>,
    }
}

/// An empty state for a list or table: either a plain string or a structured `RichEmpty` object.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum EmptyState {
    Text(String),
    Rich(Box<RichEmpty>),
}

impl EmptyState {
    /// The plain text or structured title of the empty state.
    #[must_use]
    pub fn title(&self) -> &str {
        match self {
            Self::Text(s) => s,
            Self::Rich(r) => &r.title,
        }
    }
}

impl From<String> for EmptyState {
    fn from(s: String) -> Self {
        Self::Text(s)
    }
}

impl From<&str> for EmptyState {
    fn from(s: &str) -> Self {
        Self::Text(s.into())
    }
}

impl From<RichEmpty> for EmptyState {
    fn from(r: RichEmpty) -> Self {
        Self::Rich(Box::new(r))
    }
}
