use std::collections::{BTreeMap, BTreeSet};

use crate::gesture::Word;
use crate::kind::{astray, linkable, stray, tracks, Block, Fallback, Fields, HoverCard, Row, Screen, Tap};
use serde::Serialize;
use serde_json::{Map, Value};

/// What makes a screen unfit to send: a server checks its own before it serves it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(tag = "fault", rename_all = "kebab-case")]
pub enum Fault {
    Twice {
        id: String,
        at: [String; 2],
    },
    ActTwice {
        block: String,
        action: String,
        at: [String; 2],
    },
    Unnamed {
        kind: String,
    },
    Unknown {
        kind: String,
    },
    Shape {
        kind: String,
        why: String,
    },
    Extra {
        kind: String,
        field: String,
    },
    Clash {
        kind: String,
    },
    Bare {
        kind: String,
        id: String,
    },
    State {
        key: String,
    },
    Link {
        at: String,
        url: String,
    },
    Aim {
        field: String,
        id: String,
    },
}

/// A screen as it goes on the wire: typed in with its fallbacks written, or read in as JSON.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Built(Value);

pub(crate) const LISTS: [&str; 5] = ["blocks", "rows", "buttons", "cells", "detail"];
const PLACED: [&str; 6] = ["blocks", "rows", "buttons", "peek", "cells", "detail"];
const NESTED: [(&str, &str); 2] = [("rounds", "blocks"), ("tracks", "detail")];
const DRAWN: [&str; 3] = ["row", "text", "island"];
const LINKS: [&str; 5] = ["url", "href", "link", "open", "src"];

fn elems<'a>(o: &'a Fields, k: &str) -> impl Iterator<Item = &'a Value> {
    o.get(k).and_then(Value::as_array).into_iter().flatten()
}

fn owns(o: &Fields, k: &str) -> bool {
    (!matches!(kind(o), "table" | "terminal") || k != "rows") && !Row::holds_acts(o, k) && Row::holds_blocks(o, k)
}

fn placed(o: &Fields) -> impl Iterator<Item = (String, &Value)> {
    let lists = PLACED
        .iter()
        .filter(|k| owns(o, k))
        .filter_map(|k| Some(((*k).to_string(), o.get(*k)?)));
    let nested = NESTED.into_iter().filter(|(a, _)| *a != "tracks").flat_map(|(a, b)| {
        elems(o, a)
            .enumerate()
            .filter_map(move |(i, r)| Some((format!("{a}/{i}/{b}"), r.get(b)?)))
    });
    let lists = lists
        .chain(nested)
        .filter_map(|(at, l)| Some((at, l.as_array()?)))
        .flat_map(|(at, l)| l.iter().enumerate().map(move |(i, v)| (format!("{at}/{i}"), v)))
        .chain(tracks::details(o));
    HoverCard::trigger(o).into_iter().chain(lists)
}

pub(crate) fn children(o: &Fields) -> impl Iterator<Item = &Value> {
    let nested = [("rounds", "blocks"), ("items", "blocks")]
        .into_iter()
        .flat_map(|(a, b)| elems(o, a).filter_map(move |r| r.get(b)));
    let lists = LISTS.iter().filter(|k| owns(o, k)).filter_map(|k| o.get(*k));
    HoverCard::trigger(o)
        .map(|(_, v)| v)
        .into_iter()
        .chain(lists.chain(nested).filter_map(Value::as_array).flatten())
        .chain(tracks::details(o).into_iter().map(|(_, v)| v))
}

fn kind(o: &Fields) -> &str {
    o.get("type").and_then(Value::as_str).unwrap_or_default()
}

