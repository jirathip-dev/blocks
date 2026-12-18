use serde_json::Value;

use super::super::kids;
use super::super::tree::{go_open, tap_of, tone_word};
use blocks_core::slot;
use crate::site::write::{badge_span, get, link, list, on, shown, ticked, W};

fn node(w: &mut W<'_>, i: &Value, compact: bool) {
    let t = get(i, "tone").unwrap_or("mute");
    let svg = if compact {
        None
    } else {
        get(i, "icon").and_then(blocks_core::theme::icon)
    };
    let cls = if svg.is_some() {
        format!("fdn {t} ic")
    } else {
        format!("fdn {t}")
    };
    w.open("span", "fdr", &[]);
    w.open("i", &cls, &[("role", "img"), ("aria-label", tone_word(t))]);
    if let Some(s) = svg {
        w.raw(&s.svg(""));
    }
    w.close("i");
    w.close("span");
}

fn actor(w: &mut W<'_>, a: &Value, compact: bool) {
    let name = shown(a.get("name"));
    w.open("span", "feed-author", &[]);
    if !compact {
        let who = format!("--who:var(--cat-{})", slot(&name));
        let at = [("aria-hidden", "true"), ("style", who.as_str())];
        let svg = if get(a, "avatar").is_some_and(|s| !s.is_empty()) {
            None
        } else {
            get(a, "icon").and_then(blocks_core::theme::icon)
        };
        match (link(a, "avatar"), svg) {
            (Some(src), _) => {
                w.open("span", "fdav", &at);
                w.open("img", "", &[("src", src), ("alt", "")]);
            }
            (None, Some(s)) => {
                w.open("span", "fdav ic", &at);
                w.raw(&s.svg(""));
            }
            (None, None) => {
                w.open("span", "fdav", &at);
                w.text(&name.trim().chars().next().map(String::from).unwrap_or_default());
            }
        }
        w.close("span");
    }
    w.el("span", "fdan", &name);
    w.close("span");
}

fn meta(i: &Value) -> String {
    let lines = list(i, "meta").iter().map(|m| m.as_str().map_or_else(|| shown(m.get("text")), String::from));
    lines.filter(|m| !m.is_empty()).collect::<Vec<_>>().join(" · ")
}

fn title(w: &mut W<'_>, i: &Value) {
    let text = shown(i.get("title"));
    let Some(t) = i.get("tap").filter(|t| t.is_object()) else {
        return w.el("span", "fdt", &text);
    };
    let tap = tap_of(i.get("id"), t);
    let go = w.tap(Some(&tap), i.get("id"));
    let tag = go_open(w, &go, "fdt tap", true, "button");
    w.text(&text);
    w.open("span", "fdtc", &[("aria-hidden", "true")]);
    w.text("›");
    w.close("span");
    w.close(tag);
}

fn detail(w: &mut W<'_>, i: &Value) {
    let blocks = list(i, "detail");
    if blocks.is_empty() {
        return;
    }
    let opened: &[(&str, &str)] = if on(i, "open") { &[("open", "")] } else { &[] };
    w.open("div", "fdd", &[]);
    w.open("details", "", opened);
    w.open("summary", "fdx", &[]);
    if let Some(s) = blocks_core::theme::icon("chevron-left") {
        w.raw(&s.svg(""));
    }
    w.el("span", "", get(i, "detail_label").filter(|s| !s.is_empty()).unwrap_or("Details"));
    w.close("summary");
    w.open("div", "fdp", &[]);
    kids(w, blocks);
    w.close("div");
    w.close("details");
    w.close("div");
}

fn entry(w: &mut W<'_>, i: &Value, compact: bool) {
    let mut entry = i.clone();
    if let Some(o) = entry.as_object_mut() {
        o.remove("tap");
    }
    w.open_block("div", &format!("fdi {}", get(i, "tone").unwrap_or("mute")), &entry, &[]);
    node(w, i, compact);
    w.open("div", "fdm", &[]);
    w.open("div", "fdh", &[]);
    if let Some(a) = i.get("actor").filter(|a| a.is_object()) {
        actor(w, a, compact);
    }
    title(w, i);
    if let Some(badge) = i.get("badge").filter(|v| !v.is_null()) {
        badge_span(w, "fdbd", badge);
    }
    if let Some(t) = i.get("time").filter(|v| !v.is_null()) {
        ticked(w, "span", "fdtm", Some(t));
    }
    w.close("div");
    let m = meta(i);
    if !m.is_empty() && !compact {
        w.el("div", "fdmt", &m);
    }
    if let Some(body) = get(i, "body").filter(|s| !s.is_empty()) {
        w.el("p", "fdb", body);
    }
    detail(w, i);
    w.close("div");
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let compact = get(b, "density") == Some("compact");
    w.open_block("div", if compact { "fdw compact" } else { "fdw" }, b, &[]);
    let url = link(b, "more");
    w.open("div", if url.is_some() { "fdl more" } else { "fdl" }, &[]);
    for i in list(b, "rows").iter().filter(|i| get(i, "type") == Some("row")) {
        entry(w, i, compact);
    }
    w.close("div");
    if let Some(u) = url {
        w.open("div", "fdmo", &[]);
        w.open("i", "fdmd", &[("aria-hidden", "true")]);
        w.close("i");
        w.open("a", "fdmb", &[("href", u), ("target", "_blank"), ("rel", "noopener")]);
        w.text("Load earlier…");
        w.close("a");
        w.close("div");
    }
    w.close("div");
}
