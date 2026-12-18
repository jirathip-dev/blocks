use serde_json::{Map, Value};

use super::row::pressable_as;
use blocks_core::linkable;
use crate::site::menu::{menu, On};
use crate::site::write::{badge_span, esc, get, list, on, sends, shown, ticked, toned, Go, W};

const WORDS: [(&str, &str); 11] = [
    ("ok", "ok"),
    ("working", "working"),
    ("done", "done"),
    ("warn", "warning"),
    ("needs", "needs you"),
    ("bad", "error"),
    ("fail", "failed"),
    ("info", "info"),
    ("mute", "muted"),
    ("idle", "idle"),
    ("accent", "accent"),
];

pub(super) fn tone_word(t: &str) -> &str {
    WORDS.iter().find(|(k, _)| *k == t).map_or(t, |(_, w)| w)
}

pub(super) fn with_id(id: Option<&Value>, v: &Value) -> Value {
    let mut v = v.clone();
    if let Some(o) = v.as_object_mut() {
        let mut values = Map::from_iter([("id".to_owned(), id.cloned().unwrap_or(Value::Null))]);
        values.extend(o.get("values").and_then(Value::as_object).cloned().unwrap_or_default());
        o.insert("values".into(), Value::Object(values));
    }
    v
}

pub(super) fn tap_of(id: Option<&Value>, t: &Value) -> Value {
    if get(t, "action").is_some() {
        with_id(id, t)
    } else {
        t.clone()
    }
}

pub(super) fn go_open(w: &mut W<'_>, go: &Go, cls: &str, act: bool, stay: &'static str) -> &'static str {
    match go {
        Go::Url(u) => {
            w.open("a", cls, &[("href", u), ("target", "_blank"), ("rel", "noopener")]);
            "a"
        }
        Go::Open(u) => {
            w.open("a", cls, &[("href", u)]);
            "a"
        }
        Go::Post(f, x) => {
            let mut at = vec![("type", "submit"), ("form", f.as_str())];
            if act && !x.is_empty() {
                at.push(("data-action", x.as_str()));
            }
            w.open("button", cls, &at);
            "button"
        }
        Go::Sheet(s) => {
            w.open("button", cls, &[("type", "button"), ("data-sheet", s)]);
            "button"
        }
        Go::Copy(c) => {
            w.open("button", cls, &[("type", "button"), ("data-copy", c)]);
            "button"
        }
        Go::Stay => {
            let at: &[(&str, &str)] = if stay == "button" { &[("type", "button")] } else { &[] };
            w.open(stay, cls, at);
            stay
        }
    }
}

struct Seen<'a> {
    node: &'a Value,
    open: bool,
    kids: Vec<Seen<'a>>,
    more: bool,
}

fn has(n: &Value, k: &str) -> bool {
    n.get(k).is_some_and(|v| !v.is_null())
}

fn branch(n: &Value) -> bool {
    has(n, "children") || has(n, "more")
}

fn whole(n: &Value) -> Seen<'_> {
    Seen {
        node: n,
        open: branch(n) && on(n, "expanded"),
        kids: list(n, "children").iter().filter(|k| k.is_object()).map(whole).collect(),
        more: has(n, "more"),
    }
}

fn hits(text: &str, q: &str) -> bool {
    let t = text.to_lowercase();
    q.to_lowercase().split_whitespace().all(|w| t.contains(w))
}

fn seen<'a>(nodes: &'a [Value], q: &str) -> Vec<Seen<'a>> {
    let nodes = nodes.iter().filter(|n| n.is_object());
    if q.trim().is_empty() {
        return nodes.map(whole).collect();
    }
    nodes
        .filter_map(|n| {
            let said = format!("{} {}", shown(n.get("label")), toned(n.get("subtitle")).0);
            if hits(&said, q) {
                return Some(whole(n));
            }
            let kids = seen(list(n, "children"), q);
            (!kids.is_empty()).then_some(Seen {
                node: n,
                open: true,
                kids,
                more: false,
            })
        })
        .collect()
}

fn act_of(id: Option<&Value>, a: &Value) -> Value {
    let mut a = with_id(id, a);
    if let Some(o) = a.as_object_mut() {
        let menu = o.get("menu").and_then(Value::as_array).map(|m| m.iter().map(|x| act_of(id, x)).collect());
        if let Some(m) = menu {
            o.insert("menu".into(), Value::Array(m));
        }
    }
    a
}