fn plain(o: &Fields) -> Fallback {
    if let Some(own) = Block::fallback_of(kind(o), o) {
        return own;
    }
    let text = |k: &str| o.get(k).and_then(Value::as_str).filter(|s| !s.is_empty());
    let named = [
        "title", "label", "header", "question", "name", "file", "command", "source", "src",
    ];
    Fallback {
        title: named
            .into_iter()
            .find_map(text)
            .unwrap_or(if kind(o) == "toast" { "Done" } else { kind(o) })
            .into(),
        subtitle: text("subtitle").map(Into::into),
        tap: o.get("tap").and_then(|t| serde_json::from_value::<Tap>(t.clone()).ok()),
    }
}

fn write_fallbacks(v: &mut Value) {
    let Value::Object(o) = v else { return };
    let k = kind(o);
    let row = k == "row";
    if Block::KINDS.contains(&k) && !DRAWN.contains(&k) && !o.contains_key("fallback") {
        if let Ok(f) = serde_json::to_value(plain(o)) {
            o.insert("fallback".into(), f);
        }
    }
    let each = |l: &mut Value| l.as_array_mut().into_iter().flatten().for_each(write_fallbacks);
    for key in PLACED.into_iter().filter(|k| row || *k != "detail") {
        o.get_mut(key).into_iter().for_each(each);
    }
    HoverCard::trigger_mut(o).into_iter().for_each(write_fallbacks);
    tracks::write_fallbacks(o, &write_fallbacks);
    for (a, b) in NESTED.into_iter().filter(|(a, _)| *a != "tracks") {
        for r in o.get_mut(a).and_then(Value::as_array_mut).into_iter().flatten() {
            r.get_mut(b).into_iter().for_each(each);
        }
    }
}

pub(crate) fn shallow(o: &Fields) -> Value {
    fn bare(o: &Fields, cut: &[&str], top: bool) -> Value {
        let strip = |xs: &[Value], b: &str| {
            xs.iter()
                .map(|r| r.as_object().map_or_else(|| r.clone(), |r| bare(r, &[b], false)))
                .collect()
        };
        let field = |(k, v): (&String, &Value)| {
            let v = match v {
                _ if cut.contains(&k.as_str()) => Value::Array(vec![]),
                Value::Array(xs) if top && k == "tracks" => Value::Array(tracks::strip(xs)),
                Value::Array(xs) if top => NESTED
                    .iter()
                    .find(|&&(a, _)| a == k)
                    .map_or_else(|| v.clone(), |&(_, b)| Value::Array(strip(xs, b))),
                v => v.clone(),
            };
            (k.clone(), v)
        };
        Value::Object(o.iter().map(field).collect())
    }
    let cut: Vec<&str> = LISTS
        .into_iter()
        .filter(|k| {
            (!matches!(kind(o), "terminal" | "skeleton") || *k != "rows")
                && !Row::holds_acts(o, k)
                && Row::holds_blocks(o, k)
        })
        .collect();
    bare(o, &cut, true)
}

#[derive(Default)]
struct Walk<'a> {
    app: &'a [&'a str],
    ids: BTreeMap<String, String>,
    acts: BTreeMap<(String, String), String>,
    keys: Vec<String>,
    rows: BTreeSet<String>,
    aims: Vec<(String, String)>,
    out: Vec<Fault>,
}

