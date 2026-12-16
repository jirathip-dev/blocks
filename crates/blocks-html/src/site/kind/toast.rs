use serde_json::{Map, Value};

use super::fallback;
use crate::site::write::{fields, get, tone_glyph, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Some(title) = get(b, "title").filter(|t| !t.is_empty()) else {
        let mut b = b.clone();
        if let Some(o) = b
            .as_object_mut()
            .filter(|o| o.get("fallback").is_none_or(Value::is_null))
        {
            let done = Map::from_iter([("title".to_string(), Value::from("Done"))]);
            o.insert("fallback".into(), Value::Object(done));
        }
        return fallback(w, &b);
    };
    let tone = get(b, "tone").unwrap_or_default();
    let glyph = tone_glyph(tone).unwrap_or_default();
    let tv = crate::site::write::tone_var(tone, None);
    let tone = if glyph.is_empty() && tv.is_none() { "" } else { tone };
    let style = tv.map(|v| format!("--tt:{v};--tf:{v}"));
    let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    w.open_block("div", format!("tst inl {tone}").trim_end(), b, &at);
    w.open("i", "tsg", &[("aria-hidden", "true")]);
    w.text(glyph);
    w.close("i");
    w.el("span", "tsx", title);
    if let Some(u) = b.get("undo") {
        let label = get(u, "label").filter(|l| !l.is_empty()).unwrap_or("undo");
        w.submit(label, "", b.get("id"), get(u, "action").unwrap_or(""), &fields(&[u.get("values")]), &[]);
    }
    w.close("div");
}
