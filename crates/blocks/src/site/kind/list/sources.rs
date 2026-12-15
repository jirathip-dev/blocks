use serde_json::Value;

use super::super::tree::{go_open, tap_of};
use crate::site::write::{get, list, shown, Go, W};

fn title(w: &mut W<'_>, r: &Value) {
    let text = shown(r.get("title"));
    let Some(t) = r.get("tap").filter(|t| t.is_object()) else {
        return w.el("span", "srct", &text);
    };
    let tap = tap_of(r.get("id"), t);
    let go = w.tap(Some(&tap), r.get("id"));
    let mark = if matches!(go, Go::Url(_)) { "↗" } else { "›" };
    let tag = go_open(w, &go, "srct tap", true, "button");
    w.text(&text);
    w.open("span", "srcx", &[("aria-hidden", "true")]);
    w.text(mark);
    w.close("span");
    w.close(tag);
}

fn entry(w: &mut W<'_>, r: &Value, n: usize, id: Option<&str>) {
    let anchor = id.map(|i| format!("{i}-{n}"));
    let at: Vec<(&str, &str)> = anchor.as_deref().map(|a| ("id", a)).into_iter().collect();
    w.open("li", "srci", &at);
    w.open("span", "srcn", &[("aria-hidden", "true")]);
    w.text(&n.to_string());
    w.close("span");
    w.open("div", "srcm", &[]);
    title(w, r);
    for (k, cls) in [("subtitle", "srcs"), ("body", "srcb")] {
        if let Some(s) = get(r, k).filter(|s| !s.is_empty()) {
            w.el("span", cls, s);
        }
    }
    w.close("div");
    w.close("li");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let id = get(b, "id").filter(|i| !i.is_empty());
    w.open_block("div", "srcw", b, &[]);
    w.open("ol", "srcl", &[]);
    for (k, r) in list(b, "rows").iter().filter(|r| get(r, "type") == Some("row")).enumerate() {
        entry(w, r, k + 1, id);
    }
    w.close("ol");
    w.close("div");
}
