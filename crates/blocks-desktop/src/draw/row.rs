use blocks::{Bar, Row, Toned};
use egui::{vec2, Rect, RichText, Sense, TextWrapMode, Ui};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::menu;
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Row>> = Some(draw);

fn draw(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let list = b.menu.as_deref().unwrap_or_default();
    menu::beside(ui, cx, &b.title, list, |ui, cx| {
        act::whole(ui, cx, b.tap.as_ref(), &b.title, |ui, cx| head(b, ui, cx));
    });
    for r in b.rounds.iter().flatten() {
        cx.blocks(ui, r.blocks.as_deref().unwrap_or_default());
    }
}

fn head(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let (look, values, now) = (cx.look, cx.values(), cx.now);
    let text = |s| shown(s, values, now);
    ui.horizontal_wrapped(|ui| {
        ui.set_min_width(ui.available_width());
        if let Some(f) = &b.figure {
            cx.art.figure(f, ui);
        }
        ui.vertical(|ui| {
            let title = RichText::new(&b.title).color(look.fg(ui));
            if let Some(k) = &b.key {
                ui.horizontal(|ui| {
                    ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
                    bidi::label(ui, RichText::new(k).color(look.mute(ui)));
                    bidi::label(ui, title);
                });
            } else {
                bidi::label(ui, title);
            }
            if let Some(s) = &b.subtitle {
                toned(ui, cx, s);
            }
            if let Some(r) = &b.bar {
                bar(ui, cx, r);
            }
        });
        if let Some(v) = &b.value {
            bidi::label(ui, RichText::new(text(v)).color(look.mute(ui)));
        }
        if let Some(l) = &b.badge {
            bidi::label(ui, RichText::new(text(&l.text)).color(look.tone(ui, l.tone.as_ref())));
        }
        for a in b.button.iter().chain(b.swipe.iter().flatten()) {
            menu::act(ui, cx, a);
        }
    });
}

const TRACK: f32 = 4.0;
const ABOVE: f32 = 6.0;
const TICK: f32 = 3.0;

fn bar(ui: &mut Ui, cx: &Cx<'_>, r: &Bar) {
    let look = cx.look;
    let v = f32::from(r.value.min(100)) / 100.0;
    ui.add_space(ABOVE);
    let (track, _) = ui.allocate_exact_size(vec2(ui.available_width(), TRACK), Sense::hover());
    let fill = track.width() * v;
    let p = ui.painter();
    p.rect_filled(track, 0.0, look.line(ui));
    p.rect_filled(Rect::from_min_size(track.min, vec2(fill, TRACK)), 0.0, look.lead(ui));
    if let Some(t) = r.tone.as_ref().filter(|_| r.value > 0) {
        let at = track.min + vec2((fill - TICK).max(0.0), -TRACK / 2.0);
        p.rect_filled(Rect::from_min_size(at, vec2(TICK, TRACK * 2.0)), 0.0, look.tone(ui, Some(t)));
    }
}

pub(super) fn toned(ui: &mut Ui, cx: &Cx<'_>, s: &Toned) {
    let look = cx.look;
    match s {
        Toned::Text(s) => bidi::label(ui, RichText::new(s).color(look.mute(ui))),
        Toned::Label(l) => {
            bidi::label(ui, RichText::new(shown(&l.text, cx.values(), cx.now)).color(look.tone(ui, l.tone.as_ref())))
        }
    };
}
