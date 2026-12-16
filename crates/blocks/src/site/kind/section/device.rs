use serde_json::Value;

use super::super::kids;
use crate::site::write::{get, list, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value, window: bool) {
    let mut cls = String::from(if window { "dev window" } else { "dev phone" });
    if b.get("first") == Some(&Value::Bool(true)) {
        cls.push_str(" first");
    }
    if get(b, "anchor") == Some("end") {
        cls.push_str(" end");
    }
    w.open_block("div", &cls, b, &[]);
    if window {
        w.open("div", "dev-h", &[]);
        w.open("span", "dev-d", &[("aria-hidden", "true")]);
        for _ in 0..3 {
            w.el("i", "", "");
        }
        w.close("span");
    } else {
        w.open("i", "dev-n", &[("aria-hidden", "true")]);
        w.close("i");
        w.open("div", "dev-h", &[]);
    }
    w.el("span", "dev-t", get(b, "header").unwrap_or_default());
    w.close("div");
    w.open("div", "dev-s", &[]);
    w.open("div", "dev-k", &[]);
    kids(w, list(b, "blocks"));
    w.close("div");
    w.close("div");
    w.close("div");
}
