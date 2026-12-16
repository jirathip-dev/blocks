use serde_json::Value;

use crate::site::write::{get, list, shown, W};

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let value = shown(x.get("value"));
    if let Some(all) = blocks_core::segments(x) {
        segmented(w, x, attrs, &value, &all);
        return;
    }
    if crate::site::write::on(x, "multi") {
        multi(w, x, attrs);
        return;
    }
    if blocks_core::picker_searched(x) {
        searched(w, x, attrs, &value);
        return;
    }
    w.open("select", "", attrs);
    if crate::site::write::on(x, "clear") {
        w.option("", "", value.is_empty());
    }
    for o in unique_options(x) {
        w.option(&o, &o, o == value);
    }
    w.close("select");
}

fn segmented(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)], value: &str, all: &[String]) {
    let label = get(x, "label").or_else(|| get(x, "name")).unwrap_or_default();
    w.open("span", "sg", &[]);
    w.open("span", "sgt", &[("role", "radiogroup"), ("aria-label", label)]);
    for o in all {
        let mut at = attrs.to_vec();
        at.extend([("type", "radio"), ("value", o.as_str())]);
        if o == value {
            at.push(("checked", ""));
        }
        w.open("label", "", &[]);
        w.open("input", "", &at);
        w.el("span", "", o);
        w.close("label");
    }
    w.close("span");
    w.close("span");
}

fn multi(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let picked: Vec<String> = list(x, "values").iter().map(|v| shown(Some(v))).collect();
    let mut at = attrs.to_vec();
    at.push(("multiple", ""));
    w.open("select", "", &at);
    let mut seen: Vec<String> = vec![];
    for o in picked
        .iter()
        .cloned()
        .chain(list(x, "options").iter().map(|o| shown(Some(o))))
    {
        if !o.is_empty() && !seen.contains(&o) {
            w.option(&o, &o, picked.contains(&o));
            seen.push(o);
        }
    }
    w.close("select");
}

fn searched(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)], value: &str) {
    let id = w.id("l");
    let hint = w.locale.word("pickFind").to_owned();
    let mut at = attrs.to_vec();
    at.extend([
        ("type", "text"),
        ("list", id.as_str()),
        ("value", value),
        ("placeholder", hint.as_str()),
        ("autocomplete", "off"),
    ]);
    w.open("input", "", &at);
    w.open("datalist", "", &[("id", id.as_str())]);
    for o in unique_options(x) {
        w.open("option", "", &[("value", o.as_str())]);
        w.close("option");
    }
    w.close("datalist");
}

fn unique_options(x: &Value) -> Vec<String> {
    let mut seen = vec![];
    for o in std::iter::once(x.get("value")).chain(list(x, "options").iter().map(Some)) {
        let o = shown(o);
        if !o.is_empty() && !seen.contains(&o) {
            seen.push(o);
        }
    }
    seen
}
