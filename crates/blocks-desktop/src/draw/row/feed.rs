use blocks_core::{Block, Fields, More, Row, Tone, Toned};
use egui::accesskit::Role;
use egui::text::LayoutJob;
use egui::{
    vec2, Align, Button, Color32, CursorIcon, FontSelection, Id, Layout, Pos2, RichText, Sense, Shape, Stroke, TextStyle,
    TextWrapMode, Ui, WidgetInfo,
};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Rail};
use crate::look::RING;
use crate::text::shown;

const RAIL: f32 = 24.0;
const RAIL_TIGHT: f32 = 16.0;
const DOT: f32 = 5.0;
const DOT_TIGHT: f32 = 4.0;
const ICON: f32 = 11.0;
const GAP: f32 = 8.0;
const GAP_TIGHT: f32 = 2.0;
const EARLIER: &str = "Load earlier…";
const DETAILS: &str = "Details";

struct Geo {
    rail: f32,
    tall: f32,
    tight: bool,
}

impl Geo {
    fn new(tight: bool, ui: &Ui) -> Self {
        Self {
            rail: if tight { RAIL_TIGHT } else { RAIL },
            tall: ui.spacing().interact_size.y,
            tight,
        }
    }

    fn gap(&self) -> f32 {
        if self.tight { GAP_TIGHT } else { GAP }
    }
}

pub(in crate::draw) fn list(rows: &[Block], tight: bool, more: Option<&More>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let geo = Geo::new(tight, ui);
    let rail = ui.painter().add(Shape::Noop);
    cx.rail = Some(Rail { tight, dots: vec![] });
    let mut first = true;
    for b in rows {
        if !matches!(b, Block::Row(_)) {
            cx.skip(b);
            continue;
        }
        if !first {
            ui.add_space(geo.gap());
        }
        first = false;
        cx.block(ui, b);
    }
    let dots = cx.rail.take().map(|r| r.dots).unwrap_or_default();
    let tail = more.map(|m| earlier(m, &geo, ui, cx));
    let edge = Stroke::new(1.0, cx.look.edge(ui));
    let mut shapes = vec![];
    if let (Some(a), Some(z)) = (dots.first(), dots.last()) {
        shapes.push(Shape::line_segment([*a, *z], edge));
        if let Some(t) = tail {
            shapes.extend(Shape::dashed_line(&[*z, t], edge, 3.0, 3.0));
        }
    }
    ui.painter().set(rail, Shape::Vec(shapes));
}

pub(super) fn entry(b: &Row, tight: bool, ui: &mut Ui, cx: &mut Cx<'_>) -> Pos2 {
    let geo = Geo::new(tight, ui);
    ui.horizontal_top(|ui| {
        let (slot, _) = ui.allocate_exact_size(vec2(geo.rail, geo.tall), Sense::hover());
        let at = slot.center();
        node(b, &geo, at, ui, cx);
        ui.vertical(|ui| {
            ui.set_width(ui.available_width());
            head(b, &geo, ui, cx);
            lines(b, &geo, ui, cx);
            detail(b, ui, cx);
        });
        at
    })
    .inner
}

fn ink(tone: Option<&Tone>, ui: &Ui, cx: &Cx<'_>) -> Option<Color32> {
    let look = cx.look;
    match tone {
        None | Some(Tone::Mute | Tone::Idle) => None,
        Some(Tone::Working) => Some(look.tone(ui, Some(&Tone::Ok))),
        Some(Tone::Info) => Some(look.link(ui)),
        t => Some(look.tone(ui, t)),
    }
}

fn node(b: &Row, geo: &Geo, at: Pos2, ui: &Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let p = ui.painter();
    let fill = ink(b.tone.as_ref(), ui, cx);
    let glyph = b.icon.as_deref().and_then(act::glyph).filter(|_| !geo.tight);
    if let Some(g) = glyph {
        let ring = fill.unwrap_or_else(|| look.mute(ui));
        p.circle(at, ICON, look.card(ui), Stroke::new(1.5, ring));
        let text = bidi::text(ui, RichText::new(g).small().color(ring));
        let laid = text.into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Small);
        p.galley(at - laid.size() / 2.0, laid, ring);
        return;
    }
    let r = if geo.tight { DOT_TIGHT } else { DOT };
    match fill {
        Some(c) => {
            p.circle(at, r + RING, look.bg(ui), Stroke::NONE);
            p.circle_filled(at, r, c);
            if b.tone == Some(Tone::Working) {
                p.circle_stroke(at, r + RING * 2.0, Stroke::new(RING, c));
            }
        }
        None => {
            p.circle(at, r, look.bg(ui), Stroke::new(RING, look.mute(ui)));
        }
    }
}

fn head(b: &Row, geo: &Geo, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
        ui.set_min_height(geo.tall);
        if let Some(t) = &b.time {
            let when = shown(t, cx.values(), cx.now);
            bidi::label(ui, RichText::new(when).small().color(look.mute(ui)));
        }
        ui.with_layout(Layout::top_down(Align::Min), |ui| {
            ui.set_width(ui.available_width().max(0.0));
            ui.style_mut().interaction.selectable_labels = false;
            title(b, geo, ui, cx);
            if let Some(l) = &b.badge {
                look.badge_pill(ui, &shown(&l.text, cx.values(), cx.now), l.tone.as_ref());
            }
        });
    });
}

