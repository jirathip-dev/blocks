use serde_json::Value;

use crate::site::write::{get, W};

pub(crate) struct On<'a> {
    pub(crate) block: Option<&'a Value>,
    pub(crate) said: Option<&'a str>,
}

pub(crate) struct Trigger<'a> {
    pub(crate) name: &'a str,
    pub(crate) label: &'a str,
    pub(crate) cls: &'a str,
    pub(crate) title: Option<&'a str>,
}

pub(crate) fn menu(w: &mut W<'_>, name: &str, label: &str, acts: &[Value], cls: &str, on: &On<'_>) {
    let part = w.part();
    let t = Trigger {
        name,
        label,
        cls,
        title: None,
    };
    menu_with(w, &t, acts, on, |w| w.el("span", part, label));
}

pub(crate) fn menu_with(w: &mut W<'_>, t: &Trigger<'_>, acts: &[Value], on: &On<'_>, body: impl FnOnce(&mut W<'_>)) {
    if acts.is_empty() {
        return;
    }
    let block = on.block.and_then(Value::as_str).filter(|s| !s.is_empty());
    let id: String = match block {
        Some(b) => format!("m-{}-{b}-{}", w.screen(), t.name),
        None => format!("m-{}-{}", w.screen(), t.name),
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
        ("data-menu", t.name),
    ];
    button.extend(on.said.map(|s| ("aria-label", s)));
    if let Some(title) = t.title {
        button.push(("aria-expanded", "false"));
        button.push(("title", title));
    }
    w.open("button", format!("{} mnb", t.cls).trim(), &button);
    body(w);
    w.close("button");
    let pop = [
        ("id", id.as_str()),
        ("popover", ""),
        ("role", "menu"),
        ("aria-label", on.said.unwrap_or(t.label)),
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
