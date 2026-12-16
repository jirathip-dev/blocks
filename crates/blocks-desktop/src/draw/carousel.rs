use blocks_core::{Carousel, CarouselIndicator, CarouselWidth};
use egui::accesskit::Role;
use egui::{
    vec2, Align, Button, EventFilter, Frame, Id, Key, Layout, Margin, Rect, RichText, ScrollArea, Sense, Stroke, Ui,
    WidgetInfo,
};

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{S4, TAP};

pub(super) const DRAW: Option<Draw<Carousel>> = Some(draw);

const PREV: &str = "Previous item";
const NEXT: &str = "Next item";
const EMPTY: &str = "No items";
const NARROW: f32 = 600.0;
const GAP: f32 = 12.0;
const DOT: f32 = 3.0;

fn f(n: usize) -> f32 {
    f32::from(u16::try_from(n).unwrap_or(u16::MAX))
}

fn width(b: &Carousel, room: f32, narrow: bool) -> f32 {
    let peek = b.peek == Some(true);
    let w = b.item_width.clone().unwrap_or(CarouselWidth::Medium);
    let wide = match w {
        CarouselWidth::Compact if narrow => room * 0.68,
        CarouselWidth::Wide if narrow => room * 0.88,
        CarouselWidth::Full if narrow && peek => room * 0.92,
        CarouselWidth::Full if peek => room - S4 * 2.0,
        CarouselWidth::Full => room,
        _ if narrow => room * 0.82,
        CarouselWidth::Compact => TAP * 6.0,
        CarouselWidth::Wide => TAP * 12.0,
        _ => TAP * 8.5,
    };
    wide.min(room).max(1.0)
}

fn draw(b: &Carousel, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let n = b.blocks.len();
    if n == 0 {
        return empty(b, ui, cx);
    }
    let key = Id::unique(("blocks-carousel", b.id.as_deref(), b.label.as_deref()));
    let track = key.with("track");
    let last = n - 1;
    let (was, seen): (usize, f32) = ui.data(|d| d.get_temp(key)).unwrap_or_default();
    let mut at = was.min(last);
    let room = ui.available_width();
    let narrow = room.min(ui.ctx().content_rect().width()) < NARROW;
    let step = width(b, room, narrow) + GAP;
    let mut to = head(b, at, last, narrow, ui, cx);
    to = to.or_else(|| keys(ui, track, at, last));
    if let Some(t) = to {
        at = t;
    }
    let mut area = ScrollArea::horizontal().id_salt(key.with("area"));
    if let Some(t) = to {
        area = area.horizontal_scroll_offset(f(t) * step);
    }
    let wide = step - GAP;
    let shown = area.show(ui, |ui| {
        ui.horizontal_top(|ui| {
            ui.spacing_mut().item_spacing.x = GAP;
            for x in &b.blocks {
                ui.allocate_ui_with_layout(vec2(wide, 0.0), Layout::top_down(Align::Min), |ui| {
                    ui.set_width(wide);
                    cx.block(ui, x);
                });
            }
        });
    });
    let view = shown.inner_rect;
    let r = ui.interact(view, track, Sense::focusable_noninteractive());
    r.widget_info(|| WidgetInfo::labeled(Role::ScrollView, cx.on, b.name_text()));
    if r.has_focus() {
        hold(ui, cx, track, view);
    }
    let offset = shown.state.clamped_offset().x;
    let edges = super::fade::FadeEdges::compute(offset, view.width(), shown.content_size.x);
    super::fade::paint_x(ui, view, edges, look.bg(ui));
    let end = (shown.content_size.x - view.width()).max(0.0);
    if to.is_none() && (offset - seen).abs() > 0.5 {
        let near = |i: &usize| (f(*i) * step - offset).abs();
        at = (0..n).min_by(|a, c| near(a).total_cmp(&near(c))).unwrap_or(at);
        if offset >= end - 0.5 {
            at = last;
        }
    }
    ui.data_mut(|d| d.insert_temp(key, (at, offset)));
    indicator(b, at, n, ui, cx);
}

fn empty(b: &Carousel, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    if let Some(l) = b.label.as_deref().filter(|l| !l.trim().is_empty()) {
        bidi::label(ui, RichText::new(l).small().color(look.mute(ui)));
    }
    let said = b.empty.as_deref().filter(|e| !e.trim().is_empty()).unwrap_or(EMPTY);
    super::craft::empty_frame(look, ui).show(ui, |ui| {
        ui.set_width(ui.available_width());
        ui.with_layout(Layout::top_down(Align::Center), |ui| {
            bidi::para(ui, RichText::new(said).color(look.mute(ui)));
        });
    });
}

