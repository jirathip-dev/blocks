use serde_json::Value;

use crate::site::write::{get, kbd_list, kbds_html, shown, W};
use blocks_core::kbd_aria_shortcuts;
use blocks_core::theme::icon;

pub(crate) struct On<'a> {
    pub(crate) block: Option<&'a Value>,
    pub(crate) said: Option<&'a str>,
    pub(crate) bare: bool,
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

pub(crate) fn menu_act(w: &mut W<'_>, a: &Value, acts: &[Value], cls: &str, on: &On<'_>) {
    let label = shown(a.get("label"));
    let part = w.part();
    let keys = kbd_list(a);
    let aria = kbd_aria_shortcuts(&keys, true);
    let mut extra: Vec<(&str, &str)> = Vec::new();
    if !aria.is_empty() {
        extra.push(("aria-keyshortcuts", &aria));
    }
    if let Some(p) = a.get("pressed").and_then(Value::as_bool) {
        extra.push(("aria-pressed", if p { "true" } else { "false" }));
    }
    let svg = get(a, "icon").and_then(icon).map(|i| i.svg("b-ic-btn"));
    let t = Trigger {
        name: &label,
        label: &label,
        cls,
        title: None,
    };
    menu_btn(w, &t, acts, on, None, &extra, |w| {
        if let Some(ref s) = svg {
            w.raw(s);
        }
        w.el("span", part, &label);
        if !keys.is_empty() {
            kbds_html(w, &keys, true, None);
        }
    });
}

pub(crate) fn menu_with(w: &mut W<'_>, t: &Trigger<'_>, acts: &[Value], on: &On<'_>, body: impl FnOnce(&mut W<'_>)) {
    menu_btn(w, t, acts, on, None, &[], body);
}

pub(crate) fn menu_btn(
    w: &mut W<'_>,
    t: &Trigger<'_>,
    acts: &[Value],
    on: &On<'_>,
    hook: Option<&Value>,
    extra: &[(&str, &str)],
    body: impl FnOnce(&mut W<'_>),
) {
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
    button.extend_from_slice(extra);
    let cls = format!("{} mnb", t.cls);
    match hook {
        Some(b) => w.open_block("button", cls.trim(), b, &button),
        None => w.open("button", cls.trim(), &button),
    }
    body(w);
    w.close("button");
    let pop = [
        ("id", id.as_str()),
        ("popover", ""),
        ("role", "menu"),
        ("aria-label", on.said.unwrap_or(t.label)),
    ];
    w.open("span", if on.bare { "mnu" } else { "mnu as-surface" }, &pop);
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
