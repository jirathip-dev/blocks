use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::built::{children, Built};
use crate::expr::{eval, text, Expr, Lit, Pattern, State};
use crate::gesture::Word;
use crate::kind::{Check, Fields, Lines, Steps};

/// What the state makes of a screen: hidden blocks and fields, disabled controls and acts, messages, bound values.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct View {
    pub hidden: BTreeSet<String>,
    pub disabled: BTreeSet<String>,
    pub says: BTreeMap<String, String>,
    pub acts: BTreeSet<String>,
    pub values: BTreeMap<String, String>,
}

fn holds(b: &Value, key: &str, state: &State) -> Option<bool> {
    let e = Expr::deserialize(b.get(key).filter(|v| !v.is_null())?).ok()?;
    e.known().then(|| eval(&e, state) == Lit::Bool(true))
}

fn checks(f: &Value) -> Vec<Check> {
    let all = f.get("checks").and_then(Value::as_array).into_iter().flatten();
    let written = all.filter(|c| c.get("ok").is_some_and(|ok| !ok.is_null()));
    written.filter_map(|c| Check::deserialize(c).ok()).collect()
}

fn track_acts<'a>(tracks: &'a [Value], out: &mut Vec<&'a Value>) {
    for r in tracks {
        if let Some(xs) = r.get("actions").and_then(Value::as_array) {
            out.extend(xs);
        }
        out.extend(Word::ALL.into_iter().filter_map(|w| r.get(w)));
        if let Some(cs) = r.get("children").and_then(Value::as_array) {
            track_acts(cs, out);
        }
    }
}

fn acts(o: &serde_json::Map<String, Value>) -> Vec<&Value> {
    let row_buttons = o
        .get("buttons")
        .filter(|_| crate::kind::Row::holds_acts(o, "buttons"))
        .and_then(Value::as_array);
    let foot_menus = o
        .get("footer")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(|f| f.get("menu")?.as_array())
        .flatten();
    let foot_bar = o.get("footer").and_then(Value::as_object);
    let foot_acts = foot_bar
        .and_then(|f| f.get("actions")?.as_array())
        .into_iter()
        .flatten()
        .chain(foot_bar.and_then(|f| f.get("primary")));
    let mut all: Vec<&Value> = ["actions", "swipe", "menu"]
        .iter()
        .filter_map(|k| o.get(*k)?.as_array())
        .chain(row_buttons)
        .flatten()
        .chain(foot_menus)
        .chain(foot_acts)
        .chain(std::iter::once("button").chain(Word::ALL).filter_map(|k| o.get(k)))
        .collect();
    if let Some(ts) = o.get("tracks").and_then(Value::as_array) {
        track_acts(ts, &mut all);
    }
    let menus: Vec<&Value> = all.iter().filter_map(|a| a.get("menu")?.as_array()).flatten().collect();
    all.extend(menus);
    all
}

#[doc(hidden)]
pub fn sends(act: &Value) -> Option<&str> {
    let tap = || act.get("tap")?.get("action");
    act.get("action").or_else(tap)?.as_str()
}

fn bound(v: &Value) -> Option<&str> {
    v.get("get")?.as_str()
}

fn fields(o: &serde_json::Map<String, Value>) -> impl Iterator<Item = (&str, &Value)> {
    let top = o.get("fields").and_then(Value::as_array).into_iter().flatten();
    let grouped = o
        .get("groups")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(|g| g.get("fields")?.as_array())
        .flatten();
    top.chain(grouped).filter_map(|f| Some((f.get("name")?.as_str()?, f)))
}

#[doc(hidden)]
pub fn calc(e: &Value, values: &Value) -> Value {
    let Ok(e) = Expr::deserialize(e) else {
        return Value::Null;
    };
    Lines::worked(&e, values.as_object().unwrap_or(&Fields::new()))
}

/// What `field` holding `held` puts in local state: null, a switch, a number or a string; a list puts its length, an empty one null.
pub fn lit(_field: &Value, held: &Value) -> Lit {
    match held.as_array().map(Vec::len) {
        Some(0) => Lit::Null,
        Some(n) => Lit::Num(n.into()),
        None => Lit::deserialize(held).unwrap_or_default(),
    }
}

