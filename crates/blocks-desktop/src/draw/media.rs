use blocks::Media;
use egui::emath::Numeric;
use egui::{vec2, RichText, Ui};

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::picture::{Crop, Fit, Frame, Size};

pub(super) const DRAW: Option<Draw<Media>> = Some(draw);

fn draw(b: &Media, ui: &mut Ui, cx: &mut Cx<'_>) {
    let side = |n: u32| f32::from_f64(f64::from(n));
    let frame = Frame {
        size: Size::Exact(vec2(side(b.width), side(b.height))),
        fit: Fit::Full,
        crop: Crop::Contain,
    };
    let src = if b.video == Some(true) {
        b.poster.as_deref().unwrap_or_default()
    } else {
        &b.src
    };
    let look = cx.look;
    if !cx.picture(ui, src, &b.alt, &frame) {
        bidi::label(ui, RichText::new(&b.alt).color(look.mute(ui)));
    }
    if let Some(c) = b.caption.as_deref().filter(|c| !c.is_empty()) {
        bidi::label(ui, RichText::new(c).color(look.mute(ui)));
    }
}
