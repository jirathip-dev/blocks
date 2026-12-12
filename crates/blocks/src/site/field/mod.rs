use serde_json::Value;

use crate::site::write::{get, on, shown, W};

mod colour;
mod date;
mod picker;
mod plain;
mod scan;
mod search;
mod secret;
mod signature;
mod slider;
mod text;
mod tick;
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
    ("colour", " co", colour::view),
    ("signature", " up", signature::view),
];

fn note(w: &W<'_>, x: &Value) -> (&'static str, String) {
    let was = x.get("was").filter(|v| !v.is_null());
    match (get(x, "error").filter(|e| !e.is_empty()), was) {
        (Some(e), _) => ("fn err", e.to_owned()),
        (None, Some(v)) => ("fn was", format!("{} {}", w.locale.word("was"), shown(Some(v)))),
        (None, None) => ("fn", get(x, "doc").unwrap_or_default().to_owned()),
    }
}

pub(super) fn field(w: &mut W<'_>, x: &Value, tie: &[(&str, &str)], solo: &str) {
    let name = shown(x.get("name"));
    let kind = get(x, "type").unwrap_or_default();
    let plain: View = plain::view;
    let (tg, view) = VIEWS.iter().find(|v| v.0 == kind).map_or(("", plain), |v| (v.1, v.2));
    let error = get(x, "error").filter(|e| !e.is_empty());
    let (note_cls, note) = note(w, x);
    let hidden = w.view.hidden.contains(&name);
    if kind == "tick" {
        tick::row(w, x, tie, (note_cls, &note), hidden);
        return;
    }
    let row = format!(
        "fd{tg}{}{}{}{solo}",
        if error.is_some() { " err" } else { "" },
        if on(x, "open") { " open" } else { "" },
        if on(x, "divider") { " dv" } else { "" },
    );
    let group = crate::kind::segments(x).is_some() || kind == "colour";
    let tag = if group { "div" } else { "label" };
    w.open(tag, &row, if hidden { &[("hidden", "")] } else { &[] });
    w.open("span", "fl", &[]);
    let label = get(x, "label").map_or_else(|| name.clone(), String::from);
    w.el("span", "fk", &label);
    w.el("span", note_cls, &note);
    w.close("span");
    let mut attrs: Vec<(&str, &str)> = vec![("name", &name)];
    attrs.extend_from_slice(tie);
    if error.is_some() {
        attrs.push(("aria-invalid", "true"));
    }
    if on(x, "open") {
        attrs.push(("autofocus", ""));
    }
    view(w, x, &attrs);
    w.close(tag);
}
