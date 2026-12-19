use serde_json::Value;

use blocks_core::image_url;

use crate::site::write::{esc, fields, get, go_tag, list, one, shown, tone_style, Go, Pic, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let across = b.get("across").and_then(Value::as_bool) == Some(true);
    w.open_block("div", if across { "chips across" } else { "chips" }, b, &[]);
    let sel = match b.get("selected") {
        Some(Value::Array(all)) => all.as_slice(),
        Some(v) => std::slice::from_ref(v),
        None => &[],
    };
    for o in list(b, "options").iter().filter(|o| o.is_object()) {
        if let Some(m) = o.get("muted").filter(|m| m.is_object()) {
            muted(w, o, m, b.get("id"));
            continue;
        }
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
        w.pic = lead(o).map(|m| Pic::Icon(m, false));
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

fn muted(w: &mut W<'_>, o: &Value, m: &Value, block: Option<&Value>) {
    let label = shown(o.get("label"));
    let name = w.locale.word("unavailable").replace("{label}", &label);
    let go = w.tap(m.get("tap"), block);
    w.label = "as-chip-label";
    w.pic = lead(o).map(|m| Pic::Icon(m, false));
    w.btn(&label, "muted", &go, &[("aria-label", &name)], None);
}

fn lead(o: &Value) -> Option<String> {
    if let Some(src) = get(o, "image").map(str::trim).filter(|s| image_url(s)) {
        return Some(format!(r#"<img class="chip-icon" src="{}" alt="" aria-hidden="true">"#, esc(src)));
    }
    let name = get(o, "icon").filter(|i| !i.is_empty())?;
    Some(blocks_core::theme::icon(name).map_or_else(
        || format!(r#"<i class="chip-icon" aria-hidden="true">{}</i>"#, esc(name)),
        |i| i.svg("chip-icon"),
    ))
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

pub(super) fn follow_up(w: &mut W<'_>, b: &Value) {
    let across = b.get("across").and_then(Value::as_bool) == Some(true);
    w.open_block("div", if across { "fup across" } else { "fup" }, b, &[]);
    let action = shown(b.get("action"));
    let key = shown(b.get("name").filter(|n| n.is_string()).or(Some(&Value::from("choice"))));
    for o in list(b, "options").iter().filter(|o| o.is_object()) {
        let go = if action.is_empty() {
            Go::Stay
        } else {
            let v = fields(&[b.get("values"), o.get("values"), Some(&one(&key, o.get("value")))]);
            Go::Post(w.post(b.get("id"), &action, &v), action.clone())
        };
        let tone = get(o, "tone").unwrap_or_default();
        let style = tone_style("--t", tone, None);
        let mut at: Vec<(&str, &str)> = style.as_deref().map(|s| ("style", s)).into_iter().collect();
        let tag = go_tag(&go, &mut at);
        let cls = if tone.is_empty() { String::new() } else { format!("{tone} toned") };
        w.open(tag, &cls, &at);
        super::choice::mark(w, get(o, "icon"), "fup-i");
        w.el("span", "as-chip-label", &shown(o.get("label")));
        w.close(tag);
    }
    w.close("div");
}
