mod capability;

use std::collections::{BTreeMap, HashSet};

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

pub use capability::{capabilities, required_capabilities, Capability, ScreenFault, ScreenRef};

const NAV: Component = Component {
    kind: "nav",
    slots: &["side", "main", "menu", "detail"],
    config: &[
        "home",
        "thread",
        "paneSpacing",
        "desktopRail",
        "phoneBar",
        "navSelection",
    ],
};
const SCREEN: &[&str] = &["key"];
const MAX_BYTES: usize = 64 * 1024;
const MAX_DEPTH: usize = 6;
const MAX_NODES: usize = 200;

/// Where a split `nav` is: `#<node>[/<rest>][?<query>][~<detail>]`, the hash that is its only state.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Route {
    pub node: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rest: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub query: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

fn whole_segment_under(rest: &str, at: &str) -> bool {
    at.is_empty() || rest == at || rest.strip_prefix(at).is_some_and(|r| r.starts_with('/'))
}

impl Route {
    /// `hash` read at its first `~`, then its first `?`, then its first `/`; a bare node id is `{ node }`.
    pub fn parse(hash: &str) -> Self {
        fn cut(s: &str, at: char) -> (&str, Option<String>) {
            s.split_once(at)
                .map_or((s, None), |(a, b)| (a, (!b.is_empty()).then(|| b.to_owned())))
        }
        let (head, detail) = cut(hash.strip_prefix('#').unwrap_or(hash), '~');
        let (head, query) = cut(head, '?');
        let (node, rest) = cut(head, '/');
        Self {
            node: node.into(),
            rest,
            query,
            detail,
        }
    }

    /// The hash, `#` first, with a `~` in rest or query written `%7E`.
    pub fn format(&self) -> String {
        let part = |mark: &str, s: Option<String>| s.map_or_else(String::new, |s| format!("{mark}{s}"));
        let esc = |s: Option<&str>| s.map(|s| s.replace('~', "%7E"));
        format!(
            "#{}{}{}{}",
            self.node,
            part("/", esc(self.rest.as_deref())),
            part("?", esc(self.query.as_deref())),
            part("~", self.detail.clone())
        )
    }

    /// Choose the longest matching path, then the most specific matching query, ignoring detail.
    pub fn current(&self, hrefs: &[&str]) -> Option<usize> {
        let rest = self.rest.as_deref().unwrap_or_default();
        let score = |href: &str| {
            let l = Self::parse(href.strip_prefix('#')?);
            let at = l.rest.as_deref().unwrap_or_default();
            let required = l.query.as_deref().into_iter().flat_map(|q| q.split('&'));
            let matches = required
                .clone()
                .all(|q| self.query.as_deref().is_some_and(|v| v.split('&').any(|x| x == q)));
            (l.node == self.node && whole_segment_under(rest, at) && matches).then_some((at.len(), required.count()))
        };
        let found = hrefs.iter().enumerate().filter_map(|(i, h)| Some((score(h)?, i)));
        found.rev().max_by_key(|&(s, _)| s).map(|(_, i)| i)
    }
}

#[cfg(kani)]
mod proofs {
    use super::*;

    const RESTS: [&str; 6] = ["", "a", "a/b", "a/b/c", "ab", "ab/c"];

    #[kani::proof]
    #[kani::unwind(8)]
    fn route_current_whole_segment() {
        let i: usize = kani::any();
        let j: usize = kani::any();
        kani::assume(i < RESTS.len() && j < RESTS.len());
        let rest = RESTS[i];
        let at = RESTS[j];
        let matched = whole_segment_under(rest, at);
        if at.is_empty() || rest == at {
            assert!(matched);
        }
        if matched && !at.is_empty() && rest.len() > at.len() {
            assert_eq!(rest.as_bytes()[at.len()], b'/');
        }
        if rest == "ab" && at == "a" {
            assert!(!matched);
        }
        if rest == "ab/c" && at == "a" {
            assert!(!matched);
        }
    }
}

