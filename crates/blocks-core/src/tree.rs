use serde::{Deserialize, Serialize};
use serde_json::Value;

use std::collections::BTreeSet;

use crate::behave::view;
use crate::built::{children, Built};
use crate::expr::State;
use crate::wire::{Action, Answer, Frame};

#[doc(hidden)]
pub const VARIANTS: [(&str, &str); 11] = [
    ("modal", "variant"),
    ("sheet", "variant"),
    ("row", "style"),
    ("card", "kind"),
    ("button", "style"),
    ("text", "style"),
    ("images", "size"),
    ("message", "role"),
    ("tool", "state"),
    ("composer", "look"),
    ("hero", "layout"),
];

const WORDS_DRAWN_AS: [(&str, &str); 3] = [("plot", "plot"), ("box", "boxplot"), ("heat", "heat")];

/// A kind's style a renderer may draw on its own, listed among its kinds as `<kind>-<word>`.
pub const FORMS: [(&str, &str, &str); 1] = [("steps", "style", "ticks")];

#[doc(hidden)]
pub const ROLES: [(&str, &str); 23] = [
    ("modal", "dialog"),
    ("sheet", "dialog"),
    ("section", "region"),
    ("form", "form"),
    ("config", "form"),
    ("nav", "navigation"),
    ("chart", "figure"),
    ("plot", "figure"),
    ("toast", "status"),
    ("message", "article"),
    ("sidebar", "navigation"),
    ("heat", "figure"),
    ("boxplot", "figure"),
    ("glance", "status"),
    ("terminal", "log"),
    ("face", "img"),
    ("keyrow", "toolbar"),
    ("filter", "region"),
    ("alert", "status"),
    ("skeleton", "status"),
    ("pagination", "navigation"),
    ("carousel", "region"),
    ("toolbar", "toolbar"),
];
#[doc(hidden)]
pub const NAMES: [&str; 9] = [
    "label",
    "title",
    "header",
    "question",
    "alt",
    "file",
    "command",
    "placeholder",
    "name",
];

fn text_of<'a>(v: &'a Value, k: &str) -> Option<&'a str> {
    v.get(k).and_then(Value::as_str).filter(|s| !s.is_empty())
}

/// The accessible role and name every renderer gives the root of block `v`; a `muted` row's name says it is unavailable and its own tap sets its role.
pub fn a11y(v: &Value) -> (&str, std::borrow::Cow<'_, str>) {
    let kind = text_of(v, "type").unwrap_or_default();
    let muted = v.get("muted").filter(|m| kind == "row" && m.is_object());
    let tap = muted
        .map_or_else(|| v.get("tap"), |m| m.get("tap"))
        .filter(|t| t.is_object());
    let url = tap.is_some_and(|t| t.get("url").is_some_and(|u| !u.is_null()));
    let wrapped = ["rounds", "swipe", "cells"]
        .iter()
        .any(|k| v.get(k).and_then(Value::as_array).is_some_and(|a| !a.is_empty()));
    let split = kind == "button"
        && v.get("menu").and_then(Value::as_array).is_some_and(|a| !a.is_empty())
        && (text_of(v, "action").is_some() || tap.is_some());
    let role = match kind {
        "button" if split => "group",
        "button" | "row" if url && !wrapped => "link",
        "row" if tap.is_some() && !wrapped => "button",
        "button" | "editor" => "button",
        "modal" | "sheet" if text_of(v, "variant") == Some("alert") => "alertdialog",
        "alert" if text_of(v, "tone") == Some("bad") => "alert",
        "toolbar" if text_of(v, "style") == Some("status") => "status",
        "steps" if text_of(v, "style") == Some("play") => "region",
        _ => ROLES.iter().find(|(k, _)| *k == kind).map_or("group", |(_, r)| r),
    };
    let name = NAMES
        .iter()
        .find_map(|k| text_of(v, k))
        .or_else(|| (kind == "skeleton").then_some(crate::kind::LOADING))
        .or_else(|| text_of(v, "id"))
        .unwrap_or(kind);
    let name = match muted {
        Some(_) => crate::kind::Locale::default()
            .word("unavailable")
            .replace("{label}", name)
            .into(),
        None => name.into(),
    };
    (role, name)
}

