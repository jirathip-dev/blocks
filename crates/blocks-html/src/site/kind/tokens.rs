use serde::Deserialize;
use serde_json::{Map, Value};

use blocks_core::{slot, BarToken};
use crate::site::write::{get, list, shown, W};

fn has(r: &Value, q: &str) -> bool {
    ["title", "subtitle"]
        .iter()
        .any(|k| get(r, k).is_some_and(|t| t.to_lowercase().contains(q)))
}

fn pill(w: &mut W<'_>, b: &Value, t: &Value, ids: &[String]) {
    let action = get(b, "action").unwrap_or_default();
    let id = shown(t.get("id"));
    let name = get(t, "name").unwrap_or_default();
    let hue = BarToken::deserialize(t).map_or_else(|_| slot(name), |t| t.hue());
    w.open("span", "tok", &[]);
    let who = format!("--who:var(--cat-{hue})");
    w.open("span", "tav", &[("aria-hidden", "true"), ("style", &who)]);
    w.text(&name.trim().chars().next().map(String::from).unwrap_or_default());
    w.close("span");
    w.el("span", "tkn", name);
    let mut v = Map::new();
    let left: Vec<String> = ids.iter().filter(|i| **i != id).cloned().collect();
    v.insert("tokens".into(), left.into());
    v.insert("removed".into(), id.into());
    let said = format!("Remove {name}");
    w.submit("×", "tkx", b.get("id"), action, &v, &[("aria-label", &said)]);
    w.close("span");
}

fn picks(w: &mut W<'_>, b: &Value, ids: &[String], query: &str) {
    let label = get(b, "label").unwrap_or_default();
    let q = query.trim().to_lowercase();
    let rows: Vec<&Value> = list(b, "rows")
        .iter()
        .filter(|r| get(r, "type") == Some("row"))
        .collect();
    let open = |r: &Value| !ids.contains(&shown(r.get("id"))) && has(r, &q);
    let first = rows.iter().position(|r| open(r));
    let list_id = format!("m-{}-{}-list", w.screen(), get(b, "id").unwrap_or("tokens"))
        .chars()
        .map(|c| {
            if c.is_alphanumeric() || c == '_' || c == '-' {
                c
            } else {
                '-'
            }
        })
        .collect::<String>();
    w.open("div", "tpl", &[("hidden", "")]);
    w.open(
        "div",
        "tkr",
        &[("id", &list_id), ("role", "listbox"), ("aria-label", label)],
    );
    for (i, r) in rows.iter().enumerate() {
        let title = get(r, "title").unwrap_or_default();
        let id = format!("{list_id}-{i}");
        let on = if first == Some(i) { "true" } else { "false" };
        let mut at = vec![
            ("role", "option"),
            ("aria-label", title),
            ("id", id.as_str()),
            ("aria-selected", on),
        ];
        if !open(r) {
            at.push(("hidden", ""));
        }
        w.open("div", "tko", &at);
        let who = format!("--who:var(--cat-{})", slot(title));
        w.open("span", "rav", &[("aria-hidden", "true"), ("style", &who)]);
        w.text(&title.trim().chars().next().map(String::from).unwrap_or_default());
        w.close("span");
        super::block(w, r);
        w.close("div");
    }
    w.close("div");
    if first.is_some() {
        w.open("p", "tpe", &[("hidden", "")]);
        w.close("p");
    } else {
        w.el("p", "tpe", get(b, "empty").unwrap_or("No matches"));
    }
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let label = get(b, "label").unwrap_or_default();
    let tokens: Vec<&Value> = list(b, "tokens").iter().filter(|t| t.is_object()).collect();
    let ids: Vec<String> = tokens.iter().map(|t| shown(t.get("id"))).collect();
    w.open_block("div", "tkb", b, &[]);
    w.open("div", "tkf", &[]);
    w.el("span", "tkl", label);
    w.open("span", "tkp", &[]);
    for t in &tokens {
        pill(w, b, t, &ids);
    }
    w.close("span");
    let query = get(b, "query").unwrap_or_default();
    let mut at = vec![
        ("type", "text"),
        ("name", "query"),
        ("value", query),
        ("autocomplete", "off"),
        ("aria-label", label),
    ];
    at.extend(get(b, "placeholder").map(|h| ("placeholder", h)));
    let form = get(b, "filter").map(|f| w.post(b.get("id"), f, &Map::new()));
    at.extend(form.as_deref().map(|f| ("form", f)));
    w.open("input", "tki", &at);
    w.close("div");
    picks(w, b, &ids, query);
    w.close("div");
}
