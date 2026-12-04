use blocks::{Diff, Hunk, Tone};
use egui::{vec2, Frame, RichText, ScrollArea, Stroke, TextWrapMode, Ui};

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::MARK;

pub(super) const DRAW: Option<Draw<Diff>> = Some(draw);

fn draw(b: &Diff, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        bidi::label(ui, RichText::new(&b.file).monospace().strong().color(look.fg(ui)));
        if let Some(s) = &b.summary {
            bidi::label(ui, RichText::new(s).small().color(look.mute(ui)));
        }
    });
    if b.hunks.is_empty() {
        return;
    }
    Frame::new()
        .fill(look.bg(ui))
        .stroke(Stroke::new(1.0, look.line(ui)))
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            ui.style_mut().wrap_mode = Some(TextWrapMode::Extend);
            ui.spacing_mut().item_spacing.y = 0.0;
            let wide = ui.available_width();
            ScrollArea::horizontal().id_salt("hunks").show(ui, |ui| {
                ui.set_min_width(wide);
                for (i, k) in b.hunks.iter().enumerate() {
                    hunk(k, i > 0, ui, cx);
                }
            });
        });
}

fn hunk(k: &Hunk, ruled: bool, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let pad = ui.spacing().button_padding;
    let head = Frame::new().inner_margin(vec2(pad.x + MARK, pad.y)).show(ui, |ui| {
        bidi::label(ui, RichText::new(&k.at).monospace().color(look.link(ui)));
    });
    if ruled {
        let top = head.response.rect.top();
        ui.painter()
            .hline(ui.min_rect().x_range(), top, Stroke::new(1.0, look.line(ui)));
    }
    for l in &k.lines {
        let tone = match l.chars().next() {
            Some('+') => Some(Tone::Ok),
            Some('-') => Some(Tone::Bad),
            _ => None,
        };
        let cut = l.chars().next().map_or(0, char::len_utf8);
        let (mark, rest) = l.split_at_checked(cut).unwrap_or(("", l));
        let ink = if tone.is_some() { look.fg(ui) } else { look.mute(ui) };
        let mark_ink = tone.as_ref().map_or(ink, |t| look.tone(ui, Some(t)));
        let row = Frame::new().inner_margin(vec2(pad.x + MARK, 0.0)).show(ui, |ui| {
            ui.horizontal(|ui| {
                ui.spacing_mut().item_spacing.x = 0.0;
                let mark = if mark.is_empty() { " " } else { mark };
                bidi::label(ui, RichText::new(mark).monospace().strong().color(mark_ink));
                bidi::label(ui, RichText::new(rest).monospace().color(ink));
            });
        });
        if let Some(t) = &tone {
            let edge = row.response.rect;
            let bar = edge.with_max_x(edge.left() + MARK);
            ui.painter().rect_filled(bar, 0.0, look.tone(ui, Some(t)));
        }
    }
}
