use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, FieldValue, Keyboard};

field! {
    /// A text input: one line, or with `lines` a box of several where Return adds a line. With `currency` (a code such as `THB`) it takes a number, drawn after the code and grouped as typed (`12,500.50`), and sends the raw number. A locked one (`enabled` false) holding a value draws a copy button inside its trailing edge.
    pub struct TextField {
        value: Option<FieldValue>,
        placeholder: Option<String>,
        keyboard: Option<Keyboard>,
        lines: Option<u8>,
        max: Option<u32>,
        currency: Option<String>,
    }
}

impl TextField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "textbox";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[];

    /// What a `currency` field shows for the typed `text`: its digits grouped in threes (`12,500.5`), a leading `-` and the first `.` kept as typed, anything else dropped.
    #[must_use]
    pub fn grouped(text: &str) -> String {
        let minus = if text.trim_start().starts_with('-') { "-" } else { "" };
        let kept: String = text.chars().filter(|c| c.is_ascii_digit() || *c == '.').collect();
        let (whole, part) = kept
            .split_once('.')
            .map_or((kept.as_str(), None), |(w, p)| (w, Some(p)));
        let whole = whole.trim_start_matches('0');
        let whole = if whole.is_empty() && kept.starts_with(['0', '.']) {
            "0"
        } else {
            whole
        };
        let mut out = String::from(minus);
        for (i, c) in whole.chars().enumerate() {
            if i > 0 && (whole.len() - i) % 3 == 0 {
                out.push(',');
            }
            out.push(c);
        }
        if let Some(p) = part {
            out.push('.');
            out.extend(p.chars().filter(char::is_ascii_digit));
        }
        out
    }

    /// The number a `currency` field sends for its shown text, `None` when it holds none.
    #[must_use]
    pub fn ungrouped(shown: &str) -> Option<f64> {
        let raw: String = shown.chars().filter(|c| *c != ',').collect();
        raw.trim().parse::<f64>().ok().filter(|n| n.is_finite())
    }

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

    #[cfg(feature = "schema")]
    pub(crate) fn sample_locked() -> Self {
        TextField::new("link")
            .label("Share link")
            .value(FieldValue::Text("https://blocks-ui.pages.dev/s/8f2k".into()))
            .keyboard(Keyboard::Url)
            .enabled(Expr::Lit(crate::expr::Lit::Bool(false)))
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample_currency() -> Self {
        TextField::new("total")
            .label("Total")
            .value(FieldValue::Number(12_500.into()))
            .currency("THB")
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for TextField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        self.currency.as_ref()?;
        crate::kind::sent::number(sent)
            .err()
            .filter(|_| !crate::kind::sent::blank(sent))
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::held(sent);
    }
}

reads!(TextField: numbers, text => [String]);
