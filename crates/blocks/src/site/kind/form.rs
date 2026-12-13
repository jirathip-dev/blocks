use serde_json::Value;

use crate::site::write::{fields, get, list, on, shown, Go, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let cls = if b.get("submit").is_some_and(Value::is_object) && columns(b).is_none() && !on(b, "inline") {
        "form say"
    } else {
        "form as-surface"
    };
    form_of(w, b, cls, false);
}

fn columns(b: &Value) -> Option<u64> {
    b.get("columns").and_then(Value::as_u64).filter(|n| *n > 1)
}

pub(super) fn form_of(w: &mut W<'_>, b: &Value, cls: &str, bar: bool) {
    let submit = b.get("submit").filter(|s| s.is_object());
    let cls = if on(b, "inline") { format!("{cls} inline") } else { cls.to_owned() };
    match columns(b) {
        Some(n) => w.open_block("div", &format!("{cls} cols"), b, &[("style", &format!("--cols:{n}"))]),
        None => w.open_block("div", &cls, b, &[]),
    }
    let action = submit.and_then(|s| get(s, "action")).or_else(|| get(b, "action"));
    w.multipart = list(b, "fields").iter().any(|x| matches!(get(x, "type"), Some("upload" | "scan" | "signature")));
    let f = action.map(|a| w.post(b.get("id"), a, &fields(&[submit.and_then(|s| s.get("values"))])));
    w.multipart = false;
    let owner = f.clone().unwrap_or_default();
    let tie: &[(&str, &str)] = if f.is_some() { &[("form", &owner)] } else { &[] };
    let all = list(b, "fields");
    let solo = if !bar && submit.is_none() && all.len() == 1 { " solo" } else { "" };
    for x in all.iter().filter(|x| x.is_object()) {
        crate::site::field::field(w, x, tie, solo);
    }
    if let (Some(s), Some(f)) = (submit, f) {
        let beside = b.get("beside").filter(|a| a.is_object());
        let foot = match (bar, beside.is_some()) {
            (true, true) => "bar foot",
            (true, false) => "bar",
            (false, true) => "foot",
            (false, false) => "",
        };
        if !foot.is_empty() {
            w.open("div", foot, &[]);
        }
        if let Some(a) = beside {
            w.act(a, if get(a, "tone") == Some("bad") { "bad" } else { "" }, None, &[]);
        }
        let off: &[(&str, &str)] = if bar && on(s, "off") { &[("disabled", "")] } else { &[] };
        w.btn(
            &shown(s.get("label")),
            "",
            &Go::Post(f, action.unwrap_or_default().into()),
            off,
            None,
        );
        if !foot.is_empty() {
            w.close("div");
        }
    }
    w.close("div");
}
