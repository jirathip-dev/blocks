mod trail;

use blocks_core::{Nav, NavVariant};
use egui::accesskit::AriaCurrent;
use egui::{Color32, RichText, Ui};

use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Nav>> = Some(draw);

fn draw(b: &Nav, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.trail() {
        return trail::draw(b, ui, cx);
    }
    if b.variant != Some(NavVariant::Bar) {
        return super::sidebar::side(b, ui, cx);
    }
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        ui.spacing_mut().item_spacing.x = ui.spacing().item_spacing.x * 4.0;
        if let Some(brand) = &b.brand {
            mark(ui, brand.icon.as_deref(), look.fg(ui));
            let t = RichText::new(&brand.label).strong().color(look.fg(ui));
            link(ui, Some(&brand.href), brand.current == Some(true), t);
        }
        for l in b.links() {
            let current = l.current == Some(true);
            mark(ui, l.icon.as_deref(), if current { look.fg(ui) } else { look.mute(ui) });
            let t = RichText::new(&l.label);
            let t = if current {
                t.color(look.fg(ui)).underline()
            } else {
                t.color(look.mute(ui))
            };
            link(ui, l.href.as_deref(), current, t);
            if let Some(badge) = &l.badge {
                let count = RichText::new(super::sidebar::count(badge.count)).small();
                bidi::label(ui, count.color(look.tone(ui, badge.tone.as_ref())));
            }
        }
    });
}

fn mark(ui: &mut Ui, icon: Option<&str>, ink: Color32) {
    if let Some(i) = icon.and_then(blocks_core::theme::icon) {
        super::sidebar::line_icon(ui, i, ink);
    }
}

fn link(ui: &mut Ui, href: Option<&str>, current: bool, t: RichText) {
    let r = match href {
        Some(href) => bidi::link(ui, t, href),
        None => bidi::label(ui, t),
    };
    if current {
        ui.ctx()
            .accesskit_node_builder(r.id, |n| n.set_aria_current(AriaCurrent::Page));
    }
}
