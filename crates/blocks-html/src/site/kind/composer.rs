use serde::Deserialize;
use serde_json::Value;

use blocks_core::SeriesColour;

use crate::site::menu::{menu, On};
use crate::site::write::{fields, get, list, one, shown, Go, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let acts = b.get("acts");
    let act = |k: &str| acts.and_then(|a| get(a, k)).unwrap_or_default().to_string();
    w.open_block("div", "cmp", b, &[]);
    if b.get("working").is_some_and(|x| !x.is_null()) {
        w.open("div", "pill", &[]);
        w.el("span", "pt", "working");
        if !act("stop").is_empty() {
            w.submit("stop", "bad", b.get("id"), &act("stop"), &fields(&[b.get("values")]), &[]);
        }
        w.close("div");
    }
    for m in list(b, "queued").iter().filter(|m| m.is_object()) {
        let q = shown(m.get("q"));
        w.open("div", "qd", &[("data-q", &q)]);
        w.el("span", "qt", &shown(m.get("text")));
        let qv = fields(&[Some(&one("q", m.get("q")))]);
        w.submit("send now", "primary", b.get("id"), &act("steer"), &qv, &[]);
        w.btn("edit", "", &Go::Stay, &[], None);
        w.submit("remove", "bad", b.get("id"), &act("unqueue"), &qv, &[]);
        w.close("div");
    }
    let f = w.post(b.get("id"), &shown(b.get("action")), &fields(&[b.get("values")]));
    if get(b, "look") == Some("pill") {
        chips(w, b, &f);
        pill(w, b, &f, &act);
    } else {
        row(w, b, &f);
        chips(w, b, &f);
    }
    w.close("div");
}

fn add(w: &mut W<'_>, b: &Value, class: &str) {
    if let Some(items) = b.get("add").map(|a| list(a, "menu")).filter(|m| !m.is_empty()) {
        let on = On {
            block: b.get("id"),
            said: Some("More"),
            bare: false,
        };
        menu(w, "add", "+", items, class, &on);
    } else {
        w.btn("+", class, &Go::Stay, &[("aria-label", "attach")], None);
        w.open("input", "", &[("type", "file"), ("multiple", ""), ("hidden", "")]);
    }
}

fn row(w: &mut W<'_>, b: &Value, f: &str) {
    w.open("div", "cr", &[]);
    add(w, b, "");
    field(w, b, f, "");
    let label = if b.get("working").is_some_and(|x| !x.is_null()) {
        "queue".into()
    } else {
        shown(b.get("label"))
    };
    let said = if label.is_empty() { "send" } else { &label };
    w.btn(
        &label,
        "primary",
        &Go::Post(f.into(), shown(b.get("action"))),
        &[("aria-label", said)],
        None,
    );
    w.close("div");
}

fn pill(w: &mut W<'_>, b: &Value, f: &str, act: &dyn Fn(&str) -> String) {
    let values = fields(&[b.get("values")]);
    let typed = values.get("text").and_then(Value::as_str).unwrap_or_default().to_string();
    w.open("div", "cr cpr as-surface", &[]);
    add(w, b, "cpa");
    field(w, b, f, &typed);
    let (mic, call) = (act("mic"), act("call"));
    if !mic.is_empty() {
        w.submit("mic", "cpm", b.get("id"), &mic, &values, &[("aria-label", "Dictate")]);
    }
    let calls = typed.trim().is_empty() && !call.is_empty();
    let (said, action, morph) = if calls {
        ("Call", call, "call")
    } else {
        ("Send", shown(b.get("action")), "send")
    };
    let form = if calls { w.post(b.get("id"), &action, &values) } else { f.into() };
    let at = [
        ("aria-label", said),
        ("type", "submit"),
        ("form", form.as_str()),
        ("data-action", action.as_str()),
        ("data-morph", morph),
    ];
    w.open("button", "primary cpg", &at);
    for (cls, word) in [("cpc", "call"), ("cps", "send")] {
        w.open("span", cls, &[("aria-hidden", "true")]);
        w.text(word);
        w.close("span");
    }
    w.close("button");
    w.close("div");
}

fn field(w: &mut W<'_>, b: &Value, f: &str, typed: &str) {
    let hint = shown(b.get("placeholder"));
    let caret = b
        .get("caret")
        .and_then(|c| SeriesColour::deserialize(c).ok())
        .and_then(|c| c.index())
        .map(|k| format!("caret-color:var(--cat-{k})"));
    let mut at = vec![("name", "text"), ("rows", "1"), ("placeholder", hint.as_str()), ("form", f)];
    if let Some(c) = &caret {
        at.push(("style", c));
    }
    w.open("textarea", "", &at);
    w.text(typed);
    w.close("textarea");
}

fn chips(w: &mut W<'_>, b: &Value, f: &str) {
    let chips: Vec<&Value> = list(b, "chips").iter().filter(|c| c.is_object()).collect();
    if chips.is_empty() {
        return;
    }
    w.open("div", "pk", &[]);
    for ch in chips {
        let n = shown(ch.get("name"));
        let cur = shown(ch.get("cur"));
        let icon = get(ch, "icon").filter(|i| !i.is_empty());
        if let Some(i) = icon {
            w.open("span", "pkc", &[]);
            w.open("span", "pki", &[("aria-hidden", "true")]);
            w.text(i);
            w.close("span");
        }
        if let Some(model) = b
            .get("acts")
            .and_then(|a| get(a, "model"))
            .filter(|a| !a.is_empty() && list(ch, "all").is_empty())
        {
            let values = fields(&[b.get("values"), Some(&one("open", ch.get("name")))]);
            w.submit(
                if cur.is_empty() { &n } else { &cur },
                "",
                b.get("id"),
                model,
                &values,
                &[],
            );
        } else {
            w.open("select", "", &[("aria-label", &n), ("name", &n), ("form", f)]);
            if cur.is_empty() {
                w.option("", &n, true);
            }
            for o in list(ch, "all").iter().map(|o| shown(Some(o))) {
                w.option(&o, &o, o == cur);
            }
            w.close("select");
        }
        if icon.is_some() {
            w.close("span");
        }
    }
    w.close("div");
}