/// How a renderer drew a block: its own view, its fallback, or not at all.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "TreeDrawn"))]
#[serde(rename_all = "lowercase")]
pub enum Drawn {
    Native,
    Fallback,
    Hidden,
}

/// One block of the drawn tree; `rect` and `text` come from a harness, never from `expect`.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "TreeNode"))]
pub struct Node {
    pub kind: String,
    pub id: Option<String>,
    pub variant: Option<String>,
    pub drawn: Drawn,
    pub role: String,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rect: Option<[f64; 4]>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub text: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fields: Option<Vec<FieldNode>>,
    pub children: Vec<Node>,
}

/// How a renderer drew a field: its type's own view, a plain text input, or not at all.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum FieldDrawn {
    Native,
    Plain,
    Hidden,
}

/// One field of a form in the drawn tree.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct FieldNode {
    pub name: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub drawn: FieldDrawn,
    pub role: String,
    pub label: String,
}

/// The block a tap or a scroll goes to; with `menu`, that block's menu button of this name; with `entry` too, the entry of this label in that menu.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepOn"))]
pub struct On {
    pub id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub menu: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub entry: Option<String>,
}

/// Where a key press comes from: the keyboard, or the button of that name in a terminal's keys row.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum KeyFrom {
    #[default]
    Keyboard,
    Row,
}

/// A key pressed on whatever has focus (`ArrowDown`, `Escape`, one character), or with `id` in that terminal (a name of `TermKey::NAMED`) with its modifiers.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepKey"))]
pub struct Pressing {
    pub key: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ctrl: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub alt: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shift: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub via: Option<KeyFrom>,
}

/// Text pasted into a block, as the platform's paste hands it over.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepPaste"))]
pub struct Pasting {
    pub id: String,
    pub text: String,
}

/// Text typed into a block's field.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepType"))]
pub struct Typing {
    pub id: String,
    pub text: String,
}

/// A PNG and a tree taken under this name.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepShot"))]
pub struct Shot {
    pub name: String,
}

/// How a scripted gesture comes in: a pointer, the keys, or a named accessibility action.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum Via {
    Pointer,
    Keys,
    Action,
}

/// A gesture on one item of a block: pointer offsets `[dx, dy]` in px, key nudges, or named actions, in turn.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepGesture"))]
pub struct Gesturing {
    pub id: String,
    pub grab: Value,
    pub reach: Vec<Value>,
    pub via: Via,
}

/// The action out fails, with its toast as the reason.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepRefuse"))]
pub struct Refusal {
    pub toast: String,
}

/// What the harness's file handler does with a picked file: answers with an id, rejects it, or never answers.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum Handler {
    Answers,
    Fails,
    Waits,
}

/// A file picked in an upload field: its name, its size in bytes, its media type and what the handler does.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepFile"))]
pub struct Picking {
    pub field: String,
    pub name: String,
    pub size: u64,
    pub mime: String,
    pub handler: Handler,
}

/// A slider field's thumb moved to a number and let go.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepSlide"))]
pub struct Sliding {
    pub field: String,
    pub to: serde_json::Number,
}

/// The snapshot clock moved forward by `ms`: due timers fire and the drawn time moves with it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "StepClock"))]
pub struct Ticking {
    pub ms: u64,
}

/// One scripted input: by block id, a stream frame arriving, an action answered, the clock moved, or a shot.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum Step {
    Tap(On),
    Key(Pressing),
    Type(Typing),
    Paste(Pasting),
    Scroll(On),
    Frame(Frame),
    Answer(Box<Answer>),
    Shot(Shot),
    Gesture(Gesturing),
    Refuse(Refusal),
    File(Picking),
    Slide(Sliding),
    Clock(Ticking),
}

/// How long the first paint and each step took; the frame fields only where a harness draws real frames.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct Timings {
    pub first_paint_ms: f64,
    pub steps_ms: Vec<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub longest_frame_ms: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub frames_over_budget: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub longest_patch_ms: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub p99_patch_ms: Option<f64>,
}

/// A harness run's `report.json`.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct Report {
    pub shots: Vec<String>,
    pub sent: Vec<Action>,
    pub dropped: Vec<String>,
    pub timings: Timings,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub worn: Option<std::collections::BTreeMap<String, Vec<String>>>,
}

