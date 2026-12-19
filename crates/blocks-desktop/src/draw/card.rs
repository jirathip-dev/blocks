mod parts;
mod turn;

pub(super) use parts::{chips, pill};

use blocks_core::{ButtonsAt, Card};
use egui::Ui;

use crate::act;
use crate::cx::{Cx, Draw};
use crate::menu;

pub(super) const DRAW: Option<Draw<Card>> = Some(draw);

fn draw(b: &Card, ui: &mut Ui, cx: &mut Cx<'_>) {
    if cx.prose != blocks_core::theme::ProseRole::Compact {
        cx.prose = blocks_core::theme::ProseRole::Body;
    }
    cx.look.surface(ui, b.tone.as_ref()).show(ui, |ui| {
        ui.set_width(ui.available_width());
        if let Some(front) = b.front.as_deref() {
            return turn::turned(b, front, ui, cx);
        }
        let title = b.title.as_deref().unwrap_or_default();
        menu::beside(ui, cx, title, b.menu.as_deref().unwrap_or_default(), true, |ui, cx| {
            act::whole(ui, cx, b.tap.as_ref(), title, |ui, cx| body(b, ui, cx));
        });
    });
}

fn body(b: &Card, ui: &mut Ui, cx: &mut Cx<'_>) {
    let headed = parts::header(b, ui, cx);
    let blocks = b.blocks.as_deref().unwrap_or_default();
    if headed && !blocks.is_empty() {
        ui.add_space(4.0);
        if b.divider == Some(true) {
            ui.separator();
        }
    }
    cx.blocks(ui, blocks);
    let buttons = b.buttons.as_deref().unwrap_or_default();
    if b.buttons_at != Some(ButtonsAt::Header) && !buttons.is_empty() {
        ui.add_space(6.0);
        if b.buttons_joined == Some(true) && buttons.len() >= 2 {
            cx.blocks_joined(ui, buttons);
        } else {
            ui.horizontal_wrapped(|ui| cx.blocks(ui, buttons));
        }
    }
}
