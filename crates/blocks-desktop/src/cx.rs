use std::collections::{BTreeMap, BTreeSet};

use blocks::tree::{Drawn as Way, Node};
use blocks::{Block, Fields};
use egui::accesskit::Role;
use egui::{Align, Ui, UiBuilder};
use serde_json::Value;

use crate::art::Art;
use crate::draw;
use crate::drawn::{spot, Rec};
use crate::island::{tone, Extensions, Styled};
use crate::look::Look;
use crate::picture::{self, Frame, Have, Pictures};

pub(crate) type Draw<T> = fn(&T, &mut Ui, &mut Cx<'_>);

#[derive(Default)]
pub(crate) struct Local {
    pub(crate) values: BTreeMap<String, String>,
    pub(crate) off: BTreeSet<String>,
    pub(crate) acts: BTreeSet<String>,
    pub(crate) held: BTreeMap<String, Value>,
    pub(crate) forms: BTreeMap<String, Fields>,
    pub(crate) hidden: BTreeSet<String>,
    pub(crate) says: BTreeMap<String, String>,
}

#[derive(Default)]
pub(crate) struct Scoped(BTreeMap<String, BTreeMap<String, Value>>);

impl Scoped {
    pub(crate) fn pick(&mut self, form: Option<String>, name: String, v: Value) {
        self.0.entry(form.unwrap_or_default()).or_default().insert(name, v);
    }

    pub(crate) fn set(&mut self, key: &str, v: Option<Value>) {
        self.0.values_mut().for_each(|m| drop(m.remove(key)));
        self.pick(None, key.into(), v.unwrap_or_default());
    }

    pub(crate) fn over(&self, starts: BTreeMap<String, Fields>) -> BTreeMap<String, Fields> {
        let mut out = starts;
        for (id, own) in &mut out {
            for at in ["", id.as_str()] {
                own.extend(
                    self.0
                        .get(at)
                        .into_iter()
                        .flatten()
                        .map(|(k, x)| (k.clone(), x.clone())),
                );
            }
        }
        out
    }
}

#[derive(Default)]
pub(crate) struct Arrivals {
    said: BTreeSet<String>,
    pub(crate) fresh: BTreeSet<String>,
}

impl Arrivals {
    pub(crate) fn saw(&mut self, screen: &Value, first: bool) {
        let mut said = vec![];
        messages(screen, &mut said);
        if !first {
            let last = said.iter().rposition(|m| self.said.contains(m)).map_or(0, |l| l + 1);
            let new: Vec<String> = said
                .iter()
                .skip(last)
                .filter(|m| !self.said.contains(*m))
                .cloned()
                .collect();
            self.fresh.extend(new);
        }
        self.fresh.retain(|m| said.contains(m));
        self.said = said.into_iter().collect();
    }
}

pub(crate) fn ids(n: &Node, out: &mut BTreeSet<String>) {
    out.extend(n.id.clone());
    n.children.iter().for_each(|c| ids(c, out));
}

fn messages(v: &Value, out: &mut Vec<String>) {
    match v {
        Value::Object(o) => {
            if o.get("type").and_then(Value::as_str) == Some("message") {
                out.extend(o.get("id").and_then(Value::as_str).map(String::from));
            }
            o.values().for_each(|x| messages(x, out));
        }
        Value::Array(a) => a.iter().for_each(|x| messages(x, out)),
        _ => {}
    }
}

#[derive(Clone, Copy)]
pub(crate) struct Ground<'a> {
    pub(crate) look: &'a Look,
    pub(crate) art: &'a dyn Art,
    pub(crate) apps: &'a Extensions,
    pub(crate) pictures: Option<&'a Pictures>,
    pub(crate) local: &'a Local,
    pub(crate) now: f64,
    pub(crate) fresh: &'a BTreeSet<String>,
}

pub(crate) struct Lit {
    pub(crate) at: String,
    pub(crate) k: f32,
    pub(crate) first: bool,
}

pub(crate) struct Cx<'a> {
    pub(crate) look: &'a Look,
    pub(crate) art: &'a dyn Art,
    pub(crate) apps: &'a Extensions,
    pictures: Option<&'a Pictures>,
    pub(crate) now: f64,
    pub(crate) fresh: &'a BTreeSet<String>,
    pub(crate) rec: &'a mut Rec,
    pub(crate) me: Option<&'a str>,
    pub(crate) on: bool,
    pub(crate) up: bool,
    pub(crate) follows: bool,
    pub(crate) leads: bool,
    pub(crate) column: Option<Align>,
    pub(crate) lane: bool,
    pub(crate) lit: Option<Lit>,
    local: &'a Local,
    plan: &'a [Node],
    next: usize,
    out: Vec<Node>,
}

fn role(r: &str) -> Role {
    match r {
        "region" => Role::Region,
        "form" => Role::Form,
        "navigation" => Role::Navigation,
        "link" => Role::Link,
        "button" => Role::Button,
        _ => Role::Group,
    }
}

fn stray(b: &Block) -> Node {
    Node {
        kind: b.kind().into(),
        id: b.id().map(Into::into),
        variant: None,
        drawn: Way::Fallback,
        role: "group".into(),
        name: b.kind().into(),
        rect: None,
        text: None,
        fields: None,
        children: vec![],
    }
}

