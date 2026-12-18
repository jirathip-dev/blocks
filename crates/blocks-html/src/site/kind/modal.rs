use serde_json::{Map, Value};

use super::kids;
use crate::site::write::{get, list, on, shown, Go, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let raw = get(b, "variant")
        .filter(|v| ["alert", "tool", "side", "full"].contains(v))
        .unwrap_or("dialog");
    let scale = get(b, "size").filter(|s| ["standard", "wide", "full"].contains(s));
    let v = if raw == "dialog" && scale == Some("full") { "full" } else { raw };
    let wide = v == "dialog" && scale == Some("wide");
    let sheet = v == "side" && get(b, "phone") == Some("sheet");
    let mid = format!("{}-m", get(b, "id").unwrap_or("modal"));
    let message = get(b, "message");
    let mut at = vec![("open", ""), ("tabindex", "-1")];
    if v != "tool" {
        at.push(("aria-modal", "true"));
    }
    if v == "alert" && message.is_some() {
        at.push(("aria-describedby", &mid));
    }
    let cls = match v {
        "dialog" if wide => "dlg wide",
        "dialog" => "dlg",
        "full" => "fill",
        "side" if sheet => "side sheet",
        v => v,
    };
    w.open_block("dialog", &format!("md {cls}"), b, &at);
    let shut = format!("{}-x", get(b, "id").unwrap_or("modal"));
    w.open("form", "", &[("method", "dialog"), ("id", &shut)]);
    w.close("form");
    let shut = Go::Post(shut, String::new());
    head(w, b, v, wide, sheet, &shut);
    w.open("div", "mdb", &[]);
    if let Some(m) = message {
        w.open("p", "mdm", &[("id", &mid)]);
        w.text(m);
        w.close("p");
    }
    body(w, b, v);
    w.close("div");
    foot(w, b, v, &shut);
    if v == "tool" {
        let slider = [
            ("role", "slider"),
            ("tabindex", "0"),
            ("aria-label", "resize"),
            ("aria-valuemin", "280"),
            ("aria-valuenow", "360"),
            ("aria-valuetext", "360 by 440"),
        ];
        w.open("span", "mdz", &slider);
        w.close("span");
        w.open("span", "mde", &[("aria-hidden", "true")]);
        w.close("span");
    }
    w.close("dialog");
}

fn aside(x: &Value) -> bool {
    get(x, "type") == Some("section") && x.get("side").and_then(Value::as_bool) == Some(true)
}

fn body(w: &mut W<'_>, b: &Value, v: &str) {
    let all = list(b, "blocks");
    let n = all.iter().position(|x| !aside(x));
    let (start, rest) = n.map_or((all, &[][..]), |n| all.split_at(n));
    let end: Vec<Value> = rest.iter().filter(|x| aside(x)).cloned().collect();
    if v == "alert" || n.is_none() || (start.is_empty() && end.is_empty()) {
        return kids(w, all);
    }
    let main: Vec<Value> = rest.iter().filter(|x| !aside(x)).cloned().collect();
    w.open("div", "mdq", &[]);
    for (cls, bs) in [("mdq-s", start), ("mdq-m", &main[..]), ("mdq-e", &end[..])] {
        if cls == "mdq-m" || !bs.is_empty() {
            w.open("div", cls, &[]);
            kids(w, bs);
            w.close("div");
        }
    }
    w.close("div");
}

fn head(w: &mut W<'_>, b: &Value, v: &str, wide: bool, sheet: bool, shut: &Go) {
    let moves = v == "dialog" || v == "tool";
    let title = shown(b.get("title"));
    if v == "alert" {
        w.open("header", "mdh", &[]);
        w.el("span", "mdt", &title);
    } else {
        if (moves && !wide) || sheet {
            w.open("div", "mdk", &[("role", "button"), ("tabindex", "0"), ("aria-label", "close")]);
            w.close("div");
        }
        w.open("header", "mdh", &[]);
        if v == "tool" || (v == "dialog" && on(b, "drag")) {
            w.open("span", "mdg", &[("aria-hidden", "true")]);
            w.text("⋮⋮");
            w.close("span");
            w.open("span", "mdt", &[("tabindex", "0"), ("aria-roledescription", "movable heading")]);
            w.text(&title);
            w.close("span");
        } else {
            w.el("span", "mdt", &title);
        }
        if let Some(m) = get(b, "meta") {
            w.el("span", "mdu", m);
        }
        for a in list(b, "actions") {
            w.act(a, "mda", b.get("id"), &[]);
        }
        if v == "tool" {
            w.btn("–", "mdn", &Go::Stay, &[("aria-label", "minimise")], None);
        }
        w.btn("×", "mdx", shut, &[("aria-label", "close")], None);
    }
    w.close("header");
}

fn foot(w: &mut W<'_>, b: &Value, v: &str, shut: &Go) {
    let done = b.get("done").filter(|d| d.is_object());
    let ok = get(b, "ok")
        .or_else(|| done.and_then(|d| get(d, "label")))
        .or((v == "alert").then_some("ok"));
    let cancel = (ok.is_some() || v == "alert").then(|| get(b, "cancel")).flatten();
    let status = b.get("status").filter(|s| s.is_object());
    if cancel.is_some() || ok.is_some() || status.is_some() {
        w.open("footer", "mdf", &[]);
        if let Some(st) = status {
            super::screen::status(w, st);
        }
        if let Some(c) = cancel {
            w.btn(c, "mdc", shut, &[], None);
        }
        if let Some(ok) = ok {
            let action = done.and_then(|d| get(d, "action")).unwrap_or_default();
            let bad = b.get("destructive").and_then(Value::as_bool) == Some(true);
            w.submit(ok, if bad { "mdo bad" } else { "mdo" }, b.get("id"), action, &Map::new(), &[]);
        }
        w.close("footer");
    }
}