/// The tree a renderer that draws `kinds` natively must draw for `screen` in `state`, roles and names included: no rect, no text.
pub fn expect(screen: &Built, kinds: &[&str], state: &State) -> Node {
    node(screen.value(), kinds, None, &view(screen, state).hidden)
}

/// `expect`, with each form's `fields` as a renderer that draws `types` natively must draw them.
pub fn expect_fields(screen: &Built, kinds: &[&str], types: &[&str], state: &State) -> Node {
    node(screen.value(), kinds, Some(types), &view(screen, state).hidden)
}

fn field(f: &Value, types: &[&str], hide: &BTreeSet<String>) -> FieldNode {
    let (name, kind) = (
        text_of(f, "name").unwrap_or_default(),
        text_of(f, "type").unwrap_or_default(),
    );
    let known = crate::Field::TYPES.iter().position(|t| *t == kind);
    let drawn = match (hide.contains(name), types.contains(&kind)) {
        (true, _) => FieldDrawn::Hidden,
        (false, true) => FieldDrawn::Native,
        (false, false) => FieldDrawn::Plain,
    };
    let check = kind == "toggle" && text_of(f, "as") == Some("check");
    let role = known
        .filter(|_| drawn == FieldDrawn::Native)
        .and_then(|i| crate::Field::ROLES.get(i))
        .map(|r| match (check, crate::kind::segments(f).is_some()) {
            (true, _) => "checkbox",
            (_, true) => "radiogroup",
            _ => r,
        });
    FieldNode {
        name: name.into(),
        kind: kind.into(),
        drawn,
        role: role.unwrap_or("textbox").into(),
        label: text_of(f, "label").unwrap_or(name).into(),
    }
}

#[doc(hidden)]
pub struct Columns<'a> {
    pub rails: Vec<&'a Value>,
    pub start: Vec<&'a Value>,
    pub main: Vec<&'a Value>,
    pub side: Vec<&'a Value>,
}

fn edge(b: &Value) -> Option<bool> {
    if text_of(b, "type") != Some("section") {
        return None;
    }
    match b.get("side")? {
        Value::Bool(true) => Some(false),
        Value::String(s) if s == "start" => Some(true),
        Value::String(s) if s == "end" => Some(false),
        _ => None,
    }
}

#[doc(hidden)]
pub fn columns(v: &Value) -> Option<Columns<'_>> {
    if text_of(v, "type") != Some("screen") || v.get("focus") == Some(&Value::Bool(true)) {
        return None;
    }
    let all = v.get("blocks")?.as_array()?;
    let start = all.iter().filter(|b| edge(b) == Some(true)).collect::<Vec<_>>();
    let side = all.iter().filter(|b| edge(b) == Some(false)).collect::<Vec<_>>();
    let rest = all.iter().filter(|b| edge(b).is_none());
    let rail = |b: &&Value| match text_of(b, "type") {
        Some("sidebar") => true,
        Some("nav") => !matches!(text_of(b, "variant"), Some("bar" | "trail")),
        _ => false,
    };
    let (rails, main): (Vec<&Value>, Vec<&Value>) = rest.partition(rail);
    let split = !start.is_empty() || !side.is_empty();
    (split && !main.is_empty()).then_some(Columns {
        rails,
        start,
        main,
        side,
    })
}

