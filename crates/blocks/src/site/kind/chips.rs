use serde_json::Value;

use crate::site::write::{fields, get, list, one, shown, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let across = b.get("across").and_then(Value::as_bool) == Some(true);
    w.open_block("div", if across { "chips across" } else { "chips" }, b, &[]);
    let sel = match b.get("selected") {
        Some(Value::Array(all)) => all.as_slice(),
        Some(v) => std::slice::from_ref(v),
        None => &[],
    };
    for o in list(b, "options").iter().filter(|o| o.is_object()) {
        let v = o.get("value").cloned().unwrap_or(Value::Null);
        let pressed = sel.contains(&v);
        let tone = get(o, "tone").unwrap_or_default();
        let style = crate::site::write::tone_style("--t", tone, Some("var(--l)"));
        let mut at = vec![("aria-pressed", if pressed { "true" } else { "false" })];
        at.extend(style.as_deref().map(|s| ("style", s)));
        let v = fields(&[b.get("values"), o.get("values"), Some(&one(&shown(b.get("name")), Some(&v)))]);
        let cls = [if pressed { "on as-tint" } else { "" }, tone, if style.is_some() { "toned" } else { "" }]
            .into_iter()
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join(" ");
        let acts = list(o, "acts");
        if !acts.is_empty() {
            w.open("span", "tab", &[]);
        }
        w.label = "as-chip-label";
        w.submit(&shown(o.get("label")), &cls, b.get("id"), &shown(b.get("action")), &v, &at);
        if !acts.is_empty() {
            for a in acts.iter().filter(|a| a.is_object()) {
                act(w, a, b.get("id"));
            }
            w.close("span");
        }
    }
    w.close("div");
}

fn act(w: &mut W<'_>, a: &Value, block: Option<&Value>) {
    let name = shown(a.get("label"));
    let word = |i: &str| i.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    let glyph = get(a, "icon").filter(|i| !i.is_empty() && !word(i));
    let mut drawn = a.clone();
    if let (Some(g), Some(o)) = (glyph, drawn.as_object_mut()) {
        o.insert("label".into(), g.into());
    }
    w.act(&drawn, "ia", block, &[("aria-label", &name), ("title", &name)]);
}
