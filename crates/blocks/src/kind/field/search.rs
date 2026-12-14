use super::Word;
use crate::expr::Expr;
use crate::kind::{Affix, Check};

field! {
    /// A search box: filters a list or table on the screen, or sends its text in a live form; `prefix` and `suffix` draw inline adornments inside the input frame.
    pub struct SearchField {
        value: Option<String>,
        placeholder: Option<String>,
        filters: Option<String>,
        prefix: Option<Affix>,
        suffix: Option<Affix>,
    }
}

impl SearchField {
    pub(crate) fn unfit(&self) -> Option<String> {
        self.prefix
            .as_ref()
            .and_then(Affix::unfit)
            .or_else(|| self.suffix.as_ref().and_then(Affix::unfit))
    }

    /// Its role in the drawn tree.
    pub const ROLE: &str = "searchbox";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("clear", "clear", "ล้าง"),
        ("hits", "{n} of {m}", "{n} จาก {m}"),
        ("none", "no match", "ไม่พบ"),
        ("busy", "searching", "กำลังค้นหา"),
        ("nomatch", "No rows match “{q}”.", "ไม่มีแถวที่ตรงกับ “{q}”"),
    ];

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        SearchField::new("q")
            .label("Search")
            .value("ops")
            .placeholder("Search every app")
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for SearchField {
    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::text(sent).ok();
    }
}

reads!(SearchField: text => [String]);