impl<'a> Cx<'a> {
    pub(crate) fn new(g: Ground<'a>, rec: &'a mut Rec, plan: &'a [Node]) -> Self {
        Self {
            look: g.look,
            art: g.art,
            apps: g.apps,
            pictures: g.pictures,
            now: g.now,
            fresh: g.fresh,
            rec,
            me: None,
            on: true,
            up: true,
            follows: false,
            leads: false,
            column: None,
            lane: false,
            lit: None,
            local: g.local,
            plan,
            next: 0,
            out: vec![],
        }
    }

    pub(crate) fn full(&mut self, ui: &mut Ui) {
        draw::full(ui, self);
    }

    pub(crate) fn done(self) -> Vec<Node> {
        self.out
    }

    fn ground(&self) -> Ground<'a> {
        Ground {
            look: self.look,
            art: self.art,
            apps: self.apps,
            pictures: self.pictures,
            local: self.local,
            now: self.now,
            fresh: self.fresh,
        }
    }

    pub(crate) fn have(&self, ui: &Ui, src: &str, frame: &Frame) -> Have {
        picture::have(ui, self.pictures, src, frame)
    }

    pub(crate) fn picture(&self, ui: &mut Ui, src: &str, name: &str, frame: &Frame) -> bool {
        let have = self.have(ui, src, frame);
        if matches!(have, Have::Missing) {
            return false;
        }
        picture::boxed(ui, self.look, &have, frame, name);
        true
    }

    pub(crate) fn value(&self, key: &str) -> Option<&'a str> {
        self.local.values.get(key).map(String::as_str)
    }

    pub(crate) fn values(&self) -> &'a BTreeMap<String, String> {
        &self.local.values
    }

    pub(crate) fn held(&self, key: &str) -> Option<&'a Value> {
        let local = self.local;
        let form = self.me.and_then(|me| local.forms.get(me));
        form.map_or_else(|| local.held.get(key), |f| f.get(key))
    }

    pub(crate) fn hidden(&self, key: &str) -> bool {
        self.local.hidden.contains(key)
    }

    pub(crate) fn off(&self, key: &str) -> bool {
        self.local.off.contains(key)
    }

    pub(crate) fn say(&self, key: &str) -> Option<&'a str> {
        self.local.says.get(key).map(String::as_str)
    }

    pub(crate) fn act_on(&self, action: Option<&str>) -> bool {
        self.on && !action.is_some_and(|a| self.local.acts.contains(a))
    }

    pub(crate) fn blocks(&mut self, ui: &mut Ui, blocks: &[Block]) {
        for b in blocks {
            self.block(ui, b);
        }
    }

    pub(crate) fn skip(&mut self, b: &Block) {
        let at = self.next;
        self.next += 1;
        let mut n = self.plan.get(at).cloned().unwrap_or_else(|| stray(b));
        n.drawn = Way::Hidden;
        n.rect = None;
        n.children.clear();
        self.out.push(n);
    }

    pub(crate) fn block(&mut self, ui: &mut Ui, b: &Block) {
        let at = self.next;
        self.next += 1;
        let plans = self.plan;
        let Some(plan) = plans.get(at) else {
            self.out.push(stray(b));
            return;
        };
        if plan.drawn == Way::Hidden {
            self.out.push(plan.clone());
            return;
        }
        if let Some(id) = b.id() {
            self.rec.enter(id);
        }
        let salt = b.id().map_or_else(|| format!("#{at}"), |id| format!("block:{id}"));
        let builder = UiBuilder::new()
            .id_salt(salt)
            .accessibility_role(role(&plan.role))
            .accessibility_label(plan.name.clone());
        let on = self.on && !b.id().is_some_and(|id| self.local.off.contains(id));
        let mut inner = Cx::new(self.ground(), self.rec, &plan.children);
        inner.me = plan.id.as_deref();
        inner.on = on;
        inner.up = self.on;
        inner.column = self.column.take();
        inner.lane = std::mem::take(&mut self.lane);
        let same = |p: &Node| {
            p.drawn != Way::Hidden && p.kind == plan.kind && p.variant == plan.variant && p.name == plan.name
        };
        inner.follows = at.checked_sub(1).and_then(|i| plans.get(i)).is_some_and(same);
        inner.leads = plans.get(at + 1).is_some_and(same);
        let r = ui.scope_builder(builder, |ui| {
            if let Some(id) = b.id() {
                let author = format!("block:{id}");
                ui.ctx()
                    .accesskit_node_builder(ui.unique_id(), |n| n.set_author_id(author));
            }
            let Some(wrap) = self.apps.wraps.get(b.kind()) else {
                return draw::draw(b, &plan.name, ui, &mut inner);
            };
            let styled = Styled {
                kind: b.kind(),
                id: b.id(),
                variant: plan.variant.as_deref(),
                tone: tone(b),
                fallback: plan.drawn == Way::Fallback,
            };
            let mut way = Way::Fallback;
            wrap(ui, &styled, &mut |ui| way = draw::draw(b, &plan.name, ui, &mut inner));
            way
        });
        let children = inner.done();
        let rect = spot(r.response.rect);
        if let Some(id) = b.id() {
            self.rec.hit(id, rect, on);
        }
        self.out.push(Node {
            kind: b.kind().into(),
            id: b.id().map(Into::into),
            variant: plan.variant.clone(),
            drawn: r.inner,
            role: plan.role.clone(),
            name: plan.name.clone(),
            rect: Some(rect),
            text: None,
            fields: None,
            children,
        });
    }
}
