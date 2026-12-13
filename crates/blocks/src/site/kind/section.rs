use serde_json::{Map, Value};

use super::kids;
use crate::site::write::{get, list, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let mut attrs: Vec<_> = get(b, "id").map(|i| ("id", i)).into_iter().collect();
    let style = b.get("column").map(column_style);
    attrs.extend(style.as_deref().map(|s| ("style", s)));
    let cols = b.get("columns") == Some(&Value::Bool(true));
    w.open_block("section", if cols { "sec cl" } else { "sec" }, b, &attrs);
    let fold = b.get("fold").and_then(|f| f.get("open")).and_then(Value::as_bool);
    let bar = list(b, "bar");
    if !bar.is_empty() {
        w.open("div", "sbar", &[]);
        for a in bar.iter().filter(|a| a.is_object()) {
            super::screen::pressed(w, a, "scr-rnd", true);
        }
        w.close("div");
    }
    if let Some(head) = get(b, "header").filter(|h| !h.is_empty()) {
        let k = match head.split(' ').next().unwrap_or_default() {
            "waiting" | "blocked" => "needs",
            "in" => "working",
            other => other,
        };
        let sh = match k {
            "needs" => "r",
            "working" => "g",
            _ => "",
        };
        match fold {
            Some(open) => {
                w.open("h3", &format!("sh {sh}"), &[]);
                let v = Map::from_iter([("open".into(), Value::Bool(!open))]);
                let at = [("aria-expanded", if open { "true" } else { "false" })];
                w.label = "as-header-label";
                w.submit(head, "sf", b.get("id"), "fold", &v, &at);
                w.close("h3");
            }
            None => w.el("h3", &format!("sh as-header-label {sh}"), head),
        }
    }
    if fold == Some(false) {
        return w.close("section");
    }
    if cols {
        w.open("div", "cols", &[]);
        kids(w, list(b, "blocks"));
        w.close("div");
    } else {
        kids(w, list(b, "blocks"));
    }
    if let Some(f) = get(b, "footer").filter(|f| !f.is_empty()) {
        w.el("p", "m foot", f);
    }
    if let Some(f) = b.get("foot").filter(|f| f.is_object()) {
        w.open("div", "sfoot", &[]);
        for (k, cls, round) in [("profile", "sfp", false), ("quick", "scr-rnd", true)] {
            if let Some(a) = f.get(k).filter(|a| a.is_object()) {
                super::screen::pressed(w, a, cls, round);
            }
        }
        w.close("div");
    }
    w.close("section");
}

fn column_style(c: &Value) -> String {
    let px = |k: &str| c.get(k).and_then(Value::as_u64);
    let mut out = match px("width") {
        Some(w) => format!("--cw:{w}px;--cg:0;"),
        None => format!("--cg:{};", px("fill").unwrap_or(1)),
    };
    if let Some(m) = px("min").or_else(|| px("width")) {
        out += &format!("--cm:{m}px;");
    }
    if let Some(m) = px("max") {
        out += &format!("--cx:{m}px;");
    }
    out
}
