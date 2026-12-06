use std::collections::{BTreeMap, BTreeSet};

use serde::Serialize;
use serde_json::{Map, Value};

use crate::gesture::Word;
use crate::kind::{linkable, Block, Boxplot, Fallback, Fields, Gauge, Plot, Screen, Steps, Table, Tap, Terminal};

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

pub(crate) const LISTS: [&str; 3] = ["blocks", "rows", "buttons"];
const DRAWN: [&str; 3] = ["row", "text", "island"];
const LINKS: [&str; 5] = ["url", "href", "link", "open", "src"];

fn placed(o: &Fields) -> impl Iterator<Item = (String, &Value)> {
    let rows = !matches!(kind(o), "table" | "terminal");
    let lists = LISTS
        .iter()
        .filter(move |k| rows || **k != "rows")
        .filter_map(|k| Some(((*k).to_string(), o.get(*k)?)));
    let rounds = o.get("rounds").and_then(Value::as_array).into_iter().flatten();
    let in_rounds = rounds
        .enumerate()
        .filter_map(|(i, r)| Some((format!("rounds/{i}/blocks"), r.get("blocks")?)));
    lists
        .chain(in_rounds)
        .filter_map(|(at, l)| Some((at, l.as_array()?)))
        .flat_map(|(at, l)| l.iter().enumerate().map(move |(i, v)| (format!("{at}/{i}"), v)))
}

pub(crate) fn children(o: &Fields) -> impl Iterator<Item = &Value> {
    let rounds = o.get("rounds").and_then(Value::as_array).into_iter().flatten();
    let in_rounds = rounds.filter_map(|r| r.get("blocks"));
    let rows = !matches!(kind(o), "table" | "terminal");
    LISTS
        .iter()
        .filter(move |k| rows || **k != "rows")
        .filter_map(|k| o.get(*k))
        .chain(in_rounds)
        .filter_map(Value::as_array)
        .flatten()
}

fn kind(o: &Fields) -> &str {
    o.get("type").and_then(Value::as_str).unwrap_or_default()
}

