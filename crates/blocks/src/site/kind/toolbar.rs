use serde_json::{Map, Value};

use crate::site::menu::{menu, On};
use crate::site::write::{get, list, ticked, W};

const SLOTS: [&str; 3] = ["start", "center", "end"];

fn low(i: &Value) -> &'static str {
    if get(i, "priority") == Some("low") {
        " low"
    } else {
        ""
    }
}

fn status(w: &mut W<'_>, i: &Value, b: &Value) {
    let label = get(i, "label").unwrap_or_default();
    let tap = i.get("tap").filter(|t| t.is_object());
    let go = w.tap(tap, b.get("id"));
    let cls = format!("tsi{}{}", if tap.is_some() { " tap" } else { "" }, low(i));
    let (tag, at): (&str, Vec<(&str, &str)>) = match &go {
        crate::site::write::Go::Url(u) => ("a", vec![("href", u.as_str()), ("target", "_blank"), ("rel", "noopener")]),
        _ => ("span", vec![]),
    };
    w.open(tag, &cls, &at);
    if let Some(t) = get(i, "tone") {
        w.open("i", &format!("tsd {t}"), &[("aria-hidden", "true")]);
        w.close("i");
    }
    w.el("span", "tsl", label);
    if i.get("value").is_some_and(|v| !v.is_null()) {
        ticked(w, "span", "tsv", i.get("value"));
    }
    w.close(tag);
}

fn act_of(i: &Value) -> Value {
    let mut a = Map::new();
    for k in ["label", "icon", "tap", "confirm", "menu", "style", "pressed"] {
        if let Some(v) = i.get(k).filter(|v| !v.is_null()) {
            a.insert(k.into(), v.clone());
        }
    }
    Value::Object(a)
}

fn folded(i: &Value) -> Vec<Value> {
    let group = list(i, "group");
    if group.is_empty() {
        vec![act_of(i)]
    } else {
        group.iter().flat_map(folded).collect()
    }
}

fn item(w: &mut W<'_>, i: &Value, b: &Value) {
    let label = get(i, "label").unwrap_or_default();
    let ic = if get(i, "icon").is_some() { " ic" } else { "" };
    let cls = format!("tli {}{ic}{}", get(i, "style").unwrap_or_default(), low(i));
    let cls = cls.split_whitespace().collect::<Vec<_>>().join(" ");
    let group = list(i, "group");
    if !group.is_empty() {
        w.open("div", &format!("b-btng tlg{}", low(i)), &[("role", "group"), ("aria-label", label)]);
        for g in group {
            item(w, g, b);
        }
        w.close("div");
        return;
    }
    let acts = list(i, "menu");
    if !acts.is_empty() && i.get("tap").is_none_or(Value::is_null) {
        menu(w, &format!("tb-{}", get(i, "id").unwrap_or(label)), label, acts, &cls, &On { block: b.get("id"), said: Some(label) });
        return;
    }
    let mut at: Vec<(&str, &str)> = vec![];
    if !ic.is_empty() {
        at.push(("aria-label", label));
    }
    w.act(&act_of(i), &cls, b.get("id"), &at);
    if i.get("value").is_some_and(|v| !v.is_null()) {
        ticked(w, "span", "tlv", i.get("value"));
    }
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let quiet = get(b, "style") == Some("status");
    w.open_block("div", if quiet { "tlb st" } else { "tlb" }, b, &[]);
    let fold: Vec<Value> = SLOTS
        .iter()
        .flat_map(|s| list(b, s))
        .filter(|i| get(i, "priority") == Some("low"))
        .flat_map(folded)
        .collect();
    let more = list(b, "overflow");
    for slot in SLOTS {
        let items = list(b, slot);
        if slot == "center" && items.is_empty() {
            continue;
        }
        w.open("div", &format!("tls {slot}"), &[]);
        for i in items {
            if quiet {
                status(w, i, b);
            } else {
                item(w, i, b);
            }
        }
        if slot == "end" && !quiet {
            let said = format!("More: {}", get(b, "label").unwrap_or_default());
            let on = On { block: b.get("id"), said: Some(&said) };
            menu(w, "more", "⋯", more, if fold.is_empty() { "tlo" } else { "tlo wide" }, &on);
            if !fold.is_empty() {
                let all: Vec<Value> = fold.iter().chain(more).cloned().collect();
                menu(w, "fold", "⋯", &all, "tlo fold", &on);
            }
        }
        w.close("div");
    }
    w.close("div");
}
