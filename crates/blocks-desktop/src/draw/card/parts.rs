use blocks::{Card, Label};
use egui::{vec2, Align, CornerRadius, Frame, Layout, Margin, RichText, Sense, Ui};

use crate::bidi;
use crate::cx::Cx;
use crate::text::shown;

const DOT: f32 = 8.0;

fn label_text(l: &Label, cx: &Cx<'_>) -> String {
    let text = shown(&l.text, cx.values(), cx.now);
    match l.glyph.as_deref().filter(|s| !s.is_empty()) {
        Some(g) => format!("{g} {text}"),
        None => text,
    }
}

pub(super) fn pill(l: &Label, ui: &mut Ui, cx: &Cx<'_>) {
    let color = cx.look.tone(ui, l.tone.as_ref());
    let mut rt = RichText::new(label_text(l, cx)).small().color(color);
    if l.mono == Some(true) {
        rt = rt.monospace();
    }
    Frame::NONE
        .stroke((1.0, color))
        .corner_radius(CornerRadius::same(4))
        .inner_margin(Margin::symmetric(4, 1))
        .show(ui, |ui| {
            bidi::label(ui, rt);
        });
}

pub(super) fn heading(b: &Card, avatars: &[&str], ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        if let Some(dot) = &b.dot {
            let (rect, _) = ui.allocate_exact_size(vec2(DOT, DOT), Sense::hover());
            ui.painter().circle_filled(rect.center(), DOT / 2.0, look.tone(ui, Some(dot)));
        }
        let title = RichText::new(b.title.as_deref().unwrap_or_default()).strong().color(look.fg(ui));
        bidi::label(ui, title);
        if let Some(l) = &b.badge {
            let mut rt = RichText::new(label_text(l, cx)).color(look.tone(ui, l.tone.as_ref()));
            if l.mono == Some(true) {
                rt = rt.monospace();
            }
            bidi::label(ui, rt);
        }
        if let Some(m) = &b.meta {
            bidi::label(ui, RichText::new(shown(m, cx.values(), cx.now)).color(look.mute(ui)));
        }
        if !avatars.is_empty() {
            ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                for av in avatars.iter().rev() {
                    Frame::NONE
                        .fill(look.line(ui))
                        .stroke((1.0, look.edge(ui)))
                        .corner_radius(CornerRadius::same(11))
                        .inner_margin(Margin::symmetric(5, 2))
                        .show(ui, |ui| {
                            bidi::label(ui, RichText::new(*av).small().strong().color(look.fg(ui)));
                        });
                }
            });
        }
    });
}

pub(super) fn badges(list: &[Label], ui: &mut Ui, cx: &Cx<'_>) {
    if !list.is_empty() {
        ui.horizontal_wrapped(|ui| {
            for l in list {
                pill(l, ui, cx);
            }
        });
    }
}
