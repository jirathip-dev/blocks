use std::collections::{BTreeMap, BTreeSet};

use blocks_core::theme::ProseRole;
use blocks_core::tree::{Drawn as Way, Node};
use blocks_core::{Block, Fields};
use egui::accesskit::Role;
use egui::{Align, Pos2, Ui, UiBuilder};
use serde_json::Value;

use crate::art::Art;
use crate::draw;
use crate::drawn::{spot, Rec};
use crate::island::{tone, Extensions, Styled};
use crate::look::Look;
use crate::picture::{self, Frame, Have, Pictures};

const ENTER: f64 = 0.16;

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
    pub(crate) coming: BTreeMap<String, u64>,
    pub(crate) locale: blocks_core::Locale,
    turn: u64,
}

impl Arrivals {
    pub(crate) fn saw(&mut self, screen: &Value, first: bool) {
        self.locale = locale(screen);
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
        let mut now = BTreeSet::new();
        coming(screen, "", &mut now);
        self.coming.retain(|k, _| now.contains(k));
        for k in now {
            if !self.coming.contains_key(&k) {
                self.turn += 1;
                self.coming.insert(k, self.turn);
            }
        }
    }
}

fn locale(screen: &Value) -> blocks_core::Locale {
    let l = screen.get("locale").cloned().unwrap_or_default();
    serde_json::from_value(l).unwrap_or_default()
}

fn coming(v: &Value, block: &str, out: &mut BTreeSet<String>) {
    match v {
        Value::Object(o) => {
            let block = match (o.get("type"), o.get("id").and_then(Value::as_str)) {
                (Some(_), Some(id)) => id,
                _ => block,
            };
            if o.get("arriving") == Some(&Value::Bool(true)) {
                out.extend(o.get("name").and_then(Value::as_str).map(|n| format!("{block}:{n}")));
            }
            o.values().for_each(|x| coming(x, block, out));
        }
        Value::Array(a) => a.iter().for_each(|x| coming(x, block, out)),
        _ => {}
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
    pub(crate) desktop: Option<crate::Desktop>,
    pub(crate) icon_rail: bool,
    pub(crate) look: &'a Look,
    pub(crate) terminal_drawer: bool,
    pub(crate) art: &'a dyn Art,
    pub(crate) apps: &'a Extensions,
    pub(crate) pictures: Option<&'a Pictures>,
    pub(crate) local: &'a Local,
    pub(crate) now: f64,
    pub(crate) arrivals: &'a Arrivals,
}

pub(crate) struct Rail {
    pub(crate) tight: bool,
    pub(crate) dots: Vec<Pos2>,
}

pub(crate) struct Lit {
    pub(crate) at: String,
    pub(crate) k: f32,
    pub(crate) first: bool,
}

pub(crate) struct Cx<'a> {
    pub(crate) look: &'a Look,
    pub(crate) terminal_drawer: bool,
    pub(crate) art: &'a dyn Art,
    pub(crate) apps: &'a Extensions,
    pictures: Option<&'a Pictures>,
    pub(crate) now: f64,
    pub(crate) arrivals: &'a Arrivals,
    pub(crate) rec: &'a mut Rec,
    pub(crate) me: Option<&'a str>,
    pub(crate) on: bool,
    pub(crate) up: bool,
    pub(crate) follows: bool,
    pub(crate) leads: bool,
    pub(crate) column: Option<Align>,
    pub(crate) lane: bool,
    pub(crate) desktop: Option<crate::Desktop>,
    pub(crate) icon_rail: bool,
    pub(crate) slot: f32,
    pub(crate) tile: bool,
    pub(crate) pair: Option<bool>,
    pub(crate) in_trace: bool,
    pub(crate) source_idx: Option<usize>,
    pub(crate) rail: Option<Rail>,
    pub(crate) joined: Option<(bool, bool)>,
    pub(crate) joined_focus: Option<(egui::Rect, egui::CornerRadius)>,
    pub(crate) sent: bool,
    pub(crate) lit: Option<Lit>,
    pub(crate) prose: ProseRole,
    pub(crate) cites: Option<String>,
    pub(crate) unveiled: bool,
    pub(crate) source: Option<(usize, Option<String>)>,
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
        "status" => Role::Status,
        "alert" => Role::Alert,
        "toolbar" => Role::Toolbar,
        _ => Role::Group,
    }
}