fn node(v: &Value, kinds: &[&str], types: Option<&[&str]>, hide: &BTreeSet<String>) -> Node {
    let text = |k: &str| text_of(v, k).map(String::from);
    let kind = text("type").unwrap_or_default();
    let form = ["form", "config"].contains(&kind.as_str());
    let variant = VARIANTS.iter().find(|(k, _)| *k == kind).and_then(|(_, f)| text(f));
    let hidden = text("id").is_some_and(|i| hide.contains(&i));
    let word = text("chart").filter(|_| kind == "chart");
    let drawn_as = WORDS_DRAWN_AS
        .iter()
        .find(|(w, _)| word.as_deref() == Some(*w))
        .map(|(_, k)| *k);
    let styled = FORMS
        .iter()
        .find(|(k, f, w)| *k == kind && text(f).as_deref() == Some(*w))
        .map(|(k, _, w)| format!("{k}-{w}"));
    let native = (kinds.contains(&kind.as_str()) && drawn_as.is_none_or(|k| kinds.contains(&k)))
        || styled.is_some_and(|f| kinds.contains(&f.as_str()));
    let drawn = match (hidden, native) {
        (true, _) => Drawn::Hidden,
        (false, true) => Drawn::Native,
        (false, false) => Drawn::Fallback,
    };
    let (under, veiled) = beneath(v, drawn);
    let (role, name) = a11y(v);
    let entries = drawn == Drawn::Native && kind == "list" && text("style").as_deref() == Some("feed");
    Node {
        role: role.into(),
        name: name.into_owned(),
        id: text("id"),
        kind,
        variant,
        drawn,
        rect: None,
        text: None,
        fields: types.filter(|_| form && drawn == Drawn::Native).map(|t| {
            let top = v.get("fields").and_then(Value::as_array).into_iter().flatten();
            let open = v
                .get("groups")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
                .filter(|g| g.get("fold").and_then(|f| f.get("open")) != Some(&Value::Bool(false)))
                .filter_map(|g| g.get("fields").and_then(Value::as_array))
                .flatten();
            top.chain(open).map(|f| field(f, t, hide)).collect()
        }),
        children: under
            .into_iter()
            .map(|c| {
                let mut n = node(c, kinds, types, hide);
                if entries && n.kind == "row" {
                    "group".clone_into(&mut n.role);
                }
                if veiled.iter().any(|x| std::ptr::eq(*x, c)) {
                    veil(n)
                } else {
                    n
                }
            })
            .collect(),
    }
}

fn timeline_details<'a>(tracks: &'a [Value], one: bool, open: Option<&str>, out: &mut Vec<&'a Value>) {
    for r in tracks {
        let is_open = r.get("fold").and_then(|f| f.get("open")) == Some(&Value::Bool(true));
        if is_open {
            if let Some(ds) = r.get("detail").and_then(Value::as_array) {
                out.extend(ds);
            }
        }
        let kids = r.get("children").and_then(Value::as_array).filter(|c| !c.is_empty());
        let show_kids = if one {
            open.is_some_and(|id| r.get("id").and_then(Value::as_str) == Some(id))
        } else {
            is_open
        };
        if show_kids {
            if let Some(cs) = kids {
                timeline_details(cs, false, None, out);
            }
        }
    }
}

fn timeline_under(o: &serde_json::Map<String, Value>) -> Vec<&Value> {
    let mut out = vec![];
    if o.get("aside").is_some_and(Value::is_object) {
        if let Some(ts) = o.get("tracks").and_then(Value::as_array) {
            let one = o.get("fold").and_then(Value::as_str) == Some("one");
            let open = one.then(|| crate::kind::tracks::open_parent(ts)).flatten();
            timeline_details(ts, one, open, &mut out);
        }
    }
    out
}

fn message_under(o: &serde_json::Map<String, Value>) -> Vec<&Value> {
    let blocks = o.get("blocks").and_then(Value::as_array).map_or(&[][..], Vec::as_slice);
    crate::kind::trace::message_runs(blocks, crate::kind::trace::is_settled_tool)
        .into_iter()
        .filter(|(_, _, grouped)| !*grouped)
        .filter_map(|(i, _, _)| blocks.get(i))
        .collect()
}

