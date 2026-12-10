use serde_json::{Map, Value};

use crate::site::write::{get, Go, W};

const KEYS: [(&str, &str); 11] = [
    ("esc", "esc"),
    ("tab", "tab"),
    ("ctrl", "ctrl"),
    ("←", "left"),
    ("↑", "up"),
    ("↓", "down"),
    ("→", "right"),
    ("/", "/"),
    ("|", "|"),
    ("~", "~"),
    ("-", "-"),
];

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    w.open_block("div", "keys", b, &[]);
    let action = get(b, "action").unwrap_or_default();
    for (label, key) in KEYS {
        if key == "ctrl" {
            w.btn(label, "key", &Go::Stay, &[("aria-label", key), ("aria-pressed", "false")], None);
        } else {
            let mut v = Map::new();
            v.insert("key".into(), key.into());
            v.insert("ctrl".into(), false.into());
            w.submit(label, "key", b.get("id"), action, &v, &[("aria-label", key)]);
        }
    }
    w.close("div");
}