/// The screen's start state: its `state`, each field's `value`, each named choice's first `selected` and each named pager's `page`.
pub fn start(screen: &Built) -> State {
    start_of(screen.value())
}

/// Each block with `fields` and an id, by its id, with what its own fields hold at the start as JSON, whatever another form on the screen holds under the same names.
pub fn forms(screen: &Built) -> BTreeMap<String, Fields> {
    let mut out = BTreeMap::new();
    gather(screen.value(), &mut out);
    out
}

fn gather(v: &Value, out: &mut BTreeMap<String, Fields>) {
    match v {
        Value::Object(o) => {
            let kind = o.get("type").and_then(Value::as_str);
            let has = kind != Some("filter")
                && (o.get("fields").is_some_and(Value::is_array) || o.get("groups").is_some_and(Value::is_array));
            if let (Some(Value::String(id)), true, true) = (o.get("id"), kind.is_some(), has) {
                let own = start_of(v)
                    .into_iter()
                    .map(|(k, l)| (k, serde_json::to_value(l).unwrap_or_default()));
                out.insert(id.clone(), own.collect());
            }
            o.values().for_each(|x| gather(x, out));
        }
        Value::Array(a) => a.iter().for_each(|x| gather(x, out)),
        _ => {}
    }
}

fn start_of(v: &Value) -> State {
    let mut s: State = v
        .get("state")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default();
    seed(v, &mut s);
    s
}

#[doc(hidden)]
pub fn at_start(v: &Value) -> View {
    let mut out = View::default();
    walk(v, &start_of(v), &mut out);
    out
}

fn seed(b: &Value, s: &mut State) {
    let Some(o) = b.as_object() else { return };
    let (off, blank) = (Value::Bool(false), Value::String(String::new()));
    for (name, f) in fields(o) {
        let one = f
            .get("file")
            .filter(|x| x.is_object())
            .map(|x| Value::Array(vec![x.clone()]));
        let kind = f.get("type").and_then(Value::as_str);
        let low = f.get("min").filter(|_| kind == Some("slider"));
        let ticked = f.get("on") == Some(&Value::Bool(true));
        let tick = (kind == Some("tick")).then(|| if ticked { f.get("value").unwrap_or(&blank) } else { &off });
        let held = tick
            .or_else(|| f.get("value"))
            .or_else(|| f.get("values"))
            .or_else(|| f.get("files"))
            .or(one.as_ref())
            .or(low);
        s.insert(name.into(), lit(f, held.unwrap_or(&Value::Null)));
    }
    if let (Some("chips" | "choice"), Some(Value::String(name))) =
        (o.get("type").and_then(Value::as_str), o.get("name"))
    {
        let sel = o.get("selected");
        let first = sel.and_then(Value::as_array).map_or(sel, |a| a.first());
        s.insert(
            name.clone(),
            first
                .and_then(|v| serde_json::from_value(v.clone()).ok())
                .unwrap_or_default(),
        );
    }
    match o.get("type").and_then(Value::as_str) {
        Some("pagination") => seed_named(o, "page", s),
        Some("steps") => {
            let id = o.get("id").and_then(Value::as_str).filter(|n| !n.is_empty());
            if let (Some(id), Some(story)) = (id, played(b)) {
                s.insert(id.into(), Lit::Str(story.start()));
            }
        }
        Some("filter") => crate::kind::Filter::seed_state(o, s),
        Some("stat") => {
            if let Some(pick) = o.get("pick").and_then(Value::as_object) {
                seed_named(pick, "default", s);
            }
        }
        _ => {}
    }
    if o.get("type").and_then(Value::as_str) == Some("timeline") && o.get("fold").and_then(Value::as_str) == Some("one")
    {
        if let Some(id) = o.get("id").and_then(Value::as_str).filter(|n| !n.is_empty()) {
            let open = o
                .get("tracks")
                .and_then(Value::as_array)
                .and_then(|ts| crate::kind::tracks::open_parent(ts))
                .map_or(Lit::Null, |r| Lit::Str(r.into()));
            s.insert(id.into(), open);
        }
    }
    children(o).for_each(|c| seed(c, s));
}