fn lead(w: &mut W<'_>, level: usize, branch: bool) {
    w.open("span", "trg", &[("aria-hidden", "true")]);
    for _ in 1..level {
        w.el("i", "", "");
    }
    w.open("span", if branch { "trc" } else { "trc leaf" }, &[]);
    if let Some(i) = blocks_core::theme::icon("chevron-left") {
        w.raw(&i.svg(""));
    }
    w.close("span");
    w.close("span");
}

fn mark(w: &mut W<'_>, n: &Value) {
    let t = get(n, "tone").unwrap_or_default();
    let icon = get(n, "icon").unwrap_or_default();
    let cls = format!("tric {t}");
    if let Some(i) = blocks_core::theme::icon(icon) {
        w.raw(&i.svg(&esc(cls.trim())));
    } else if !icon.is_empty() && !icon.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') {
        w.open("span", cls.trim(), &[("aria-hidden", "true")]);
        w.text(icon);
        w.close("span");
    } else if !t.is_empty() {
        w.open("i", &format!("trd {t}"), &[("aria-hidden", "true")]);
        w.close("i");
    }
}

fn actions(w: &mut W<'_>, n: &Value, b: &Value) {
    let all: Vec<Value> = list(n, "actions")
        .iter()
        .filter(|a| a.is_object())
        .map(|a| act_of(n.get("id"), a))
        .collect();
    if all.is_empty() {
        return;
    }
    let (lists, plain): (Vec<&Value>, Vec<&Value>) = all.iter().partition(|a| !list(a, "menu").is_empty());
    let label = shown(n.get("label"));
    let id = shown(n.get("id"));
    w.open("span", "tra", &[]);
    for a in &plain {
        pressable_as(w, a, b.get("id"), "trab");
    }
    for m in &lists {
        let said = format!("{}: {label}", shown(m.get("label")));
        let on = On {
            block: b.get("id"),
            said: Some(&said),
            bare: false,
        };
        menu(w, &format!("{id}-menu"), "⋯", list(m, "menu"), "tram", &on);
    }
    if !plain.is_empty() {
        let folded: Vec<Value> = plain
            .iter()
            .map(|a| (*a).clone())
            .chain(lists.iter().flat_map(|m| list(m, "menu").iter().cloned()))
            .collect();
        let said = format!("More: {label}");
        let on = On {
            block: b.get("id"),
            said: Some(&said),
            bare: false,
        };
        menu(w, &format!("{id}-fold"), "⋯", &folded, "traf", &on);
    }
    w.close("span");
}

fn placed<'a>(level: &'a str, pos: &'a str, size: &'a str) -> Vec<(&'static str, &'a str)> {
    vec![
        ("role", "treeitem"),
        ("aria-level", level),
        ("aria-posinset", pos),
        ("aria-setsize", size),
    ]
}

fn more_row(w: &mut W<'_>, n: &Value, level: usize, pos: usize, b: &Value) {
    let more = n.get("more");
    let url = more.and_then(Value::as_str).filter(|u| linkable(u));
    let page = more.filter(|m| m.is_object());
    let action = page.and_then(|m| get(m, "action"));
    let (lv, p) = (level.to_string(), pos.to_string());
    let said = format!("Load more in {}", shown(n.get("label")));
    let mut at = placed(&lv, &p, &p);
    at.push(("aria-label", &said));
    if url.is_none() {
        at.extend(action.map(|a| ("data-action", a)));
    }
    w.open("li", "tri trm", &at);
    w.open("div", "trr", &[]);
    lead(w, level, false);
    let tag = match (url, action) {
        (Some(u), _) => {
            w.open("a", "trml", &[("href", u), ("target", "_blank"), ("rel", "noopener")]);
            "a"
        }
        (None, Some(a)) => {
            let values = Map::from_iter([
                ("cursor".to_owned(), page.and_then(|m| m.get("cursor")).cloned().unwrap_or_default()),
                ("parent".to_owned(), n.get("id").cloned().unwrap_or_default()),
            ]);
            let f = w.post(b.get("id"), a, &values);
            w.open("button", "trml", &[("type", "submit"), ("form", &f)]);
            "button"
        }
        (None, None) => {
            w.open("span", "trml", &[]);
            "span"
        }
    };
    w.text("+ Load more…");
    w.close(tag);
    w.close("div");
    w.close("li");
}

fn described(n: &Value) -> String {
    let sub = toned(n.get("subtitle")).0;
    let tone = get(n, "tone").map(tone_word).unwrap_or_default();
    let badge = n.get("badge").map(|x| toned(Some(x)).0).unwrap_or_default();
    [sub.as_str(), tone, badge.as_str()]
        .into_iter()
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join(", ")
}

