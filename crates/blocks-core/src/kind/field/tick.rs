use serde_json::Value;

use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, FieldValue, Keyboard};

field! {
    /// A row to tick, its title, `sub` under it and an amount at its end, off while unticked; it sends the amount while ticked, else `false`.
    pub struct TickField {
        on: Option<bool>,
        #[serde(rename = "sub")]
        subtitle: Option<String>,
        value: Option<FieldValue>,
        placeholder: Option<String>,
        keyboard: Option<Keyboard>,
    }
}

impl TickField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "group";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[];

    /// Whether the row holds its form's submit at `v`: ticked, with an `error`, its amount still the one the error is about.
    #[must_use]
    pub fn holds(&self, v: &Value) -> bool {
        let text = |v: &Value| {
            v.as_str()
                .map_or_else(|| if v.is_null() { String::new() } else { v.to_string() }, String::from)
        };
        let amount = serde_json::to_value(&self.value).unwrap_or_default();
        self.error.as_deref().is_some_and(|e| !e.is_empty()) && *v != Value::Bool(false) && text(v) == text(&amount)
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        TickField::new("ada")
            .label("Ada Lovelace")
            .subtitle("Rigger · 07:00–15:30")
            .on(true)
            .value(FieldValue::Text("8".into()))
            .keyboard(Keyboard::Number)
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for TickField {
    fn nothing(sent: &Value) -> bool {
        crate::kind::sent::blank(sent) || *sent == Value::Bool(false)
    }

    fn keep(&mut self, sent: &Value) {
        let on = *sent != Value::Bool(false);
        self.on = Some(on);
        if on {
            self.value = crate::kind::sent::held(sent);
        }
    }
}

reads!(TickField: numbers, text => [String]);
