use blocks_core::{Block, Card};
use egui::{vec2, Button as Press, Id, ScrollArea, Ui};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::look::TAP;

use super::body;

pub(super) fn turned(b: &Card, front: &Block, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = Id::unique(("turn", b.id.as_deref()));
    let back = ui.data(|d| d.get_temp::<bool>(id)).unwrap_or(false);
    let top = ui.cursor().top();
    if back {
        let tall = ui.data(|d| d.get_temp::<f32>(id.with("tall"))).unwrap_or_default();
        let left = (tall - TAP - ui.spacing().item_spacing.y).max(0.0);
        cx.skip(front);
        ScrollArea::vertical().id_salt(id).max_height(left).show(ui, |ui| {
            ui.set_min_height(left);
            cx.unveiled = true;
            body(b, ui, cx);
            cx.unveiled = false;
        });
        turn(ui, cx, id, "turnDone", back);
    } else {
        cx.blocks(ui, std::slice::from_ref(front));
        let back = b.blocks.iter().chain(b.buttons.iter()).flatten();
        back.for_each(|k| cx.skip(k));
        turn(ui, cx, id, "turnEdit", false);
        let tall = ui.cursor().top() - top;
        ui.data_mut(|d| d.insert_temp(id.with("tall"), tall));
    }
}

fn turn(ui: &mut Ui, cx: &mut Cx<'_>, id: Id, word: &str, back: bool) {
    let label = bidi::text(ui, cx.locale().word(word));
    let press = Press::new(label).min_size(vec2(TAP, TAP)).corner_radius(cx.look.control_radius());
    let on = cx.on;
    if act::press_as(ui, cx, None, on, None, press) {
        ui.data_mut(|d| d.insert_temp(id, !back));
    }
}