/// The owner's `layout.json`, checked against an app's `Contract`.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Layout {
    pub format: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub theme: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub capabilities: Vec<Capability>,
    pub root: Node,
}

/// One node of the tree: placed per size class as checked, by one `Place` once resolved.
#[derive(Debug, Clone, PartialEq)]
pub struct Node<P = Placement> {
    pub id: String,
    pub content: Content,
    pub label: Option<String>,
    pub place: P,
    pub transition: Transition,
    pub config: Map<String, Value>,
    pub slots: BTreeMap<String, Vec<Node<P>>>,
}

/// The tree with one `Place` per node, which is all a shell reads.
pub type Resolved = Node<Place>;

/// What a node draws: a screen of blocks from a source, or a component.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Content {
    Screen { source: String, path: String },
    Component { kind: String },
}

/// A node's place on each size class; a size the file leaves out inherits the other.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Placement {
    pub compact: Place,
    pub wide: Place,
}

/// How a node shows once its size class is known.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "LayoutPlace"))]
#[serde(rename_all = "lowercase")]
pub enum Place {
    Push,
    Sheet,
    Panel,
    Column,
    Strip,
    Cards,
    Menu,
    Inline,
    Hidden,
}

/// How a node comes on screen and goes; `push` when the file names none.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "schema", schemars(rename = "LayoutTransition"))]
#[serde(rename_all = "lowercase")]
pub enum Transition {
    #[default]
    Push,
    Sheet,
    Fade,
    None,
}

/// The two widths a layout places for: iPhone is `Compact`, iPad and Mac are `Wide`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum SizeClass {
    Compact,
    Wide,
}

/// The app's part: its components beside `nav`, and the screens no file may place, replace or hide.
#[derive(Debug, Clone, Copy)]
pub struct Contract {
    pub components: &'static [Component],
    pub locked: &'static [&'static str],
}

/// A component an app draws: the slots it holds and the config keys it reads.
#[derive(Debug, Clone, Copy)]
pub struct Component {
    pub kind: &'static str,
    pub slots: &'static [&'static str],
    pub config: &'static [&'static str],
}

/// Where a plugin's manifest asks to be placed.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PlaceKind {
    HeaderStrip,
    ChatCards,
    MenuRow,
}

/// A plugin's manifest places: merged into the layout unless the owner's file already places that plugin.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlaceEntry {
    pub kind: PlaceKind,
    pub source: String,
    pub id: String,
    pub label: Option<String>,
    pub screen: String,
}

/// One edit to a layout: the tree is one for both size classes, how a node shows is per size class.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "LayoutEdit"))]
#[serde(tag = "edit", rename_all = "lowercase")]
pub enum Edit {
    Move {
        id: String,
        into: String,
        slot: String,
        before: Option<String>,
    },
    Swap {
        a: String,
        b: String,
    },
    Show {
        id: String,
        size: SizeClass,
        place: Place,
    },
}

/// Why a layout was refused, and where: `line` and `col` count from 1.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Broken {
    pub line: usize,
    pub col: usize,
    pub why: String,
}

type Fault = (String, String, usize);

impl Contract {
    fn component(&self, kind: &str) -> Option<&Component> {
        if kind == NAV.kind {
            return Some(&NAV);
        }
        self.components.iter().find(|c| c.kind == kind)
    }

    fn holds(&self, n: &Node, slot: &str) -> bool {
        matches!(&n.content, Content::Component { kind } if self.component(kind).is_some_and(|c| c.slots.contains(&slot)))
    }
}

impl Placement {
    /// The place on one size class.
    pub fn on(self, size: SizeClass) -> Place {
        match size {
            SizeClass::Compact => self.compact,
            SizeClass::Wide => self.wide,
        }
    }
}

impl PlaceKind {
    fn slot(self) -> (&'static str, Place) {
        match self {
            Self::HeaderStrip => ("strip", Place::Strip),
            Self::ChatCards => ("cards", Place::Cards),
            Self::MenuRow => ("menu", Place::Menu),
        }
    }
}

