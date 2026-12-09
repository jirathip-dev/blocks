use serde_json::Value;

use crate::site::write::{badge, get, link, list, shown, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    w.open_block("div", "imgs", b, &[]);
    for i in list(b, "items").iter().filter(|i| i.is_object()) {
        let alt = shown(i.get("alt"));
        w.open("figure", "b-images__item", &[]);
        if let Some(src) = link(i, "src") {
            w.open("a", "", &[("href", src), ("target", "_blank"), ("rel", "noopener")]);
            w.open("img", "", &[("src", src), ("alt", &alt), ("loading", "lazy")]);
            w.close("a");
        } else {
            w.el("span", "", &alt);
        }
        badge(w, "b-images__badge", i.get("badge"));
        if let Some(c) = get(i, "caption").filter(|c| !c.is_empty()) {
            w.el("figcaption", "m b-images__caption", c);
        }
        w.close("figure");
    }
    w.close("div");
}
