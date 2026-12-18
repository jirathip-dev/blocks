use serde_json::{Map, Value};

use super::kids;
use crate::site::menu::{menu_act, On};
use crate::site::write::{get, link, list, on, shown, ticked, Pic, W};
use blocks_core::theme::icon;
use blocks_core::tree::{columns, found, Columns};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let hits = found(b);
    let split = if hits.is_some() { None } else { columns(b) };
    let float = b.get("header").and_then(|h| get(h, "look")) == Some("floating");
    let follow = follows(b, float);
    let search = b.get("search").filter(|s| s.is_object());
    let on = |k: &str| b.get(k).and_then(Value::as_bool) == Some(true);
    let cls = [("scr", true), ("narrow", on("narrow")), ("float", float), ("follow", follow), ("split", split.is_some())]
        .iter()
        .filter(|(_, on)| *on)
        .map(|(c, _)| *c)
        .collect::<Vec<_>>()
        .join(" ");
    let width = get(b, "width").filter(|x| ["narrow", "medium", "wide"].contains(x));
    w.open_block("div", &cls, b, &width.map(|x| ("data-width", x)).into_iter().collect::<Vec<_>>());
    let find_id = format!("scr-{}-find", get(b, "id").unwrap_or("screen"));
    let chrome = b.get("chrome").filter(|c| c.is_object());
    draw_head(w, b, search, chrome, float, &find_id);
    let pill = b.get("pill").filter(|p| p.is_object());
    let foot = b.get("footer").filter(|f| f.is_object());
    if let Some(hits) = hits {
        draw_hits(w, &hits, search, float, &find_id);
        if let Some(f) = foot {
            footer(w, f);
        }
    } else if let Some(cols) = split {
        split_cols(w, b, cols, pill, foot);
    } else if float || follow {
        draw_scroll(w, b, search, pill, &find_id, follow);
        if let Some(f) = foot {
            footer(w, f);
        }
    } else {
        if let Some(p) = pill {
            header_pill(w, p, None);
        }
        kids(w, list(b, "blocks"));
        if let Some(f) = foot {
            footer(w, f);
        }
    }
    if let Some(s) = chrome.and_then(|c| c.get("search")).and_then(Value::as_object) {
        pinned_search(w, s);
    }
    w.close("div");
}

fn draw_head(w: &mut W<'_>, b: &Value, search: Option<&Value>, chrome: Option<&Value>, float: bool, find_id: &str) {
    if let Some(s) = search.filter(|_| !float) {
        finder(w, s, find_id);
    }
    let back = get(b, "back").filter(|t| !t.is_empty());
    let acts = list(b, "actions");
    let ham = list(b, "blocks").iter().any(super::sidebar::drawer);
    let barred = b.get("bar").and_then(Value::as_bool) != Some(false);
    if barred && (get(b, "title").is_some_and(|t| !t.is_empty()) || back.is_some() || !acts.is_empty() || ham || search.is_some()) {
        bar(w, b, back, acts, float, find_id);
    }
    if let Some(a) = chrome.and_then(|c| c.get("corner")).filter(|a| a.is_object()) {
        w.open("div", "scr-corner", &[]);
        pressed(w, a, "scr-rnd", true);
        w.close("div");
    }
    if let Some(c) = b.get("call").filter(|c| c.is_object()) {
        call(w, c);
    }
}

fn follows(b: &Value, float: bool) -> bool {
    if let Some(follow) = b.get("follow").and_then(Value::as_bool) {
        return follow;
    }
    if float || b.get("focus").and_then(Value::as_bool) == Some(true) {
        return true;
    }
    has_stream(list(b, "blocks"))
}

fn has_stream(blocks: &[Value]) -> bool {
    blocks.iter().any(|b| match get(b, "type") {
        Some("message") => true,
        Some("text" | "prose") => b.get("streaming").and_then(Value::as_bool) == Some(true),
        Some("list") => has_stream(list(b, "rows")),
        Some("card") => has_stream(list(b, "blocks")),
        Some("section") => {
            b.get("side").is_none()
                && !matches!(get(b, "frame"), Some("window" | "phone"))
                && has_stream(list(b, "blocks"))
        }
        _ => false,
    })
}

