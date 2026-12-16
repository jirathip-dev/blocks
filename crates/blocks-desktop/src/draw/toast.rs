use blocks_core::{Fallback, Tone, Toast};
use egui::{vec2, Button as Press, Color32, RichText, Sense, Shape, Stroke, TextStyle, Ui};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::MARK;

pub(super) const DRAW: Option<Draw<Toast>> = Some(draw);

fn draw(b: &Toast, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.title.is_empty() {
        let done = Fallback {
            title: "Done".into(),
            ..Fallback::default()
        };
        return plain(b.fallback.as_ref().unwrap_or(&done), ui, cx);
    }
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        glyph(b.tone.as_ref(), ui, look.tone(ui, b.tone.as_ref()));
        bidi::label(ui, RichText::new(&b.title).color(look.fg(ui)));
        let Some(u) = &b.undo else { return };
        let label = u.label.as_deref().unwrap_or("undo");
        if act::press(ui, cx, Some(&u.action), Press::new(bidi::text(ui, label))) {
            act::send(cx, &u.action, u.values.clone().unwrap_or_default());
        }
    });
}

fn glyph(tone: Option<&Tone>, ui: &mut Ui, color: Color32) {
    if !matches!(tone, Some(Tone::Ok | Tone::Warn | Tone::Bad)) {
        return;
    }
    let side = ui.text_style_height(&TextStyle::Body);
    let (rect, _) = ui.allocate_exact_size(vec2(side, side), Sense::hover());
    let at = |x: f32, y: f32| rect.lerp_inside(vec2(x, y));
    let pen = Stroke::new(MARK / 2.0, color);
    let painter = ui.painter();
    match tone {
        Some(Tone::Ok) => {
            painter.add(Shape::line(vec![at(0.2, 0.55), at(0.42, 0.75), at(0.8, 0.3)], pen));
        }
        Some(Tone::Warn) => {
            painter.line_segment([at(0.5, 0.2), at(0.5, 0.6)], pen);
            painter.circle_filled(at(0.5, 0.8), MARK / 2.0, color);
        }
        _ => {
            painter.line_segment([at(0.25, 0.25), at(0.75, 0.75)], pen);
            painter.line_segment([at(0.75, 0.25), at(0.25, 0.75)], pen);
        }
    }
}

fn plain(f: &Fallback, ui: &mut Ui, cx: &mut Cx<'_>) {
    act::whole(ui, cx, f.tap.as_ref(), &f.title, |ui, cx| {
        let look = cx.look;
        bidi::label(ui, RichText::new(&f.title).color(look.mute(ui)));
        if let Some(s) = &f.subtitle {
            bidi::label(ui, RichText::new(s).color(look.mute(ui)));
        }
    });
}
