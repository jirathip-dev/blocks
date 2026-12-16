use blocks_core::{Steps, StepsTick, Tone};
use egui::accesskit::{AriaCurrent, Role};
use egui::{pos2, vec2, Align, Color32, CursorIcon, EventFilter, Key, Layout, Modifiers, Rect, RichText, Sense, Stroke, StrokeKind, Ui};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::look::RING;

const BAR: f32 = 24.0;
const SLIM: f32 = 16.0;
const THIN: f32 = 4.0;
const HIT: f32 = 30.0;

pub(in crate::draw) fn draw(b: &Steps, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.compact == Some(true) {
        if b.tick_items().is_empty() {
            ui.allocate_space(vec2(ui.available_width(), SLIM));
        } else {
            strip(b, SLIM, ui, cx);
        }
        return;
    }
    let look = cx.look;
    look.surface(ui, None).show(ui, |ui| {
        ui.set_width(ui.available_width());
        head(ui, cx, b.title.as_deref(), b.summary.as_deref(), b.tone.as_ref());
        if b.tick_items().is_empty() {
            bidi::label(ui, RichText::new(b.empty_text()).color(look.mute(ui)));
        } else {
            strip(b, BAR, ui, cx);
        }
        foot(ui, cx, b.from.as_deref(), b.to.as_deref());
    });
}

fn ends(ui: &mut Ui, left: Option<RichText>, right: Option<RichText>) {
    if left.is_none() && right.is_none() {
        return;
    }
    ui.horizontal_wrapped(|ui| {
        if let Some(l) = left {
            bidi::label(ui, l);
        }
        if let Some(r) = right {
            let end = Layout::right_to_left(Align::Center).with_main_wrap(true);
            ui.with_layout(end, |ui| bidi::label(ui, r));
        }
    });
}

fn head(ui: &mut Ui, cx: &Cx<'_>, title: Option<&str>, summary: Option<&str>, tone: Option<&Tone>) {
    let look = cx.look;
    let summary_ink = tone.map_or_else(|| look.mute(ui), |t| look.tone(ui, Some(t)));
    let title = title.map(|t| RichText::new(t).color(look.fg(ui)));
    let summary = summary.map(|s| RichText::new(s).small().color(summary_ink));
    ends(ui, title, summary);
}

fn foot(ui: &mut Ui, cx: &Cx<'_>, from: Option<&str>, to: Option<&str>) {
    let ink = cx.look.mute(ui);
    let side = |s: &str| RichText::new(s).small().color(ink);
    ends(ui, from.map(side), to.map(side));
}

fn fill(ui: &Ui, cx: &Cx<'_>, tone: Option<&Tone>) -> Option<Color32> {
    let look = cx.look;
    match tone {
        None | Some(Tone::Mute | Tone::Idle) => None,
        Some(Tone::Ok | Tone::Working) => Some(look.tone(ui, Some(&Tone::Ok))),
        Some(Tone::Done) => Some(look.lead(ui)),
        Some(t) => Some(look.tone(ui, Some(t))),
    }
}

fn paint(ui: &Ui, cx: &Cx<'_>, item: &StepsTick, at: Rect) {
    let look = cx.look;
    let r = (look.control_radius().nw / 2).max(2);
    let p = ui.painter();
    if let Some(ink) = fill(ui, cx, item.tone.as_ref()) {
        p.rect_filled(at, r, ink);
    } else {
        p.rect_stroke(at, r, Stroke::new(1.0, look.edge(ui)), StrokeKind::Inside);
    }
    if item.current == Some(true) {
        p.rect_stroke(at.expand(1.0), r, Stroke::new(RING, look.fg(ui)), StrokeKind::Outside);
    }
}

fn strip(b: &Steps, tall: f32, ui: &mut Ui, cx: &mut Cx<'_>) {
    let n = b.tick_items().len();
    let k = f32::from(u16::try_from(n).unwrap_or(u16::MAX));
    let mut gap = if n > 12 { 2.0 } else { 4.0 };
    let tap = b.tappable();
    let pitch = (ui.available_width() + gap) / k;
    if !tap && pitch < THIN + gap {
        gap = pitch / 3.0;
    }
    let wide = if tap { (pitch - gap).max(HIT) } else { pitch - gap };
    let high = if tap { tall.max(HIT) } else { tall };
    let size = vec2(wide * k + gap * (k - 1.0), high);
    let fits = size.x <= ui.available_width() + 0.5;
    if tap && !fits {
        egui::ScrollArea::horizontal()
            .show(ui, |ui| buttons(b, (size, wide, gap, tall), ui, cx));
    } else if tap {
        buttons(b, (size, wide, gap, tall), ui, cx);
    } else {
        group(b, (size, wide, gap), ui, cx);
    }
}