impl Walk<'_> {
    fn block(&mut self, v: &Value, at: &str, scope: &str) {
        let Value::Object(o) = v else {
            let why = "a block that is no object".into();
            return self.out.push(Fault::Shape {
                kind: String::new(),
                why,
            });
        };
        let k = kind(o).to_string();
        let id = o.get("id").and_then(Value::as_str);
        match id {
            Some("") => self.out.push(Fault::Unnamed { kind: k.clone() }),
            Some(id) => {
                if let Some(first) = self.ids.insert(id.into(), at.into()) {
                    self.out.push(Fault::Twice {
                        id: id.into(),
                        at: [first, at.into()],
                    });
                }
            }
            None if k == "island"
                || (k == "section"
                    && (o.get("fold").is_some_and(Value::is_object)
                        || o.get("column")
                            .and_then(|c| c.get("resize"))
                            .is_some_and(Value::is_object)))
                || (k == "timeline" && tracks::needs_id(o))
                || Word::ALL.iter().any(|w| o.get(*w).is_some_and(Value::is_object)) =>
            {
                self.out.push(Fault::Unnamed { kind: k.clone() });
            }
            _ => {}
        }
        let app = self.app.contains(&k.as_str()) && !Block::KINDS.contains(&k.as_str());
        let title = o.get("fallback").and_then(|f| f.get("title")).and_then(Value::as_str);
        if (k == "island" || app) && title.is_none_or(str::is_empty) {
            let (kind, id) = (k.clone(), id.unwrap_or_default().into());
            self.out.push(Fault::Bare { kind, id });
        }
        if Block::KINDS.contains(&k.as_str()) {
            let scope = id.filter(|i| !i.is_empty()).unwrap_or(scope);
            let top = shallow(o);
            for (v, p, s) in tracks::scoped(&k, tracks::sent_once(&top), at, scope) {
                self.sends(&v, &p, &s);
            }
            self.core(&k, o, top);
            for (p, c) in placed(o) {
                self.placement(&k, o, &p, c);
                self.block(c, &format!("{at}/{p}"), scope);
            }
        } else if !self.app.contains(&k.as_str()) {
            self.out.push(Fault::Unknown { kind: k });
        }
    }

    fn placement(&mut self, k: &str, o: &Fields, p: &str, c: &Value) {
        let section = c.get("type") == Some(&"section".into());
        let modal = k == "modal" || k == "sheet";
        let own = (modal || (k == "screen" && o.get("focus") != Some(&Value::Bool(true)))) && p.starts_with("blocks/");
        let cols = k == "section" && o.get("columns") == Some(&Value::Bool(true));
        let side = c.get("side").is_some_and(|s| s == true || s == "start" || s == "end");
        let why = if section && side && !own {
            "side is set on a section that is not a non-focus screen's or a modal's own block"
        } else if section && !cols && c.get("column").is_some_and(Value::is_object) {
            "column is set on a section that is not a columns section's own block"
        } else {
            return;
        };
        self.out.push(Fault::Shape {
            kind: "section".into(),
            why: why.into(),
        });
    }

    fn sends(&mut self, v: &Value, at: &str, scope: &str) {
        let inner = |x: &Value, k: &dyn std::fmt::Display| (x.is_object() || x.is_array()).then(|| format!("{at}/{k}"));
        match v {
            Value::Object(o) => {
                let row = o
                    .get("values")
                    .and(o.get("menu"))
                    .or_else(|| o.get("bars"))
                    .and(o.get("id"));
                let scope = &row.map_or(scope.into(), |r| format!("{scope}/{r}"));
                let links = LINKS.iter().filter_map(|k| o.get(*k).and_then(Value::as_str));
                self.out.extend(links.filter(|u| !linkable(u)).map(|u| Fault::Link {
                    at: at.into(),
                    url: u.into(),
                }));
                if let Some(a) = o.get("action").and_then(Value::as_str) {
                    if let Some(first) = self.acts.insert((scope.clone(), a.to_string()), at.into()) {
                        self.out.push(Fault::ActTwice {
                            block: scope.into(),
                            action: a.into(),
                            at: [first, at.into()],
                        });
                    }
                }
                let own = o.get("value").and_then(Value::as_str).map(|v| format!("{scope}/{v}"));
                for (k, x) in o.iter().filter(|(k, _)| *k != "fallback" && *k != "trigger") {
                    if let Some(p) = inner(x, k) {
                        self.sends(x, &p, own.as_deref().filter(|_| k == "acts").unwrap_or(scope));
                    }
                }
            }
            Value::Array(l) => {
                for (i, x) in l.iter().enumerate() {
                    if let Some(p) = inner(x, &i) {
                        self.sends(x, &p, scope);
                    }
                }
            }
            _ => {}
        }
    }

    fn core(&mut self, k: &str, o: &Fields, top: Value) {
        fn name(v: &Value) -> Option<&str> {
            v.get("name").and_then(Value::as_str)
        }
        match Block::read(k, top) {
            Err(e) => self.out.push(Fault::Shape {
                kind: k.into(),
                why: e.to_string(),
            }),
            Ok(b) => {
                let extra = b.more().into_iter().flat_map(Map::keys).filter(|f| *f != "fallback");
                let extra = extra.map(|f| Fault::Extra {
                    kind: k.into(),
                    field: f.clone(),
                });
                let why = b.unfit().or_else(|| stray(k, o)).into_iter().chain(astray(k, o));
                self.out
                    .extend(extra.chain(why.map(|why| Fault::Shape { kind: k.into(), why })));
            }
        }
        match k {
            "chips" | "choice" => self.keys.extend(o.get("name").and_then(Value::as_str).map(Into::into)),
            "filter" => self.keys.extend(crate::kind::Filter::state_keys(o)),
            "stat" => self
                .keys
                .extend(o.get("pick").and_then(name).filter(|n| !n.is_empty()).map(Into::into)),
            "timeline" => self.keys.extend(tracks::fold_key(o)),
            "form" | "config" => {
                let grouped =
                    elems(o, "groups").flat_map(|g| g.get("fields").and_then(Value::as_array).into_iter().flatten());
                for f in elems(o, "fields").chain(grouped) {
                    self.keys.extend(name(f).map(Into::into));
                    if f.get("type").and_then(Value::as_str) == Some("search") {
                        let aim = name(f).zip(f.get("filters").and_then(Value::as_str));
                        self.aims.extend(aim.map(|(a, b)| (a.into(), b.into())));
                    }
                }
            }
            "list" | "table" => self.rows.extend(o.get("id").and_then(Value::as_str).map(Into::into)),
            _ => {}
        }
    }
}

