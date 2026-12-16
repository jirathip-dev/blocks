use serde_json::{Map, Value};

use super::fallback;
use crate::site::write::{go_tag, Go, W};
use blocks_core::{Pagination, PageSlot};

fn filled(v: &Value, page: u32, size: u32) -> Value {
    match v {
        Value::String(s) => Value::String(s.replace("{page}", &page.to_string()).replace("{per_page}", &size.to_string())),
        Value::Object(o) => Value::Object(o.iter().map(|(k, x)| (k.clone(), filled(x, page, size))).collect()),
        Value::Array(a) => Value::Array(a.iter().map(|x| filled(x, page, size)).collect()),
        x => x.clone(),
    }
}

fn go(w: &mut W<'_>, b: &Value, p: &Pagination, page: u32) -> Go {
    let size = p.size();
    if let Some(t) = b.get("tap").filter(|t| t.is_object()) {
        let t = filled(t, page, size);
        return w.tap(Some(&t), b.get("id"));
    }
    let Some(action) = p.action.as_deref() else {
        return Go::Stay;
    };
    let mut v: Map<String, Value> = p.values.clone().unwrap_or_default();
    v.insert("page".into(), page.into());
    if p.per_page.is_some() {
        v.insert("per_page".into(), size.into());
    }
    Go::Post(w.post(b.get("id"), action, &v), action.into())
}

fn to(w: &mut W<'_>, b: &Value, p: &Pagination, page: u32, cls: &str, label: &str, text: &str) {
    let go = go(w, b, p, page);
    let mut at = vec![("aria-label", label)];
    let tag = go_tag(&go, &mut at);
    w.open(tag, cls, &at);
    w.text(text);
    w.close(tag);
}

fn step(w: &mut W<'_>, b: &Value, p: &Pagination, page: Option<u32>, label: &str, text: &str) {
    if let Some(n) = page {
        return to(w, b, p, n, "pnb", label, text);
    }
    w.open("button", "pnb", &[("type", "button"), ("aria-label", label), ("disabled", "")]);
    w.text(text);
    w.close("button");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(p) = serde_json::from_value::<Pagination>(b.clone()) else {
        return fallback(w, b);
    };
    let (at, n) = (p.at(), p.count());
    w.open_block("nav", "pnv", b, &[]);
    w.el("span", "pnr", &p.range());
    w.open("div", "pnl", &[]);
    step(w, b, &p, (at > 1).then(|| at - 1), "Previous page", "‹");
    w.open("ol", "pnn", &[]);
    for s in p.slots() {
        match s {
            PageSlot::Gap => {
                w.open("li", "pnz", &[("aria-hidden", "true")]);
                w.text("…");
            }
            PageSlot::Page(k) if k == at => {
                w.open("li", "", &[]);
                w.open("span", "pnp", &[("aria-current", "page")]);
                w.text(&k.to_string());
                w.close("span");
            }
            PageSlot::Page(k) => {
                w.open("li", "", &[]);
                to(w, b, &p, k, "pnp", &format!("Page {k}"), &k.to_string());
            }
        }
        w.close("li");
    }
    w.close("ol");
    w.el("span", "pno", &p.of());
    step(w, b, &p, (at < n).then(|| at + 1), "Next page", "›");
    w.close("div");
    if let Some(sizes) = p.sizes.as_deref().filter(|s| !s.is_empty()) {
        w.open("label", "pns", &[]);
        w.el("span", "", "Per page");
        w.open("select", "", &[("name", "per_page")]);
        for s in sizes {
            let v = s.to_string();
            w.option(&v, &v, *s == p.size());
        }
        w.close("select");
        w.close("label");
    }
    w.close("nav");
}
