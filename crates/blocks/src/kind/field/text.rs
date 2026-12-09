use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, FieldValue, Keyboard};

field! {
    /// A text input: one line, or with `lines` a box of several where Return adds a line.
    pub struct TextField {
        value: Option<FieldValue>,
        placeholder: Option<String>,
        keyboard: Option<Keyboard>,
        lines: Option<u8>,
        max: Option<u32>,
    }
}

impl TextField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "textbox";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[];

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        TextField::new("name")
            .label("Name")
            .value(FieldValue::Text("Ada Lovelace".into()))
            .placeholder("Your name")
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample_lines() -> Self {
        TextField::new("notes")
            .label("Notes")
            .value(FieldValue::Text("Checked the pumps.\nValve 3 leaks.".into()))
            .placeholder("What happened today")
            .lines(3_u8)
            .max(500_u32)
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for TextField {
    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::held(sent);
    }
}

reads!(TextField: numbers, text => [String]);
