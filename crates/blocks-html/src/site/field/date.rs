use serde_json::Value;

use crate::site::write::W;
use blocks_core::DateField;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let Ok(f) = serde_json::from_value::<DateField>(x.clone()) else {
        return super::plain::view(w, x, attrs);
    };
    let mut attrs = attrs.to_vec();
    attrs.push(("type", "date"));
    let bounds = [("min", &f.min), ("max", &f.max)];
    attrs.extend(bounds.iter().filter_map(|(k, v)| Some((*k, v.as_deref()?))));
    let start = f.start(&w.locale).unwrap_or_default().to_owned();
    if f.range != Some(true) {
        if !start.is_empty() {
            attrs.push(("value", &start));
        }
        return w.open("input", "", &attrs);
    }
    let (from, to) = DateField::ends(&start).unwrap_or_default();
    let mut last = attrs.clone();
    let until = w.locale.word("to").to_owned();
    last.retain(|a| a.0 != "autofocus" && a.0 != "aria-label");
    last.extend([("value", to), ("aria-label", until.as_str())]);
    attrs.push(("value", from));
    w.open("span", "dtr", &[]);
    w.open("input", "", &attrs);
    w.el("span", "", "–");
    w.open("input", "", &last);
    w.close("span");
    presets(w, &f);
}

fn presets(w: &mut W<'_>, f: &DateField) {
    let Some(all) = f.presets.as_deref().filter(|p| !p.is_empty()) else {
        return;
    };
    let today = w.locale.today.clone();
    w.open("span", "dtps", &[]);
    for p in all {
        let span = p.resolve(today.as_deref(), f.min.as_deref(), f.max.as_deref());
        let range = span.map(|(a, b)| format!("{a}/{b}"));
        let on = range.is_some() && range == f.value;
        let mut at = vec![("type", "button"), ("aria-pressed", if on { "true" } else { "false" })];
        match range.as_deref() {
            Some(r) => at.push(("data-range", r)),
            None => at.push(("disabled", "")),
        }
        let label = p.label(&w.locale).to_owned();
        w.open("button", "dtp", &at);
        w.text(&label);
        w.close("button");
    }
    w.close("span");
}