impl Node {
    fn resolved(&self, size: SizeClass) -> Resolved {
        Node {
            id: self.id.clone(),
            content: self.content.clone(),
            label: self.label.clone(),
            place: self.place.on(size),
            transition: self.transition,
            config: self.config.clone(),
            slots: self
                .slots
                .iter()
                .map(|(k, v)| (k.clone(), v.iter().map(|n| n.resolved(size)).collect()))
                .collect(),
        }
    }

    fn walk<'a>(&'a self, out: &mut Vec<&'a Self>) {
        out.push(self);
        self.slots.values().flatten().for_each(|n| n.walk(out));
    }
}

impl Layout {
    /// The tree with one place per node for `size`.
    pub fn resolved(&self, size: SizeClass) -> Resolved {
        self.root.resolved(size)
    }
}

impl<P: Serialize> Serialize for Node<P> {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        #[derive(Serialize)]
        struct Wire<'a, P> {
            #[serde(rename = "type")]
            kind: &'a str,
            id: &'a str,
            #[serde(skip_serializing_if = "Option::is_none")]
            source: Option<&'a str>,
            #[serde(skip_serializing_if = "Option::is_none")]
            path: Option<&'a str>,
            #[serde(skip_serializing_if = "Option::is_none")]
            label: Option<&'a str>,
            place: &'a P,
            transition: Transition,
            #[serde(skip_serializing_if = "Option::is_none")]
            config: Option<&'a Map<String, Value>>,
            #[serde(skip_serializing_if = "Option::is_none")]
            slots: Option<&'a BTreeMap<String, Vec<Node<P>>>>,
        }
        let (kind, source, path) = match &self.content {
            Content::Screen { source, path } => ("screen", Some(source.as_str()), Some(path.as_str())),
            Content::Component { kind } => (kind.as_str(), None, None),
        };
        Wire {
            kind,
            id: &self.id,
            source,
            path,
            label: self.label.as_deref(),
            place: &self.place,
            transition: self.transition,
            config: (!self.config.is_empty()).then_some(&self.config),
            slots: (!self.slots.is_empty()).then_some(&self.slots),
        }
        .serialize(s)
    }
}

fn parse_file(text: &str) -> Result<Value, Broken> {
    if text.len() > MAX_BYTES {
        return Err(at(text, "", 0, format!("over {MAX_BYTES} bytes")));
    }
    let file: Value = serde_json::from_str(text).map_err(|e| Broken {
        line: e.line(),
        col: e.column().max(1),
        why: "not JSON".into(),
    })?;
    if file.get("format").and_then(Value::as_f64) != Some(1.0) {
        return Err(at(text, "\"format\"", 0, "format: this reader takes 1".into()));
    }
    Ok(file)
}

/// `text` as a layout, refused by the first rule it breaks; a refusal points at the offending text.
pub fn check(text: &str, c: &Contract) -> Result<Layout, Broken> {
    let file = parse_file(text)?;
    let capabilities = capability::parse_capabilities(&file, text)?;
    let root = file.get("root").unwrap_or(&Value::Null);
    if str_at(root, "type") != NAV.kind {
        return Err(at(text, "\"root\"", 0, "root: not a nav".into()));
    }
    let mut reader = Reader {
        c,
        ids: HashSet::new(),
        count: 0,
        keyed: false,
    };
    let root = reader
        .node(root, "root", 1)
        .map_err(|(why, bad, nth)| at(text, &bad, nth, why))?;
    if root.place.compact == Place::Hidden || root.place.wide == Place::Hidden {
        return Err(at(text, "\"root\"", 0, "root: may not be hidden".into()));
    }
    Ok(Layout {
        format: 1,
        theme: file.get("theme").and_then(Value::as_str).map(str::to_owned),
        capabilities,
        root,
    })
}