fn title(b: &Row, geo: &Geo, ui: &mut Ui, cx: &mut Cx<'_>) {
    let (fg, style) = (cx.look.fg(ui), ui.style().clone());
    let mut job = LayoutJob::default();
    let mut add = |t: RichText| t.append_to(&mut job, &style, FontSelection::Default, Align::Center);
    if let Some(a) = &b.actor {
        if let Some(g) = a.icon.as_deref().and_then(act::glyph).filter(|_| !geo.tight) {
            add(RichText::new(format!("{g} ")).color(cx.look.mute(ui)));
        }
        add(RichText::new(format!("{}  ", a.name)).strong().color(fg));
    }
    let mark = if b.tap.is_some() { " ›" } else { "" };
    add(RichText::new(format!("{}{mark}", b.title)).color(fg));
    job.wrap.max_width = ui.available_width();
    let r = bidi::para(ui, job);
    let Some(t) = &b.tap else { return };
    let action = t.action.as_deref();
    let on = cx.act_on(action);
    let sense = if on { Sense::click() } else { Sense::hover() };
    let r = ui.interact(r.rect, ui.scope_id().with(("feed-title", &b.id)), sense);
    r.widget_info(|| WidgetInfo::labeled(Role::Button, on, &b.title));
    if let Some(a) = action {
        cx.rec.action(a);
        let author = format!("action:{a}");
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    }
    if let Some(id) = b.id.as_deref() {
        cx.rec.tap(id, r.rect, on);
    }
    if on && r.on_hover_cursor(CursorIcon::PointingHand).clicked() {
        act::tap(ui, cx, t);
    }
}

fn meta(b: &Row, cx: &Cx<'_>) -> String {
    let each = b.meta.iter().flatten().map(|m| match m {
        Toned::Text(s) => s.clone(),
        Toned::Label(l) => shown(&l.text, cx.values(), cx.now),
    });
    each.filter(|s| !s.is_empty()).collect::<Vec<_>>().join(" · ")
}

fn lines(b: &Row, geo: &Geo, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let m = meta(b, cx);
    if !m.is_empty() && !geo.tight {
        bidi::para(ui, RichText::new(m).small().color(look.mute(ui)));
    }
    let Some(body) = b.body.as_deref().filter(|s| !s.is_empty()) else {
        return;
    };
    if !geo.tight {
        bidi::para(ui, RichText::new(body).color(look.fg(ui)));
        return;
    }
    let font = TextStyle::Small.resolve(ui.style());
    let mut job = LayoutJob::simple(body.into(), font, look.mute(ui), ui.available_width());
    job.wrap.max_rows = 2;
    bidi::para(ui, job);
}

fn detail(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(d) = b.detail.as_deref().filter(|d| !d.is_empty()) else {
        return;
    };
    let id = Id::unique(("blocks-feed", b.id.as_deref()));
    let planned = b.open == Some(true);
    let open = ui.data_mut(|m| m.get_temp(id)).unwrap_or(planned);
    let label = b.detail_label.as_deref().filter(|s| !s.is_empty()).unwrap_or(DETAILS);
    let ink = cx.look.mute(ui);
    let key = format!("detail:{}", b.id.as_deref().unwrap_or_default());
    let r = ui
        .horizontal(|ui| {
            let (slot, _) = ui.allocate_exact_size(vec2(RAIL_TIGHT, ui.spacing().interact_size.y), Sense::hover());
            super::super::tree::chevron(ui, slot.center(), open, ink);
            let text = bidi::text(ui, RichText::new(label).small().color(ink));
            act::pressed(ui, cx, Some(&key), cx.on, None, Button::new(text).frame(false).truncate())
        })
        .inner;
    r.widget_info(|| WidgetInfo::labeled(Role::Button, cx.on, label));
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_expanded(open));
    if r.clicked() {
        ui.data_mut(|m| m.insert_temp(id, !open));
        ui.ctx().request_repaint();
    }
    match (planned, open) {
        (true, true) => {
            cx.look.surface(ui, None).show(ui, |ui| cx.blocks(ui, d));
        }
        (true, false) => d.iter().for_each(|x| cx.skip(x)),
        (false, true) => {
            cx.look.surface(ui, None).show(ui, |ui| cx.loose(ui, d));
        }
        (false, false) => {}
    }
}

fn earlier(m: &More, geo: &Geo, ui: &mut Ui, cx: &mut Cx<'_>) -> Pos2 {
    ui.add_space(geo.gap());
    ui.horizontal(|ui| {
        let (slot, _) = ui.allocate_exact_size(vec2(geo.rail, geo.tall), Sense::hover());
        let at = slot.center();
        ui.painter().circle_filled(at, RING, cx.look.edge(ui));
        let action = match m {
            More::Page(p) => Some(p.action.as_str()),
            More::Link(_) => None,
        };
        let on = cx.act_on(action);
        let text = bidi::text(ui, RichText::new(EARLIER).color(cx.look.link(ui)));
        let r = act::pressed(ui, cx, Some("more"), on, action, Button::new(text).frame(false).truncate());
        if r.clicked() {
            match m {
                More::Page(p) => act::send(cx, &p.action, Fields::from_iter([("cursor".into(), Value::from(p.cursor.as_str()))])),
                More::Link(u) => ui.ctx().open_url(egui::OpenUrl::new_tab(u)),
            }
        }
        at
    })
    .inner
}
