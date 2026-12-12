use serde_json::Value;

use super::kids_of;
use crate::site::write::{get, list, on, shown, W};

fn unread(w: &W<'_>, r: &Value) -> Option<String> {
    let n = r.get("badge").map(|b| shown(b.get("text"))).filter(|n| !n.is_empty())?;
    Some(w.locale.word("unread").replace("{n}", &n))
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let rows = list(b, "rows");
    let wide = rows
        .iter()
        .filter(|r| get(r, "type") == Some("row"))
        .map(|r| super::row::drawn(r.get("figure")))
        .max()
        .unwrap_or_default();
    let faces = format!("--faces:{wide}");
    let at: &[(&str, &str)] = if wide > 1 { &[("style", &faces)] } else { &[] };
    let across = on(b, "across");
    w.open_block("div", if across { "list across" } else { "list" }, b, at);
    if let Some(e) = get(b, "empty").filter(|_| rows.is_empty()) {
        w.el("p", "empty", e);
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
        kids_of(w, rows, true);
    }
    w.close("div");
}
