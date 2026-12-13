use serde_json::Value;

use crate::site::md::md;
use crate::site::write::{shown, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    if b.get("parts").is_some_and(Value::is_array) {
        return super::prose::draw(w, b);
    }
    let source = shown(b.get("markdown"));
    w.open_block("div", "txt", b, &[("data-md", &source)]);
    let html = md(&source, w.locale.word("copy"));
    w.raw(&html);
    w.close("div");
}