fn button_group(b: &Block) -> Option<&str> {
    match b {
        Block::Button(btn) => btn.group.as_deref().map(str::trim).filter(|g| !g.is_empty()),
        _ => None,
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
            terminal_drawer: g.terminal_drawer,
            art: g.art,
            apps: g.apps,
            pictures: g.pictures,
            now: g.now,
            arrivals: g.arrivals,
            rec,
            me: None,
            on: true,
            up: true,
            follows: false,
            leads: false,
            column: None,
            lane: false,
            desktop: g.desktop,
            icon_rail: g.icon_rail,
            slot: 0.0,
            tile: false,
            pair: None,
            in_trace: false,
            source_idx: None,
            rail: None,
            joined: None,
            joined_focus: None,
            sent: false,
            lit: None,
            prose: ProseRole::Body,
            cites: None,
            unveiled: false,
            source: None,
            local: g.local,
            plan,
            next: 0,
            out: vec![],
        }
    }

    pub(crate) fn full(&mut self, ui: &mut Ui) {
        draw::full(ui, self);
    }

    pub(crate) fn drawn_len(&self) -> usize {
        self.out.len()
    }

    pub(crate) fn drawn_spans(&self, from: usize) -> Vec<(String, f32, f32)> {
        self.out
            .get(from..)
            .unwrap_or_default()
            .iter()
            .enumerate()
            .filter_map(|(i, n)| {
                let [_, y, _, h] = n.rect?;
                let y = egui::emath::Numeric::from_f64(y);
                let h = egui::emath::Numeric::from_f64(h);
                (h > 0.0).then(|| (n.id.clone().unwrap_or_else(|| format!("#{i}")), y, h))
            })
            .collect()
    }

    pub(crate) fn done(self) -> Vec<Node> {
        self.out
    }

    fn ground(&self) -> Ground<'a> {
        Ground {
            desktop: self.desktop,
            icon_rail: self.icon_rail,
            look: self.look,
            terminal_drawer: self.terminal_drawer,
            art: self.art,
            apps: self.apps,
            pictures: self.pictures,
            local: self.local,
            now: self.now,
            arrivals: self.arrivals,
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

    pub(crate) fn form(&self, id: &str) -> Option<&'a Fields> {
        self.local.forms.get(id)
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

    pub(crate) fn locale(&self) -> &'a blocks_core::Locale {
        &self.arrivals.locale
    }

    pub(crate) fn arrival(&self, ui: &Ui, key: &str) -> f32 {
        let Some(turn) = self.arrivals.coming.get(key) else {
            return 1.0;
        };
        let took = ENTER * self.look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
        if took <= 0.0 {
            return 1.0;
        }
        let t = ui.input(|i| i.time);
        let at = ui.data_mut(|d| *d.get_temp_mut_or(egui::Id::unique(("arriving", key, *turn)), t));
        let k = ((t - at) / took).clamp(0.0, 1.0);
        if k < 1.0 {
            ui.ctx().request_repaint();
        }
        egui::emath::Numeric::from_f64(k)
    }

    pub(crate) fn loose(&mut self, ui: &mut Ui, blocks: &[Block]) {
        for b in blocks {
            let built = blocks_core::Built::new(serde_json::to_value(b).unwrap_or_default());
            let plan = blocks_core::tree::expect(&built, &draw::kinds(), &BTreeMap::new());
            let mut inner = Cx::new(self.ground(), self.rec, std::slice::from_ref(&plan));
            inner.on = self.on;
            inner.prose = self.prose;
            inner.block(ui, b);
        }
    }

    pub(crate) fn loose_trace(&mut self, ui: &mut Ui, b: &Block, source_idx: Option<usize>) {
        let built = blocks_core::Built::new(serde_json::to_value(b).unwrap_or_default());
        let plan = blocks_core::tree::expect(&built, &draw::kinds(), &BTreeMap::new());
        let mut inner = Cx::new(self.ground(), self.rec, std::slice::from_ref(&plan));
        inner.on = self.on;
        inner.in_trace = true;
        inner.source_idx = source_idx;
        inner.block(ui, b);
    }

    pub(crate) fn act_on(&self, action: Option<&str>) -> bool {
        self.on && !action.is_some_and(|a| self.local.acts.contains(a))
    }

    pub(crate) fn blocks(&mut self, ui: &mut Ui, blocks: &[Block]) {
        let mut i = 0;
        while i < blocks.len() {
            if let Some(g) = blocks.get(i).and_then(button_group) {
                let mut j = i + 1;
                while blocks.get(j).and_then(button_group) == Some(g) {
                    j += 1;
                }
                if j - i >= 2 {
                    if let Some(run) = blocks.get(i..j) {
                        self.blocks_joined(ui, run);
                    }
                    i = j;
                    continue;
                }
            }
            if let Some(b) = blocks.get(i) {
                self.block(ui, b);
            }
            i += 1;
        }
    }

    pub(crate) fn blocks_joined(&mut self, ui: &mut Ui, blocks: &[Block]) {
        let len = blocks.len();
        if len < 2 {
            for b in blocks {
                self.block(ui, b);
            }
            return;
        }
        let prev_focus = self.joined_focus.take();
        let mut seams = Vec::with_capacity(len.saturating_sub(1));
        let group = ui.horizontal(|ui| {
            ui.spacing_mut().item_spacing.x = 0.0;
            let mut drawn = 0usize;
            for (idx, b) in blocks.iter().enumerate() {
                let before = ui.cursor().left();
                let prev = self.joined;
                self.joined = Some((idx == 0, idx + 1 == len));
                self.block(ui, b);
                self.joined = prev;
                let after = ui.cursor().left();
                if (after - before).abs() > 0.5 {
                    if drawn > 0 {
                        seams.push(before);
                    }
                    drawn += 1;
                }
            }
        });
        let radius = if self.look.buttons() == blocks_core::theme::Buttons::Pill {
            egui::CornerRadius::same(255)
        } else {
            self.look.radius()
        };
        let edge = egui::Stroke::new(1.0, self.look.edge(ui));
        for x in seams {
            ui.painter().vline(x, group.response.rect.y_range(), edge);
        }
        ui.painter()
            .rect_stroke(group.response.rect, radius, edge, egui::StrokeKind::Inside);
        if let Some((rect, rad)) = self.joined_focus.take() {
            crate::kbd::focus_ring(ui, self, rect, rad);
        }
        self.joined_focus = prev_focus;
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
        let node = self.render_at(ui, at, b);
        self.out.push(node);
    }

    pub(crate) fn blocks_rev(&mut self, ui: &mut Ui, blocks: &[Block]) {
        let base = self.next;
        let mut nodes = Vec::with_capacity(blocks.len());
        for (i, b) in blocks.iter().enumerate().rev() {
            nodes.push(self.render_at(ui, base + i, b));
        }
        nodes.reverse();
        self.next += blocks.len();
        self.out.extend(nodes);
    }

    fn render_at(&mut self, ui: &mut Ui, at: usize, b: &Block) -> Node {
        let Some(plan) = self.plan.get(at) else {
            return stray(b);
        };
        if plan.drawn != Way::Hidden {
            return self.render_with(ui, at, plan, b);
        }
        if !self.unveiled {
            return plan.clone();
        }
        let shown = Node {
            drawn: Way::Native,
            ..plan.clone()
        };
        self.render_with(ui, at, &shown, b)
    }

    fn render_with(&mut self, ui: &mut Ui, at: usize, plan: &Node, b: &Block) -> Node {
        let plans = self.plan;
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
        inner.prose = self.prose;
        inner.column = self.column.take();
        inner.lane = std::mem::take(&mut self.lane);
        inner.in_trace = self.in_trace;
        inner.source_idx = self.source_idx;
        if matches!(b, Block::Button(_)) {
            inner.joined = self.joined;
        }
        if matches!(b, Block::Row(_)) {
            (inner.slot, inner.tile) = (self.slot, self.tile);
            inner.rail = self.rail.take();
            inner.source = self.source.take();
            inner.pair = self.pair;
        }
        let same = |p: &Node| {
            p.drawn != Way::Hidden && p.kind == plan.kind && p.variant == plan.variant && p.name == plan.name
        };
        inner.follows = at.checked_sub(1).and_then(|i| plans.get(i)).is_some_and(same);
        inner.leads = plans.get(at + 1).is_some_and(same);
        let apps = self.apps;
        let hover = self.desktop.is_some_and(|d| d.contextual);
        let host = ui.unique_id();
        let linked = hover && toolbar_after_message(b, plans, at);
        let r = ui.scope_builder(builder, |ui| {
            if linked {
                reveal_near_pointer(ui, host.with(("message-area", at)));
            }
            draw_in(apps, b, plan, ui, &mut inner)
        });
        if hover {
            remember_message_area(ui, host, at, b, linked, r.response.rect);
        }
        if let Some(focus) = inner.joined_focus {
            self.joined_focus = Some(focus);
        }
        if let Some(rail) = inner.rail.take() {
            self.rail = Some(rail);
        }
        let children = inner.done();
        let rect = spot(r.response.rect);
        if let Some(id) = b.id() {
            self.rec.hit(id, rect, on);
        }
        drawn_node(b, plan, r.inner, rect, children)
    }
}

