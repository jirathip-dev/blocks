use blocks::{Confirm, Fields, Modal};
use egui::accesskit::Role;
use egui::{Area, Button, Frame, Id, Order, RichText, Sense, Ui, UiBuilder};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Modal>> = Some(draw);

fn draw(b: &Modal, ui: &mut Ui, cx: &mut Cx<'_>) {
    if cx.prose != blocks::theme::ProseRole::Compact {
        cx.prose = blocks::theme::ProseRole::Body;
    }
    match cx.look.floating(ui) {
        Some(frame) => {
            frame.show(ui, |ui| inner(b, ui, cx));
        }
        None => inner(b, ui, cx),
    }
}

fn inner(b: &Modal, ui: &mut Ui, cx: &mut Cx<'_>) {
    if !b.title.trim().is_empty() {
        bidi::label(ui, RichText::new(&b.title).heading().color(cx.look.fg(ui)));
    }
    let (was, asking) = (ui.scope_id().with("was"), ui.scope_id().with("asking"));
    let start = ui.data_mut(|d| d.get_temp_mut_or_insert_with(was, || cx.values().clone()).clone());
    cx.blocks(ui, &b.blocks);
    let Some(close) = b.close.as_deref() else { return };
    let on = cx.on && b.busy != Some(true);
    let label = b.cancel.as_deref().unwrap_or("close");
    if act::press_as(ui, cx, Some(close), on, Some(close), Button::new(bidi::text(ui, label))) {
        if b.unsaved.is_some() && start != *cx.values() {
            ui.data_mut(|d| d.insert_temp(asking, true));
        } else {
            dismiss(ui, cx, close, was);
        }
    }
    let Some(c) = b.unsaved.as_ref().filter(|_| ui.data(|d| d.get_temp(asking)).unwrap_or(false)) else { return };
    let Some(yes) = ask(ui, cx, c, asking) else { return };
    ui.data_mut(|d| d.remove::<bool>(asking));
    if yes && on {
        dismiss(ui, cx, close, was);
    }
}

fn dismiss(ui: &Ui, cx: &mut Cx<'_>, close: &str, was: Id) {
    ui.data_mut(|d| d.remove::<std::collections::BTreeMap<String, String>>(was));
    act::send(cx, close, Fields::default());
}

fn ask(ui: &Ui, cx: &mut Cx<'_>, c: &Confirm, key: Id) -> Option<bool> {
    let screen = ui.ctx().content_rect();
    let look = cx.look;
    Area::new(key.with("area"))
        .order(Order::Foreground)
        .fixed_pos(screen.min)
        .show(ui.ctx(), |ui| {
            ui.set_min_size(screen.size());
            ui.painter().rect_filled(screen, 0.0, look.bg(ui).gamma_multiply(0.6));
            ui.interact(screen, key.with("backdrop"), Sense::click());
            let dialog = UiBuilder::new()
                .accessibility_role(Role::AlertDialog)
                .accessibility_label(c.title.clone())
                .max_rect(screen.shrink2(egui::vec2(screen.width() / 4.0, screen.height() / 3.0)));
            ui.scope_builder(dialog, |ui| {
                Frame::popup(ui.style())
                    .show(ui, |ui| {
                        bidi::label(ui, RichText::new(&c.title).strong().color(look.fg(ui)));
                        if let Some(m) = &c.message {
                            bidi::para(ui, RichText::new(m).color(look.mute(ui)));
                        }
                        ui.horizontal(|ui| {
                            let no = act::press_as(ui, cx, Some("unsaved:cancel"), true, None, Button::new(bidi::text(ui, "cancel")));
                            let ok = c.ok.as_deref().unwrap_or("ok");
                            let yes = act::press_as(ui, cx, Some("unsaved:ok"), true, None, Button::new(bidi::text(ui, ok)));
                            (no || yes).then_some(yes)
                        })
                        .inner
                    })
                    .inner
            })
            .inner
        })
        .inner
}
