use serde_json::{Map, Value};

use super::kids;
use crate::site::write::{get, list, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let anchor: Vec<_> = get(b, "id").map(|i| ("id", i)).into_iter().collect();
    w.open_block("section", "sec", b, &anchor);
    let fold = b.get("fold").and_then(|f| f.get("open")).and_then(Value::as_bool);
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
    kids(w, list(b, "blocks"));
    if let Some(f) = get(b, "footer").filter(|f| !f.is_empty()) {
        w.el("p", "m foot", f);
    }
    w.close("section");
}
