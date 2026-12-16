use serde_json::Value;

use crate::site::write::{get, list, W};
use blocks_core::image_url;

pub(super) fn class(b: &Value, cls: &str) -> String {
    if b.get("backdrop").is_some_and(Value::is_object) {
        format!("{cls} has-bd")
    } else {
        cls.into()
    }
}

fn spot(s: Option<&Value>, x: &str, y: &str) -> String {
    let n = |k: &str| s.and_then(|s| s.get(k)).and_then(Value::as_u64);
    match (n("x"), n("y")) {
        (Some(a), Some(b)) => format!("--{x}:{a};--{y}:{b};"),
        _ => String::new(),
    }
}

fn frame(w: &mut W<'_>, src: Option<&str>, name: &str) {
    let Some(src) = src.map(str::trim).filter(|s| image_url(s)) else {
        return;
    };
    let mut at = vec![("src", src), ("alt", ""), ("aria-hidden", "true"), ("data-frame", name)];
    if name != "rest" {
        at.push(("hidden", ""));
    }
    w.open("img", "", &at);
}

fn item(w: &mut W<'_>, it: &Value) {
    let image = it.get("image").unwrap_or(&Value::Null);
    let compact = it.get("compact");
    let depth = it.get("depth").and_then(Value::as_u64).unwrap_or_default();
    let land = it.get("land");
    let land_x = land.and_then(|l| l.get("x")).and_then(Value::as_u64);
    let land_x = land_x.map(|x| format!("--lx:{x};")).unwrap_or_default();
    let style = format!(
        "{}{}--depth:{depth};{land_x}",
        spot(it.get("at"), "x", "y"),
        spot(compact, "cx", "cy")
    );
    let mut at = vec![("style", style.as_str())];
    at.extend(land.and_then(|l| get(l, "on")).map(|on| ("data-land", on)));
    at.extend(get(image, "faces").map(|f| ("data-faces", f)));
    if compact.is_none_or(Value::is_null) {
        at.push(("data-wide", ""));
    }
    w.open("div", "bd-i", &at);
    frame(w, get(image, "rest"), "rest");
    for l in list(image, "looks") {
        frame(w, get(l, "src"), get(l, "toward").unwrap_or_default());
    }
    frame(w, get(image, "blink"), "blink");
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Some(bd) = b.get("backdrop").filter(|v| v.is_object()) else {
        return;
    };
    w.open(
        "div",
        "bd",
        &[("role", "img"), ("aria-label", get(bd, "label").unwrap_or_default())],
    );
    for it in list(bd, "items") {
        item(w, it);
    }
    w.close("div");
}
