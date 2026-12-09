use std::collections::BTreeSet;

use crate::kind::Block;

/// What an app and its packages add to blocks, by name: what a server and its tests check a screen against.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Extensions {
    kinds: BTreeSet<String>,
}

/// A name a bundle refused.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Refused {
    Core { kind: String },
    Twice { name: String },
}

impl Extensions {
    /// A bundle with nothing in it.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// The bundle with the app kind `name`; a core kind's name or one it has already is refused.
    pub fn kind(mut self, name: &str) -> Result<Self, Refused> {
        if Block::KINDS.contains(&name) {
            return Err(Refused::Core { kind: name.into() });
        }
        if !self.kinds.insert(name.into()) {
            return Err(Refused::Twice { name: name.into() });
        }
        Ok(self)
    }

    /// The bundle with `other`'s kinds too; a kind both have is refused.
    pub fn and(self, other: Self) -> Result<Self, Refused> {
        other.kinds.into_iter().try_fold(self, |ext, k| ext.kind(&k))
    }

    /// The kinds, sorted: the `app` argument of `check`, `lint` and `gate`.
    #[must_use]
    pub fn kinds(&self) -> Vec<&str> {
        self.kinds.iter().map(String::as_str).collect()
    }
}