fn drawn_node(b: &Block, plan: &Node, drawn: Way, rect: [f64; 4], children: Vec<Node>) -> Node {
    Node {
        kind: b.kind().into(),
        id: b.id().map(Into::into),
        variant: plan.variant.clone(),
        drawn,
        role: plan.role.clone(),
        name: plan.name.clone(),
        rect: Some(rect),
        text: None,
        fields: None,
        children,
    }
}

fn draw_in(apps: &Extensions, b: &Block, plan: &Node, ui: &mut Ui, inner: &mut Cx<'_>) -> Way {
    if let Some(id) = b.id() {
        let author = format!("block:{id}");
        ui.ctx()
            .accesskit_node_builder(ui.unique_id(), |n| n.set_author_id(author));
    }
    let Some(wrap) = apps.wraps.get(b.kind()) else {
        return draw::draw(b, &plan.name, ui, inner);
    };
    let styled = Styled {
        kind: b.kind(),
        id: b.id(),
        variant: plan.variant.as_deref(),
        tone: tone(b),
        fallback: plan.drawn == Way::Fallback,
    };
    let mut way = Way::Fallback;
    wrap(ui, &styled, &mut |ui| way = draw::draw(b, &plan.name, ui, inner));
    way
}

fn toolbar_after_message(b: &Block, plans: &[Node], at: usize) -> bool {
    matches!(b, Block::Toolbar(_))
        && at
            .checked_sub(1)
            .and_then(|i| plans.get(i))
            .is_some_and(|p| p.kind == "message")
}

fn reveal_near_pointer(ui: &mut Ui, key: egui::Id) {
    let Some(mut rect) = ui.data(|d| d.get_temp::<egui::Rect>(key)) else {
        return;
    };
    rect.max.y = ui.next_widget_position().y + ui.data(|d| d.get_temp::<f32>(key.with("height"))).unwrap_or(32.0);
    if !ui.rect_contains_pointer(rect) && !ui.input(egui::InputState::any_touches) {
        ui.set_invisible();
    }
}

fn remember_message_area(ui: &Ui, host: egui::Id, at: usize, b: &Block, linked: bool, rect: egui::Rect) {
    if matches!(b, Block::Message(_)) {
        ui.data_mut(|d| d.insert_temp(host.with(("message-area", at + 1)), rect));
    } else if linked {
        ui.data_mut(|d| d.insert_temp(host.with(("message-area", at)).with("height"), rect.height()));
    }
}
