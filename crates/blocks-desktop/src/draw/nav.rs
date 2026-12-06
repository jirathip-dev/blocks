use blocks::{Nav, NavLink};
use egui::accesskit::AriaCurrent;
use egui::{RichText, Ui};

use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Nav>> = Some(draw);

fn draw(b: &Nav, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        ui.spacing_mut().item_spacing.x = ui.spacing().item_spacing.x * 4.0;
        if let Some(brand) = &b.brand {
            link(ui, brand, RichText::new(&brand.label).strong().color(look.fg(ui)));
        }
        for l in &b.links {
            let current = l.current == Some(true);
            let t = RichText::new(&l.label);
            let t = if current {
                t.color(look.fg(ui)).underline()
            } else {
                t.color(look.mute(ui))
            };
            link(ui, l, t);
        }
    });
}

fn link(ui: &mut Ui, l: &NavLink, t: RichText) {
    let r = bidi::link(ui, t, &l.href);
    if l.current == Some(true) {
        ui.ctx()
            .accesskit_node_builder(r.id, |n| n.set_aria_current(AriaCurrent::Page));
    }
}
