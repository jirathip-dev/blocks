use std::fmt;

use crate::kind::{Field, Fields, FromField, Misfit, Sends};

#[cfg(doctest)]
#[doc = include_str!("../../../docs/input.md")]
struct InputDoc;

/// A form's typed input: its fields, and itself read from the values those fields send.
pub trait FromValues: Sized {
    fn fields() -> Vec<Field>;

    fn from_values(values: &Fields) -> Result<Self, Invalid>;
}

/// The reader a `from_values` drives, one `take` per field.
pub struct Read<'a> {
    values: &'a Fields,
    misfits: Vec<(String, Misfit)>,
}

impl<'a> Read<'a> {
    #[must_use]
    pub fn new(values: &'a Fields) -> Self {
        Self {
            values,
            misfits: vec![],
        }
    }

    /// The field `name` read as `T`; `None` once its misfit is kept for `invalid`.
    pub fn take<T: FromField<K>, K: Sends>(&mut self, name: &str, field: &K) -> Option<T> {
        let got = match self.values.get(name) {
            None => T::missing().ok_or(Misfit::Required),
            Some(v) if K::nothing(v) => T::absent().ok_or(Misfit::Required),
            Some(v) => field.refuses(v).map_or_else(|| T::read(v), Err),
        };
        match got {
            Ok(t) => Some(t),
            Err(m) => {
                self.misfits.push((name.into(), m));
                None
            }
        }
    }

    /// Every misfit `take` kept, with the values that were sent.
    #[must_use]
    pub fn invalid(self) -> Invalid {
        Invalid {
            misfits: self.misfits,
            sent: self.values.clone(),
        }
    }
}

/// The findings of one read, by field name in the struct's order, with the values that were sent.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Invalid {
    misfits: Vec<(String, Misfit)>,
    sent: Fields,
}

impl Invalid {
    /// No findings yet, over the values that were sent.
    #[must_use]
    pub fn of(values: &Fields) -> Self {
        Self {
            misfits: vec![],
            sent: values.clone(),
        }
    }

    /// One more finding, an app's own text on field `name`.
    #[must_use]
    pub fn say(mut self, name: &str, text: &str) -> Self {
        self.misfits.push((name.into(), Misfit::Other(text.into())));
        self
    }

    /// Each finding as its field's name and its misfit, in order.
    pub fn iter(&self) -> impl Iterator<Item = (&str, &Misfit)> {
        self.misfits.iter().map(|(n, m)| (n.as_str(), m))
    }

    /// `fields` again, each holding what was sent and its first finding in `lang` as its `error`.
    #[must_use]
    pub fn onto(&self, mut fields: Vec<Field>, lang: &str) -> Vec<Field> {
        for f in &mut fields {
            if let Some(sent) = self.sent.get(f.name()) {
                f.keep(sent);
            }
            let said = self.iter().find(|(n, _)| *n == f.name()).map(|(_, m)| m.said(lang));
            f.error(said);
        }
        fields
    }
}

impl fmt::Display for Invalid {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        for (i, (name, m)) in self.iter().enumerate() {
            write!(f, "{}{name}: {}", if i == 0 { "" } else { "; " }, m.said("en"))?;
        }
        Ok(())
    }
}

impl std::error::Error for Invalid {}