fn seed_named(o: &serde_json::Map<String, Value>, key: &str, s: &mut State) {
    if let Some(name) = o.get("name").and_then(Value::as_str).filter(|n| !n.is_empty()) {
        s.insert(
            name.into(),
            o.get(key)
                .and_then(|v| serde_json::from_value(v.clone()).ok())
                .unwrap_or_default(),
        );
    }
}

/// What `state` makes of `screen`: a `show` or `enabled` that does not hold, a check that fails, a bound value's text.
pub fn view(screen: &Built, state: &State) -> View {
    let mut v = View::default();
    walk(screen.value(), state, &mut v);
    v
}

fn played(b: &Value) -> Option<Steps> {
    Steps::deserialize(b).ok().filter(Steps::plays)
}

fn staged(b: &Value, state: &State, v: &mut View) {
    let Some(id) = b.get("id").and_then(Value::as_str) else {
        return;
    };
    let Some(story) = played(b) else { return };
    let held = match state.get(id) {
        Some(Lit::Str(h)) => Some(h.as_str()),
        _ => None,
    };
    let (i, n) = story.at(held);
    v.hidden.extend(story.hidden(i, n));
}

fn walk(b: &Value, state: &State, v: &mut View) {
    let Some(o) = b.as_object() else { return };
    let id = o.get("id").and_then(Value::as_str).map(String::from);
    if holds(b, "show", state) == Some(false) {
        v.hidden.extend(id);
        return;
    }
    if o.get("type").and_then(Value::as_str) == Some("steps") {
        staged(b, state, v);
    }
    if holds(b, "enabled", state) == Some(false) {
        v.disabled.extend(id.clone());
    }
    let mut failing = false;
    for (name, f) in fields(o) {
        if holds(f, "show", state) == Some(false) {
            v.hidden.insert(name.into());
            continue;
        }
        if holds(f, "enabled", state) == Some(false) {
            v.disabled.insert(name.into());
        }
        let fails = |c: &&Check| c.ok.known() && eval(&c.ok, state) != Lit::Bool(true);
        if let Some(c) = checks(f).iter().find(fails) {
            failing = true;
            v.says.insert(name.into(), c.say.clone());
        }
    }
    if failing {
        v.disabled.extend(id);
    }
    for a in acts(o)
        .into_iter()
        .filter(|a| holds(a, "enabled", state) == Some(false))
    {
        v.acts.extend(sends(a).map(String::from));
    }
    let items = o.get("items").and_then(Value::as_array).into_iter().flatten();
    for k in std::iter::once(b).chain(items).filter_map(|i| bound(i.get("value")?)) {
        v.values.insert(k.into(), text(state.get(k).unwrap_or(&Lit::Null)));
    }
    children(o).for_each(|c| walk(c, state, v));
}

/// The input attributes a field's checks give a page with no script: `required`, `type` and `maxlength`.
pub fn hints(field: &Value) -> Vec<(&'static str, String)> {
    let name = field.get("name").and_then(Value::as_str).unwrap_or_default();
    let me = |e: &Expr| matches!(e, Expr::Get(k) if k == name);
    let len = |e: &Expr| matches!(e, Expr::Len(x) if me(x));
    let int = |e: &Expr| match e {
        Expr::Lit(Lit::Num(n)) => n.as_u64(),
        _ => None,
    };
    let bound = |p: &[Expr; 2], below: bool| match (p, below) {
        ([a, b], true) if len(a) => int(b).and_then(|n| n.checked_sub(1)),
        ([a, b], false) if len(b) => int(a),
        _ => None,
    };
    let hint = |c: &Check| match &c.ok {
        Expr::Is(m) if me(&m.value) && m.pattern == Pattern::Filled => Some(("required", String::new())),
        Expr::Is(m) if me(&m.value) && m.pattern == Pattern::Email => Some(("type", "email".into())),
        Expr::Lt(p) => bound(p, true).map(|n| ("maxlength", n.to_string())),
        Expr::Not(x) => match &**x {
            Expr::Lt(p) => bound(p, false).map(|n| ("maxlength", n.to_string())),
            _ => None,
        },
        _ => None,
    };
    checks(field).iter().filter_map(hint).collect()
}
