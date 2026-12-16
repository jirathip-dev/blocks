use std::collections::BTreeMap;

use blocks_core::{Act, Density, Fields, More, Toned, Tree, TreeItem};
use egui::accesskit::Role;
use egui::text::{LayoutJob, TextWrapping};
use egui::{
    FontSelection,
    pos2, vec2, Align, Color32, EventFilter, Id, Key, Layout, Pos2, Rect, Response, RichText, Sense, Shape, Stroke,
    TextWrapMode, Ui, UiBuilder, WidgetInfo,
};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{RING, TAP};
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Tree>> = Some(draw);

const STEP: f32 = 20.0;
const STEP_TIGHT: f32 = 16.0;
const ROW: f32 = 36.0;
const ROW_TIGHT: f32 = 28.0;
const NARROW: f32 = 600.0;
const CHEVRON: f32 = 3.5;
const LOAD: &str = "Load more…";
const FILTER: &str = "Filter";
const MORE: &str = "More";

#[derive(Clone, Default)]
struct St {
    started: bool,
    open: BTreeMap<String, bool>,
    q: String,
}

struct Line<'a> {
    n: &'a TreeItem,
    depth: u16,
    parent: Option<usize>,
    open: bool,
    more: bool,
    set: (usize, usize),
}

struct Geo {
    step: f32,
    tall: f32,
    narrow: bool,
}

fn opened(st: &St, n: &TreeItem) -> bool {
    st.open.get(&n.id).copied().unwrap_or(n.expanded == Some(true))
}

fn said(s: &Toned, cx: &Cx<'_>) -> String {
    match s {
        Toned::Text(t) => t.clone(),
        Toned::Label(l) => shown(&l.text, cx.values(), cx.now),
    }
}

fn found(n: &TreeItem, q: &str, cx: &Cx<'_>) -> bool {
    let sub = n.subtitle.as_ref().map(|s| said(s, cx)).unwrap_or_default();
    n.label.to_lowercase().contains(q) || sub.to_lowercase().contains(q)
}

fn hits(n: &TreeItem, q: &str, cx: &Cx<'_>) -> bool {
    q.is_empty() || found(n, q, cx) || n.kids().iter().any(|k| hits(k, q, cx))
}

fn lines<'a>(nodes: &'a [TreeItem], depth: u16, parent: Option<usize>, st: &St, cx: &Cx<'_>, out: &mut Vec<Line<'a>>) {
    let q = st.q.trim().to_lowercase();
    let shown: Vec<&TreeItem> = nodes.iter().filter(|n| hits(n, &q, cx)).collect();
    let size = shown.len();
    for (i, n) in shown.into_iter().enumerate() {
        let open = n.is_branch() && (opened(st, n) || (!q.is_empty() && n.kids().iter().any(|k| hits(k, &q, cx))));
        let at = out.len();
        out.push(Line { n, depth, parent, open, more: false, set: (i + 1, size) });
        if open {
            lines(n.kids(), depth.saturating_add(1), Some(at), st, cx, out);
            if q.is_empty() && n.more.is_some() {
                let set = (n.kids().len() + 1, n.kids().len() + 1);
                out.push(Line { n, depth: depth.saturating_add(1), parent: Some(at), open: false, more: true, set });
            }
        }
    }
}