fn subtitle(w: &mut W<'_>, sub: &Value) {
    let (text, tone) = if sub.is_object() {
        (sub.get("text"), get(sub, "tone").unwrap_or_default())
    } else {
        (Some(sub), "")
    };
    ticked(w, "span", format!("trs {tone}").trim(), text);
}

fn item(w: &mut W<'_>, s: &Seen<'_>, level: usize, pos: usize, size: usize, b: &Value) {
    let n = s.node;
    let br = branch(n);
    let label = shown(n.get("label"));
    let more = described(n);
    let tap = n.get("tap").filter(|t| t.is_object()).map(|t| tap_of(n.get("id"), t));
    let (lv, p, sz) = (level.to_string(), pos.to_string(), size.to_string());
    let mut at = placed(&lv, &p, &sz);
    at.push(("aria-label", &label));
    if !more.is_empty() {
        at.push(("aria-description", &more));
    }
    at.push(("aria-selected", if on(n, "selected") { "true" } else { "false" }));
    if br {
        at.push(("aria-expanded", if s.open { "true" } else { "false" }));
    }
    at.extend(sends(tap.as_ref()).map(|a| ("data-action", a)));
    w.open("li", if br { "tri br" } else { "tri" }, &at);
    let row = if br {
        let opened: &[(&str, &str)] = if s.open { &[("open", "")] } else { &[] };
        w.open("details", "", opened);
        "summary"
    } else {
        "div"
    };
    w.open(row, "trr", &[]);
    lead(w, level, br);
    mark(w, n);
    w.open("span", "trb", &[]);
    let go = w.tap(tap.as_ref(), b.get("id"));
    let tag = go_open(w, &go, "trt", false, "span");
    w.text(&label);
    w.close(tag);
    if let Some(sub) = n.get("subtitle").filter(|v| !v.is_null()) {
        subtitle(w, sub);
    }
    w.close("span");
    if let Some(badge) = n.get("badge").filter(|v| !v.is_null()) {
        badge_span(w, "trbd", badge);
    }
    actions(w, n, b);
    w.close(row);
    let kids = s.kids.len() + usize::from(s.more);
    if kids > 0 {
        w.open("ul", "trk", &[("role", "group")]);
        for (i, k) in s.kids.iter().enumerate() {
            item(w, k, level + 1, i + 1, kids, b);
        }
        if s.more {
            more_row(w, n, level + 1, kids, b);
        }
        w.close("ul");
    }
    if br {
        w.close("details");
    }
    w.close("li");
}

fn search(w: &mut W<'_>, b: &Value, s: &Value, q: &str) {
    let form = get(s, "action").map(|a| w.post(b.get("id"), a, &Map::new()));
    w.open("div", "trf", &[("role", "search")]);
    if let Some(i) = blocks_core::theme::icon("search") {
        w.raw(&i.svg("trsi"));
    }
    let hint = get(s, "placeholder").unwrap_or_default();
    let name = if hint.is_empty() { "Filter" } else { hint };
    let mut at = vec![
        ("type", "search"),
        ("name", "q"),
        ("value", q),
        ("placeholder", hint),
        ("aria-label", name),
    ];
    let mut clear = vec![("type", "reset"), ("aria-label", "Clear filter")];
    if let Some(f) = form.as_deref() {
        at.push(("form", f));
        clear.push(("form", f));
    }
    if q.is_empty() {
        clear.push(("hidden", ""));
    }
    w.open("input", "trq", &at);
    w.open("button", "trx", &clear);
    w.text("×");
    w.close("button");
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let compact = get(b, "density") == Some("compact");
    w.open_block("div", if compact { "trw compact" } else { "trw" }, b, &[]);
    let title = get(b, "title").filter(|t| !t.is_empty());
    if let Some(t) = title {
        w.el("div", "trh b-tree__title as-title-label", t);
    }
    let find = b.get("search").filter(|s| s.is_object());
    let q = find.and_then(|s| get(s, "value")).unwrap_or_default();
    if let Some(s) = find {
        search(w, b, s, q);
    }
    let seen = seen(list(b, "nodes"), q);
    let mut at = vec![("role", "tree"), ("aria-label", title.unwrap_or("Tree"))];
    if seen.is_empty() {
        at.push(("hidden", ""));
    }
    w.open("ul", "trl", &at);
    for (i, s) in seen.iter().enumerate() {
        item(w, s, 1, i + 1, seen.len(), b);
    }
    w.close("ul");
    let mut at = vec![("role", "status")];
    if !seen.is_empty() {
        at.push(("hidden", ""));
    }
    w.open("p", "empty tre", &at);
    w.text(get(b, "empty").filter(|e| !e.is_empty()).unwrap_or("Nothing here"));
    w.close("p");
    w.close("div");
}
