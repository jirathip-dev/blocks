use blocks_core::theme::LabelRole;
use blocks_core::{Act, Alert, AlertDismiss, AlertTone, Text, Tone};
use egui::accesskit::Live;
use egui::{vec2, Align, Button as Press, Color32, CornerRadius, Frame, Layout, Margin, RichText, Stroke, Ui};
use serde_json::Value;

use super::prose;
use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{FACE, TAP};

pub(super) const DRAW: Option<Draw<Alert>> = Some(draw);

fn ink(b: &Alert, ui: &Ui, cx: &Cx<'_>) -> Color32 {
    let look = cx.look;
    match b.tone {
        Some(AlertTone::Ok) => look.tone(ui, Some(&Tone::Ok)),
        Some(AlertTone::Warn) => look.tone(ui, Some(&Tone::Warn)),
        Some(AlertTone::Bad) => look.tone(ui, Some(&Tone::Bad)),
        _ => look.lead(ui),
    }
}

fn draw(b: &Alert, ui: &mut Ui, cx: &mut Cx<'_>) {
    let gone = ui.scope_id().with("alert-gone");
    if ui.data(|d| d.get_temp::<bool>(gone)).unwrap_or(false) {
        return;
    }
    let live = if b.tone == Some(AlertTone::Bad) { Live::Assertive } else { Live::Polite };
    ui.ctx().accesskit_node_builder(ui.unique_id(), |n| n.set_live(live));
    let look = cx.look;
    let ink = ink(b, ui, cx);
    let frame = Frame::new()
        .fill(look.tint(ui, ink, 0.08))
        .stroke(Stroke::new(1.0, look.tint(ui, ink, 0.28)))
        .corner_radius(look.radius())
        .inner_margin(Margin::symmetric(16, 12));
    frame.show(ui, |ui| {
        ui.set_width(ui.available_width());
        ui.horizontal_top(|ui| {
            badge(b, ink, ui, cx);
            let shown = b.dismiss.as_ref().is_some_and(AlertDismiss::shown);
            let close = if shown { TAP + ui.spacing().item_spacing.x } else { 0.0 };
            let wide = (ui.available_width() - close).max(0.0);
            ui.allocate_ui_with_layout(vec2(wide, 0.0), Layout::top_down(Align::Min), |ui| {
                ui.set_width(wide);
                body(b, ui, cx);
            });
            if shown && dismiss(b, ui, cx) {
                if let Some(a) = b.dismiss.as_ref().and_then(AlertDismiss::action) {
                    let id = b.id.clone().map_or(Value::Null, Value::String);
                    act::send(cx, a, [("id".to_owned(), id)].into_iter().collect());
                }
                ui.data_mut(|d| d.insert_temp(gone, true));
            }
        });
    });
}

fn badge(b: &Alert, ink: Color32, ui: &mut Ui, cx: &Cx<'_>) {
    let fill = cx.look.tint(ui, ink, 0.14);
    Frame::new()
        .fill(fill)
        .corner_radius(CornerRadius::same(255))
        .show(ui, |ui| {
            ui.set_min_size(vec2(FACE, FACE));
            ui.set_max_size(vec2(FACE, FACE));
            ui.centered_and_justified(|ui| {
                let icon = b.icon.as_deref().filter(|i| !i.trim().is_empty());
                let mark = icon.unwrap_or_else(|| b.tone.clone().unwrap_or_default().mark());
                bidi::label(ui, RichText::new(mark).strong().color(ink));
            });
        });
}

fn body(b: &Alert, ui: &mut Ui, cx: &mut Cx<'_>) {
    let fg = cx.look.fg(ui);
    bidi::label(ui, RichText::new(&b.title).strong().color(fg));
    if let Some(md) = b.body.as_deref().filter(|s| !s.is_empty()) {
        ui.scope(|ui| {
            ui.visuals_mut().override_text_color = Some(fg);
            let metrics = cx.look.prose_metrics(cx.prose, None);
            prose::parts(&Text::read(md), b.id.as_deref(), &metrics, false, false, ui, cx);
        });
    }
    let acts = b.actions.as_deref().unwrap_or_default();
    if acts.is_empty() {
        return;
    }
    ui.horizontal_wrapped(|ui| {
        for (i, a) in acts.iter().enumerate() {
            button(a, i == 0, ui, cx);
        }
    });
}

fn button(a: &Act, primary: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let action = act::sends(a);
    let key = action.unwrap_or(&a.label);
    let on = cx.act_on(action);
    let label = look.label(LabelRole::Button, &a.label);
    let press = if primary {
        Press::new(bidi::text(ui, RichText::new(label).color(look.bg(ui)).strong())).fill(look.lead(ui))
    } else {
        Press::new(bidi::text(ui, label))
    };
    let press = press.min_size(vec2(TAP, TAP)).corner_radius(look.control_radius());
    if act::press_as(ui, cx, Some(key), on, action, press) {
        act::run(ui, cx, a);
    }
}

fn dismiss(b: &Alert, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let mute = cx.look.mute(ui);
    let press = Press::new(bidi::text(ui, RichText::new("×").size(18.0).color(mute)))
        .fill(Color32::TRANSPARENT)
        .stroke(Stroke::NONE)
        .min_size(vec2(TAP, TAP));
    let on = cx.on;
    let send = b.dismiss.as_ref().and_then(AlertDismiss::action);
    let r = act::pressed(ui, cx, send, on, send, press);
    let name = cx.locale().word("dismissNamed").replace("{title}", &b.title);
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
    r.clicked()
}
