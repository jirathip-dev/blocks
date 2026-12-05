use serde_json::Value;

use crate::site::write::{get, W};

pub(crate) fn menu(w: &mut W<'_>, name: &str, label: &str, acts: &[Value], cls: &str) {
    if acts.is_empty() {
        return;
    }
    let id: String = format!("m-{}-{name}", w.screen())
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
                c
            } else {
                '-'
            }
        })
        .collect();
    let button = [
        ("type", "button"),
        ("popovertarget", id.as_str()),
        ("aria-haspopup", "menu"),
        ("data-menu", name),
    ];
    w.open("button", format!("{cls} mnb").trim(), &button);
    w.el("span", "", label);
    w.close("button");
    let pop = [
        ("id", id.as_str()),
        ("popover", ""),
        ("role", "menu"),
        ("aria-label", label),
    ];
    w.open("span", "mnu as-surface", &pop);
    let bad = |a: &Value| get(a, "tone") == Some("bad");
    let rule = acts.iter().position(bad);
    for (i, a) in acts.iter().enumerate() {
        if rule == Some(i) && i > 0 {
            w.open("span", "mnr", &[("role", "separator")]);
            w.close("span");
        }
        w.act(a, if bad(a) { "mni bad" } else { "mni" }, None, &[("role", "menuitem")]);
    }
    w.close("span");
}
