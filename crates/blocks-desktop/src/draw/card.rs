use blocks::Card;
use egui::{RichText, Ui};

use crate::bidi;
use crate::act;
use crate::cx::{Cx, Draw};
use crate::menu;
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Card>> = Some(draw);

fn draw(b: &Card, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    look.surface(ui, b.tone.as_ref()).show(ui, |ui| {
        ui.set_width(ui.available_width());
        let title = b.title.as_deref().unwrap_or_default();
        menu::beside(ui, cx, title, b.menu.as_deref().unwrap_or_default(), |ui, cx| {
            act::whole(ui, cx, b.tap.as_ref(), title, |ui, cx| body(b, ui, cx));
        });
    });
}

fn body(b: &Card, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        let title = RichText::new(b.title.as_deref().unwrap_or_default()).strong().color(look.fg(ui));
        bidi::label(ui, title);
        if let Some(l) = &b.badge {
            let text = shown(&l.text, cx.values(), cx.now);
            bidi::label(ui, RichText::new(text).color(look.tone(ui, l.tone.as_ref())));
        }
        if let Some(m) = &b.meta {
            bidi::label(ui, RichText::new(shown(m, cx.values(), cx.now)).color(look.mute(ui)));
        }
    });
    if let Some(s) = &b.subtitle {
        super::row::toned(ui, cx, s);
    }
    let blocks = b.blocks.as_deref().unwrap_or_default();
    let headed = b.title.is_some() || b.badge.is_some() || b.subtitle.is_some();
    if b.divider == Some(true) && headed && !blocks.is_empty() {
        ui.separator();
    }
    cx.blocks(ui, blocks);
    ui.horizontal_wrapped(|ui| cx.blocks(ui, b.buttons.as_deref().unwrap_or_default()));
}
