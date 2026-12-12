use std::ops::Range;

use blocks::{Bar, Row, RowTick, Shown, Tone, Toned};
use egui::text::{LayoutJob, TextFormat};
use egui::{vec2, Align, Checkbox, Layout, Rect, Response, RichText, Sense, TextWrapMode, Ui, UiBuilder, WidgetInfo};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{FACE, FACE_ROW, FACE_TOP, RING, TILE, TILE_TALL};
use crate::menu;
use crate::picture::{Crop, Fit, Frame as PicFrame, Have, Size};
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Row>> = Some(draw);

fn draw(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    if cx.tile {
        return tile(b, ui, cx);
    }
    let list = b.menu.as_deref().unwrap_or_default();
    let under = ui.painter().add(egui::Shape::Noop);
    let was = cx.on;
    cx.on &= !super::peek::open(b, false, ui);
    let r = ui
        .scope(|ui| {
            menu::beside(ui, cx, &b.title, list, b.peek.is_none(), |ui, cx| {
                act::whole(ui, cx, b.tap.as_ref(), &b.title, |ui, cx| head(b, ui, cx));
            });
        })
        .response;
    cx.on = was;
    super::peek::watch(b, false, r.rect, ui, cx);
    super::peek::draw(b, false, ui, cx);
    if b.current == Some(true) {
        let fill = cx.look.hover(ui);
        let stroke = egui::Stroke::new(1.0, cx.look.line(ui));
        ui.painter().set(
            under,
            egui::epaint::RectShape::new(r.rect, cx.look.radius(), fill, stroke, egui::StrokeKind::Inside),
        );
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_selected(true));
    }
    for r in b.rounds.iter().flatten() {
        cx.blocks(ui, r.blocks.as_deref().unwrap_or_default());
    }
}

fn head(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let (look, values, now) = (cx.look, cx.values(), cx.now);
    let text = |s| shown(s, values, now);
    ui.horizontal(|ui| {
        ui.set_min_width(ui.available_width());
        if let Some(t) = &b.tick {
            tick(t, &b.title, ui, cx);
        }
        if let Some(f) = &b.figure {
            draw_figure(f, b.id.as_deref().unwrap_or_default(), ui, cx);
        }
        let has_right = b.value.is_some()
            || b.badge.is_some()
            || b.button.is_some()
            || b.swipe.as_ref().is_some_and(|s| !s.is_empty());
        if !has_right {
            left_col(b, ui, cx);
            return;
        }
        ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
            for a in b.button.iter().chain(b.swipe.iter().flatten()) {
                menu::act(ui, cx, a);
            }
            if let Some(l) = &b.badge {
                if l.popover.is_some() {
                    super::card::pill(l, ui, cx);
                } else {
                    look.badge_pill(ui, &text(&l.text), l.tone.as_ref());
                }
            }
            if let Some(v) = &b.value {
                side(ui, RichText::new(text(v)).small().color(look.mute(ui)));
            }
            ui.with_layout(Layout::top_down(Align::Min), |ui| {
                ui.set_width(ui.available_width().max(0.0));
                left_col(b, ui, cx);
            });
        });
    });
}

fn tick(t: &RowTick, title: &str, ui: &mut Ui, cx: &mut Cx<'_>) {
    let live = cx.on && t.action.is_some() && t.disabled != Some(true);
    let mut on = t.checked == Some(true);
    let r = ui.add_enabled(live, Checkbox::without_text(&mut on));
    r.widget_info(|| WidgetInfo::selected(egui::Role::CheckBox, live, on, title));
    if let Some(a) = t.action.as_deref().filter(|_| r.clicked()) {
        let mut values = t.values.clone().unwrap_or_default();
        values.insert("checked".into(), on.into());
        act::send(cx, a, values);
    }
}

fn side(ui: &mut Ui, text: RichText) {
    let width = (ui.available_width() * 0.4).max(48.0).floor();
    ui.allocate_ui_with_layout(vec2(width, 0.0), Layout::top_down(Align::Max), |ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        bidi::label(ui, text);
    });
}

fn left_col(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.vertical(|ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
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
            ui.add_space(2.0);
            toned(ui, cx, s);
        }
        if let Some(c) = b.badges.as_deref().filter(|c| !c.is_empty()) {
            ui.add_space(2.0);
            super::card::chips(c, ui, cx);
        }
        if let Some(r) = &b.bar {
            bar(ui, cx, r);
        }
    });
}

const TRACK: f32 = 5.0;
const ABOVE: f32 = 6.0;

fn bar(ui: &mut Ui, cx: &Cx<'_>, r: &Bar) {
    let look = cx.look;
    let v = f32::from(r.value.min(100)) / 100.0;
    ui.add_space(ABOVE);
    let (track, _) = ui.allocate_exact_size(vec2(ui.available_width(), TRACK), Sense::hover());
    let fill = track.width() * v;
    let p = ui.painter();
    let rad = egui::CornerRadius::same(3);
    p.rect_filled(track, rad, look.line(ui));
    if fill > 0.5 {
        let ink = r.tone.as_ref().map_or_else(|| look.lead(ui), |t| look.tone(ui, Some(t)));
        p.rect_filled(Rect::from_min_size(track.min, vec2(fill.max(TRACK), TRACK)), rad, ink);
    }
}

