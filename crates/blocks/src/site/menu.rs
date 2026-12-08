use serde_json::Value;

use crate::site::write::{get, W};

pub(crate) struct On<'a> {
    pub(crate) block: Option<&'a Value>,
    pub(crate) said: Option<&'a str>,
}

pub(crate) fn menu(w: &mut W<'_>, name: &str, label: &str, acts: &[Value], cls: &str, on: &On<'_>) {
    let part = std::mem::take(&mut w.label);
    if acts.is_empty() {
        return;
    }
    let block = on.block.and_then(Value::as_str).filter(|s| !s.is_empty());
    let id: String = match block {
        Some(b) => format!("m-{}-{b}-{name}", w.screen()),
        None => format!("m-{}-{name}", w.screen()),
    }
    .chars()
    .map(|c| {
        if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
            c
        } else {
            '-'
        }
    })
    .collect();
    let mut button = vec![
        ("type", "button"),
        ("popovertarget", id.as_str()),
        ("aria-haspopup", "menu"),
        ("data-menu", name),
    ];
    button.extend(on.said.map(|s| ("aria-label", s)));
    w.open("button", format!("{cls} mnb").trim(), &button);
    w.el("span", part, label);
    w.close("button");
    let pop = [
        ("id", id.as_str()),
        ("popover", ""),
        ("role", "menu"),
        ("aria-label", on.said.unwrap_or(label)),
    ];
    w.open("span", "mnu as-surface", &pop);
    let bad = |a: &Value| get(a, "tone") == Some("bad");
    let rule = acts.iter().position(bad);
    for (i, a) in acts.iter().enumerate() {
        if rule == Some(i) && i > 0 {
            w.open("span", "mnr", &[("role", "separator")]);
            w.close("span");
        }
        w.act(
            a,
            if bad(a) { "mni bad" } else { "mni" },
            on.block,
            &[("role", "menuitem")],
        );
    }
    w.close("span");
}
