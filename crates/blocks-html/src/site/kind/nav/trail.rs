use serde_json::Value;

use super::super::fallback;
use crate::site::write::{go_tag, list, W};
use blocks_core::theme::icon;
use blocks_core::{Nav, NavCrumb};

fn level(w: &mut W<'_>, b: &Value, (i, raw): (&NavCrumb, &Value), cls: &str, extra: &[(&str, &str)]) {
    let tap = raw.get("tap").filter(|t| t.is_object());
    let mut at: Vec<(&str, &str)> = extra.to_vec();
    let go = tap.map(|t| w.tap(Some(t), b.get("id")));
    let tag = go.as_ref().map_or("span", |g| go_tag(g, &mut at));
    w.open(tag, cls, &at);
    if let Some(svg) = i.icon.as_deref().and_then(icon) {
        w.raw(&svg.svg("cri"));
    }
    w.el("span", "crt", &i.label);
    w.close(tag);
}

fn current(w: &mut W<'_>, i: &NavCrumb) {
    w.open("span", "crc", &[("aria-current", "page"), ("title", &i.label)]);
    w.el("span", "crt", &i.label);
    w.close("span");
}

fn menu(w: &mut W<'_>, b: &Value, all: &[(&NavCrumb, &Value)], folded: &[usize]) {
    let said = format!("{} more levels", folded.len());
    w.open("details", "crm", &[]);
    w.open("summary", "crk", &[("aria-label", &said), ("aria-haspopup", "menu")]);
    w.text("…");
    w.close("summary");
    w.open("div", "crd", &[("role", "menu")]);
    for n in folded {
        if let Some(i) = all.get(*n) {
            level(w, b, *i, "cro", &[("role", "menuitem")]);
        }
    }
    w.close("div");
    w.close("details");
}

pub(in crate::site::kind) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(c) = serde_json::from_value::<Nav>(b.clone()) else {
        return fallback(w, b);
    };
    let all: Vec<(&NavCrumb, &Value)> = c.crumbs().iter().zip(list(b, "items")).collect();
    w.open_block("nav", "crb", b, &[]);
    let Some((last, before)) = all.split_last() else {
        return w.close("nav");
    };
    let trail = c.folds();
    w.open("ol", "crl", &[]);
    for s in &trail.shown {
        match s.and_then(|n| before.get(n)) {
            Some(i) => {
                w.open("li", "", &[]);
                level(w, b, *i, "crk", &[]);
            }
            None if s.is_some() => {
                w.open("li", "", &[]);
                current(w, last.0);
            }
            None => {
                w.open("li", "", &[]);
                menu(w, b, &all, &trail.folded);
            }
        }
        w.close("li");
    }
    w.close("ol");
    w.open("div", "crp", &[]);
    let back = before.iter().rposition(|(_, raw)| raw.get("tap").is_some_and(Value::is_object));
    if let Some(i) = back.and_then(|n| before.get(n)) {
        let said = format!("Back to {}", i.0.label);
        level(w, b, *i, "crk crx", &[("aria-label", &said)]);
    }
    if all.len() >= 3 {
        menu(w, b, &all, &(0..before.len()).collect::<Vec<_>>());
    }
    current(w, last.0);
    w.close("div");
    w.close("nav");
}