pub(super) fn toned(ui: &mut Ui, cx: &Cx<'_>, s: &Toned) {
    let look = cx.look;
    match s {
        Toned::Text(s) => bidi::label(ui, RichText::new(s).small().color(look.mute(ui))),
        Toned::Label(l) => match (&l.text, l.hits.as_deref()) {
            (Shown::Text(t), Some(hits)) if !hits.is_empty() => marked(ui, cx, t, hits, l.tone.as_ref()),
            _ => bidi::label(ui, RichText::new(shown(&l.text, cx.values(), cx.now)).small().color(look.tone(ui, l.tone.as_ref()))),
        },
    };
}

fn marked(ui: &mut Ui, cx: &Cx<'_>, text: &str, hits: &[[u32; 2]], tone: Option<&Tone>) -> Response {
    let look = cx.look;
    let (font, heavy) = super::text::small_and_bold(ui);
    let rest = tone.map_or_else(|| look.mute(ui), |t| look.tone(ui, Some(t)));
    let ink = tone.map_or_else(|| look.fg(ui), |t| look.tone(ui, Some(t)));
    let mut job = LayoutJob::default();
    job.wrap.max_rows = 2;
    job.wrap.max_width = ui.available_width();
    for (range, hit) in hit_runs(text, hits) {
        let format = if hit { TextFormat::simple(heavy.clone(), ink) } else { TextFormat::simple(font.clone(), rest) };
        job.append(text.get(range).unwrap_or_default(), 0.0, format);
    }
    bidi::label(ui, job)
}

fn hit_runs(text: &str, hits: &[[u32; 2]]) -> Vec<(Range<usize>, bool)> {
    let at: Vec<usize> = text.char_indices().map(|(i, _)| i).chain([text.len()]).collect();
    let byte = |c: u32| usize::try_from(c).ok().and_then(|c| at.get(c).copied()).unwrap_or(text.len());
    let edges: Vec<usize> = bidi::letters(text);
    let spans = hits
        .iter()
        .map(|&[from, to]| {
            let (from, to) = (byte(from), byte(to));
            let a = edges.iter().rev().find(|&&e| e <= from).copied().unwrap_or(0);
            let b = edges.iter().find(|&&e| e >= to).copied().unwrap_or(text.len());
            (a, b)
        })
        .collect();
    blocks::hit_runs(spans, text.len())
}

fn tile(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let was = cx.on;
    cx.on &= !super::peek::open(b, true, ui);
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let look = cx.look;
    let id = b.id.as_deref().unwrap_or_default();
    let r = ui
        .allocate_ui_with_layout(vec2(TILE, TILE_TALL), Layout::top_down(Align::Center), |ui| {
            ui.scope_builder(UiBuilder::new().sense(sense), |ui| {
                ui.set_width(TILE);
                ui.set_min_height(TILE_TALL);
                ui.style_mut().interaction.selectable_labels = false;
                let (spot, _) = ui.allocate_exact_size(vec2(FACE_TOP, FACE_TOP), Sense::hover());
                if let Some(f) = b.figure.as_ref().filter(|f| super::stack::has(f)) {
                    let one = f.count.is_none() && f.avatars.as_ref().is_some_and(|a| a.len() == 1);
                    let size = if one { FACE_TOP } else { FACE };
                    let wide = super::stack::width(f, size);
                    let at = Rect::from_center_size(spot.center(), vec2(wide, size));
                    ui.scope_builder(UiBuilder::new().max_rect(at), |ui| {
                        super::stack::draw(f, size, look.bg(ui), ui, cx, id);
                    });
                }
                if b.badge.is_some() {
                    let dot = spot.right_top() + vec2(-RING * 3.0, RING * 3.0);
                    ui.painter().circle_filled(dot, RING * 3.0, look.lead(ui));
                }
                ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
                bidi::label(ui, RichText::new(&b.title).small().color(look.fg(ui)));
            })
            .response
        })
        .inner;
    r.widget_info(|| WidgetInfo::labeled(egui::Role::Button, cx.on, &b.title));
    if let Some(t) = &b.tap {
        act::tapped(ui, cx, t, &r);
    }
    cx.on = was;
    super::peek::watch(b, true, r.rect, ui, cx);
    super::peek::draw(b, true, ui, cx);
}

fn draw_figure(f: &blocks::Figure, id: &str, ui: &mut Ui, cx: &Cx<'_>) {
    if super::stack::has(f) {
        let own = super::stack::draw(f, FACE_ROW, cx.look.bg(ui), ui, cx, id).width();
        ui.add_space((cx.slot - own).max(0.0));
        return;
    }
    if let Some(src) = f.icon.as_deref().filter(|s| crate::art::is_picture_src(s)) {
        let pic = PicFrame {
            size: Size::Exact(vec2(18.0, 18.0)),
            fit: Fit::Thumb,
            crop: Crop::Contain,
        };
        if let Have::Ready(t) = cx.have(ui, src, &pic) {
            ui.add(pic.image(t, vec2(18.0, 18.0)));
            return;
        }
    }
    cx.art.figure(f, ui);
}

#[cfg(test)]
mod tests {
    use super::hit_runs;

    #[test]
    fn hits_count_characters_sort_merge_and_widen_to_whole_letters() {
        let text = "ab 🚗 e\u{301}xyz";
        let runs: Vec<(&str, bool)> = hit_runs(text, &[[7, 9], [6, 7], [4, 5]]).into_iter().map(|(r, h)| (&text[r], h)).collect();
        assert_eq!(runs, [("ab 🚗", false), (" e\u{301}xy", true), ("z", false)]);
    }
}