fn draw(b: &Tree, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = Id::unique(("blocks-tree", b.id.as_deref(), b.title.as_deref()));
    let mut st: St = ui.data_mut(|d| d.get_temp(id)).unwrap_or_default();
    if !st.started {
        st.started = true;
        st.q = b.search.as_ref().and_then(|s| s.value.clone()).unwrap_or_default();
    }
    let look = cx.look;
    if let Some(t) = b.title.as_deref().filter(|t| !t.is_empty()) {
        bidi::label(ui, RichText::new(t).small().color(look.mute(ui)));
    }
    if let Some(s) = &b.search {
        let hint = bidi::text(ui, s.placeholder.as_deref().unwrap_or(FILTER));
        let width = ui.available_width();
        let r = bidi::edit(ui, &mut st.q, cx.on, |e| e.hint_text(hint).desired_width(width));
        let name = s.placeholder.clone().unwrap_or_else(|| FILTER.into());
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
        if let Some(a) = s.action.as_deref() {
            cx.rec.action(a);
            if r.changed() {
                act::send(cx, a, Fields::from_iter([("q".into(), Value::from(st.q.as_str()))]));
            }
        }
    }
    let mut all = vec![];
    lines(&b.nodes, 0, None, &st, cx, &mut all);
    if all.is_empty() {
        bidi::label(ui, RichText::new(b.empty.as_deref().filter(|e| !e.is_empty()).unwrap_or(Tree::EMPTY)).color(look.mute(ui)));
    }
    let narrow = ui.available_width().min(ui.ctx().content_rect().width()) < NARROW;
    let tight = narrow || b.density == Some(Density::Compact);
    let geo = Geo {
        step: if tight { STEP_TIGHT } else { STEP },
        tall: if narrow { TAP } else if b.density == Some(Density::Compact) { ROW_TIGHT } else { ROW },
        narrow,
    };
    let name = b.title.clone().unwrap_or_default();
    let rows = ui
        .scope_builder(UiBuilder::new().accessibility_role(Role::Tree).accessibility_label(name), |ui| {
            ui.spacing_mut().item_spacing.y = 0.0;
            all.iter().map(|l| line(b, l, &geo, &mut st, ui, cx)).collect::<Vec<_>>()
        })
        .inner;
    keys(b, &all, &rows, &mut st, ui, cx);
    ui.data_mut(|d| d.insert_temp(id, st));
}

fn flip(b: &Tree, n: &TreeItem, open: bool, st: &mut St, ui: &Ui, cx: &mut Cx<'_>) {
    st.open.insert(n.id.clone(), !open);
    if let Some(a) = b.toggle.as_deref() {
        let values = [("id".into(), Value::from(n.id.as_str())), ("open".into(), Value::Bool(!open))];
        act::send(cx, a, Fields::from_iter(values));
    }
    if !open && n.children.is_none() {
        load(n, ui, cx);
    }
}

fn load(n: &TreeItem, ui: &Ui, cx: &mut Cx<'_>) {
    match &n.more {
        Some(More::Page(p)) => {
            let values = [("cursor".into(), Value::from(p.cursor.as_str())), ("parent".into(), Value::from(n.id.as_str()))];
            act::send(cx, &p.action, Fields::from_iter(values));
        }
        Some(More::Link(u)) => ui.ctx().open_url(egui::OpenUrl::new_tab(u)),
        None => {}
    }
}

