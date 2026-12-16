use serde_json::Value;

use super::fallback;
use super::list::empty_val;
use super::row::icon_tile;
use blocks_core::{kbd_aria_shortcuts, Command, CommandHint, CommandItem};
use crate::site::write::{badge_span, go_tag, kbds_html, W};

fn item(w: &mut W<'_>, c: &CommandItem, cid: &str, active: bool, b: &Value) {
    let tap = c.tap.as_ref().and_then(|t| serde_json::to_value(t).ok());
    let go = if c.enabled() {
        w.tap(tap.as_ref(), b.get("id"))
    } else {
        w.tap(None, None)
    };
    let keys = c.shortcut.clone().unwrap_or_default();
    let aria = kbd_aria_shortcuts(&keys, true);
    let mut at: Vec<(&str, &str)> = vec![
        ("id", cid),
        ("role", "option"),
        ("aria-selected", if active { "true" } else { "false" }),
    ];
    if !c.enabled() {
        at.push(("aria-disabled", "true"));
    }
    if !keys.is_empty() {
        at.push(("aria-keyshortcuts", &aria));
    }
    let tag = go_tag(&go, &mut at);
    w.open(tag, "cmdo", &at);
    if let Some(i) = c.icon.as_deref().filter(|i| !i.trim().is_empty()) {
        icon_tile(w, i, None, false, " cmdt");
    }
    w.open("span", "cmdb", &[]);
    w.el("span", "cmdn", &c.label);
    if let Some(s) = c.subtitle.as_deref().filter(|s| !s.is_empty()) {
        w.el("span", "cmds", s);
    }
    w.close("span");
    if let Some(badge) = c.badge.as_ref().and_then(|l| serde_json::to_value(l).ok()) {
        badge_span(w, "cmdbd", &badge);
    }
    if !keys.is_empty() {
        w.open("span", "cmdk", &[]);
        kbds_html(w, &keys, true, None);
        w.close("span");
    }
    w.close(tag);
}

fn field(w: &mut W<'_>, list: &str, name: &str, active: &str) {
    w.open("div", "cmdf", &[]);
    if let Some(i) = blocks_core::theme::icon("search") {
        w.raw(&i.svg("cmdi"));
    }
    let mut at = vec![
        ("type", "text"),
        ("role", "combobox"),
        ("aria-expanded", "true"),
        ("aria-controls", list),
        ("aria-autocomplete", "list"),
        ("aria-label", name),
        ("placeholder", name),
        ("autocomplete", "off"),
    ];
    if !active.is_empty() {
        at.push(("aria-activedescendant", active));
    }
    w.open("input", "cmdq", &at);
    w.close("div");
}

fn options(w: &mut W<'_>, p: &Command, list: &str, name: &str, first: Option<usize>, b: &Value) -> usize {
    w.open("div", "cmdl", &[("id", list), ("role", "listbox"), ("aria-label", name)]);
    let mut k = 0;
    for (g, group) in p.groups.iter().enumerate() {
        let head = format!("{list}-g{g}");
        let mut at = vec![("role", "group")];
        if group.heading.is_some() {
            at.push(("aria-labelledby", head.as_str()));
        }
        w.open("div", "cmdg", &at);
        if let Some(h) = group.heading.as_deref() {
            w.open("div", "cmdh", &[("id", &head), ("role", "presentation")]);
            w.text(h);
            w.close("div");
        }
        for c in &group.items {
            item(w, c, &format!("{list}-{k}"), first == Some(k), b);
            k += 1;
        }
        w.close("div");
    }
    w.close("div");
    k
}

fn footer(w: &mut W<'_>, foot: &[CommandHint]) {
    w.open("div", "cmdx", &[]);
    for h in foot {
        w.open("span", "cmdxh", &[]);
        kbds_html(w, &h.kbd, false, None);
        w.text(&h.label);
        w.close("span");
    }
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(p) = serde_json::from_value::<Command>(b.clone()) else {
        return fallback(w, b);
    };
    let n = w.next_id();
    let list = format!("b-cmd{n}");
    let first = p.items().position(CommandItem::enabled);
    let active = first.map(|i| format!("{list}-{i}")).unwrap_or_default();
    let name = p.placeholder.clone().unwrap_or_else(|| "Search commands".into());
    w.open_block("div", "cmd", b, &[]);
    field(w, &list, &name, &active);
    let k = options(w, &p, &list, &name, first, b);
    if k == 0 {
        w.open("div", "cmde", &[("role", "status")]);
        match b.get("empty").filter(|e| !e.is_null()) {
            Some(e) => empty_val(w, e, b.get("id")),
            None => w.el("p", "empty", Command::EMPTY),
        }
        w.close("div");
    }
    if let Some(foot) = p.footer.as_ref().filter(|f| !f.is_empty()) {
        footer(w, foot);
    }
    w.close("div");
}
