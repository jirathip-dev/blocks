use blocks_core::Row;
use egui::{vec2, Align, Layout, RichText, Role, Sense, TextWrapMode, Ui, UiBuilder, WidgetInfo};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::menu;
use crate::text::shown;

pub(super) fn draw(b: &Row, narrow: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let label = RichText::new(&b.title).small().color(cx.look.mute(ui));
    if narrow {
        ui.horizontal_top(|ui| {
            let side = (ui.available_width() * 0.4).floor();
            ui.allocate_ui_with_layout(vec2(side, 0.0), Layout::top_down(Align::Min), |ui| {
                ui.set_width(side);
                ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
                bidi::label(ui, label);
            });
            let rest = ui.available_width().max(0.0);
            ui.allocate_ui_with_layout(vec2(rest, 0.0), Layout::top_down(Align::Max), |ui| {
                ui.set_width(rest);
                both(b, ui, cx);
            });
        });
    } else {
        ui.vertical(|ui| {
            ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
            bidi::label(ui, label);
            both(b, ui, cx);
        });
    }
}

fn both(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    value(b, ui, cx);
    if let Some(a) = &b.button {
        let cap = ui.available_width();
        ui.scope(|ui| {
            ui.set_max_width(cap);
            menu::short(ui, cx, a);
        });
    }
}

fn value(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let (values, now) = (cx.values(), cx.now);
    let ink = if b.tap.is_some() { look.link(ui) } else { look.fg(ui) };
    let body = |ui: &mut Ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        if let Some(v) = &b.value {
            bidi::label(ui, RichText::new(shown(v, values, now)).color(ink));
        }
        if let Some(l) = &b.badge {
            look.badge_pill(ui, &shown(&l.text, values, now), l.tone.as_ref());
        }
    };
    let Some(t) = &b.tap else {
        ui.horizontal_wrapped(body);
        return;
    };
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let r = ui
        .scope_builder(UiBuilder::new().sense(sense), |ui| {
            ui.style_mut().interaction.selectable_labels = false;
            ui.horizontal_wrapped(body);
        })
        .response;
    let role = if t.url.is_some() { Role::Link } else { Role::Button };
    r.widget_info(|| WidgetInfo::labeled(role, cx.on, &b.title));
    act::tapped(ui, cx, t, &r);
}
