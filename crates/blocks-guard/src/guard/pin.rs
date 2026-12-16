use std::fmt;

use serde::de::Error as _;
use serde::{Deserialize, Deserializer};
use serde_json::Value;

use blocks_core::theme::Name;

fn hex(s: &str, len: usize) -> bool {
    s.len() == len && s.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

/// A theme repo as `git fetch` takes it: `https://`, `ssh://`, `git@` or `file://`.
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
#[serde(try_from = "String")]
pub struct Repo(String);

impl TryFrom<String> for Repo {
    type Error = String;

    fn try_from(s: String) -> Result<Self, String> {
        if ["https://", "ssh://", "git@", "file://"]
            .iter()
            .any(|p| s.starts_with(p))
        {
            Ok(Self(s))
        } else {
            Err(format!("repo {s:?}: not https://, ssh://, git@ or file://"))
        }
    }
}

/// A commit as 40 lowercase hex digits.
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
#[serde(try_from = "String")]
pub struct Commit(String);

impl TryFrom<String> for Commit {
    type Error = String;

    fn try_from(s: String) -> Result<Self, String> {
        if hex(&s, 40) {
            Ok(Self(s))
        } else {
            Err(format!("commit {s:?}: not 40 lowercase hex digits"))
        }
    }
}

/// A SHA-256 as 64 lowercase hex digits.
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
#[serde(try_from = "String")]
pub struct Sum(String);

impl TryFrom<String> for Sum {
    type Error = String;

    fn try_from(s: String) -> Result<Self, String> {
        if hex(&s, 64) {
            Ok(Self(s))
        } else {
            Err(format!("sha256 {s:?}: not 64 lowercase hex digits"))
        }
    }
}

macro_rules! text {
    ($($t:ty),*) => {$(
        impl $t {
            /// The value as written in the guard file.
            #[must_use]
            pub fn as_str(&self) -> &str {
                &self.0
            }
        }
    )*};
}
text!(Repo, Commit, Sum);

/// An app's theme pin: the repo, commit and checksum of a brand and its optional variant, and where its outputs go.
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pin {
    pub repo: Repo,
    pub commit: Commit,
    pub sha256: Sum,
    pub brand: Name,
    #[serde(default)]
    pub variant: Option<Name>,
    #[serde(default)]
    pub css: Option<String>,
    #[serde(default)]
    pub json: Option<String>,
}

impl fmt::Display for Pin {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let repo = self.repo.0.trim_end_matches('/').trim_end_matches(".git");
        let last = repo.rsplit(['/', ':']).next().unwrap_or(repo);
        let commit = self.commit.0.get(..12).unwrap_or_default();
        write!(f, "theme pin {last}@{commit} {}", self.brand)?;
        match &self.variant {
            Some(v) => write!(f, "/{v}"),
            None => Ok(()),
        }
    }
}

/// The guard file's `theme`: absent, the word `default` (the default look on purpose), or a pin.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub enum Theme {
    #[default]
    Unpinned,
    Default,
    Pinned(Pin),
}

impl<'de> Deserialize<'de> for Theme {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        match Value::deserialize(d)? {
            Value::String(s) if s == "default" => Ok(Self::Default),
            v @ Value::Object(_) => serde_json::from_value(v).map(Self::Pinned).map_err(D::Error::custom),
            v => Err(D::Error::custom(format!("theme {v}: not \"default\" or a pin"))),
        }
    }
}