fn draw_hits(w: &mut W<'_>, hits: &[&Value], search: Option<&Value>, float: bool, find_id: &str) {
    let q = search.and_then(|s| get(s, "value")).unwrap_or_default();
    if float {
        w.open("div", "msgs", &[]);
        if let Some(s) = search {
            finder(w, s, find_id);
        }
    }
    if hits.is_empty() {
        w.el("p", "sfn", &format!("No chats or messages match “{q}”."));
    }
    let hits: Vec<Value> = hits.iter().copied().cloned().collect();
    kids(w, &hits);
    if float {
        w.close("div");
    }
}

fn draw_scroll(w: &mut W<'_>, b: &Value, search: Option<&Value>, pill: Option<&Value>, find_id: &str, follow: bool) {
    let (kept, body): (Vec<Value>, Vec<Value>) = list(b, "blocks").iter().cloned().partition(stays);
    let cut = kept.iter().position(|x| get(x, "type") == Some("composer")).unwrap_or(kept.len());
    kids(w, kept.get(..cut).unwrap_or_default());
    w.open("div", "msgs", &[]);
    if let Some(s) = search {
        finder(w, s, find_id);
    }
    if let Some(p) = pill {
        header_pill(w, p, None);
    }
    kids(w, &body);
    if follow {
        let latest = format!("scr-{}-latest", get(b, "id").unwrap_or("screen"));
        w.open("span", "scr-end-mark", &[("id", &latest)]);
        w.close("span");
    }
    w.close("div");
    if follow {
        let href = format!("#scr-{}-latest", get(b, "id").unwrap_or("screen"));
        w.open("div", "scr-jump-at scr-jump-static", &[]);
        w.open("a", "scr-jump as-surface", &[("href", &href), ("aria-label", "Jump to latest")]);
        if let Some(i) = icon("arrow-down") {
            w.raw(&i.svg(""));
        }
        w.el("span", "", "Jump to latest");
        w.close("a");
        w.close("div");
    }
    kids(w, kept.get(cut..).unwrap_or_default());
}

const PHONE_TABS: usize = 6;

fn stays(b: &Value) -> bool {
    match get(b, "type") {
        Some("composer") => true,
        Some("row") => b.get("sticky") == Some(&Value::Bool(true)),
        _ => false,
    }
}

fn split_cols(w: &mut W<'_>, b: &Value, cols: Columns<'_>, pill: Option<&Value>, foot: Option<&Value>) {
    let Columns { rails, start, main, side } = cols;
    let [rails, start, main, side] = [rails, start, main, side].map(|bs| bs.into_iter().cloned().collect::<Vec<Value>>());
    let at = get(b, "id").unwrap_or("screen");
    let tabs = phone_tabs(b, &main, &side);
    let [start, mut side] = [(start, true), (side, false)].map(|(bs, start)| Column::new(bs, start, at));
    if let Some(p) = pill {
        side.inspect(p);
    }
    kids(w, &rails);
    w.open("div", "scr-cols", &[]);
    if let Some(tabs) = tabs {
        tab_row(w, b, at, &tabs);
    }
    for c in [&start, &side] {
        c.opener(w);
    }
    start.draw(w);
    w.open("div", "scr-main", &[("data-kids", "")]);
    if let Some(p) = pill {
        header_pill(w, p, (!side.blocks.is_empty()).then_some(side.id.as_str()));
    }
    kids(w, &main);
    if let Some(f) = foot {
        footer(w, f);
    }
    w.close("div");
    side.draw(w);
    w.close("div");
}

fn phone_tabs(b: &Value, main: &[Value], end: &[Value]) -> Option<Vec<String>> {
    let named = |v: &Value, k: &str| get(v, k).filter(|t| !t.is_empty()).map(str::to_owned);
    let drawer = |x: &Value| get(x, "drawer").is_some_and(|d| !d.is_empty());
    if b.get("pill").is_some_and(Value::is_object) || on(b, "side_stack") || end.is_empty() || end.len() > PHONE_TABS || end.iter().any(drawer) {
        return None;
    }
    let first = main.first().filter(|x| get(x, "type") == Some("section")).and_then(|x| named(x, "header"));
    let lead = named(b, "main_tab").or(first).or_else(|| named(b, "title")).unwrap_or_else(|| "Main".into());
    let sides = end.iter().map(|x| named(x, "tab").or_else(|| named(x, "header")).unwrap_or_else(|| "Details".into()));
    Some(std::iter::once(lead).chain(sides).collect())
}