fn at(text: &str, needle: &str, nth: usize, why: String) -> Broken {
    let i = text.match_indices(needle).nth(nth).map_or(0, |(i, _)| i);
    let before = text.get(..i).unwrap_or_default();
    let line_start = before.rfind('\n').map_or(0, |n| n + 1);
    Broken {
        line: before.matches('\n').count() + 1,
        col: before.len() - line_start + 1,
        why,
    }
}

fn str_at<'a>(n: &'a Value, key: &str) -> &'a str {
    n.get(key).and_then(Value::as_str).unwrap_or_default()
}

fn word<T: for<'de> Deserialize<'de>>(s: &str) -> Option<T> {
    serde_json::from_value(Value::String(s.into())).ok()
}

fn unsupported_nav_option(config: &Map<String, Value>) -> Option<&'static str> {
    [
        ("paneSpacing", &["compact", "comfortable"][..]),
        ("desktopRail", &["flush", "inset", "floating"][..]),
        ("phoneBar", &["floating", "docked"][..]),
        ("navSelection", &["fill", "marker"][..]),
    ]
    .into_iter()
    .find(|(key, options)| {
        config
            .get(*key)
            .is_some_and(|v| !v.as_str().is_some_and(|value| options.contains(&value)))
    })
    .map(|(key, _)| key)
}

struct Reader<'c> {
    c: &'c Contract,
    ids: HashSet<String>,
    count: usize,
    keyed: bool,
}

impl Reader<'_> {
    fn node(&mut self, n: &Value, path: &str, depth: usize) -> Result<Node, Fault> {
        let fail = |what: &str, bad: &str| (format!("{path}: {what} \"{bad}\""), format!("\"{bad}\""), 0);
        if depth > MAX_DEPTH {
            return Err((format!("{path}: over {MAX_DEPTH} deep"), "\"type\"".into(), 0));
        }
        self.count += 1;
        if self.count > MAX_NODES {
            return Err((format!("over {MAX_NODES} nodes"), "\"type\"".into(), 0));
        }
        let kind = str_at(n, "type");
        let (source, screen) = (str_at(n, "source"), str_at(n, "path"));
        let (content, component) = if kind == "screen" {
            if source.is_empty() || !screen.starts_with("/screens/") {
                return Err(fail("a screen needs a source and a path under /screens/, not", screen));
            }
            if self.c.locked.contains(&screen) {
                return Err(fail("a locked screen can't be placed:", screen));
            }
            let content = Content::Screen {
                source: source.into(),
                path: screen.into(),
            };
            (content, None)
        } else {
            let component = self.c.component(kind).ok_or_else(|| fail("unknown type", kind))?;
            (Content::Component { kind: kind.into() }, Some(component))
        };
        let id = n.get("id").and_then(Value::as_str).map_or_else(
            || match &content {
                Content::Screen { .. } => format!("{source}:{screen}"),
                Content::Component { .. } => kind.to_owned(),
            },
            str::to_owned,
        );
        if !self.ids.insert(id.clone()) {
            return Err((format!("{path}: id \"{id}\" is taken"), format!("\"{id}\""), 1));
        }
        let place = placement(n.get("place")).map_err(|bad| fail("unknown place", bad))?;
        let transition = match n.get("transition") {
            None => Transition::Push,
            Some(t) => {
                let name = t.as_str().unwrap_or_default();
                word(name).ok_or_else(|| fail("unknown transition", name))?
            }
        };
        let config = n.get("config").and_then(Value::as_object).cloned().unwrap_or_default();
        let (slots, keys) = component.map_or((&[][..], SCREEN), |c| (c.slots, c.config));
        if let Some(k) = config.keys().find(|k| !keys.contains(&k.as_str())) {
            return Err(fail("unknown config", k));
        }
        if kind == "nav" {
            if let Some(key) = unsupported_nav_option(&config) {
                return Err(fail("unsupported navigation option", key));
            }
        }
        if component.is_none() {
            self.key(&config).map_err(|(what, bad)| fail(what, &bad))?;
        }
        let mut children = BTreeMap::new();
        for (slot, list) in n.get("slots").and_then(Value::as_object).into_iter().flatten() {
            if !slots.contains(&slot.as_str()) {
                return Err(fail("unknown slot", slot));
            }
            let list = list.as_array().into_iter().flatten().enumerate();
            let nodes = list
                .map(|(i, child)| self.node(child, &format!("{path}.slots.{slot}[{i}]"), depth + 1))
                .collect::<Result<Vec<_>, _>>()?;
            children.insert(slot.clone(), nodes);
        }
        Ok(Node {
            id,
            content,
            label: n.get("label").and_then(Value::as_str).map(str::to_owned),
            place,
            transition,
            config,
            slots: children,
        })
    }
}

