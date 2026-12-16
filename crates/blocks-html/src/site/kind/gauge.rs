use serde_json::Value;

use super::fallback;
use crate::site::write::W;
use blocks_core::{Gauge, GaugeSide};

fn dial(w: &mut W<'_>, tag: &str, name: &str, value: Option<u8>, says: &str, face: &str) {
    let now = value.map(|v| v.min(100).to_string());
    let style = value.map(|v| format!("--fraction:{}", f64::from(v.min(100)) / 100.0));
    let named = format!("{name}, {says}");
    let attrs: Vec<(&str, &str)> = match (&now, &style) {
        (Some(n), Some(s)) => vec![
            ("style", s),
            ("role", "meter"),
            ("aria-label", name),
            ("aria-valuemin", "0"),
            ("aria-valuemax", "100"),
            ("aria-valuenow", n),
            ("aria-valuetext", says),
        ],
        _ => vec![("role", "img"), ("aria-label", &named)],
    };
    w.open(tag, "gd", &attrs);
    w.el("i", face, "");
}

fn side(w: &mut W<'_>, s: &GaugeSide) {
    w.open("li", "", &[]);
    dial(w, "span", &s.label, s.value, &s.reading(), "gf as-gauge");
    w.close("span");
    w.el("span", "gn", &s.label);
    w.el("b", "", &s.figure());
    if let Some(sub) = s.sub.as_deref().filter(|x| !x.is_empty()) {
        w.el("span", "m", sub);
    }
    w.close("li");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(g) = serde_json::from_value::<Gauge>(b.clone()) else {
        return fallback(w, b);
    };
    w.open_block("div", "gg as-surface", b, &[]);
    w.el("div", "gt b-gauge__title as-title-label", &g.title);
    w.open("div", "gb", &[]);
    w.open("div", "gm", &[]);
    let says = g.reading().unwrap_or_else(|| g.empty_text().into());
    dial(w, "div", &g.title, g.value, &says, "gf as-gauge primary");
    w.el("b", "b-gauge__value", &g.number());
    w.close("div");
    if g.value.is_none() {
        w.el("div", "ge", g.empty_text());
    } else if let Some(marks) = g.marks.as_ref().filter(|m| !m.is_empty()) {
        let on = g.mark().map(|m| m.at);
        w.open("ol", "gk", &[]);
        for m in marks {
            if Some(m.at) == on {
                w.open("li", "on", &[("aria-current", "true")]);
                w.text(&m.label);
                w.close("li");
            } else {
                w.el("li", "", &m.label);
            }
        }
        w.close("ol");
    }
    w.close("div");
    if let Some(sides) = g.sides.as_ref().filter(|s| !s.is_empty()) {
        w.open("ul", "gs", &[]);
        for s in sides {
            side(w, s);
        }
        w.close("ul");
    }
    w.close("div");
    w.close("div");
}
