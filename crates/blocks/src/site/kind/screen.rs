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
    let width = get(b, "width").filter(|x| ["narrow", "medium", "wide"].contains(x));
    w.open_block("div", cls, b, &width.map(|x| ("data-width", x)).into_iter().collect::<Vec<_>>());
    let back = get(b, "back").filter(|t| !t.is_empty());
    let acts = list(b, "actions");
    let ham = list(b, "blocks").iter().any(super::sidebar::drawer);
    let barred = b.get("bar").and_then(Value::as_bool) != Some(false);
    if barred && (get(b, "title").is_some_and(|t| !t.is_empty()) || back.is_some() || !acts.is_empty() || ham) {
        bar(w, b, back, acts);
    }
    if let Some(Columns { rails, start, main, side }) = split {
        let [rails, start, main, side] = [rails, start, main, side].map(|bs| bs.into_iter().cloned().collect::<Vec<Value>>());
        let at = get(b, "id").unwrap_or("screen");
        let sides = [(start, true), (side, false)].map(|(bs, start)| Column::new(bs, start, at));
        kids(w, &rails);
        w.open("div", "scr-cols", &[]);
        for c in &sides {
            c.opener(w);
        }
        let [start, side] = sides;
        start.draw(w);
        w.open("div", "scr-main", &[("data-kids", "")]);
        kids(w, &main);
        w.close("div");
        side.draw(w);
        w.close("div");
    } else {
        kids(w, list(b, "blocks"));
    }
    w.close("div");
}

struct Column {
    blocks: Vec<Value>,
    cls: &'static str,
    id: String,
    drawer: Option<String>,
}

impl Column {
    fn new(blocks: Vec<Value>, start: bool, screen: &str) -> Self {
        let shut = |x: &Value| x.get("fold").and_then(|f| f.get("open")) == Some(&Value::Bool(false));
        let rail = !blocks.is_empty() && blocks.iter().all(shut);
        let cls = match (start, rail) {
            (true, true) => "scr-side start rail",
            (true, false) => "scr-side start",
            (false, true) => "scr-side rail",
            (false, false) => "scr-side",
        };
        let drawer = blocks.iter().find_map(|x| get(x, "drawer").filter(|d| !d.is_empty())).map(str::to_owned);
        let id = format!("scr-{screen}-{}", if start { "start" } else { "end" });
        Self { blocks, cls, id, drawer }
    }

    fn opener(&self, w: &mut W<'_>) {
        if let Some(label) = &self.drawer {
            w.open("button", "scr-open", &[("type", "button"), ("popovertarget", &self.id), ("aria-haspopup", "dialog")]);
            w.text(label);
            w.close("button");
        }
    }

    fn draw(&self, w: &mut W<'_>) {
        if self.blocks.is_empty() {
            return;
        }
        let names: Vec<&str> = self.blocks.iter().map(|x| get(x, "header").unwrap_or_default()).collect();
        let label = names.join(", ");
        let mut at = vec![("aria-label", label.as_str())];
        if self.drawer.is_some() {
            at.extend([("id", self.id.as_str()), ("popover", "")]);
        }
        w.open("aside", self.cls, &at);
        kids(w, &self.blocks);
        w.close("aside");
    }
}

fn bar(w: &mut W<'_>, b: &Value, back: Option<&str>, acts: &[Value]) {
    w.open("p", "tabh", &[]);
    super::sidebar::opener_of(w, list(b, "blocks"));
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
    if let Some(f) = b.get("figure").filter(|f| !list(f, "avatars").is_empty()) {
        super::row::avatars(w, f, "");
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