fn beneath(v: &Value, drawn: Drawn) -> (Vec<&Value>, Vec<&Value>) {
    let mut veiled: Vec<&Value> = vec![];
    let under: Vec<&Value> = match (drawn, v.as_object()) {
        (Drawn::Native, Some(_)) if shut(v) => vec![],
        (Drawn::Native, Some(o)) if text_of(v, "type") == Some("list") && windowed_list(o) => vec![],
        (Drawn::Native, Some(o)) if text_of(v, "type") == Some("timeline") => timeline_under(o),
        (Drawn::Native, Some(o)) if text_of(v, "type") == Some("message") => message_under(o),
        (Drawn::Native, Some(o))
            if text_of(v, "type") == Some("card") && text_of(v, "buttons_at") == Some("header") =>
        {
            let lists = ["buttons", "blocks"]
                .into_iter()
                .filter_map(|k| o.get(k).and_then(Value::as_array));
            o.get("front")
                .filter(|f| f.is_object())
                .into_iter()
                .chain(lists.flatten())
                .collect()
        }
        (Drawn::Native, Some(o)) => found(v).unwrap_or_else(|| {
            columns(v).map_or_else(
                || children(o).collect(),
                |c| {
                    if v.get("pill").is_some_and(|p| p.get("open") != Some(&Value::Bool(true))) {
                        veiled.clone_from(&c.side);
                    }
                    [c.rails, c.start, c.main, c.side].concat()
                },
            )
        }),
        (Drawn::Fallback, _) => v
            .get("blocks")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
            .collect(),
        _ => vec![],
    };
    if let Some(front) = v
        .get("front")
        .filter(|f| drawn == Drawn::Native && f.is_object() && text_of(v, "type") == Some("card"))
    {
        veiled = under.iter().copied().filter(|c| !std::ptr::eq(*c, front)).collect();
    }
    let shut: Vec<&Value> = Some(v)
        .filter(|v| text_of(v, "type") == Some("row") && v.get("open") != Some(&Value::Bool(true)))
        .and_then(|v| v.get("detail"))
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .chain(crate::kind::tracks::folded(v))
        .collect();
    let under = under
        .into_iter()
        .filter(|c| !shut.iter().any(|s| std::ptr::eq(*s, *c)))
        .collect();
    (under, veiled)
}

fn windowed_list(o: &serde_json::Map<String, Value>) -> bool {
    let rows = o.get("rows").and_then(Value::as_array).map_or(0, Vec::len);
    o.get("across").and_then(Value::as_bool) != Some(true)
        && crate::kind::windowed(o.get("virtualize").and_then(Value::as_bool), rows)
}

fn veil(n: Node) -> Node {
    Node {
        drawn: Drawn::Hidden,
        fields: None,
        children: vec![],
        ..n
    }
}

#[doc(hidden)]
pub fn found(v: &Value) -> Option<Vec<&Value>> {
    let search = v.get("search").filter(|_| text_of(v, "type") == Some("screen"))?;
    text_of(search, "value").filter(|q| !q.is_empty())?;
    Some(
        search
            .get("results")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
            .collect(),
    )
}

fn shut(v: &Value) -> bool {
    match text_of(v, "type") {
        Some("tool") => true,
        Some("section") if text_of(v, "look") == Some("trace") => {
            v.get("fold").and_then(|f| f.get("open")) != Some(&Value::Bool(true))
        }
        Some("section") => v.get("fold").and_then(|f| f.get("open")) == Some(&Value::Bool(false)),
        _ => false,
    }
}

fn who(n: &Node) -> String {
    n.id.as_ref()
        .map_or_else(|| n.kind.clone(), |id| format!("{}#{id}", n.kind))
}

/// Where `got` differs from `want` in kind, id, drawn, role, name, fields or child count, each as `at/…: what`; empty when it matches.
pub fn check(got: Option<&Node>, want: &Node, at: &str) -> Vec<String> {
    let Some(got) = got.filter(|g| g.kind == want.kind && g.id == want.id && g.drawn == want.drawn) else {
        let drew = got.map_or_else(|| "nothing".into(), |g| format!("{} {}", who(g), drawn(g.drawn)));
        return vec![format!(
            "{at}: drew {drew}, expected {} {}",
            who(want),
            drawn(want.drawn)
        )];
    };
    let here = format!("{at}/{}", who(got));
    let mut out = Vec::new();
    if (&got.role, &got.name) != (&want.role, &want.name) {
        let (g, w) = (&got, want);
        out.push(format!(
            "{here}: drew {} \"{}\", expected {} \"{}\"",
            g.role, g.name, w.role, w.name
        ));
    }
    if want.fields.is_some() && got.fields != want.fields {
        out.push(format!(
            "{here}: drew fields {:?}, expected {:?}",
            got.fields, want.fields
        ));
    }
    if got.children.len() != want.children.len() {
        let (g, w) = (got.children.len(), want.children.len());
        out.push(format!("{here}: {g} children, expected {w}"));
    }
    for (i, c) in want.children.iter().enumerate() {
        out.extend(check(got.children.get(i), c, &here));
    }
    out
}

fn drawn(d: Drawn) -> &'static str {
    match d {
        Drawn::Native => "native",
        Drawn::Fallback => "fallback",
        Drawn::Hidden => "hidden",
    }
}
