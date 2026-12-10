mod parts;

use blocks::Card;
use egui::Ui;

use crate::act;
use crate::cx::{Cx, Draw};
use crate::menu;

pub(super) const DRAW: Option<Draw<Card>> = Some(draw);

fn draw(b: &Card, ui: &mut Ui, cx: &mut Cx<'_>) {
    cx.look.surface(ui, b.tone.as_ref()).show(ui, |ui| {
        ui.set_width(ui.available_width());
        let title = b.title.as_deref().unwrap_or_default();
        menu::beside(ui, cx, title, b.menu.as_deref().unwrap_or_default(), |ui, cx| {
            act::whole(ui, cx, b.tap.as_ref(), title, |ui, cx| body(b, ui, cx));
        });
    });
}

fn body(b: &Card, ui: &mut Ui, cx: &mut Cx<'_>) {
    let avatars: Vec<&str> = b
        .avatars
        .iter()
        .flatten()
        .map(String::as_str)
        .filter(|s| !s.is_empty())
        .collect();
    parts::heading(b, &avatars, ui, cx);
    let badges = b.badges.as_deref().unwrap_or_default();
    parts::badges(badges, ui, cx);
    if let Some(s) = &b.subtitle {
        super::row::toned(ui, cx, s);
    }
    let blocks = b.blocks.as_deref().unwrap_or_default();
    let headed = b.title.is_some()
        || b.badge.is_some()
        || b.dot.is_some()
        || !avatars.is_empty()
        || !badges.is_empty()
        || b.subtitle.is_some();
    if b.divider == Some(true) && headed && !blocks.is_empty() {
        ui.separator();
    }
    cx.blocks(ui, blocks);
    ui.horizontal_wrapped(|ui| cx.blocks(ui, b.buttons.as_deref().unwrap_or_default()));
}
