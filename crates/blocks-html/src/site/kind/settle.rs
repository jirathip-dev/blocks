use serde_json::Value;

use crate::site::write::{get, W};

fn glyph(tone: Option<&str>) -> &'static str {
    match tone {
        Some("bad" | "fail") => "\u{2715}",
        Some("warn" | "needs") => "!",
        _ => "\u{2713}",
    }
}

fn line(w: &mut W<'_>, s: &Value, tag: &str) {
    w.open(tag, "stl", &[]);
    let tone = get(s, "tone");
    let style = tone.and_then(|t| crate::site::write::tone_style("--tc", t, None));
    let mut at = vec![("aria-hidden", "true")];
    at.extend(tone.map(|t| ("data-tone", t)));
    at.extend(style.as_deref().map(|s| ("style", s)));
    w.open("i", "stm", &at);
    w.text(glyph(tone));
    w.close("i");
    w.el("span", "stt", get(s, "text").unwrap_or_default());
    if let Some(r) = get(s, "reopen") {
        w.el("span", "sto", r);
    }
    w.close(tag);
}

pub(super) fn open(w: &mut W<'_>, b: &Value) -> bool {
    let Some(s) = b.get("settled").filter(|s| s.is_object()) else {
        return true;
    };
    if get(s, "reopen").is_none() {
        line(w, s, "div");
        return false;
    }
    w.open("details", "stx", &[]);
    line(w, s, "summary");
    w.open("div", "stb", &[]);
    true
}

pub(super) fn close(w: &mut W<'_>, b: &Value) {
    if b.get("settled").and_then(|s| get(s, "reopen")).is_some() {
        w.close("div");
        w.close("details");
    }
}