impl Reader<'_> {
    fn key(&mut self, config: &Map<String, Value>) -> Result<(), (&'static str, String)> {
        let Some(k) = config.get("key") else {
            return Ok(());
        };
        let k = k.as_str().unwrap_or_default();
        if !is_key(k) {
            return Err(("a key is a letter or digit after an optional mod+, not", k.to_owned()));
        }
        if self.keyed {
            return Err(("a second node with a key", k.to_owned()));
        }
        self.keyed = true;
        Ok(())
    }
}

fn is_key(k: &str) -> bool {
    let mut c = k.strip_prefix("mod+").unwrap_or(k).chars();
    c.next().is_some_and(|c| c.is_ascii_alphanumeric()) && c.next().is_none()
}

fn placement(v: Option<&Value>) -> Result<Placement, &str> {
    fn one(p: Option<&str>) -> Result<Place, &str> {
        p.and_then(word).ok_or(p.unwrap_or_default())
    }
    let (compact, wide) = match v {
        None => (Some("inline"), Some("inline")),
        Some(Value::String(s)) => (Some(s.as_str()), Some(s.as_str())),
        Some(sizes) => {
            let compact = sizes.get("compact").and_then(Value::as_str);
            let wide = sizes.get("wide").and_then(Value::as_str);
            (compact.or(wide), wide.or(compact))
        }
    };
    Ok(Placement {
        compact: one(compact)?,
        wide: one(wide)?,
    })
}

/// `places` added to the nodes that hold their slot, for each plugin the layout does not place; the rest, with why.
pub fn merge(mut l: Layout, places: &[PlaceEntry], c: &Contract) -> (Layout, Vec<String>) {
    let mut all = Vec::new();
    l.root.walk(&mut all);
    let sources: HashSet<String> = all
        .iter()
        .filter_map(|n| match &n.content {
            Content::Screen { source, .. } => Some(source.clone()),
            Content::Component { .. } => None,
        })
        .collect();
    let mut ids: HashSet<String> = all.iter().map(|n| n.id.clone()).collect();
    let mut skipped = Vec::new();
    for p in places.iter().filter(|p| !sources.contains(&p.source)) {
        let (slot, place) = p.kind.slot();
        let why = if p.source.is_empty() || !p.screen.starts_with("/screens/") {
            Some("a screen needs a source and a path under /screens/".to_owned())
        } else if c.locked.contains(&p.screen.as_str()) {
            Some("a locked screen can't be placed".to_owned())
        } else if ids.len() >= MAX_NODES {
            Some(format!("over {MAX_NODES} nodes"))
        } else if ids.contains(&p.id) {
            Some(format!("id \"{}\" is taken", p.id))
        } else {
            host(&mut l.root, slot, c, 1).map_or(Some(format!("no node holds a {slot} slot")), |h| {
                let node = Node {
                    id: p.id.clone(),
                    content: Content::Screen {
                        source: p.source.clone(),
                        path: p.screen.clone(),
                    },
                    label: p.label.clone(),
                    place: Placement {
                        compact: place,
                        wide: place,
                    },
                    transition: Transition::Push,
                    config: Map::new(),
                    slots: BTreeMap::new(),
                };
                h.slots.entry(slot.to_owned()).or_default().push(node);
                ids.insert(p.id.clone());
                None
            })
        };
        skipped.extend(why.map(|w| format!("{}: {}: {w}", p.source, p.screen)));
    }
    (l, skipped)
}

