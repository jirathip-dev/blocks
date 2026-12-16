use blocks_core::{Activity, Message, MessageLook};
use egui::emath::Numeric;
use egui::{pos2, vec2, Button, Label, Rect, RichText, Sense, Stroke, TextStyle, TextWrapMode, Ui, WidgetText};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::look::TAP;
use crate::menu;

pub(super) const SMALL_FACE: f32 = 22.0;
pub(super) const LEAD: f32 = SMALL_FACE + 8.0;
pub(super) const PAD: f32 = 14.0;
const SWEEP: f32 = 1.6;
const SHEEN: f32 = 0.3;

pub(super) fn divider(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    let list = b.menu.as_deref().unwrap_or_default();
    menu::beside(ui, cx, &b.name, list, true, |ui, cx| {
        rule(b, ui, cx);
        let quiet = b.blocks.as_deref().unwrap_or_default();
        if !quiet.is_empty() {
            ui.scope(|ui| {
                ui.visuals_mut().override_text_color = Some(cx.look.mute(ui));
                cx.blocks(ui, quiet);
            });
        }
    });
}

fn rule(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    let (ink, line) = (cx.look.mute(ui), cx.look.line(ui));
    let said = match &b.tap {
        Some(_) => format!("{} ›", b.name),
        None => b.name.clone(),
    };
    let gap = ui.spacing().item_spacing.x;
    let pad = if b.tap.is_some() { 2.0 * ui.spacing().button_padding.x } else { 0.0 };
    let room = (ui.available_width() - pad - 2.0 * gap - 2.0 * TAP).max(0.0);
    let text = bidi::text(ui, RichText::new(said).small().color(ink));
    let g = text.into_galley(ui, Some(TextWrapMode::Truncate), room, TextStyle::Small);
    let wide = if b.name.is_empty() { 0.0 } else { g.size().x + pad + 2.0 * gap };
    let side = ((ui.available_width() - wide) / 2.0).max(0.0);
    let tall = if b.tap.is_some() { TAP } else { g.size().y + 8.0 };
    ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = gap;
        hair(ui, side, tall, line);
        if b.name.is_empty() {
            return;
        }
        match &b.tap {
            Some(t) => {
                let action = t.action.as_deref();
                let on = cx.act_on(action);
                let button = Button::new(WidgetText::from(g)).frame(false).min_size(vec2(0.0, TAP));
                let r = act::pressed(ui, cx, cx.me, on, action, button);
                let name = b.name.clone();
                ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
                if r.clicked() {
                    act::tap(ui, cx, t);
                }
            }
            None => {
                ui.add(Label::new(WidgetText::from(g)).selectable(false));
            }
        }
        hair(ui, ui.available_width(), tall, line);
    });
}

fn hair(ui: &mut Ui, wide: f32, tall: f32, ink: egui::Color32) {
    let (r, _) = ui.allocate_exact_size(vec2(wide.max(0.0), tall), Sense::hover());
    ui.painter().hline(r.x_range(), r.center().y, Stroke::new(1.0, ink));
}

pub(super) fn shimmer(b: &Message, a: &Activity, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let indent = if b.look == Some(MessageLook::Group) { LEAD + PAD } else { 0.0 };
    ui.horizontal(|ui| {
        ui.add_space(indent);
        let text = bidi::text(ui, RichText::new(&a.phrase).small());
        let g = text.into_galley(ui, Some(TextWrapMode::Truncate), ui.available_width(), TextStyle::Small);
        let (rect, r) = ui.allocate_exact_size(g.size(), Sense::hover());
        let (mute, fg) = (look.mute(ui), look.fg(ui));
        ui.painter().galley_with_override_text_color(rect.min, g.clone(), mute);
        let motion = look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
        if !look.still && motion > 0.0 {
            sheen(ui, r.id, rect, rect.min, g, motion, fg);
        }
        super::announce(ui, r.id, format!("{}: {}", b.name, a.phrase));
        r.on_hover_text(bidi::text(ui, &a.phrase));
    });
}

pub(super) fn sheen(
    ui: &Ui,
    id: egui::Id,
    rect: Rect,
    at: egui::Pos2,
    g: std::sync::Arc<egui::Galley>,
    motion: f64,
    fg: egui::Color32,
) {
    let k = sweep(ui, id, SWEEP * f32::from_f64(motion));
    let wide = rect.width() * SHEEN;
    let x = rect.left() - wide + (rect.width() + wide) * k;
    let window = Rect::from_min_size(pos2(x, rect.top()), vec2(wide, rect.height())).intersect(rect);
    ui.painter_at(window).galley_with_override_text_color(at, g, fg);
    ui.ctx().request_repaint();
}

fn sweep(ui: &Ui, id: egui::Id, took: f32) -> f32 {
    let on = id.with("sheen-on");
    let forth: bool = ui.data(|d| d.get_temp(on)).unwrap_or(true);
    let to = if forth { 1.0 } else { 0.0 };
    let k = ui.ctx().animate_value_with_time(id.with("sheen"), to, took);
    if (k - to).abs() < 1e-3 {
        ui.data_mut(|d| d.insert_temp(on, !forth));
    }
    k
}
