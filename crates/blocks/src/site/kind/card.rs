use serde_json::Value;

use super::kids;
use crate::site::write::{badge, badge_inline, fields, get, list, one, shown, ticked, toned, W};

fn draw_fold(w: &mut W<'_>, fold: &Value) {
    w.open(
        "div",
        "fold",
        &[("tabindex", "0"), ("role", "button"), ("aria-expanded", "false")],
    );
    w.el("span", "fl", &shown(fold.get("line")));
    if let Some(m) = fold.get("main").filter(|m| m.is_object()) {
        let v = fields(&[m.get("values"), Some(&one("choice", m.get("value")))]);
        w.submit(
            &shown(m.get("label")),
            "main",
            m.get("block"),
            &shown(m.get("action")),
            &v,
            &[],
        );
    }
    w.close("div");
}

fn draw_head(w: &mut W<'_>, b: &Value, dot: Option<&str>, mark: Option<&Value>, avatars: &[&str]) {
    w.open("div", "ch", &[]);
    if let Some(d) = dot {
        w.open("i", &format!("b-card__dot {d}"), &[("aria-hidden", "true")]);
        w.close("i");
    }
    w.el("b", "b-card__title as-title-label", &shown(b.get("title")));
    badge(w, "b-card__badge", mark);
    if let Some(m) = b.get("meta").filter(|v| !v.is_null()) {
        w.raw(" ");
        ticked(w, "span", "m", Some(m));
    }
    if !avatars.is_empty() {
        w.open("div", "b-card__avatars", &[]);
        for a in avatars {
            w.el("span", "b-card__avatar", a);
        }
        w.close("div");
    }
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let cls = format!("card as-surface {} k-{}", shown(b.get("tone")), shown(b.get("kind")));
    w.open_block("div", &cls, b, &[]);
    if let Some(fold) = b.get("fold").filter(|f| f.is_object()) {
        draw_fold(w, fold);
        w.close("div");
        return;
    }
    let mark = b.get("badge").filter(|v| !v.is_null());
    let titled = get(b, "title").is_some_and(|t| !t.is_empty());
    let dot = get(b, "dot").filter(|d| !d.is_empty());
    let avatars: Vec<&str> = list(b, "avatars")
        .iter()
        .filter_map(Value::as_str)
        .filter(|s| !s.is_empty())
        .collect();
    let badges: Vec<&Value> = list(b, "badges").iter().filter(|v| !v.is_null()).collect();
    let sub = b.get("subtitle").filter(|v| !v.is_null());
    if titled || mark.is_some() || dot.is_some() || !avatars.is_empty() {
        draw_head(w, b, dot, mark, &avatars);
    }
    if !badges.is_empty() {
        w.open("div", "b-card__badges", &[]);
        for l in &badges {
            badge_inline(w, "b-card__badge", l);
        }
        w.close("div");
    }
    if let Some(s) = sub {
        let (text, tone) = toned(Some(s));
        w.el("p", format!("m b-card__subtitle {tone}").trim_end(), &text);
    }
    let blocks = list(b, "blocks");
    let headed = titled || mark.is_some() || dot.is_some() || !avatars.is_empty() || !badges.is_empty() || sub.is_some();
    if b.get("divider") == Some(&Value::Bool(true)) && headed && !blocks.is_empty() {
        w.raw("<hr class=\"b-card__divider\">");
    }
    kids(w, blocks);
    let buttons = list(b, "buttons");
    if buttons.iter().any(Value::is_object) {
        w.open("div", "bar b-card__actions", &[]);
        kids(w, buttons);
        w.close("div");
    }
    w.close("div");
}