fn keys(b: &Tree, all: &[Line<'_>], rows: &[Response], st: &mut St, ui: &Ui, cx: &mut Cx<'_>) {
    let Some(at) = rows.iter().position(Response::has_focus) else {
        return;
    };
    let Some(l) = all.get(at) else { return };
    let pressed = |k: Key| ui.input(|i| i.key_pressed(k));
    let last = rows.len().saturating_sub(1);
    let to = if pressed(Key::ArrowDown) {
        Some((at + 1).min(last))
    } else if pressed(Key::ArrowUp) {
        Some(at.saturating_sub(1))
    } else if pressed(Key::Home) {
        Some(0)
    } else if pressed(Key::End) {
        Some(last)
    } else if pressed(Key::ArrowRight) && !l.more && l.n.is_branch() {
        if !l.open && cx.on {
            flip(b, l.n, false, st, ui, cx);
        }
        l.open.then_some((at + 1).min(last))
    } else if pressed(Key::ArrowLeft) {
        if l.open && cx.on {
            flip(b, l.n, true, st, ui, cx);
            None
        } else {
            l.parent
        }
    } else {
        None
    };
    if let Some(r) = to.and_then(|t| rows.get(t)) {
        ui.memory_mut(|m| m.request_focus(r.id));
    }
}

fn line(b: &Tree, l: &Line<'_>, geo: &Geo, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) -> Response {
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let under = ui.painter().add(Shape::Noop);
    let salt = if l.more { format!("more:{}", l.n.id) } else { l.n.id.clone() };
    let mut chevron = None;
    let r = ui
        .scope_builder(UiBuilder::new().id_salt(&salt).sense(sense), |ui| {
            ui.set_min_width(ui.available_width());
            ui.horizontal(|ui| {
                ui.set_min_height(geo.tall);
                ui.add_space(geo.step * f32::from(l.depth));
                if l.more {
                    ui.add_space(geo.step);
                    more_label(ui, cx);
                } else {
                    chevron = Some(lead(l, geo, ui, cx));
                    body(l.n, geo.narrow, ui, cx);
                }
            });
        })
        .response;
    guides(l, geo, r.rect, ui, cx);
    if r.has_focus() {
        let filter = EventFilter {
            horizontal_arrows: true,
            vertical_arrows: true,
            ..EventFilter::default()
        };
        ui.memory_mut(|m| m.set_focus_lock_filter(r.id, filter));
    }
    if l.more {
        return more_row(l, &r, ui, cx);
    }
    paint(l, &r, under, ui, cx);
    let n = l.n;
    let label = n.label.clone();
    r.widget_info(|| WidgetInfo::selected(Role::TreeItem, cx.on, n.selected == Some(true), &label));
    ui.ctx().accesskit_node_builder(r.id, |a| {
        a.set_level(usize::from(l.depth) + 1);
        a.set_position_in_set(l.set.0);
        a.set_size_of_set(l.set.1);
        if n.is_branch() {
            a.set_expanded(l.open);
        }
    });
    cx.rec.tap(&n.id, r.rect, cx.on);
    if let Some(a) = n.tap.as_ref().and_then(|t| t.action.as_deref()) {
        cx.rec.action(a);
    }
    if let Some(a) = b.toggle.as_deref().filter(|_| n.is_branch()) {
        cx.rec.action(a);
    }
    let chev = chevron.flatten().is_some_and(|c| c.clicked());
    if cx.on && (chev || (r.clicked() && n.tap.is_none() && n.is_branch())) {
        flip(b, n, l.open, st, ui, cx);
    } else if let Some(t) = n.tap.as_ref().filter(|_| cx.on && r.clicked()) {
        act::tap(ui, cx, t);
    }
    r
}

fn more_label(ui: &mut Ui, cx: &Cx<'_>) {
    ui.style_mut().interaction.selectable_labels = false;
    bidi::label(ui, RichText::new(format!("+ {LOAD}")).color(cx.look.link(ui)));
}

fn more_row(l: &Line<'_>, r: &Response, ui: &Ui, cx: &mut Cx<'_>) -> Response {
    r.widget_info(|| WidgetInfo::labeled(Role::TreeItem, cx.on, LOAD));
    ui.ctx().accesskit_node_builder(r.id, |a| {
        a.set_level(usize::from(l.depth) + 1);
        a.set_position_in_set(l.set.0);
        a.set_size_of_set(l.set.1);
    });
    cx.rec.tap(&format!("more:{}", l.n.id), r.rect, cx.on);
    if let Some(More::Page(p)) = &l.n.more {
        cx.rec.action(&p.action);
    }
    if cx.on && r.clicked() {
        load(l.n, ui, cx);
    }
    r.clone()
}

fn lead(l: &Line<'_>, geo: &Geo, ui: &mut Ui, cx: &mut Cx<'_>) -> Option<Response> {
    let n = l.n;
    let sense = if cx.on && n.is_branch() { Sense::CLICK } else { Sense::hover() };
    let (slot, r) = ui.allocate_exact_size(vec2(geo.step, geo.tall), sense);
    if n.is_branch() {
        chevron(ui, slot.center(), l.open, cx.look.mute(ui));
        cx.rec.tap(&format!("open:{}", n.id), slot, cx.on);
    }
    mark(n, geo, ui, cx);
    n.is_branch().then_some(r)
}

pub(super) fn chevron(ui: &Ui, c: Pos2, open: bool, ink: Color32) {
    let k = CHEVRON;
    let pts = if open {
        vec![pos2(c.x - k, c.y - k / 2.0), pos2(c.x, c.y + k / 2.0), pos2(c.x + k, c.y - k / 2.0)]
    } else {
        vec![pos2(c.x - k / 2.0, c.y - k), pos2(c.x + k / 2.0, c.y), pos2(c.x - k / 2.0, c.y + k)]
    };
    ui.painter().add(Shape::line(pts, Stroke::new(1.5, ink)));
}

fn mark(n: &TreeItem, geo: &Geo, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let ink = n.tone.as_ref().map_or_else(|| look.mute(ui), |t| look.tone(ui, Some(t)));
    if let Some(g) = n.icon.as_deref().and_then(act::glyph) {
        bidi::label(ui, RichText::new(g).color(ink));
    } else if n.icon.is_some() || n.tone.is_some() {
        let (slot, _) = ui.allocate_exact_size(vec2(RING * 4.0, geo.tall), Sense::hover());
        ui.painter().circle_filled(slot.center(), RING * 2.0, ink);
    }
}

fn folded(acts: &[Act]) -> Vec<Act> {
    let list = acts
        .iter()
        .flat_map(|a| a.menu.clone().filter(|m| !m.is_empty()).unwrap_or_else(|| vec![a.clone()]))
        .collect();
    vec![Act {
        label: MORE.into(),
        icon: Some("more".into()),
        menu: Some(list),
        ..Act::default()
    }]
}

fn body(n: &TreeItem, narrow: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.style_mut().interaction.selectable_labels = false;
    let acts = n.actions.as_deref().unwrap_or_default();
    let acts = if narrow && !acts.is_empty() { folded(acts) } else { acts.to_vec() };
    ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
        let cap = (ui.available_width() * 0.3).max(TAP).min(ui.available_width()).floor();
        for a in acts.iter().rev() {
            super::row::row_act(ui, cx, a, cap);
        }
        if let Some(l) = &n.badge {
            let text = shown(&l.text, cx.values(), cx.now);
            ui.scope(|ui| {
                ui.set_max_width(cap);
                ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
                look.badge_pill(ui, &text, l.tone.as_ref());
            });
        }
        ui.with_layout(Layout::left_to_right(Align::Center), |ui| caption(n, ui, cx));
    });
}

