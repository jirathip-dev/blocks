use serde::{Deserialize, Serialize};

use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, FieldValue};

words!(ToggleLook { Switch, Check });

field! {
    /// An on or off switch; `as: "check"` draws it as a checkbox.
    pub struct ToggleField {
        value: Option<FieldValue>,
        #[serde(rename = "as")]
        look: Option<ToggleLook>,
    }
}

impl ToggleField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "switch";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[];

    #[cfg(feature = "schema")]
    #[doc(hidden)]
    pub fn sample() -> Self {
        ToggleField::new("ack").label("I agree").value(FieldValue::Flag(true))
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for ToggleField {
    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::flag(sent).ok().map(FieldValue::Flag);
    }
}

#[cfg(feature = "input")]
impl crate::kind::FromField<ToggleField> for bool {
    fn read(sent: &serde_json::Value) -> Result<Self, crate::kind::Misfit> {
        crate::kind::sent::flag(sent)
    }

    fn absent() -> Option<Self> {
        Some(false)
    }
}
