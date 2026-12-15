use serde_json::Value;

use super::kids_of;

mod feed;
mod sources;
use crate::site::write::{get, list, on, shown, W};

fn unread(w: &W<'_>, r: &Value) -> Option<String> {
    let n = r.get("badge").map(|b| shown(b.get("text"))).filter(|n| !n.is_empty())?;
    Some(w.locale.word("unread").replace("{n}", &n))
}

pub(super) fn empty_val(w: &mut W<'_>, e: &Value, block_id: Option<&Value>) {
    if let Some(s) = e.as_str() {
        w.el("p", "empty", s);
        return;
    }
    if !e.is_object() {
        return;
    }
    w.open("div", "empty empty-rich", &[]);
    if let Some(ic) = get(e, "icon").map(str::trim).filter(|s| !s.is_empty()) {
        super::row::icon_tile(w, ic, get(e, "tone"), false, " em-it");
    }
    if let Some(t) = get(e, "title").filter(|s| !s.is_empty()) {
        w.el("p", "empty-t", t);
    }
    if let Some(d) = get(e, "detail").filter(|s| !s.is_empty()) {
        w.el("p", "empty-d", d);
    }
    if let Some(a) = e.get("action").filter(|a| a.is_object()) {
        let style = match get(a, "style") {
            Some("plain") => "",
            Some("destructive") => "destructive",
            _ => "primary",
        };
        w.open("div", "empty-a", &[]);
        w.act(a, style, block_id, &[]);
        w.close("div");
    }
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let rows = list(b, "rows");
    if get(b, "style") == Some("feed") && rows.iter().any(|r| get(r, "type") == Some("row")) {
        return feed::draw(w, b);
    }
    if get(b, "style") == Some("sources") && rows.iter().any(|r| get(r, "type") == Some("row")) {
        return sources::draw(w, b);
    }
    let wide = rows
        .iter()
        .filter(|r| get(r, "type") == Some("row"))
        .map(|r| super::row::drawn(r.get("figure")))
        .max()
        .unwrap_or_default();
    let pairs = get(b, "style") == Some("pairs");
    let faces = if pairs {
        let n = b.get("columns").and_then(Value::as_u64).unwrap_or(2).clamp(1, 3);
        format!("--cols:{n}")
    } else {
        format!("--faces:{wide}")
    };
    let across = on(b, "across");
    let cls = match (pairs, across) {
        (true, _) => "list prs",
        (_, true) => "list across",
        _ => "list",
    };
    let mut at: Vec<(&str, &str)> = vec![];
    if wide > 1 || pairs {
        at.push(("style", &faces));
    }
    if !across && crate::kind::windowed(b.get("virtualize").and_then(Value::as_bool), rows.len()) {
        at.push(("data-virtual", "true"));
    }
    w.open_block("div", cls, b, &at);
    if rows.is_empty() {
        if let Some(e) = b.get("empty").filter(|e| e.is_string() || e.is_object()) {
            empty_val(w, e, b.get("id"));
        }
    }
    if across {
        for r in rows.iter().filter(|r| r.is_object()) {
            w.listed = true;
            w.tile = (get(r, "type") == Some("row") && get(r, "id").is_some())
                .then(|| unread(w, r))
                .flatten();
            super::block(w, r);
        }
    } else {
        kids_of(w, rows, true, true);
    }
    w.close("div");
}