fn spots(left: f32, top: f32, n: usize, (wide, gap, tall): (f32, f32, f32)) -> Vec<Rect> {
    (0u16..)
        .take(n)
        .map(|i| Rect::from_min_size(pos2(left + f32::from(i) * (wide + gap), top), vec2(wide, tall)))
        .collect()
}

fn group(b: &Steps, (size, wide, gap): (egui::Vec2, f32, f32), ui: &mut Ui, cx: &mut Cx<'_>) {
    let (rect, r) = ui.allocate_exact_size(size, Sense::hover() | Sense::FOCUSABLE);
    let at = spots(rect.left(), rect.top(), b.tick_items().len(), (wide, gap, size.y));
    let id = r.id.with("active");
    let last = b.tick_items().len().saturating_sub(1);
    let start = b.tick_items().iter().position(|i| i.current == Some(true)).unwrap_or(last);
    let mut active: Option<usize> = ui.data(|d| d.get_temp(id));
    if r.has_focus() {
        let keep = EventFilter {
            horizontal_arrows: true,
            ..EventFilter::default()
        };
        ui.memory_mut(|m| m.set_focus_lock_filter(r.id, keep));
        ui.input_mut(|i| {
            let now = active.unwrap_or(start);
            if i.consume_key(Modifiers::NONE, Key::ArrowLeft) {
                active = Some(now.saturating_sub(1));
            }
            if i.consume_key(Modifiers::NONE, Key::ArrowRight) {
                active = Some((now + 1).min(last));
            }
            if i.consume_key(Modifiers::NONE, Key::Home) {
                active = Some(0);
            }
            if i.consume_key(Modifiers::NONE, Key::End) {
                active = Some(last);
            }
        });
        if let Some(a) = active {
            ui.data_mut(|d| d.insert_temp(id, a));
        }
    }
    for (item, spot) in b.tick_items().iter().zip(&at) {
        paint(ui, cx, item, *spot);
    }
    let hovered = r
        .hover_pos()
        .and_then(|p| at.iter().position(|s| s.expand2(vec2(gap / 2.0, 0.0)).contains(p)));
    let shown = hovered.or_else(|| r.has_focus().then(|| active.unwrap_or(start)));
    let reading = shown.and_then(|i| b.tick_items().get(i)).map(StepsTick::reading);
    let said = reading.as_ref().map_or_else(|| b.name().to_owned(), |t| format!("{}: {t}", b.name()));
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_role(Role::Group);
        n.set_label(said);
    });
    if let Some(t) = reading {
        r.show_tooltip_text(bidi::text(ui, t));
    }
}

fn buttons(b: &Steps, (size, wide, gap, tall): (egui::Vec2, f32, f32, f32), ui: &mut Ui, cx: &mut Cx<'_>) {
    let (rect, _) = ui.allocate_exact_size(size, Sense::hover());
    let at = spots(rect.left(), rect.top(), b.tick_items().len(), (wide, gap, size.y));
    let on = cx.on;
    for (n, (item, hit)) in b.tick_items().iter().zip(&at).enumerate() {
        let bar = Rect::from_center_size(hit.center(), vec2(hit.width(), tall));
        paint(ui, cx, item, bar);
        let Some(t) = &item.tap else { continue };
        let sense = if on { Sense::click() } else { Sense::hover() };
        let r = ui.interact(*hit, ui.scope_id().with(("segment", n)), sense);
        let reading = item.reading();
        r.widget_info(|| egui::WidgetInfo::labeled(egui::Role::Button, on, &reading));
        let current = item.current == Some(true);
        ui.ctx().accesskit_node_builder(r.id, |node| {
            if current {
                node.set_aria_current(AriaCurrent::Step);
            }
            if let Some(a) = &t.action {
                node.set_author_id(format!("action:{a}"));
            }
        });
        if on && r.hovered() {
            ui.painter()
                .rect_stroke(bar, 2, Stroke::new(1.0, cx.look.fg(ui)), StrokeKind::Outside);
        }
        let r = act::hinted(ui, r, Some(&reading));
        act::tapped(ui, cx, t, &r.on_hover_cursor(CursorIcon::PointingHand));
    }
}