fn gets<'a>(v: &'a Value, out: &mut Vec<&'a str>) {
    match v {
        Value::Object(o) => match (o.len(), o.get("get").and_then(Value::as_str)) {
            (1, Some(k)) => out.push(k),
            _ => o.iter().filter(|(k, _)| *k != "calc").for_each(|(_, x)| gets(x, out)),
        },
        Value::Array(a) => a.iter().for_each(|x| gets(x, out)),
        _ => {}
    }
}

impl Built {
    /// A server's own screen, typed in; each block a client may not draw gets its fallback.
    pub fn of(screen: &Screen) -> Built {
        let mut v = serde_json::to_value(Block::Screen(Box::new(screen.clone()))).unwrap_or_default();
        write_fallbacks(&mut v);
        Built(v)
    }

    /// Another server's or a plugin's screen, read in as JSON.
    pub fn new(v: Value) -> Built {
        Built(v)
    }

    /// The screen as JSON.
    pub fn value(&self) -> &Value {
        &self.0
    }

    /// Every fault of the screen, given the app's own kinds.
    pub fn check(&self, app: &[&str]) -> Vec<Fault> {
        let mut w = Walk { app, ..Walk::default() };
        let clash = app.iter().filter(|k| Block::KINDS.contains(k));
        w.out.extend(clash.map(|k| Fault::Clash { kind: (*k).into() }));
        let state = self.0.get("state").and_then(Value::as_object).into_iter().flatten();
        w.keys.extend(state.map(|(k, _)| k.clone()));
        w.block(&self.0, "", "");
        let aims = w.aims.into_iter().filter(|(_, id)| !w.rows.contains(id));
        w.out.extend(aims.map(|(field, id)| Fault::Aim { field, id }));
        let (mut declared, mut state) = (BTreeSet::new(), BTreeSet::new());
        state.extend(w.keys.iter().filter(|k| !declared.insert(k.as_str())).cloned());
        let mut used = vec![];
        gets(&self.0, &mut used);
        state.extend(used.into_iter().filter(|k| !declared.contains(k)).map(String::from));
        w.out.extend(state.into_iter().map(|key| Fault::State { key }));
        w.out
    }
}
