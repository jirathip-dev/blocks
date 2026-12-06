use blocks::{Image, Images};
use egui::{vec2, RichText, Ui};

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::TAP;
use crate::picture::{Crop, Fit, Frame, Size};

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
    let frame = Frame {
        size: Size::Tall {
            height: 3.0 * TAP,
            most: ui.available_width(),
        },
        fit: Fit::Thumb,
        crop: Crop::Contain,
    };
    ui.horizontal_wrapped(|ui| {
        for i in &b.items {
            let name = named(i);
            if !cx.picture(ui, &i.src, name, &frame) {
                bidi::label(ui, RichText::new(name).color(cx.look.mute(ui)));
            }
        }
    });
}
