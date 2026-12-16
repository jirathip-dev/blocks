mod trail;

use serde_json::Value;

use crate::site::write::{get, link, list, on, shown, W};
use blocks_core::theme::icon;

fn nav_link(w: &mut W<'_>, l: &Value, cls: &str) {
    let href = link(l, "href");
    let tag = if href.is_some() { "a" } else { "span" };
    let mut at: Vec<(&str, &str)> = href.map(|h| ("href", h)).into_iter().collect();
    if on(l, "current") {
        at.push(("aria-current", "page"));
    }
    w.open(tag, cls, &at);
    if let Some(i) = get(l, "icon").and_then(icon) {
        w.raw(&i.svg(""));
    } else if let Some(icon) = get(l, "icon").filter(|i| !i.is_empty()) {
        w.open("i", "", &[("aria-hidden", "true")]);
        w.text(icon);
        w.close("i");
    }
    w.text(&shown(l.get("label")));
    super::sidebar::badge(w, l);
    w.close(tag);
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    if get(b, "variant") == Some("trail") {
        return trail::draw(w, b);
    }
    if get(b, "variant") != Some("bar") {
        return super::sidebar::draw(w, b);
    }
    w.open_block("nav", "nav", b, &[]);
    if let Some(brand) = b.get("brand").filter(|l| l.is_object()) {
        nav_link(w, brand, "brand");
    }
    let items = list(b, "groups").iter().flat_map(|g| list(g, "links"));
    for l in items.chain(list(b, "footer")).filter(|l| l.is_object()) {
        nav_link(w, l, "");
    }
    w.close("nav");
}
