use serde_json::Value;

use crate::site::write::{badge, get, on, shown, W};

pub(super) fn row(w: &mut W<'_>, x: &Value, tie: &[(&str, &str)], note: (&str, &str), hidden: bool) {
    let name = shown(x.get("name"));
    let label = get(x, "label").map_or_else(|| name.clone(), String::from);
    let ticked = on(x, "on");
    let error = !get(x, "error").unwrap_or_default().is_empty();
    let row = format!("fd tk{}", if error { " err" } else { "" });
    w.open("div", &row, if hidden { &[("hidden", "")] } else { &[] });
    let mut tick = vec![("type", "checkbox"), ("aria-label", label.as_str())];
    if ticked {
        tick.push(("checked", ""));
    }
    w.open("input", "", &tick);
    w.open("span", "fl", &[]);
    w.el("span", "fk", &label);
    badge(w, "b-field__badge", x.get("badge"));
    if let Some(sub) = get(x, "sub") {
        w.el("span", "fu", sub);
    }
    w.close("span");
    w.open("span", "ta", &[]);
    let mut attrs: Vec<(&str, &str)> = vec![("name", &name), ("aria-label", &label)];
    attrs.extend_from_slice(tie);
    if error {
        attrs.push(("aria-invalid", "true"));
    }
    if !ticked {
        attrs.push(("disabled", ""));
    }
    super::plain::view(w, x, &attrs);
    w.el("span", note.0, note.1);
    w.close("span");
    w.close("div");
}