fn tab_row(w: &mut W<'_>, b: &Value, at: &str, tabs: &[String]) {
    let name = format!("scr-{at}-tab");
    let label = get(b, "title").filter(|t| !t.is_empty()).unwrap_or("Sections");
    w.open("div", "scr-tabs", &[("role", "radiogroup"), ("aria-label", label)]);
    for (i, tab) in tabs.iter().enumerate() {
        let value = i.to_string();
        let mut attrs = vec![("type", "radio"), ("name", name.as_str()), ("value", value.as_str())];
        if i == 0 {
            attrs.push(("checked", ""));
        }
        w.open("label", "scr-tab", &[]);
        w.open("input", "", &attrs);
        w.text(tab);
        w.close("label");
    }
    w.close("div");
}

fn footer(w: &mut W<'_>, f: &Value) {
    let title = get(f, "title").filter(|t| !t.is_empty());
    let sub = get(f, "subtitle").filter(|s| !s.is_empty());
    let acts = list(f, "actions");
    let primary = f.get("primary").filter(|p| p.is_object());
    let name = title.unwrap_or("Actions");
    w.open("div", "scr-foot", &[("role", "region"), ("aria-label", name)]);
    if title.is_some() || sub.is_some() {
        w.open("div", "scr-fs", &[]);
        if let Some(t) = title {
            w.el("span", "scr-ft", t);
        }
        if let Some(s) = sub {
            w.el("span", "scr-fu", s);
        }
        w.close("div");
    }
    if !acts.is_empty() || primary.is_some() {
        w.open("div", "scr-fa", &[]);
        for a in acts {
            foot_act(w, a, false);
        }
        if let Some(p) = primary {
            foot_act(w, p, true);
        }
        w.close("div");
    }
    w.close("div");
}

fn foot_act(w: &mut W<'_>, a: &Value, primary: bool) {
    let bad = get(a, "tone") == Some("bad");
    let cls = match (primary, bad) {
        (true, true) => "primary bad",
        (true, false) => "primary",
        (false, true) => "bad",
        (false, false) => "",
    };
    match a.get("menu").and_then(Value::as_array) {
        Some(acts) => menu_act(w, a, acts, cls, &On { block: None, said: None, bare: false }),
        None => pressed(w, a, cls, false),
    }
}

