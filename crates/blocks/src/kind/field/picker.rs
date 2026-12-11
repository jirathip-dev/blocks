use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, FieldValue};

words!(PickerLook { Dropdown, Segmented });

field! {
    /// One of a list of options; `as: "segmented"` draws up to four as a segmented control. `clear` adds an empty choice and a ✕ that picks it, sent as `""`.
    pub struct PickerField {
        value: Option<FieldValue>,
        options: Option<Vec<String>>,
        #[serde(rename = "as")]
        look: Option<PickerLook>,
        clear: Option<bool>,
    }
}

impl PickerField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "combobox";

    /// The most options a segmented picker draws as segments; with more it draws as a dropdown.
    pub const SEGMENTS: usize = 4;

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[];

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        PickerField::new("plan")
            .label("Plan")
            .value(FieldValue::Text("team".into()))
            .options(vec!["free".into(), "team".into()])
    }
}

pub(crate) fn segments(x: &Value) -> Option<Vec<String>> {
    if x.get("type").and_then(Value::as_str) != Some("picker")
        || x.get("as").and_then(Value::as_str) != Some("segmented")
    {
        return None;
    }
    let options = x.get("options").and_then(Value::as_array).into_iter().flatten();
    let mut out: Vec<String> = vec![];
    for o in options.chain(x.get("value")) {
        let o = match o {
            Value::String(s) => s.clone(),
            Value::Number(n) => n.to_string(),
            Value::Bool(b) => b.to_string(),
            _ => continue,
        };
        if !o.is_empty() && !out.contains(&o) {
            out.push(o);
        }
    }
    (out.len() <= PickerField::SEGMENTS).then_some(out)
}

#[cfg(feature = "input")]
impl crate::kind::Sends for PickerField {
    fn refuses(&self, sent: &Value) -> Option<crate::kind::Misfit> {
        let options = self.options.as_deref().filter(|o| !o.is_empty())?;
        let text = crate::kind::sent::text(sent).ok();
        (!options.iter().any(|o| Some(o) == text.as_ref())).then_some(crate::kind::Misfit::Choice)
    }

    fn keep(&mut self, sent: &Value) {
        if self.refuses(sent).is_none() {
            self.value = crate::kind::sent::text(sent).ok().map(FieldValue::Text);
        }
    }
}

reads!(PickerField: text => [String]);
