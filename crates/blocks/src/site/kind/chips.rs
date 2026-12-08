use serde_json::Value;

use crate::site::write::{fields, list, one, shown, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    w.open_block("div", "chips", b, &[]);
    let sel = match b.get("selected") {
        Some(Value::Array(all)) => all.as_slice(),
        Some(v) => std::slice::from_ref(v),
        None => &[],
    };
    for o in list(b, "options").iter().filter(|o| o.is_object()) {
        let v = o.get("value").cloned().unwrap_or(Value::Null);
        let pressed = sel.contains(&v);
        let at = [("aria-pressed", if pressed { "true" } else { "false" })];
        let v = fields(&[b.get("values"), o.get("values"), Some(&one(&shown(b.get("name")), Some(&v)))]);
        let (label, cls) = (shown(o.get("label")), if pressed { "on as-tint" } else { "" });
        w.label = "as-chip-label";
        w.submit(&label, cls, b.get("id"), &shown(b.get("action")), &v, &at);
    }
    w.close("div");
}
