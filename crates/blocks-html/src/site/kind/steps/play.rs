use serde_json::Value;

use super::super::{fallback, kids};
use blocks_core::Steps;
use crate::site::write::{list, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(s) = serde_json::from_value::<Steps>(b.clone()) else {
        return fallback(w, b);
    };
    let (at, n) = s.at(None);
    w.open_block("section", "sty", b, &[]);
    if let Some(t) = s.title.as_deref().filter(|t| !t.is_empty()) {
        w.el("div", "sh as-section-label", t);
    }
    w.open("div", "sty-h", &[]);
    w.open("div", "chips across sty-c", &[("role", "radiogroup"), ("aria-label", "Story")]);
    for (i, line) in s.storylines().iter().enumerate() {
        let on = i == at;
        let at = [
            ("type", "button"),
            ("role", "radio"),
            ("aria-checked", if on { "true" } else { "false" }),
            ("tabindex", if on { "0" } else { "-1" }),
        ];
        w.open("button", if on { "on as-tint" } else { "" }, &at);
        w.el("span", "as-chip-label", &line.label);
        w.close("button");
    }
    w.close("div");
    w.open("button", "sty-p", &[("type", "button"), ("aria-label", "Play demo")]);
    w.el("span", "as-button-label", "Play");
    w.close("button");
    w.close("div");
    w.open("p", "m sty-l", &[("aria-live", "off")]);
    w.text(&s.line(at, n));
    w.close("p");
    w.open("div", "sty-s", &[]);
    kids(w, list(b, "blocks"));
    w.close("div");
    let caps = s.captions.as_deref().unwrap_or_default();
    if !caps.is_empty() {
        let lit = s.lit(n);
        w.open("ol", "oc sty-k", &[("aria-label", "Captions")]);
        for (i, c) in caps.iter().enumerate() {
            w.open("li", "", &[]);
            let mut at = vec![("type", "button")];
            if lit == Some(i) {
                at.push(("aria-current", "step"));
            }
            w.open("button", "pick oc-card", &at);
            w.el("span", "oc-l", &c.title);
            if let Some(sub) = c.subtitle.as_deref().filter(|x| !x.is_empty()) {
                w.el("small", "oc-s", sub);
            }
            w.close("button");
            w.close("li");
        }
        w.close("ol");
    }
    w.close("section");
}