fn hold(ui: &mut Ui, cx: &Cx<'_>, track: Id, view: Rect) {
    let filter = EventFilter {
        horizontal_arrows: true,
        ..EventFilter::default()
    };
    ui.memory_mut(|m| m.set_focus_lock_filter(track, filter));
    crate::kbd::focus_ring(ui, cx, view, cx.look.control_radius());
}

fn head(b: &Carousel, at: usize, last: usize, narrow: bool, ui: &mut Ui, cx: &mut Cx<'_>) -> Option<usize> {
    let label = b.label.as_deref().filter(|l| !l.trim().is_empty());
    let arrows = last > 0 && !narrow;
    if label.is_none() && !arrows {
        return None;
    }
    let look = cx.look;
    if !arrows {
        if let Some(l) = label {
            bidi::para(ui, RichText::new(l).strong().color(look.fg(ui)));
        }
        return None;
    }
    ui.horizontal(|ui| {
        if let Some(l) = label {
            bidi::label(ui, RichText::new(l).strong().color(look.fg(ui)));
        }
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
            let next = arrow(ui, cx, ("›", NEXT, "next"), b.id.as_deref(), at < last);
            let prev = arrow(ui, cx, ("‹", PREV, "prev"), b.id.as_deref(), at > 0);
            if prev {
                Some(at.saturating_sub(1))
            } else if next {
                Some((at + 1).min(last))
            } else {
                None
            }
        })
        .inner
    })
    .inner
}

fn arrow(ui: &mut Ui, cx: &mut Cx<'_>, (glyph, name, dir): (&str, &str, &str), id: Option<&str>, can: bool) -> bool {
    let look = cx.look;
    let text = bidi::text(ui, RichText::new(glyph).color(look.fg(ui)));
    let button = Button::new(text)
        .min_size(vec2(TAP, TAP))
        .fill(look.card(ui))
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(look.pill_radius());
    let on = cx.on && can;
    let r = ui.add_enabled(on, button);
    r.widget_info(|| WidgetInfo::labeled(Role::Button, on, name));
    if let Some(id) = id {
        cx.rec.tap(&format!("{dir}:{id}"), r.rect, on);
    }
    on && r.clicked()
}

fn keys(ui: &Ui, track: Id, at: usize, last: usize) -> Option<usize> {
    if !ui.memory(|m| m.has_focus(track)) {
        return None;
    }
    let pressed = |k: Key| ui.input(|i| i.key_pressed(k));
    if pressed(Key::ArrowRight) {
        Some((at + 1).min(last))
    } else if pressed(Key::ArrowLeft) {
        Some(at.saturating_sub(1))
    } else if pressed(Key::Home) {
        Some(0)
    } else if pressed(Key::End) {
        Some(last)
    } else {
        None
    }
}

fn indicator(b: &Carousel, at: usize, n: usize, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    match b.indicator() {
        CarouselIndicator::Counter => {
            ui.vertical_centered(|ui| {
                Frame::new()
                    .fill(look.card(ui))
                    .stroke(Stroke::new(1.0, look.edge(ui)))
                    .corner_radius(look.pill_radius())
                    .inner_margin(Margin::symmetric(8, 2))
                    .show(ui, |ui| {
                        bidi::label(ui, RichText::new(format!("{} / {n}", at + 1)).small().color(look.mute(ui)));
                    });
            });
        }
        CarouselIndicator::Dots => {
            let size = vec2(f(n) * DOT * 4.0, DOT * 4.0);
            let room = vec2(ui.available_width(), size.y);
            let (slot, r) = ui.allocate_exact_size(room, Sense::hover());
            let left = slot.center().x - size.x / 2.0 + DOT * 2.0;
            for i in 0..n {
                let ink = if i == at { look.link(ui) } else { look.edge(ui) };
                let c = egui::pos2(left + f(i) * DOT * 4.0, slot.center().y);
                ui.painter().circle_filled(c, DOT, ink);
            }
            let said = format!("Item {} of {n}", at + 1);
            r.widget_info(|| WidgetInfo::labeled(Role::Status, true, &said));
            ui.ctx().accesskit_node_builder(r.id, |a| a.set_live(egui::accesskit::Live::Polite));
        }
        _ => {}
    }
}
