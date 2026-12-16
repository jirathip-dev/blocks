use serde_json::Value;

use crate::site::write::{badge_inline, get, list, toned, W};

fn navigates(t: &Value) -> bool {
    ["tap", "action", "url"].iter().any(|k| t.get(*k).is_some_and(|v| !v.is_null()))
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let trigger = b.get("trigger").filter(|t| t.is_object());
    let said = get(b, "title")
        .or_else(|| ["title", "label", "markdown"].iter().find_map(|k| trigger.and_then(|t| get(t, k))))
        .filter(|s| !s.is_empty())
        .unwrap_or("Preview")
        .to_owned();
    let id = w.id("hv");
    let tap = get(b, "open") == Some("tap");
    let nav = !tap && trigger.is_some_and(navigates);
    let inert = tap
        || !nav && !trigger.and_then(|t| get(t, "type")).is_some_and(|k| ["button", "choice", "chips", "form", "config"].contains(&k));
    w.open_block("div", "hva", b, &[]);
    let at: &[(&str, &str)] = if inert {
        &[("tabindex", "0"), ("role", "button"), ("aria-label", &said), ("aria-haspopup", "dialog"), ("aria-expanded", "false")]
    } else {
        &[("aria-haspopup", "dialog"), ("aria-expanded", "false")]
    };
    w.open("div", "hvt", at);
    if let Some(t) = trigger {
        super::block(w, t);
    }
    w.close("div");
    if nav {
        let preview = format!("Preview {said}");
        w.open("button", "hvp", &[("type", "button"), ("popovertarget", &id), ("aria-label", &preview)]);
        w.el("span", "as-button-label", "⋯");
        w.close("button");
    }
    let manual = b.get("dismiss").and_then(|d| d.get("tap_outside")).and_then(Value::as_bool) == Some(false);
    let (cls, pop, mark) = match (tap, manual) {
        (false, _) => ("hvc as-surface", "", "hvg"),
        (true, false) => ("tpc as-surface", "auto", "tpw"),
        (true, true) => ("tpc as-surface", "manual", "tpw"),
    };
    w.open("div", cls, &[("id", &id), ("popover", pop), ("role", "dialog"), ("aria-label", &said)]);
    w.open("span", mark, &[("aria-hidden", "true")]);
    w.close("span");
    card(w, b, &id);
    w.close("div");
    w.close("div");
}

fn card(w: &mut W<'_>, b: &Value, id: &str) {
    w.open("div", "hvh", &[]);
    if let Some(f) = b.get("figure").filter(|f| f.is_object()) {
        super::row::avatars(w, f, "");
    }
    if let Some(t) = get(b, "title") {
        w.el("b", "hvn", t);
    }
    if let Some(l) = b.get("badge").filter(|l| !l.is_null()) {
        badge_inline(w, "hvb", l, &[]);
    }
    w.open(
        "button",
        "hvx",
        &[("type", "button"), ("popovertarget", id), ("popovertargetaction", "hide"), ("aria-label", "Close")],
    );
    w.el("span", "as-button-label", "×");
    w.close("button");
    w.close("div");
    if let Some(s) = b.get("subtitle").filter(|s| !s.is_null()) {
        let (text, tone) = toned(Some(s));
        w.el("p", format!("hvs {tone}").trim_end(), &text);
    }
    super::kids(w, list(b, "blocks"));
    let acts = list(b, "actions");
    if !acts.is_empty() {
        w.open("div", "bar hvf", &[]);
        for a in acts {
            w.act(a, "", b.get("id"), &[]);
        }
        w.close("div");
    }
}