fn host<'a>(n: &'a mut Node, slot: &str, c: &Contract, depth: usize) -> Option<&'a mut Node> {
    if depth >= MAX_DEPTH {
        return None;
    }
    if c.holds(n, slot) {
        return Some(n);
    }
    n.slots
        .values_mut()
        .flatten()
        .find_map(|child| host(child, slot, c, depth + 1))
}

fn refused(why: String) -> Broken {
    Broken { line: 1, col: 1, why }
}

fn find<'a, P>(n: &'a Node<P>, id: &str) -> Option<&'a Node<P>> {
    if n.id == id {
        return Some(n);
    }
    n.slots.values().flatten().find_map(|k| find(k, id))
}

fn find_mut<'a>(n: &'a mut Node, id: &str) -> Option<&'a mut Node> {
    if n.id == id {
        return Some(n);
    }
    n.slots.values_mut().flatten().find_map(|k| find_mut(k, id))
}

fn take(n: &mut Node, id: &str) -> Option<Node> {
    for list in n.slots.values_mut() {
        if let Some(i) = list.iter().position(|k| k.id == id) {
            return Some(list.remove(i));
        }
        if let Some(found) = list.iter_mut().find_map(|k| take(k, id)) {
            return Some(found);
        }
    }
    None
}

fn swap(n: &mut Node, a: &Node, b: &Node) {
    for k in n.slots.values_mut().flatten() {
        if k.id == a.id {
            *k = b.clone();
        } else if k.id == b.id {
            *k = a.clone();
        } else {
            swap(k, a, b);
        }
    }
}

/// `l` after `e`, checked: `Ok` passes `check`, `Err` leaves the caller's layout as it was.
pub fn edit(l: &Layout, e: &Edit, c: &Contract) -> Result<Layout, Broken> {
    let named = |id: &str| find(&l.root, id).ok_or_else(|| refused(format!("no node \"{id}\"")));
    let root = |ids: &[&String]| {
        if ids.iter().any(|id| **id == l.root.id) {
            return Err(refused("the root can't move".into()));
        }
        Ok(())
    };
    let mut next = l.clone();
    match e {
        Edit::Move { id, into, slot, before } => {
            let (node, _) = (named(id)?, named(into)?);
            root(&[id])?;
            if find(node, into).is_some() {
                return Err(refused(format!("\"{id}\" can't go inside itself")));
            }
            let node = take(&mut next.root, id).ok_or_else(|| refused(format!("no node \"{id}\"")))?;
            let host = find_mut(&mut next.root, into).ok_or_else(|| refused(format!("no node \"{into}\"")))?;
            let list = host.slots.entry(slot.clone()).or_default();
            let at = match before {
                None => list.len(),
                Some(b) => list
                    .iter()
                    .position(|k| &k.id == b)
                    .ok_or_else(|| refused(format!("no \"{b}\" in {slot} of \"{into}\"")))?,
            };
            list.insert(at, node);
        }
        Edit::Swap { a, b } => {
            let (na, nb) = (named(a)?.clone(), named(b)?.clone());
            root(&[a, b])?;
            if find(&na, b).is_some() || find(&nb, a).is_some() {
                return Err(refused(format!("\"{a}\" and \"{b}\" are on one branch")));
            }
            swap(&mut next.root, &na, &nb);
        }
        Edit::Show { id, size, place } => {
            let n = find_mut(&mut next.root, id).ok_or_else(|| refused(format!("no node \"{id}\"")))?;
            match size {
                SizeClass::Compact => n.place.compact = *place,
                SizeClass::Wide => n.place.wide = *place,
            }
        }
    }
    let text = serde_json::to_string(&next).map_err(|e| refused(e.to_string()))?;
    check(&text, c)
}

