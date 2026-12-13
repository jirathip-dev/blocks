use blocks::{Diff, DiffStatus, DiffTrim, Hunk, Tone};
use egui::{vec2, Button, Frame, Id, RichText, ScrollArea, Stroke, TextWrapMode, Ui};

use crate::cx::{Cx, Draw};
use crate::look::MARK;
use crate::{act, bidi};

pub(super) const DRAW: Option<Draw<Diff>> = Some(draw);

fn flipped(ui: &Ui, id: Id) -> bool {
    ui.data(|d| d.get_temp::<bool>(id)).unwrap_or_default()
}

fn flip(ui: &Ui, id: Id) {
    let now = flipped(ui, id);
    ui.data_mut(|d| d.insert_temp(id, !now));
    ui.ctx().request_repaint();
}

fn tags(b: &Diff) -> impl Iterator<Item = &'static str> {
    let status = match b.status {
        Some(DiffStatus::Added) => Some("added"),
        Some(DiffStatus::Deleted) => Some("deleted"),
        Some(DiffStatus::Renamed) => Some("renamed"),
        Some(DiffStatus::Binary) => Some("binary"),
        _ => None,
    };
    let trim = match b.trimmed {
        Some(DiffTrim::Lockfile) => Some("lockfile"),
        Some(DiffTrim::Generated) => Some("generated"),
        Some(DiffTrim::TooBig) => Some("too big"),
        _ => None,
    };
    status.into_iter().chain(trim)
}

fn draw(b: &Diff, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let key = Id::unique(("diff", b.id.as_deref().unwrap_or(&b.file)));
    let drawn = b.trimmed.is_none() && !b.hunks.is_empty();
    let fold = b.folded.filter(|_| drawn);
    let shut = fold.is_some_and(|f| f != flipped(ui, key));
    ui.horizontal_wrapped(|ui| {
        let file = b.from.as_ref().map_or_else(|| b.file.clone(), |f| format!("{f} → {}", b.file));
        if fold.is_some() {
            let mark = if shut { "▸" } else { "▾" };
            let name = RichText::new(format!("{mark} {file}")).monospace().strong().color(look.fg(ui));
            if act::press(ui, cx, None, Button::new(bidi::text(ui, name)).frame(false)) {
                flip(ui, key);
            }
        } else {
            bidi::label(ui, RichText::new(file).monospace().strong().color(look.fg(ui)));
        }
        for t in tags(b) {
            bidi::label(ui, RichText::new(t).small().monospace().color(look.mute(ui)));
        }
        for (n, sign, tone) in [(b.added, "+", Tone::Ok), (b.removed, "−", Tone::Bad)] {
            if let Some(n) = n {
                bidi::label(ui, RichText::new(format!("{sign}{n}")).small().color(look.tone(ui, Some(&tone))));
            }
        }
        if let Some(s) = &b.summary {
            bidi::label(ui, RichText::new(s).small().color(look.mute(ui)));
        }
    });
    if !drawn || shut {
        return;
    }
    Frame::new()
        .fill(look.bg(ui))
        .stroke(Stroke::new(1.0, look.line(ui)))
        .corner_radius(look.radius())
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            ui.style_mut().wrap_mode = Some(TextWrapMode::Extend);
            ui.spacing_mut().item_spacing.y = 0.0;
            let wide = ui.available_width();
            ScrollArea::horizontal().id_salt("hunks").show(ui, |ui| {
                ui.set_min_width(wide);
                for (i, k) in b.hunks.iter().enumerate() {
                    hunk(k, key.with(i), i > 0, ui, cx);
                }
            });
        });
}

fn hunk(k: &Hunk, key: Id, ruled: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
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
    let lines: Vec<&str> = k.lines.iter().map(String::as_str).collect();
    let at = (k.old.is_some() || k.new.is_some()).then(|| Hunk::numbers(k.old, k.new, &lines));
    let folds = Hunk::folds(&lines);
    let mut i = 0;
    while let Some(l) = lines.get(i) {
        if let Some(f) = folds.iter().find(|f| f.start == i && !flipped(ui, key.with(i))) {
            let more = RichText::new(format!("{} unchanged lines", f.len())).monospace().color(look.mute(ui));
            Frame::new().inner_margin(vec2(pad.x + MARK, pad.y)).show(ui, |ui| {
                if act::press(ui, cx, None, Button::new(bidi::text(ui, more)).frame(false)) {
                    flip(ui, key.with(i));
                }
            });
            i = f.end;
            continue;
        }
        line(l, at.as_ref().and_then(|a| a.get(i)), ui, cx);
        i += 1;
    }
}

fn line(l: &str, at: Option<&(Option<u32>, Option<u32>)>, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let pad = ui.spacing().button_padding;
    let tone = match l.chars().next() {
        Some('+') => Some(Tone::Ok),
        Some('-') => Some(Tone::Bad),
        _ => None,
    };
    let cut = l.chars().next().map_or(0, char::len_utf8);
    let (mark, rest) = l.split_at_checked(cut).unwrap_or(("", l));
    let ink = if tone.is_some() { look.fg(ui) } else { look.mute(ui) };
    let mark_ink = tone.as_ref().map_or(ink, |t| look.tone(ui, Some(t)));
    let bg = tone.as_ref().map(|t| look.bg_tint(ui, look.tone(ui, Some(t)), 0.11));
    let mut frame = Frame::new().inner_margin(vec2(pad.x + MARK, 0.0));
    if let Some(fill) = bg {
        frame = frame.fill(fill);
    }
    let row = frame.show(ui, |ui| {
        ui.set_min_width(ui.available_width());
        ui.horizontal(|ui| {
            ui.spacing_mut().item_spacing.x = 0.0;
            if let Some((o, n)) = at {
                let nums = format!("{:>5}{:>5} ", o.map(|x| x.to_string()).unwrap_or_default(), n.map(|x| x.to_string()).unwrap_or_default());
                bidi::label(ui, RichText::new(nums).monospace().color(look.mute(ui)));
            }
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
