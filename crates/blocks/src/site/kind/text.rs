use serde_json::Value;

use crate::site::md::md;
use crate::site::write::{shown, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    if b.get("parts").is_some_and(Value::is_array) {
        return super::prose::draw(w, b);
    }
    let source = shown(b.get("markdown"));
    let tone = shown(b.get("tone"));
    let cls = if tone.is_empty() {
        "txt".to_owned()
    } else {
        format!("txt {tone}")
    };
    let style = crate::site::write::tone_style("--txt-c", &tone, None);
    let mut at = vec![("data-md", source.as_str())];
    at.extend(style.as_deref().map(|s| ("style", s)));
    w.open_block("div", &cls, b, &at);
    let html = md(&source, w.locale.word("copy"));
    w.raw(&html);
    w.close("div");
}