fn pinned_search(w: &mut W<'_>, s: &Map<String, Value>) {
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

fn finder(w: &mut W<'_>, s: &Value, id: &str) {
    let q = get(s, "value").unwrap_or_default();
    let said = get(s, "placeholder").unwrap_or("Search");
    let f = w.post(None, get(s, "action").unwrap_or_default(), &Map::new());
    let mut open = vec![("id", id), ("role", "search")];
    if !q.is_empty() {
        open.push(("data-open", ""));
    }
    w.open("div", "sfind", &open);
    w.open("span", "sb", &[]);
    if let Some(i) = icon("search") {
        w.raw(&i.svg(""));
    }
    let mut at = vec![
        ("type", "search"),
        ("name", "q"),
        ("form", f.as_str()),
        ("autocomplete", "off"),
        ("placeholder", said),
        ("aria-label", said),
    ];
    if !q.is_empty() {
        at.push(("value", q));
    }
    w.open("input", "", &at);
    let none = Map::from_iter([("q".into(), Value::from(""))]);
    let clear = w.post(None, get(s, "action").unwrap_or_default(), &none);
    let mut x = vec![("type", "submit"), ("form", clear.as_str())];
    if q.is_empty() {
        x.push(("hidden", ""));
    }
    w.open("button", "sbx", &x);
    w.el("span", "as-button-label", "Clear");
    w.close("button");
    w.close("span");
    w.open("button", "sfc", &[("type", "submit"), ("form", clear.as_str())]);
    w.el("span", "as-button-label", "Cancel");
    w.close("button");
    w.close("div");
}

fn faces(w: &mut W<'_>, b: &Value) {
    let figures = b.get("header").map_or(&[][..], |h| list(h, "figures"));
    let figures = figures.get(..figures.len().min(3)).unwrap_or_default();
    if figures.is_empty() {
        return;
    }
    w.open("span", if figures.len() > 1 { "shf grp" } else { "shf" }, &[("aria-hidden", "true")]);
    for f in figures {
        let avatar = get(f, "avatar").unwrap_or_default();
        if let Some(src) = link(f, "avatar").filter(|a| a.contains(['/', '.'])) {
            w.open("img", "mav", &[("src", src), ("alt", "")]);
        } else {
            w.open("span", "mav ini", &[("data-face", super::face::picked(avatar))]);
            w.text(&avatar.trim().chars().next().map(String::from).unwrap_or_default());
            w.close("span");
        }
    }
    w.close("span");
}

fn bar(w: &mut W<'_>, b: &Value, back: Option<&str>, acts: &[Value], float: bool, find_id: &str) {
    w.open("p", if float { "tabh float" } else { "tabh" }, &[]);
    super::sidebar::opener_of(w, list(b, "blocks"));
    if let Some(back) = back {
        let said = if back.starts_with('/') { "Back" } else { back };
        let label = if float { "‹".to_owned() } else { format!("‹ {said}") };
        let act = Map::from_iter([("label".into(), label.into()), ("action".into(), "back".into())]);
        let named: &[(&str, &str)] = if float { &[("aria-label", said)] } else { &[] };
        if let Some(i) = icon("chevron-left").filter(|_| float) {
            w.pic = Some(Pic::Icon(i.svg(""), true));
        }
        w.act(&Value::Object(act), "b-back", None, named);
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
    faces(w, b);
    if let Some(f) = b.get("figure").filter(|f| !list(f, "avatars").is_empty()) {
        super::row::avatars(w, f, "");
    }
    let title = if float { "tw b-screen__title as-screen-label as-surface" } else { "tw b-screen__title as-screen-label" };
    w.el("span", title, &shown(b.get("title")));
    if let Some(a) = get(b, "aside") {
        w.el("span", "sba", a);
    }
    if let Some(t) = b.get("toggle").filter(|t| t.is_object()) {
        toggle(w, t);
    }
    let wrap = float && !acts.is_empty();
    if wrap {
        w.open("span", "sha", &[]);
    }
    for a in acts {
        bar_act(w, a, float);
    }
    if wrap {
        w.close("span");
    }
    if let Some(st) = b.get("status").filter(|s| s.is_object()) {
        status(w, st);
    }
    if b.get("search").is_some_and(Value::is_object) {
        search_button(w, find_id);
    }
    w.close("p");
}

fn toggle(w: &mut W<'_>, t: &Value) {
    let on = t.get("pressed").and_then(Value::as_bool) == Some(true);
    let word = if on { "on" } else { "off" };
    let mut values = serde_json::Map::new();
    values.insert("on".into(), Value::Bool(!on));
    let mut act = serde_json::Map::new();
    act.insert("label".into(), shown(t.get(word)).into());
    if let Some(x) = get(t, "action") {
        act.insert("action".into(), x.into());
    }
    act.insert("values".into(), Value::Object(values));
    act.insert("pressed".into(), Value::Bool(on));
    let act = Value::Object(act);
    let tone = get(t, "tone");
    let cls = tone.map_or_else(|| "sbt".to_owned(), |x| format!("sbt {x}"));
    let style = tone.and_then(|x| crate::site::write::tone_style("--t", x, None));
    let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    w.act(&act, &cls, None, &at);
}

fn bar_act(w: &mut W<'_>, a: &Value, float: bool) {
    match a.get("menu").and_then(Value::as_array) {
        Some(acts) => menu_act(w, a, acts, "b-screen__actions", &On { block: None, said: None, bare: false }),
        None => match get(a, "icon").filter(|_| float).and_then(icon) {
            Some(i) => {
                w.pic = Some(Pic::Icon(i.svg(""), true));
                let name = shown(a.get("label"));
                w.act(a, "b-screen__actions", None, &[("aria-label", &name)]);
            }
            None => w.act(a, "b-screen__actions", None, &[]),
        },
    }
}

fn search_button(w: &mut W<'_>, id: &str) {
    let href = format!("#{id}");
    w.open("a", "btn sfo", &[("href", &href), ("title", "Search (⌘K / ⌘F)"), ("aria-label", "Search")]);
    if let Some(i) = icon("search") {
        w.raw(&i.svg(""));
    }
    w.close("a");
}

pub(super) fn status(w: &mut W<'_>, st: &Value) {
    let tone = get(st, "tone");
    let cls = tone.map_or_else(|| "sbl".to_owned(), |t| format!("sbl {t}"));
    let style = tone.and_then(|t| crate::site::write::tone_style("--tc", t, None));
    let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    w.open("span", &cls, &[]);
    w.open("i", "sbd", &at);
    w.close("i");
    match st.get("text") {
        Some(Value::String(t)) => w.text(t),
        t => ticked(w, "span", "", t),
    }
    w.close("span");
}
