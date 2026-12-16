use blocks_core::{Image, Images, Label};
use egui::{vec2, Align, Layout, RichText, Ui, UiBuilder};

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::TAP;
use crate::picture::{Crop, Fit, Frame, Size};
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Images>> = Some(draw);

fn named(i: &Image) -> &str {
    let said = [i.alt.as_deref(), i.caption.as_deref()].into_iter().flatten();
    said.into_iter()
        .find(|s| !s.is_empty())
        .unwrap_or_else(|| i.src.rsplit('/').next().unwrap_or(&i.src))
}

fn draw(b: &Images, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.items.is_empty() {
        ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
    }
    let most = ui.available_width();
    let frame = Frame {
        size: Size::Tall {
            height: 3.0 * TAP,
            most,
        },
        fit: Fit::Thumb,
        crop: Crop::Contain,
    };
    ui.horizontal_wrapped(|ui| {
        for i in &b.items {
            let wide = frame.room(&cx.have(ui, &i.src, &frame), most).x;
            let cell = Layout::top_down(Align::Min);
            ui.allocate_ui_with_layout(vec2(wide, 3.0 * TAP), cell, |ui| {
                ui.set_max_width(wide);
                item(i, ui, cx, &frame);
            });
        }
    });
}

fn item(i: &Image, ui: &mut Ui, cx: &mut Cx<'_>, frame: &Frame) {
    let name = named(i);
    let drawn = cx.picture(ui, &i.src, name, frame);
    if !drawn {
        bidi::label(ui, RichText::new(name).color(cx.look.mute(ui)));
    }
    let corner = ui.max_rect();
    if let Some(c) = i.caption.as_deref().filter(|c| !c.is_empty()) {
        let caption = bidi::text(ui, RichText::new(c).small().color(cx.look.mute(ui)));
        ui.add(egui::Label::new(caption).truncate());
    }
    if let Some(l) = &i.badge {
        let at = UiBuilder::new()
            .max_rect(corner)
            .layout(Layout::right_to_left(Align::Min));
        ui.scope_builder(at, |ui| badge(l, ui, cx));
    }
}

fn badge(l: &Label, ui: &mut Ui, cx: &Cx<'_>) {
    let text = RichText::new(shown(&l.text, cx.values(), cx.now))
        .small()
        .color(cx.look.tone(ui, l.tone.as_ref()))
        .background_color(cx.look.card(ui));
    bidi::label(ui, text);
}
