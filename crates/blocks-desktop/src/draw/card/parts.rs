use blocks::{Card, Chip, Label};
use egui::{vec2, Align, Color32, CornerRadius, Frame, Layout, Margin, RichText, Sense, Ui, WidgetInfo};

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

pub(crate) fn pill(l: &Label, ui: &mut Ui, cx: &Cx<'_>) {
    let text = label_text(l, cx);
    let r = ui
        .scope(|ui| cx.look.badge_pill_styled(ui, &text, l.tone.as_ref(), l.mono == Some(true)))
        .response;
    if let Some(p) = &l.popover {
        let r = ui.interact(r.rect, r.id.with("peek"), Sense::click());
        crate::menu::peek(p, &text, &r, ui, cx);
    }
}

pub(crate) fn chip(c: &Chip, ui: &mut Ui, cx: &mut Cx<'_>) {
    let label = Label {
        text: c.text.clone(),
        tone: c.tone.clone(),
        glyph: c.glyph.clone(),
        ..Label::default()
    };
    let text = label_text(&label, cx);
    let (look, mono) = (cx.look, c.mono == Some(true));
    let r = ui
        .scope(|ui| match c.fill() {
            Some(([r, g, b], dark)) => look.chip_pill(ui, &text, Color32::from_rgb(r, g, b), dark, mono),
            None => look.badge_pill_styled(ui, &text, c.tone.as_ref(), mono),
        })
        .response;
    if let Some(t) = &c.tap {
        let sense = if cx.on { Sense::click() } else { Sense::hover() };
        let r = ui.interact(r.rect, r.id.with("tap"), sense);
        r.widget_info(|| WidgetInfo::labeled(egui::accesskit::Role::Button, cx.on, &text));
        if let Some(a) = &t.action {
            let author = format!("action:{a}");
            ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
        }
        crate::act::tapped(ui, cx, t, &r);
    } else if let Some(p) = &c.popover {
        let r = ui.interact(r.rect, r.id.with("peek"), Sense::click());
        crate::menu::peek(p, &text, &r, ui, cx);
    }
}

pub(crate) fn chips(all: &[Chip], ui: &mut Ui, cx: &mut Cx<'_>) {
    if all.is_empty() {
        return;
    }
    ui.horizontal_wrapped(|ui| {
        for c in all {
            chip(c, ui, cx);
        }
    });
}

fn draw_avatars(avatars: &[&str], ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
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
}

fn draw_title(b: &Card, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    if let Some(dot) = &b.dot {
        ui.horizontal_top(|ui| {
            let (rect, _) = ui.allocate_exact_size(vec2(DOT, DOT + 6.0), Sense::hover());
            ui.painter().circle_filled(rect.center(), DOT / 2.0, look.tone(ui, Some(dot)));
            if let Some(t) = &b.title {
                ui.with_layout(Layout::top_down(Align::Min), |ui| {
                    ui.set_width(ui.available_width().max(0.0));
                    bidi::label(ui, RichText::new(t).strong().color(look.fg(ui)));
                });
            }
        });
    } else if let Some(t) = &b.title {
        ui.with_layout(Layout::top_down(Align::Min), |ui| {
            ui.set_width(ui.available_width().max(0.0));
            bidi::label(ui, RichText::new(t).strong().color(look.fg(ui)));
        });
    }
}

fn heading(b: &Card, avatars: &[&str], ui: &mut Ui, cx: &Cx<'_>) -> bool {
    let has_head = b.dot.is_some() || b.title.is_some() || b.badge.is_some() || b.meta.is_some() || !avatars.is_empty();
    if !has_head {
        return false;
    }
    let has_right = b.badge.is_some() || b.meta.is_some() || !avatars.is_empty();
    ui.horizontal(|ui| {
        ui.set_min_width(ui.available_width());
        if has_right {
            ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
                draw_avatars(avatars, ui, cx);
                if let Some(l) = &b.badge {
                    pill(l, ui, cx);
                }
                if let Some(m) = &b.meta {
                    bidi::label(
                        ui,
                        RichText::new(shown(m, cx.values(), cx.now))
                            .small()
                            .color(cx.look.mute(ui)),
                    );
                }
                draw_title(b, ui, cx);
            });
        } else {
            draw_title(b, ui, cx);
        }
    });
    true
}

pub(super) fn header(b: &Card, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let avatars: Vec<&str> = b
        .avatars
        .iter()
        .flatten()
        .map(String::as_str)
        .filter(|s| !s.is_empty())
        .collect();
    let has_head = heading(b, &avatars, ui, cx);
    let badges = b.badges.as_deref().unwrap_or_default();
    chips(badges, ui, cx);
    if let Some(s) = &b.subtitle {
        ui.add_space(2.0);
        super::super::row::toned(ui, cx, s);
    }
    has_head || !badges.is_empty() || b.subtitle.is_some()
}
