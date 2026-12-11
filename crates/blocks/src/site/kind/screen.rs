use serde_json::{Map, Value};

use super::kids;
use crate::site::menu::{menu, On};
use crate::site::write::{get, list, shown, ticked, W};
use crate::tree::{columns, Columns};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let split = columns(b);
    let narrow = b.get("narrow").and_then(Value::as_bool) == Some(true);
    let cls = match (narrow, split.is_some()) {
        (true, true) => "scr narrow split",
        (true, false) => "scr narrow",
        (false, true) => "scr split",
        (false, false) => "scr",
    };
    w.open_block("div", cls, b, &[]);
    let back = get(b, "back").filter(|t| !t.is_empty());
    let acts = list(b, "actions");
    if get(b, "title").is_some_and(|t| !t.is_empty()) || back.is_some() || !acts.is_empty() {
        bar(w, b, back, acts);
    }
    if let Some(Columns { rails, main, side }) = split {
        let [rails, main, side] = [rails, main, side].map(|bs| bs.into_iter().cloned().collect::<Vec<Value>>());
        let names: Vec<&str> = side.iter().map(|x| get(x, "header").unwrap_or_default()).collect();
        kids(w, &rails);
        w.open("div", "scr-cols", &[]);
        w.open("div", "scr-main", &[("data-kids", "")]);
        kids(w, &main);
        w.close("div");
        w.open("aside", "scr-side", &[("aria-label", &names.join(", "))]);
        kids(w, &side);
        w.close("aside");
        w.close("div");
    } else {
        kids(w, list(b, "blocks"));
    }
    w.close("div");
}

fn bar(w: &mut W<'_>, b: &Value, back: Option<&str>, acts: &[Value]) {
    w.open("p", "tabh", &[]);
    if let Some(back) = back {
        let act = Map::from_iter([("label".into(), format!("‹ {back}").into()), ("action".into(), "back".into())]);
        w.act(&Value::Object(act), "b-back", None, &[]);
    }
    if let Some(m) = get(b, "mark") {
        w.el("span", "sbm", m);
    }
    for t in list(b, "trail") {
        w.el("span", "sbc", &shown(Some(t)));
        w.open("span", "sbs", &[("aria-hidden", "true")]);
        w.text("/");
        w.close("span");
    }
    w.el("span", "tw b-screen__title as-screen-label", &shown(b.get("title")));
    if let Some(a) = get(b, "aside") {
        w.el("span", "sba", a);
    }
    for a in acts {
        w.label = "as-button-label";
        match a.get("menu").and_then(Value::as_array) {
            Some(acts) => {
                let label = shown(a.get("label"));
                menu(w, &label, &label, acts, "b-screen__actions", &On { block: None, said: None });
            }
            None => w.act(a, "b-screen__actions", None, &[]),
        }
    }
    if let Some(st) = b.get("status").filter(|s| s.is_object()) {
        status(w, st);
    }
    w.close("p");
}

pub(super) fn status(w: &mut W<'_>, st: &Value) {
    let cls = get(st, "tone").map_or_else(|| "sbl".to_owned(), |t| format!("sbl {t}"));
    w.open("span", &cls, &[]);
    w.el("i", "sbd", "");
    match st.get("text") {
        Some(Value::String(t)) => w.text(t),
        t => ticked(w, "span", "", t),
    }
    w.close("span");
}
