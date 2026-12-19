use serde::{Deserialize, Serialize};

use super::{Field, Word};
use crate::expr::Expr;
use crate::kind::{Affix, Check, FieldValue, Keyboard};

words!(TextPreview { Markdown });

field! {
    /// A text input: one line, with `lines` a box of several where Return adds a line, with `code` that many digit boxes (digits only, paste/autofill, submits when full), or with `currency` a grouped number that sends raw; locked (`enabled` false) draws a copy button; `prefix` and `suffix` draw inline adornments inside the input frame. On a `lines` box, `rich` adds a toolbar (bold, italic, underline, bulleted and numbered lists, clear) writing Markdown and draws it formatted when locked, `preview: "markdown"` adds a Write | Preview switch drawing the typed Markdown, and in a `lines` column `under` names a second text stacked in the same cell; a renderer without them draws the plain box.
    pub struct TextField {
        value: Option<FieldValue>,
        placeholder: Option<String>,
        keyboard: Option<Keyboard>,
        lines: Option<u8>,
        max: Option<u32>,
        currency: Option<String>,
        code: Option<u8>,
        prefix: Option<Affix>,
        suffix: Option<Affix>,
        rich: Option<bool>,
        preview: Option<TextPreview>,
        under: Option<String>,
    }
}

impl Field {
    pub(crate) fn unfit(&self) -> Option<String> {
        match self {
            Self::Text(f) => f.unfit(),
            Self::Search(f) => f.unfit(),
            Self::Secret(f) => f.unfit(),
            _ => None,
        }
    }

    /// Whether a form's `numpad` types into it: a `number` field, or a one-line text input on the number keyboard.
    #[must_use]
    pub fn takes_numpad(&self) -> bool {
        match self {
            Self::Number(_) => true,
            Self::Text(t) => {
                t.keyboard == Some(Keyboard::Number) && t.lines.is_none() && t.code.is_none() && t.currency.is_none()
            }
            _ => false,
        }
    }
}

impl TextField {
    pub(crate) fn unfit(&self) -> Option<String> {
        if let Some(why) = self.prefix.as_ref().and_then(Affix::unfit) {
            return Some(why);
        }
        if let Some(why) = self.suffix.as_ref().and_then(Affix::unfit) {
            return Some(why);
        }
        if (self.prefix.is_some() || self.suffix.is_some()) && (self.code.is_some() || self.lines.is_some()) {
            return Some("`prefix` or `suffix` set alongside `code` or `lines`".into());
        }
        if (self.rich.is_some() || self.preview.is_some()) && self.lines.is_none() {
            return Some("`rich` or `preview` set with no `lines`".into());
        }
        if self.prefix.is_some() && self.currency.is_some() {
            return Some("`prefix` set alongside `currency`".into());
        }
        None
    }

    /// Its role in the drawn tree.
    pub const ROLE: &str = "textbox";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("bold", "Bold", "ตัวหนา"),
        ("italic", "Italic", "ตัวเอียง"),
        ("underline", "Underline", "ขีดเส้นใต้"),
        ("bullets", "Bulleted list", "รายการสัญลักษณ์"),
        ("numbers", "Numbered list", "รายการตัวเลข"),
        ("plain", "Clear formatting", "ล้างรูปแบบ"),
        ("format", "Formatting", "รูปแบบ"),
        ("write", "Write", "เขียน"),
        ("preview", "Preview", "ดูตัวอย่าง"),
    ];

    /// The ASCII digits kept from `text` for a `code` field of `len` boxes, at most `len` (at least one).
    #[must_use]
    pub fn digits(text: &str, len: u8) -> String {
        text.chars()
            .filter(char::is_ascii_digit)
            .take(usize::from(len.max(1)))
            .collect()
    }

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
    #[doc(hidden)]
    pub fn sample_lines() -> Self {
        TextField::new("notes")
            .label("Notes")
            .value(FieldValue::Text("Checked the pumps.\nValve 3 leaks.".into()))
            .placeholder("What happened today")
            .lines(3_u8)
            .max(500_u32)
    }

    #[cfg(feature = "schema")]
    #[doc(hidden)]
    pub fn sample_locked() -> Self {
        TextField::new("link")
            .label("Share link")
            .value(FieldValue::Text("https://blocks-ui.pages.dev/s/8f2k".into()))
            .keyboard(Keyboard::Url)
            .enabled(Expr::Lit(crate::expr::Lit::Bool(false)))
    }

    #[cfg(feature = "schema")]
    #[doc(hidden)]
    pub fn sample_currency() -> Self {
        TextField::new("total")
            .label("Total")
            .value(FieldValue::Number(12_500.into()))
            .currency("THB")
    }

    #[cfg(feature = "schema")]
    #[doc(hidden)]
    pub fn sample_code() -> Self {
        TextField::new("code")
            .label("Pairing code")
            .value(FieldValue::Text("482913".into()))
            .code(6_u8)
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for TextField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        if let Some(len) = self.code.filter(|&n| n > 0) {
            if crate::kind::sent::blank(sent) {
                return None;
            }
            let ok = sent
                .as_str()
                .is_some_and(|s| s.len() == usize::from(len) && s.bytes().all(|b| b.is_ascii_digit()));
            return (!ok).then_some(crate::kind::Misfit::Shape);
        }
        if self.currency.is_some() {
            return crate::kind::sent::number(sent)
                .err()
                .filter(|_| !crate::kind::sent::blank(sent));
        }
        None
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::held(sent);
    }
}

reads!(TextField: numbers, text => [String]);
