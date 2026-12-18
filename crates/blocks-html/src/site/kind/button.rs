use serde_json::Value;

use crate::site::menu::{menu_btn, On, Trigger};
use crate::site::write::{fields, get, kbd_list, kbds_html, list, shown, Go, Pic, W};

fn group_of(b: &Value) -> Option<&str> {
    (get(b, "type") == Some("button"))
        .then(|| get(b, "group").filter(|g| !g.trim().is_empty()))
        .flatten()
}

pub(super) fn group_run<'a>(all: &[&'a Value], start: usize) -> Option<(&'a str, usize)> {
    let g = all.get(start).copied().and_then(group_of)?;
    let mut end = start + 1;
    while all.get(end).copied().and_then(group_of) == Some(g) {
        end += 1;
    }
    (end - start >= 2).then_some((g, end))
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let label = shown(b.get("label"));
    let style = shown(b.get("style"));
    let acts = list(b, "menu");
    let main = b.get("tap").is_some_and(Value::is_object) || get(b, "action").is_some_and(|a| !a.is_empty());
    if !acts.is_empty() && !main {
        draw_menu_only(w, b, &label, &style, acts);
        return;
    }
    let go = match (b.get("tap"), get(b, "action")) {
        (Some(t), _) => w.tap(Some(t), b.get("id")),
        (None, Some(a)) => Go::Post(w.post(b.get("id"), a, &fields(&[b.get("values")])), a.into()),
        (None, None) => Go::Stay,
    };
    if acts.is_empty() {
        if b.get("icon_only") == Some(&Value::Bool(true)) && get(b, "icon").and_then(blocks_core::theme::icon).is_some()
        {
            w.btn(
                &label,
                format!("{style} b-round").trim(),
                &go,
                &[("aria-label", &label), ("title", &label)],
                Some(b),
            );
        } else {
            w.btn(&label, &style, &go, &[], Some(b));
        }
        return;
    }
    draw_split(w, b, &label, &style, &go, acts);
}

fn draw_menu_only(w: &mut W<'_>, b: &Value, label: &str, style: &str, acts: &[Value]) {
    let keys = kbd_list(b);
    let shortcuts = if keys.is_empty() {
        None
    } else {
        Some(blocks_core::kbd_aria_shortcuts(&keys, true))
    };
    let hint = get(b, "hint");
    let mut extra: Vec<(&str, &str)> = Vec::new();
    if let Some(on) = b.get("pressed").and_then(Value::as_bool) {
        extra.push(("aria-pressed", if on { "true" } else { "false" }));
    }
    if let Some(s) = shortcuts.as_deref() {
        extra.push(("aria-keyshortcuts", s));
    }
    if let Some(h) = hint {
        extra.push(("aria-description", h));
    }
    let trig = Trigger { name: "menu", label, cls: style, title: None };
    let on = On { block: b.get("id"), said: None, bare: false };
    let part = w.part();
    menu_btn(w, &trig, acts, &on, Some(b), &extra, |w| {
        if let Some(svg) = get(b, "icon").and_then(blocks_core::theme::icon).map(|i| i.svg("b-ic-btn")) {
            w.raw(&svg);
        }
        w.el("span", part, label);
        if !keys.is_empty() {
            kbds_html(w, &keys, true, None);
        }
        if let Some(chev) = blocks_core::theme::icon("chevron-down").map(|i| i.svg("b-ic-end")) {
            w.raw(&chev);
        }
        if let Some(h) = hint {
            w.open("small", "b-hint", &[("aria-hidden", "true")]);
            w.text(h);
            w.close("small");
        }
    });
}

fn draw_split(w: &mut W<'_>, b: &Value, label: &str, style: &str, go: &Go, acts: &[Value]) {
    w.open_block("div", "b-btng b-split", b, &[]);
    let id = shown(b.get("id"));
    let mut extra: Vec<(&str, &str)> = vec![("data-id", &id)];
    if let Some(on) = b.get("pressed").and_then(Value::as_bool) {
        extra.push(("aria-pressed", if on { "true" } else { "false" }));
    }
    if let Some(h) = get(b, "hint") {
        extra.push(("aria-description", h));
    }
    if let Some(svg) = get(b, "icon").and_then(blocks_core::theme::icon).map(|i| i.svg("b-ic-btn")) {
        w.pic = Some(Pic::Icon(svg, false));
    }
    w.kbd = kbd_list(b);
    w.btn(label, style, go, &extra, None);
    let cls = format!("{style} b-split__menu");
    let said = format!("More {label}");
    let trig = Trigger { name: "menu", label: "", cls: cls.trim(), title: None };
    let on = On { block: b.get("id"), said: Some(said.trim()), bare: false };
    menu_btn(w, &trig, acts, &on, None, &[("aria-expanded", "false")], |w| match blocks_core::theme::icon("chevron-down") {
        Some(i) => w.raw(&i.svg("")),
        None => w.el("span", "", "▾"),
    });
    w.close("div");
}

