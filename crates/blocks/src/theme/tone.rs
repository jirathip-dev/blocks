use std::borrow::Borrow;
use std::fmt;

use serde::{Deserialize, Serialize};

/// The built-in tone role names every renderer handles without a theme declaration.
pub const BUILTIN_TONES: [&str; 11] = [
    "ok", "warn", "bad", "info", "mute", "accent", "working", "needs", "done", "fail", "idle",
];

const RESERVED_TONES: [&str; 2] = ["ink", "merged"];

/// Whether `name` is one of the built-in tone roles.
#[must_use]
pub fn is_builtin_tone(name: &str) -> bool {
    BUILTIN_TONES.contains(&name)
}

/// An extra theme tone role name: `[a-z][a-z0-9-]{0,31}` and never a built-in tone.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct ToneName(String);

impl TryFrom<String> for ToneName {
    type Error = String;

    fn try_from(s: String) -> Result<Self, String> {
        let mut bytes = s.bytes();
        let valid = (1..=32).contains(&s.len())
            && bytes.next().is_some_and(|b| b.is_ascii_lowercase())
            && bytes.all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
        if !valid {
            return Err(format!(
                "{s:?}: a tone name starts with a-z, uses a-z, 0-9 and -, and is at most 32"
            ));
        }
        if is_builtin_tone(&s) || RESERVED_TONES.contains(&s.as_str()) {
            return Err(format!("{s:?}: already a built-in tone"));
        }
        Ok(Self(s))
    }
}

impl From<ToneName> for String {
    fn from(n: ToneName) -> Self {
        n.0
    }
}

impl Borrow<str> for ToneName {
    fn borrow(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for ToneName {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl ToneName {
    /// The tone name as written.
    #[must_use]
    pub fn as_str(&self) -> &str {
        &self.0
    }
}