fn caption(n: &TreeItem, ui: &mut Ui, cx: &Cx<'_>) {
    let (look, style) = (cx.look, ui.style().clone());
    let mut job = LayoutJob::default();
    let mut text = RichText::new(&n.label).color(look.fg(ui));
    if n.selected == Some(true) {
        text = text.strong();
    }
    text.append_to(&mut job, &style, FontSelection::Default, Align::Center);
    let sub = n.subtitle.as_ref().map(|s| match s {
        Toned::Label(l) => (said(s, cx), look.tone(ui, l.tone.as_ref())),
        Toned::Text(_) => (said(s, cx), look.mute(ui)),
    });
    if let Some((t, ink)) = sub {
        let t = RichText::new(format!("  {t}")).small().color(ink);
        t.append_to(&mut job, &style, FontSelection::Default, Align::Center);
    }
    job.wrap = TextWrapping::truncate_at_width(ui.available_width());
    ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
    bidi::label(ui, job);
}

fn guides(l: &Line<'_>, geo: &Geo, rect: Rect, ui: &Ui, cx: &Cx<'_>) {
    let sel = !l.more && l.n.selected == Some(true);
    let ink = if sel { cx.look.bg(ui) } else { cx.look.line(ui) };
    for d in 0..l.depth {
        let x = rect.left() + geo.step * f32::from(d) + geo.step / 2.0;
        ui.painter().vline(x.round() + 0.5, rect.y_range(), Stroke::new(1.0, ink));
    }
}

fn paint(l: &Line<'_>, r: &Response, under: egui::layers::ShapeIdx, ui: &Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let fill = if l.n.selected == Some(true) {
        look.edge(ui)
    } else if cx.on && (r.hovered() || r.has_focus()) {
        look.hover(ui).gamma_multiply(0.55)
    } else {
        return;
    };
    let shape = egui::epaint::RectShape::filled(r.rect, look.control_radius(), fill);
    ui.painter().set(under, shape);
}