fn plain(o: &Fields) -> Fallback {
    let table = (kind(o) == "table").then(|| serde_json::from_value::<Table>(Value::Object(o.clone())).ok());
    if let Some(t) = table.flatten() {
        return t.fallback();
    }
    let plot = (kind(o) == "plot").then(|| serde_json::from_value::<Plot>(Value::Object(o.clone())).ok());
    if let Some(p) = plot.flatten() {
        return p.fallback();
    }
    let boxplot = (kind(o) == "boxplot").then(|| serde_json::from_value::<Boxplot>(Value::Object(o.clone())).ok());
    if let Some(b) = boxplot.flatten() {
        return b.fallback();
    }
    let gauge = (kind(o) == "gauge").then(|| serde_json::from_value::<Gauge>(Value::Object(o.clone())).ok());
    if let Some(g) = gauge.flatten() {
        return g.fallback();
    }
    let terminal = (kind(o) == "terminal").then(|| serde_json::from_value::<Terminal>(Value::Object(o.clone())).ok());
    if let Some(t) = terminal.flatten() {
        return t.fallback();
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
    if Block::KINDS.contains(&k) && !DRAWN.contains(&k) && !o.contains_key("fallback") {
        if let Ok(f) = serde_json::to_value(plain(o)) {
            o.insert("fallback".into(), f);
        }
    }
    for key in LISTS {
        o.get_mut(key).into_iter().for_each(each_block);
    }
    for r in o.get_mut("rounds").and_then(Value::as_array_mut).into_iter().flatten() {
        r.get_mut("blocks").into_iter().for_each(each_block);
    }
}

fn each_block(list: &mut Value) {
    list.as_array_mut().into_iter().flatten().for_each(write_fallbacks);
}

pub(crate) fn shallow(o: &Fields) -> Value {
    fn bare(o: &Fields, cut: &[&str], top: bool) -> Value {
        let field = |(k, v): (&String, &Value)| {
            let v = match v {
                _ if cut.contains(&k.as_str()) => Value::Array(vec![]),
                Value::Array(rounds) if top && k == "rounds" => Value::Array(
                    rounds
                        .iter()
                        .map(|r| r.as_object().map_or_else(|| r.clone(), |r| bare(r, &["blocks"], false)))
                        .collect(),
                ),
                v => v.clone(),
            };
            (k.clone(), v)
        };
        Value::Object(o.iter().map(field).collect())
    }
    let cut: Vec<&str> = LISTS
        .into_iter()
        .filter(|k| kind(o) != "terminal" || *k != "rows")
        .collect();
    bare(o, &cut, true)
}

fn sent_once(top: &Value) -> Option<Value> {
    let mut seen = BTreeSet::new();
    let action = |w: &str| top.get(w)?.get("action")?.as_str();
    let twice: Vec<&str> = Word::ALL
        .into_iter()
        .filter(|w| action(w).is_some_and(|a| !seen.insert(a)))
        .collect();
    if twice.is_empty() {
        return None;
    }
    let mut v = top.clone();
    let o = v.as_object_mut()?;
    for w in twice {
        drop(o.remove(w));
    }
    Some(v)
}

fn unplaced(s: &Steps) -> Option<&'static str> {
    let steps = s.steps.as_deref().unwrap_or_default();
    let at = s.current.as_ref().map(|c| steps.iter().any(|x| &x.id == c));
    if steps.is_empty() {
        return None;
    }
    match (s.bars.is_some(), at, s.done == Some(true)) {
        (true, ..) => Some("a steps block with both steps and bars"),
        (false, Some(false), _) => Some("a stepper whose current names no step"),
        (false, Some(true), true) => Some("a stepper both done and at a current step"),
        (false, None, false) => Some("a stepper with neither a current step nor done"),
        (false, Some(true), false) | (false, None, true) => None,
    }
}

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
                || (k == "section" && o.get("fold").is_some_and(Value::is_object))
                || Word::ALL.iter().any(|w| o.get(*w).is_some_and(Value::is_object)) =>
            {
                self.out.push(Fault::Unnamed { kind: k.clone() });
            }
            _ => {}
        }
        let bare = || {
            let title = o.get("fallback").and_then(|f| f.get("title")).and_then(Value::as_str);
            title.is_none_or(str::is_empty)
        };
        let app = self.app.contains(&k.as_str()) && !Block::KINDS.contains(&k.as_str());
        if (k == "island" || app) && bare() {
            let id = id.unwrap_or_default().into();
            self.out.push(Fault::Bare { kind: k.clone(), id });
        }
        if Block::KINDS.contains(&k.as_str()) {
            let scope = id.filter(|i| !i.is_empty()).unwrap_or(scope);
            let top = shallow(o);
            self.sends(sent_once(&top).as_ref().unwrap_or(&top), at, scope);
            self.core(&k, o, top);
            let own = k == "screen" && o.get("focus") != Some(&Value::Bool(true));
            for (p, c) in placed(o) {
                let side = c.get("type") == Some(&"section".into()) && c.get("side") == Some(&Value::Bool(true));
                if side && !(own && p.starts_with("blocks/")) {
                    let why = "side is set on a section that is not a non-focus screen's own block".into();
                    self.out.push(Fault::Shape {
                        kind: "section".into(),
                        why,
                    });
                }
                self.block(c, &format!("{at}/{p}"), scope);
            }
        } else if !self.app.contains(&k.as_str()) {
            self.out.push(Fault::Unknown { kind: k });
        }
    }

    fn sends(&mut self, v: &Value, at: &str, scope: &str) {
        let inner = |x: &Value, k: &dyn std::fmt::Display| (x.is_object() || x.is_array()).then(|| format!("{at}/{k}"));
        match v {
            Value::Object(o) => {
                let links = LINKS.iter().filter_map(|k| o.get(*k).and_then(Value::as_str));
                let bad = links.filter(|u| !linkable(u)).map(|u| Fault::Link {
                    at: at.into(),
                    url: u.into(),
                });
                self.out.extend(bad.collect::<Vec<_>>());
                if let Some(a) = o.get("action").and_then(Value::as_str) {
                    let key = (scope.to_string(), a.to_string());
                    if let Some(first) = self.acts.insert(key, at.into()) {
                        self.out.push(Fault::ActTwice {
                            block: scope.into(),
                            action: a.into(),
                            at: [first, at.into()],
                        });
                    }
                }
                for (k, x) in o.iter().filter(|(k, _)| *k != "fallback") {
                    if let Some(p) = inner(x, k) {
                        self.sends(x, &p, scope);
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
        match Block::read(k, top) {
            Err(e) => self.out.push(Fault::Shape {
                kind: k.into(),
                why: e.to_string(),
            }),
            Ok(b) => {
                let extra = b.more().into_iter().flat_map(Map::keys).filter(|f| *f != "fallback");
                let faults = extra.map(|f| Fault::Extra {
                    kind: k.into(),
                    field: f.clone(),
                });
                self.out.extend(faults.collect::<Vec<_>>());
                let why = match &b {
                    Block::Steps(s) => unplaced(s).map(Into::into),
                    Block::Chart(c) => c.unfit(),
                    Block::Plot(p) => p.unfit(),
                    Block::Boxplot(b) => b.unfit(),
                    Block::Gauge(g) => g.unfit(),
                    Block::Terminal(t) => t.unfit(),
                    Block::Section(s) if s.fold.is_some() && s.header.as_deref().is_none_or(str::is_empty) => {
                        Some("fold is set on a section with no header to tap".into())
                    }
                    _ => None,
                };
                self.out.extend(why.map(|why| Fault::Shape { kind: k.into(), why }));
            }
        }
        let chip = o.get("name").and_then(Value::as_str);
        let fields = o.get("fields").and_then(Value::as_array).into_iter().flatten();
        let names = fields.filter_map(|f| f.get("name").and_then(Value::as_str));
        match k {
            "chips" => self.keys.extend(chip.map(Into::into)),
            "form" | "config" => self.keys.extend(names.map(Into::into)),
            "list" | "table" => self.rows.extend(o.get("id").and_then(Value::as_str).map(Into::into)),
            _ => {}
        }
        let fields = o.get("fields").and_then(Value::as_array).into_iter().flatten();
        let fields = fields.filter(|_| matches!(k, "form" | "config"));
        let aims = fields.filter(|f| f.get("type").and_then(Value::as_str) == Some("search"));
        let aims = aims.filter_map(|f| Some((f.get("name")?.as_str()?.into(), f.get("filters")?.as_str()?.into())));
        self.aims.extend(aims.collect::<Vec<_>>());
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
        let mut w = Walk {
            app,
            ids: BTreeMap::new(),
            acts: BTreeMap::new(),
            keys: vec![],
            rows: BTreeSet::new(),
            aims: vec![],
            out: vec![],
        };
        let clash = app.iter().filter(|k| Block::KINDS.contains(k));
        w.out.extend(clash.map(|k| Fault::Clash { kind: (*k).into() }));
        let state = self.0.get("state").and_then(Value::as_object).into_iter().flatten();
        w.keys.extend(state.map(|(k, _)| k.clone()));
        w.block(&self.0, "", "");
        let aims = w.aims.iter().filter(|(_, id)| !w.rows.contains(id));
        let aims = aims.map(|(field, id)| Fault::Aim {
            field: field.clone(),
            id: id.clone(),
        });
        w.out.extend(aims.collect::<Vec<_>>());
        let mut declared = BTreeSet::new();
        let twice: Vec<String> = w
            .keys
            .iter()
            .filter(|k| !declared.insert(k.as_str()))
            .cloned()
            .collect();
        let mut used = vec![];
        gets(&self.0, &mut used);
        let undeclared = used.into_iter().filter(|k| !declared.contains(k)).map(String::from);
        let state: BTreeSet<String> = twice.into_iter().chain(undeclared).collect();
        w.out.extend(state.into_iter().map(|key| Fault::State { key }));
        w.out
    }
}
