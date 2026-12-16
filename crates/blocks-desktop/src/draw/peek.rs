use blocks_core::Row;
use egui::accesskit::Role;
use egui::emath::{Numeric, TSTransform};
use egui::{
    pos2, vec2, Align, Area, Frame, Id, Key, Layout, Order, Rect, RichText, ScrollArea, Sense, Stroke, TextWrapMode,
    Ui, UiBuilder, WidgetInfo,
};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::drawn::menu_key;
use crate::look::{FACE, S4};
use crate::menu;
use crate::text::shown;

const HOLD: f64 = 0.4;
const SPRING: f64 = 0.24;
const WIDE: f32 = 380.0;
const MENU_WIDE: f32 = 260.0;
const TALL: f32 = 320.0;
const FROM: f32 = 0.86;
const GAP: f32 = 8.0;

fn key(b: &Row) -> Id {
    Id::unique(("peek", b.id.as_deref().unwrap_or(&b.title)))
}

fn lifts(b: &Row, tile: bool) -> bool {
    b.peek.is_some() || (tile && b.menu.as_ref().is_some_and(|m| !m.is_empty()))
}

pub(super) fn open(b: &Row, tile: bool, ui: &Ui) -> bool {
    lifts(b, tile) && ui.data(|d| d.get_temp::<f64>(key(b))).is_some()
}

pub(super) fn watch(b: &Row, tile: bool, rect: Rect, ui: &Ui, cx: &mut Cx<'_>) {
    if !lifts(b, tile) || !cx.on {
        return;
    }
    let (right, at, down, from, start, drag, keyed, t) = ui.input(|i| {
        let p = &i.pointer;
        (
            p.secondary_clicked(),
            p.interact_pos(),
            p.primary_down(),
            p.press_origin(),
            p.press_start_time(),
            p.is_decidedly_dragging(),
            i.key_pressed(Key::F10) && i.modifiers.shift,
            i.time,
        )
    });
    let top = |p: egui::Pos2| rect.contains(p) && ui.ctx().layer_id_at(p) == Some(ui.layer_id());
    let pressed = down && !drag && from.is_some_and(top);
    let held = pressed && start.is_some_and(|s| t - s >= HOLD);
    if pressed && !held {
        ui.ctx().request_repaint_after(std::time::Duration::from_millis(100));
    }
    let focused = ui
        .ctx()
        .memory(egui::Memory::focused)
        .and_then(|f| ui.ctx().read_response(f))
        .is_some_and(|r| rect.contains(r.rect.center()));
    if (right && at.is_some_and(top)) || held || (keyed && focused) {
        ui.data_mut(|d| {
            d.get_temp_mut_or(key(b), t);
        });
    }
}

fn shut(b: &Row, ui: &Ui) {
    ui.data_mut(|d| d.remove::<f64>(key(b)));
}

pub(super) fn draw(b: &Row, tile: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(at) = ui.data(|d| d.get_temp::<f64>(key(b))).filter(|_| lifts(b, tile)) else {
        return;
    };
    let look = cx.look;
    let screen = ui.ctx().content_rect();
    let took = SPRING * look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
    let t = ui.input(|i| i.time);
    let k: f32 = if took <= 0.0 {
        1.0
    } else {
        Numeric::from_f64(((t - at) / took).clamp(0.0, 1.0))
    };
    if k < 1.0 {
        ui.ctx().request_repaint();
    }
    let wide = (screen.width() - 2.0 * S4).clamp(0.0, WIDE);
    let left = screen.center().x - wide / 2.0;
    let area = key(b).with("area");
    let mut close = Area::new(area.with("scrim"))
        .order(Order::Middle)
        .fixed_pos(screen.min)
        .show(ui.ctx(), |ui| {
            ui.painter().rect_filled(screen, 0.0, look.bg(ui).gamma_multiply(0.6));
            ui.interact(screen, area.with("backdrop"), Sense::click()).clicked()
        })
        .inner;
    let shown = Area::new(area)
        .order(Order::Foreground)
        .fixed_pos(pos2(left, screen.min.y + S4 * 2.0))
        .show(ui.ctx(), |ui| {
            let dialog = UiBuilder::new()
                .accessibility_role(Role::Dialog)
                .accessibility_label(b.title.clone())
                .layout(Layout::top_down(Align::Min));
            ui.scope_builder(dialog, |ui| {
                ui.set_width(wide);
                let mut close = b.peek.is_some() && preview(b, ui, cx);
                if b.peek.is_some() {
                    ui.add_space(GAP);
                }
                close |= actions(b, ui, cx);
                close
            })
            .inner
        });
    close |= shown.inner;
    if !look.still {
        let mid = shown.response.rect.center().to_vec2();
        let grow = TSTransform::from_translation(mid)
            * TSTransform::from_translation(vec2(0.0, GAP * (1.0 - k)))
            * TSTransform::from_scaling(FROM + (1.0 - FROM) * k)
            * TSTransform::from_translation(-mid);
        ui.ctx().set_transform_layer(shown.response.layer_id, grow);
    }
    if close || ui.input(|i| i.key_pressed(Key::Escape)) {
        shut(b, ui);
        ui.ctx().request_repaint();
    }
}

fn preview(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let look = cx.look;
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let r = ui
        .scope_builder(UiBuilder::new().sense(sense), |ui| {
            Frame::new()
                .fill(look.card(ui))
                .stroke(Stroke::new(1.0, look.line(ui)))
                .corner_radius(look.radius())
                .inner_margin(look.space())
                .show(ui, |ui| {
                    ui.set_width(ui.available_width());
                    ui.style_mut().interaction.selectable_labels = false;
                    ui.horizontal(|ui| {
                        if let Some(f) = b.figure.as_ref().filter(|f| super::stack::has(f)) {
                            super::stack::draw(f, FACE, look.card(ui), ui, cx, b.id.as_deref().unwrap_or_default());
                        }
                        ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
                        bidi::label(ui, RichText::new(&b.title).strong().color(look.fg(ui)));
                        if let Some(v) = &b.value {
                            bidi::label(
                                ui,
                                RichText::new(shown(v, cx.values(), cx.now))
                                    .small()
                                    .color(look.mute(ui)),
                            );
                        }
                    });
                    ui.separator();
                    ScrollArea::vertical().max_height(TALL).show(ui, |ui| {
                        cx.loose(ui, b.peek.as_deref().unwrap_or_default());
                    });
                });
        })
        .response;
    r.widget_info(|| WidgetInfo::labeled(egui::Role::Button, cx.on, &b.title));
    if let Some(me) = cx.me {
        cx.rec.tap(&menu_key(me, "peek", None), r.rect, cx.on);
    }
    let hit = cx.on && r.clicked();
    if let Some(t) = b.tap.as_ref().filter(|_| hit) {
        act::tap(ui, cx, t);
    }
    hit
}

fn actions(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let list = b.menu.as_deref().unwrap_or_default();
    if list.is_empty() {
        return false;
    }
    let wide = ui.available_width().min(MENU_WIDE);
    let picked = Frame::popup(ui.style())
        .show(ui, |ui| {
            ui.set_width(wide);
            ui.with_layout(Layout::top_down_justified(Align::Min), |ui| {
                menu::list_entries(ui, cx, "peek", list)
            })
            .inner
        })
        .inner;
    if let Some(a) = picked {
        act::run(ui, cx, a);
        return true;
    }
    false
}
