use serde_json::Value;

use super::kids;
use crate::site::write::{get, list, W};

fn glyph(state: &str) -> &'static str {
    match state {
        "running" => "↻",
        "done" => "✓",
        "failed" => "✕",
        _ => "•",
    }
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let opens = get(b, "body").is_some() || b.get("blocks").is_some_and(Value::is_array);
    let busy: &[(&str, &str)] = if get(b, "state") == Some("running") {
        &[("aria-busy", "true")]
    } else {
        &[]
    };
    w.open_block("div", if opens { "tol has" } else { "tol" }, b, busy);
    if super::settle::open(w, b) {
        head_and_body(w, b, opens);
    }
    super::settle::close(w, b);
    w.close("div");
}

fn head_and_body(w: &mut W<'_>, b: &Value, opens: bool) {
    let name = get(b, "name").unwrap_or_default();
    let body = get(b, "body");
    if opens {
        w.open("details", "", &[]);
        w.open("summary", "toh", &[("aria-label", name)]);
    } else {
        w.open("div", "toh", &[]);
    }
    w.open("i", "tog", &[("aria-hidden", "true")]);
    w.text(glyph(get(b, "state").unwrap_or_default()));
    w.close("i");
    w.el("span", "ton b-tool__name", name);
    w.el("span", "tos b-tool__summary", get(b, "summary").unwrap_or_default());
    if opens {
        w.el("span", "toc", "›");
        w.close("summary");
        w.open("div", "tov", &[]);
        if let Some(body) = body {
            w.el("pre", "tob b-tool__body", body);
        }
        kids(w, list(b, "blocks"));
        w.close("div");
        w.close("details");
    } else {
        w.close("div");
    }
}
