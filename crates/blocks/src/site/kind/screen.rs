use serde_json::{Map, Value};

use super::kids;
use crate::site::menu::{menu, On};
use crate::site::write::{get, list, shown, ticked, Pic, W};
use crate::theme::icon;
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
    let chrome = b.get("chrome").filter(|c| c.is_object());
    if let Some(a) = chrome.and_then(|c| c.get("corner")).filter(|a| a.is_object()) {
        w.open("div", "scr-corner", &[]);
        pressed(w, a, "scr-rnd", true);
        w.close("div");
    }
    if let Some(c) = b.get("call").filter(|c| c.is_object()) {
        call(w, c);
    }
    let pill = b.get("pill").filter(|p| p.is_object());
    if let Some(cols) = split {
        split_cols(w, b, cols, pill);
    } else {
        if let Some(p) = pill {
            header_pill(w, p, None);
        }
        kids(w, list(b, "blocks"));
    }
    if let Some(s) = chrome.and_then(|c| c.get("search")).and_then(Value::as_object) {
        search(w, s);
    }
    w.close("div");
}

fn split_cols(w: &mut W<'_>, b: &Value, cols: Columns<'_>, pill: Option<&Value>) {
    let Columns { rails, start, main, side } = cols;
    let [rails, start, main, side] = [rails, start, main, side].map(|bs| bs.into_iter().cloned().collect::<Vec<Value>>());
    let at = get(b, "id").unwrap_or("screen");
    let [start, mut side] = [(start, true), (side, false)].map(|(bs, start)| Column::new(bs, start, at));
    if let Some(p) = pill {
        side.inspect(p);
    }
    kids(w, &rails);
    w.open("div", "scr-cols", &[]);
    for c in [&start, &side] {
        c.opener(w);
    }
    start.draw(w);
    w.open("div", "scr-main", &[("data-kids", "")]);
    if let Some(p) = pill {
        header_pill(w, p, (!side.blocks.is_empty()).then_some(side.id.as_str()));
    }
    kids(w, &main);
    w.close("div");
    side.draw(w);
    w.close("div");
}

fn search(w: &mut W<'_>, s: &Map<String, Value>) {
    let mut field = s.clone();
    field.insert("type".into(), "search".into());
    w.open("div", "scr-find", &[]);
    crate::site::field::field(w, &Value::Object(field), &[], " solo");
    w.close("div");
}

pub(super) fn pressed(w: &mut W<'_>, a: &Value, cls: &str, round: bool) {
    let label = shown(a.get("label"));
    let svg = get(a, "icon").and_then(icon).map(|i| i.svg(""));
    let alone = round && svg.is_some();
    w.pic = svg.map(|s| Pic::Icon(s, alone));
    let named = [("aria-label", label.as_str())];
    w.label = "as-button-label";
    w.act(a, cls, None, if alone { &named } else { &[] });
}

fn header_pill(w: &mut W<'_>, p: &Value, side: Option<&str>) {
    let title = shown(p.get("title"));
    let open = if p.get("open") == Some(&Value::Bool(true)) { "true" } else { "false" };
    let mut at = vec![("type", "button"), ("aria-label", title.as_str()), ("aria-expanded", open)];
    if let Some(id) = side {
        at.extend([("aria-controls", id), ("popovertarget", id)]);
    }
    w.open("div", "scr-pill-at", &[]);
    w.open("button", "scr-pill", &at);
    for a in list(p, "avatars").iter().filter_map(Value::as_str).filter(|a| !a.is_empty()) {
        w.el("span", "scr-av", a);
    }
    w.el("span", "as-button-label", &title);
    w.close("button");
    w.close("div");
}

fn call(w: &mut W<'_>, c: &Value) {
    let since = c.get("since").and_then(Value::as_u64).unwrap_or_default();
    let clock = format!("{:02}:{:02}", since / 60, since % 60);
    let tap = c.get("tap").filter(|t| t.is_object()).cloned().unwrap_or_default();
    let name = format!("{}, {clock}, {}", shown(c.get("title")), shown(tap.get("label")));
    let mut inner = String::new();
    if let Some(a) = get(c, "avatar").filter(|a| !a.is_empty()) {
        inner += &format!("<span class=\"scr-av\">{}</span>", crate::site::write::esc(a));
    }
    inner += "<span class=\"scr-wave\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i></span><i class=\"scr-dot\"></i>";
    inner += &format!("<span class=\"scr-time\">{clock}</span>");
    w.open("div", "scr-call-at", &[]);
    w.open("div", "scr-call", &[]);
    w.pic = Some(Pic::Icon(inner, true));
    w.act(&tap, "scr-ctap", None, &[("aria-label", &name)]);
    if let Some(end) = c.get("end").filter(|e| e.is_object()) {
        w.label = "as-button-label";
        w.act(end, "scr-end", None, &[]);
    }
    w.close("div");
    w.close("div");
}

struct Column {
    blocks: Vec<Value>,
    cls: String,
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
        Self { blocks, cls: cls.into(), id, drawer }
    }

    fn inspect(&mut self, pill: &Value) {
        let open = pill.get("open") == Some(&Value::Bool(true));
        self.cls = format!("{} insp{}", self.cls, if open { "" } else { " shut" });
        self.drawer = Some(String::new());
    }

    fn opener(&self, w: &mut W<'_>) {
        if let Some(label) = self.drawer.as_ref().filter(|l| !l.is_empty()) {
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
        if self.cls.contains("insp") {
            at.push(("tabindex", "-1"));
        }
        w.open("aside", &self.cls, &at);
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
