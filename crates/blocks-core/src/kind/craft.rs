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

wire! {
    /// A colour sample a figure draws as a 28 px chip ringed 1 px in `--edge`: `colour` is a scheme token such as `--bg` or a `#rrggbb` hex, and `value` the hex a token is read with, such as "--bg, #161618".
    pub struct Swatch {
        colour: String,
        value: Option<String>,
    }
}

fn hex(s: &str) -> bool {
    s.strip_prefix('#')
        .is_some_and(|d| matches!(d.len(), 6 | 8) && d.bytes().all(|b| b.is_ascii_hexdigit()))
}

fn token(s: &str) -> bool {
    s.strip_prefix("--").is_some_and(|t| {
        t.starts_with(|c: char| c.is_ascii_lowercase())
            && t.bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
    })
}

impl Swatch {
    /// The CSS colour the chip is filled with: `var(--bg)` for a token, the hex as is, or `None` for anything else.
    #[must_use]
    pub fn fill(&self) -> Option<String> {
        let c = self.colour.trim();
        if token(c) {
            Some(format!("var({c})"))
        } else {
            hex(c).then(|| c.to_ascii_lowercase())
        }
    }

    /// The chip's accessible name: the token and its value ("--bg, #161618"), the token alone, or the hex.
    #[must_use]
    pub fn said(&self) -> String {
        let c = self.colour.trim();
        match self.value.as_deref().map(str::trim).filter(|v| !v.is_empty()) {
            Some(v) if token(c) => format!("{c}, {v}"),
            _ => c.to_string(),
        }
    }

    pub(crate) fn unfit(&self) -> Option<String> {
        if self.fill().is_none() {
            return Some(format!(
                "swatch `colour` {:?} is neither a `--token` nor a `#hex`",
                self.colour
            ));
        }
        let value = self.value.as_deref().map(str::trim);
        if value.is_some_and(|v| !hex(v)) || (value.is_some() && !token(self.colour.trim())) {
            return Some("swatch `value` must be the `#hex` of a token `colour`".into());
        }
        None
    }
}
