use serde_json::Value;

use crate::site::write::{get, on, shown, W};

mod affix;
mod cascader;
mod changed;
mod colour;
mod date;
mod number;
mod picker;
mod plain;
mod scan;
mod search;
mod secret;
mod signature;
mod slider;
mod text;
mod tick;
mod time;
mod toggle;
mod upload;

type View = fn(&mut W<'_>, &Value, &[(&str, &str)]);

const VIEWS: &[(&str, &str, View)] = &[
    ("text", "", text::view),
    ("toggle", " tg", toggle::view),
    ("picker", "", picker::view),
    ("secret", "", secret::view),
    ("upload", " up", upload::view),
    ("scan", " up", scan::view),
    ("slider", " sl", slider::view),
    ("search", " sr", search::view),
    ("date", " dt", date::view),
    ("time", " time-field", time::view),
    ("colour", " co", colour::view),
    ("signature", " up", signature::view),
    ("number", " nm", number::view),
    ("cascader", " cd", cascader::view),
];

pub(super) fn field(w: &mut W<'_>, x: &Value, tie: &[(&str, &str)], solo: &str) {
    let name = shown(x.get("name"));
    let kind = get(x, "type").unwrap_or_default();
    let plain: View = plain::view;
    let (tg, view) = VIEWS.iter().find(|v| v.0 == kind).map_or(("", plain), |v| (v.1, v.2));
    let error = get(x, "error").filter(|e| !e.is_empty());
    let m = changed::meta(w, x);
    let hidden = w.view.hidden.contains(&name);
    if kind == "tick" {
        tick::row(w, x, tie, &m, hidden);
        return;
    }
    let row = format!(
        "fd{tg}{}{}{}{}{solo}",
        if error.is_some() { " err" } else { "" },
        if m.changed { " chg" } else { "" },
        if on(x, "open") { " open" } else { "" },
        if on(x, "divider") { " dv" } else { "" },
    );
    let group = blocks_core::segments(x).is_some() || kind == "colour";
    let pop = x.pointer("/badge/popover").is_some_and(Value::is_object);
    let tag = if group || pop { "div" } else { "label" };
    w.open(tag, &row, if hidden { &[("hidden", "")] } else { &[] });
    let label = get(x, "label").unwrap_or(&name);
    changed::head(w, label, x.get("badge"), kind == "toggle", &m);
    let mut attrs: Vec<(&str, &str)> = vec![("name", &name)];
    attrs.extend_from_slice(tie);
    attrs.extend((!group && pop).then_some(("aria-label", label)));
    attrs.extend(error.is_some().then_some(("aria-invalid", "true")));
    attrs.extend(m.desc.as_deref().map(|d| ("aria-description", d)));
    attrs.extend(on(x, "open").then_some(("autofocus", "")));
    view(w, x, &attrs);
    w.close(tag);
}
