use serde_json::Value;

use crate::site::write::{get, list, shown, W};

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let value = shown(x.get("value"));
    if let Some(all) = crate::kind::segments(x) {
        let label = get(x, "label").or_else(|| get(x, "name")).unwrap_or_default();
        w.open("span", "sg", &[]);
        w.open("span", "sgt", &[("role", "radiogroup"), ("aria-label", label)]);
        for o in &all {
            let mut at = attrs.to_vec();
            at.extend([("type", "radio"), ("value", o.as_str())]);
            if *o == value {
                at.push(("checked", ""));
            }
            w.open("label", "", &[]);
            w.open("input", "", &at);
            w.el("span", "", o);
            w.close("label");
        }
        w.close("span");
        w.close("span");
        return;
    }
    if crate::site::write::on(x, "multi") {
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
        return;
    }
    w.open("select", "", attrs);
    if crate::site::write::on(x, "clear") {
        w.option("", "", value.is_empty());
    }
    let mut seen: Vec<String> = vec![];
    for o in std::iter::once(x.get("value")).chain(list(x, "options").iter().map(Some)) {
        let o = shown(o);
        if !o.is_empty() && !seen.contains(&o) {
            w.option(&o, &o, o == value);
            seen.push(o);
        }
    }
    w.close("select");
}