/// The slots each of the contract's components holds: what a shell needs to offer only drops that can pass.
pub fn slots(c: &Contract) -> BTreeMap<&'static str, &'static [&'static str]> {
    std::iter::once(&NAV)
        .chain(c.components)
        .map(|k| (k.kind, k.slots))
        .collect()
}

fn height<P>(n: &Node<P>) -> usize {
    1 + n.slots.values().flatten().map(height).max().unwrap_or(0)
}

fn path<'a, P>(n: &'a Node<P>, id: &str) -> Option<Vec<&'a str>> {
    if n.id == id {
        return Some(vec![n.id.as_str()]);
    }
    let below = n.slots.values().flatten().find_map(|k| path(k, id))?;
    Some(std::iter::once(n.id.as_str()).chain(below).collect())
}

struct Places<'a> {
    slots: &'a BTreeMap<&'a str, &'a [&'a str]>,
    grabbed: &'a str,
    height: usize,
    depth: usize,
    above: Vec<&'a str>,
}

impl Places<'_> {
    fn walk<P>(&self, host: &Node<P>, depth: usize, out: &mut Vec<Edit>) {
        let kind = match &host.content {
            Content::Component { kind } => kind.as_str(),
            Content::Screen { .. } => return,
        };
        let mut held = self.slots.get(kind).map_or_else(Vec::new, |s| s.to_vec());
        held.sort_unstable();
        let fits = depth + self.height <= MAX_DEPTH;
        let to = |slot: &str, before: Option<&str>| Edit::Move {
            id: self.grabbed.into(),
            into: host.id.clone(),
            slot: slot.into(),
            before: before.map(str::to_owned),
        };
        for slot in held {
            for k in host.slots.get(slot).into_iter().flatten() {
                if k.id == self.grabbed {
                    continue;
                }
                if fits {
                    out.push(to(slot, Some(&k.id)));
                }
                if fits && !self.above.contains(&k.id.as_str()) && self.depth + height(k) <= MAX_DEPTH + 1 {
                    out.push(Edit::Swap {
                        a: self.grabbed.into(),
                        b: k.id.clone(),
                    });
                }
                self.walk(k, depth + 1, out);
            }
            if fits {
                out.push(to(slot, None));
            }
        }
    }
}

fn places(tree: &Resolved, slots: &BTreeMap<&str, &[&str]>, grabbed: &str) -> Vec<Edit> {
    let (Some(at), Some(g)) = (path(tree, grabbed), find(tree, grabbed)) else {
        return Vec::new();
    };
    if at.len() < 2 {
        return Vec::new();
    }
    let mut above = at;
    above.pop();
    let p = Places {
        slots,
        grabbed,
        height: height(g),
        depth: above.len() + 1,
        above,
    };
    let mut out = Vec::new();
    p.walk(tree, 1, &mut out);
    out
}

fn stay<P>(tree: &Node<P>, grabbed: &str) -> Option<Edit> {
    tree.slots
        .iter()
        .find_map(|(slot, kids)| {
            let i = kids.iter().position(|k| k.id == grabbed)?;
            Some(Edit::Move {
                id: grabbed.into(),
                into: tree.id.clone(),
                slot: slot.clone(),
                before: kids.get(i + 1).map(|k| k.id.clone()),
            })
        })
        .or_else(|| tree.slots.values().flatten().find_map(|k| stay(k, grabbed)))
}

/// Every edit a grabbed node can end in, in reading order: `places` without where it is now.
pub fn drops(tree: &Resolved, slots: &BTreeMap<&str, &[&str]>, grabbed: &str) -> Vec<Edit> {
    let now = stay(tree, grabbed);
    let mut out = places(tree, slots, grabbed);
    out.retain(|e| Some(e) != now.as_ref());
    out
}
