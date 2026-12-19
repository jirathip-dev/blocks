use std::borrow::Cow;
use std::ops::Range;

use blocks_core::{Act, Bar, Block, Row, RowRail, RowTick, Shown, Tone, Toned};
use egui::text::{LayoutJob, TextFormat};
use egui::{
    pos2, vec2, Align, Button, Checkbox, Id, Layout, Rect, Response, RichText, Sense, TextStyle, TextWrapMode, Ui,
    UiBuilder, WidgetInfo,
};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{FACE, FACE_ROW, FACE_TOP, RING, TAP, TILE, TILE_TALL};
use crate::menu;
use crate::picture::{Crop, Fit, Frame as PicFrame, Have, Size};
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Row>> = Some(draw);

mod byline;
mod feed;
mod sources;
mod pair;

pub(super) use feed::list as feed;
pub(super) use sources::{jump, list as sources, pending, JUMP};

const NARROW: f32 = 600.0;
const RAIL_W: f32 = 52.0;

fn draw(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(at) = cx.source.take() {
        return sources::entry(b, at, ui, cx);
    }
    if let Some(mut rail) = cx.rail.take() {
        rail.dots.push(feed::entry(b, rail.tight, ui, cx));
        cx.rail = Some(rail);
        return;
    }
    if let Some(narrow) = cx.pair {
        return pair::draw(b, narrow, ui, cx);
    }
    if let Some(cells) = b.cells.as_deref().filter(|c| !c.is_empty()) {
        return paired(b, cells, ui, cx);
    }
    if cx.tile {
        return tile(b, ui, cx);
    }
    let acts = b.buttons.as_deref().unwrap_or_default();
    let narrow = ui.available_width().min(ui.ctx().content_rect().width()) < NARROW;
    let fold = (narrow && !acts.is_empty()).then(|| ui.make_persistent_id(("row-fold", b.id.as_deref(), &b.title)));
    let folded = fold.is_some_and(|id| ui.data(|d| d.get_temp(id)).unwrap_or(false));
    let own = b.menu.as_deref().unwrap_or_default();
    let list: Cow<'_, [Act]> = if folded { acts.iter().chain(own).cloned().collect() } else { Cow::Borrowed(own) };
    let list = list.as_ref();
    let under = ui.painter().add(egui::Shape::Noop);
    let was = cx.on;
    cx.on &= !super::peek::open(b, false, ui);
    let r = ui
        .scope(|ui| {
            if cx.desktop.and_then(|d| d.profile.rows) == Some(crate::RowLayout::Compact) {
                tighten(ui);
            }
            menu::beside(ui, cx, &b.title, list, b.peek.is_none(), |ui, cx| {
                if let Some((action,id))=cx.desktop.and_then(|d|d.drop_action).zip(b.id.as_deref()).filter(|_|b.actor.is_some()) {
                    act::row_target(ui,cx,b.tap.as_ref(),&b.title,(id,action,b.current==Some(true)),|ui,cx|head(b,fold,ui,cx));
                } else {
                    let tap = b.muted.as_ref().map_or(b.tap.as_ref(), |m| m.tap.as_ref());
                    act::whole(ui, cx, tap, &b.title, |ui, cx| head(b, fold, ui, cx));
                }
            });
        })
        .response;
    cx.on = was;
    super::peek::watch(b, false, r.rect, ui, cx);
    super::peek::draw(b, false, ui, cx);
    let selected = b.current == Some(true);
    let fade = if cx.desktop.is_some() && ui.style().animation_time > 0.0 {
        ui.ctx().animate_bool_with_time(r.id.with("selected"), selected, ui.style().animation_time)
    } else {
        f32::from(selected)
    };
    if fade > 0.0 {
        mark_selected(r.rect, under, fade, ui, cx);
    }
    if selected {
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_selected(true));
    }
    for r in b.rounds.iter().flatten() {
        cx.blocks(ui, r.blocks.as_deref().unwrap_or_default());
    }
}

fn tighten(ui: &mut Ui) {
    ui.spacing_mut().item_spacing.y *= 0.5;
    ui.spacing_mut().button_padding.y *= 0.5;
}

fn mark_selected(rect: egui::Rect, under: egui::layers::ShapeIdx, fade: f32, ui: &Ui, cx: &Cx<'_>) {
    let selection = cx.desktop.and_then(|d| d.profile.selection);
    let fill = match selection {
        Some(crate::SelectionStyle::Neutral | crate::SelectionStyle::Edge) => cx.look.hover(ui),
        _ if cx.desktop.is_some() => cx.look.accent_tint(ui),
        _ => cx.look.hover(ui),
    };
    if selection == Some(crate::SelectionStyle::Edge) {
        let x = if ui.layout().prefer_right_to_left() { rect.right() - 1.0 } else { rect.left() + 1.0 };
        ui.painter().vline(x, rect.y_range(), egui::Stroke::new(2.0, cx.look.link(ui).gamma_multiply(fade)));
    }
    let stroke = if selection == Some(crate::SelectionStyle::Neutral) {
        egui::Stroke::NONE
    } else {
        egui::Stroke::new(1.0, cx.look.line(ui).gamma_multiply(fade))
    };
    ui.painter().set(
        under,
        egui::epaint::RectShape::new(rect, cx.look.control_radius(), fill.gamma_multiply(fade), stroke, egui::StrokeKind::Inside),
    );
}

fn rail(r: &RowRail, stacked: bool, ui: &mut Ui, cx: &Cx<'_>) {
    let label = RichText::new(&r.label).strong().color(cx.look.fg(ui));
    if stacked {
        ui.horizontal_wrapped(|ui| {
            ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
            bidi::label(ui, label);
            if let Some(sub) = r.sub.as_deref().filter(|s| !s.is_empty()) {
                bidi::label(ui, RichText::new(sub).small().color(cx.look.mute(ui)));
            }
        });
    } else {
        ui.allocate_ui_with_layout(vec2(RAIL_W, 0.0), Layout::top_down(Align::Center), |ui| {
            ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
            bidi::label(ui, label);
            if let Some(sub) = r.sub.as_deref().filter(|s| !s.is_empty()) {
                bidi::label(ui, RichText::new(sub).small().color(cx.look.mute(ui)));
            }
        });
    }
}

fn paired(b: &Row, cells: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) {
    let was_tile = std::mem::replace(&mut cx.tile, false);
    let narrow = ui.available_width().min(ui.ctx().content_rect().width()) < NARROW;
    let under = ui.painter().add(egui::Shape::Noop);
    let mut splits: Vec<f32> = vec![];
    let r = ui
        .scope(|ui| {
            if narrow {
                ui.vertical(|ui| {
                    if let Some(rl) = &b.rail {
                        rail(rl, true, ui, cx);
                        ui.separator();
                    }
                    for (i, cell) in cells.iter().enumerate() {
                        if i > 0 {
                            ui.separator();
                        }
                        cx.blocks(ui, std::slice::from_ref(cell));
                    }
                });
            } else {
                let gap = ui.spacing().item_spacing.x;
                ui.horizontal_top(|ui| {
                    if let Some(rl) = &b.rail {
                        rail(rl, false, ui, cx);
                        splits.push(ui.cursor().left() - gap * 0.5);
                    }
                    let col_w = ((ui.available_width() - gap) / 2.0).max(0.0);
                    for (i, cell) in cells.iter().enumerate() {
                        if i > 0 {
                            splits.push(ui.cursor().left() - gap * 0.5);
                        }
                        ui.allocate_ui_with_layout(vec2(col_w, 0.0), Layout::top_down(Align::Min), |ui| {
                            ui.set_width(col_w);
                            cx.blocks(ui, std::slice::from_ref(cell));
                        });
                    }
                });
            }
        })
        .response;
    cx.tile = was_tile;
    let line = egui::Stroke::new(1.0, cx.look.line(ui));
    for x in splits {
        ui.painter().vline(x, r.rect.y_range(), line);
    }
    if b.current == Some(true) {
        let fill = cx.look.hover(ui);
        ui.painter().set(
            under,
            egui::epaint::RectShape::new(r.rect, cx.look.control_radius(), fill, line, egui::StrokeKind::Inside),
        );
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_selected(true));
    }
}

fn rail_icon(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let simple = cx.icon_rail && b.tap.is_some() && b.buttons.is_none() && b.button.is_none()
        && b.subtitle.is_none() && b.value.is_none() && b.tick.is_none() && b.badge.is_none() && b.menu.is_none();
    let figure = b.figure.as_ref().filter(|f| simple && f.icon.as_deref().is_some_and(|i| !i.trim().is_empty()));
    let Some(f) = figure else { return false };
    let mut icon = f.clone();
    icon.tile = Some(blocks_core::FigureTile::Flag(false));
    ui.vertical_centered(|ui| draw_figure(&icon, b.id.as_deref().unwrap_or_default(), ui, cx));
    true
}

fn head(b: &Row, fold: Option<Id>, ui: &mut Ui, cx: &mut Cx<'_>) {
    if cx.desktop.and_then(|d| d.profile.rows).is_some_and(|rows| rows != crate::RowLayout::Byline)
        || !byline::draw(b, ui, cx)
    {
        full_head(b, fold, ui, cx);
    }
}

fn full_head(b: &Row, fold: Option<Id>, ui: &mut Ui, cx: &mut Cx<'_>) {
    if rail_icon(b, ui, cx) {
        return;
    }
    if b.style == Some(blocks_core::RowStyle::Link) {
        ui.spacing_mut().interact_size.y = crate::look::S4;
    }
    ui.horizontal(|ui| {
        ui.set_min_width(ui.available_width());
        if let Some(rl) = &b.rail {
            rail(rl, false, ui, cx);
        }
        if let Some(t) = &b.tick {
            tick(t, &b.title, ui, cx);
        }
        if let Some(f) = &b.figure {
            head_figure(b, f, ui, cx);
        }
        let unread = b.unread == Some(true);
        let wide = if fold.is_none() { b.buttons.as_deref().unwrap_or_default() } else { &[] };
        let has_right = b.value.is_some()
            || b.badge.is_some()
            || b.button.is_some()
            || unread
            || !wide.is_empty()
            || b.swipe.as_ref().is_some_and(|s| !s.is_empty());
        if !has_right {
            left_col(b, fold, ui, cx);
            return;
        }
        ui.with_layout(Layout::right_to_left(Align::Min), |ui| head_end(b, fold, wide, ui, cx));
    });
}

fn head_figure(b: &Row, f: &blocks_core::Figure, ui: &mut Ui, cx: &mut Cx<'_>) {
    let mark = f.avatar.as_deref().filter(|m| {
        b.style == Some(blocks_core::RowStyle::Link) && !m.is_empty() && m.chars().count() <= 2 && !super::stack::has(f)
    });
    if let Some(mark) = mark {
        byline::monogram(ui, mark, mark);
    } else {
        draw_figure(f, b.id.as_deref().unwrap_or_default(), ui, cx);
    }
}

fn head_end(b: &Row, fold: Option<Id>, wide: &[Act], ui: &mut Ui, cx: &mut Cx<'_>) {
    let (look, values, now) = (cx.look, cx.values(), cx.now);
    let text = |s| shown(s, values, now);
    if b.unread == Some(true) {
        dot(ui, cx);
    }
    let tall = ui.spacing().interact_size.y;
    if b.buttons_joined == Some(true) && wide.len() >= 2 {
        joined_actions(ui, cx, wide, tall);
    } else {
        for a in wide.iter().rev() {
            action(ui, cx, a, tall, None);
        }
    }
    let cap = (ui.available_width() * 0.4).max(48.0).min(ui.available_width()).floor();
    for a in b.button.iter().chain(b.swipe.iter().flatten()) {
        row_act(ui, cx, a, cap);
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
        left_col(b, fold, ui, cx);
    });
}

pub(super) fn row_act(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act, cap: f32) {
    let avail = ui.available_rect_before_wrap();
    let left = (avail.right() - cap).max(avail.left()).min(avail.right());
    let max_rect = Rect::from_min_max(pos2(left, avail.top()), avail.right_bottom());
    ui.scope_builder(
        UiBuilder::new()
            .max_rect(max_rect)
            .layout(Layout::right_to_left(Align::Min)),
        |ui| menu::short(ui, cx, a),
    );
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

pub(super) fn changed_dot(ui: &mut Ui, cx: &Cx<'_>) -> Response {
    let (rect, r) = ui.allocate_exact_size(vec2(6.0, 6.0), Sense::hover());
    ui.painter().circle_filled(rect.center(), 3.0, cx.look.lead(ui));
    let name = cx.locale().word("changed");
    r.widget_info(|| WidgetInfo::labeled(egui::Role::Image, true, name));
    r.on_hover_text(name)
}

fn dot(ui: &mut Ui, cx: &Cx<'_>) {
    let tall = ui.text_style_height(&TextStyle::Body);
    let (at, r) = ui.allocate_exact_size(vec2(RING * 4.0, tall), Sense::hover());
    ui.painter().circle_filled(at.center(), RING * 2.0, cx.look.lead(ui));
    r.widget_info(|| WidgetInfo::labeled(egui::Role::Image, true, super::form::word("dot")));
}

fn joined_actions(ui: &mut Ui, cx: &mut Cx<'_>, acts: &[Act], tall: f32) {
    let len = acts.len();
    let mut focused: Option<(Rect, egui::CornerRadius)> = None;
    let mut seams = Vec::with_capacity(len.saturating_sub(1));
    let group = ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = 0.0;
        let mut drawn = 0usize;
        for (i, a) in acts.iter().enumerate() {
            let before = ui.cursor().left();
            if let Some((rect, rad)) = action(ui, cx, a, tall, Some((i == 0, i + 1 == len))) {
                focused = Some((rect, rad));
            }
            let after = ui.cursor().left();
            if (after - before).abs() > 0.5 {
                if drawn > 0 {
                    seams.push(before);
                }
                drawn += 1;
            }
        }
    });
    let edge = egui::Stroke::new(1.0, cx.look.edge(ui));
    for x in seams {
        ui.painter().vline(x, group.response.rect.y_range(), edge);
    }
    ui.painter()
        .rect_stroke(group.response.rect, cx.look.radius(), edge, egui::StrokeKind::Inside);
    if let Some((rect, rad)) = focused {
        crate::kbd::focus_ring(ui, cx, rect, rad);
    }
}

fn action(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    a: &Act,
    tall: f32,
    joined: Option<(bool, bool)>,
) -> Option<(Rect, egui::CornerRadius)> {
    let sends = act::sends(a);
    let on = cx.act_on(sends);
    let active = a.pressed == Some(true);
    let glyph = a.icon.as_deref().map(|i| act::glyph(i).unwrap_or(i));
    let keys = if glyph.is_none() { a.kbd.as_deref().unwrap_or_default() } else { &[] };
    let mut text = RichText::new(glyph.unwrap_or(&a.label));
    if a.tone == Some(Tone::Bad) {
        text = text.color(cx.look.tone(ui, Some(&Tone::Bad)));
    } else if active {
        text = text.strong().color(cx.look.fg(ui));
    }
    let side = if glyph.is_some() { tall } else { 0.0 };
    let kw = crate::kbd::caps_width(ui, keys);
    let mut b = if kw > 0.0 {
        use egui::AtomExt;
        Button::new((bidi::text(ui, text), "".atom_size(vec2(kw + 6.0, 0.0)))).min_size(vec2(side, tall))
    } else {
        Button::new(bidi::text(ui, text)).min_size(vec2(side, tall))
    };
    let base = cx.look.radius();
    let corner = joined.map_or(base, |(f, l)| crate::kbd::corner_for(base, f, l));
    b = b.corner_radius(corner);
    if joined.is_some() {
        b = b.stroke(egui::Stroke::NONE);
    }
    if active {
        b = b.fill(cx.look.edge(ui));
    }
    let mut r = act::pressed(ui, cx, Some(sends.unwrap_or(&a.label)), on, sends, b);
    if !keys.is_empty() {
        let tone = if a.tone == Some(Tone::Bad) {
            crate::kbd::KbdTone::Destructive
        } else {
            crate::kbd::KbdTone::Plain
        };
        let pad = ui.spacing().button_padding.x;
        crate::kbd::paint_caps_right(ui, cx, pos2(r.rect.right() - pad, r.rect.center().y), keys, tone);
    }
    if let Some(p) = a.pressed {
        ui.ctx().accesskit_node_builder(r.id, |n| {
            n.set_toggled(if p {
                egui::accesskit::Toggled::True
            } else {
                egui::accesskit::Toggled::False
            });
        });
    }
    if glyph.is_some() {
        let said = a.label.clone();
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said));
        r = r.on_hover_text(bidi::text(ui, &a.label));
    }
    let focused = r.has_focus().then_some((r.rect, corner));
    if r.clicked() {
        act::run(ui, cx, a);
    }
    focused
}

fn line_width(ui: &Ui, acts: &[Act]) -> f32 {
    let pad = ui.spacing().button_padding.x * 2.0;
    let gap = ui.spacing().item_spacing.x;
    let one = |a: &Act| {
        if a.icon.is_some() {
            return TAP;
        }
        let text = bidi::text(ui, &a.label);
        let kw = crate::kbd::caps_width(ui, a.kbd.as_deref().unwrap_or_default());
        text.into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Button).size().x
            + pad
            + if kw > 0.0 { kw + 6.0 } else { 0.0 }
    };
    acts.iter().map(|a| one(a) + gap).sum::<f32>() - gap
}

fn under(b: &Row, id: Id, ui: &mut Ui, cx: &mut Cx<'_>) {
    let acts = b.buttons.as_deref().unwrap_or_default();
    let fits = line_width(ui, acts) <= ui.available_width();
    if ui.data(|d| d.get_temp(id)) != Some(!fits) {
        ui.data_mut(|d| d.insert_temp(id, !fits));
        ui.ctx().request_repaint();
    }
    if fits {
        ui.add_space(4.0);
        if b.buttons_joined == Some(true) && acts.len() >= 2 {
            joined_actions(ui, cx, acts, TAP);
        } else {
            ui.horizontal(|ui| {
                for a in acts {
                    action(ui, cx, a, TAP, None);
                }
            });
        }
    }
}

fn left_col(b: &Row, fold: Option<Id>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.vertical(|ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        let ink = if b.muted.is_some() {
            look.mute(ui)
        } else if b.style == Some(blocks_core::RowStyle::Link) {
            look.link(ui)
        } else {
            look.fg(ui)
        };
        let title = RichText::new(&b.title).color(ink);
        let changed = b.changed == Some(true);
        if b.key.is_some() || changed {
            ui.horizontal(|ui| {
                ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
                if let Some(k) = &b.key {
                    bidi::label(ui, RichText::new(k).color(look.mute(ui)));
                }
                bidi::label(ui, title);
                if changed {
                    changed_dot(ui, cx);
                }
            });
        } else {
            bidi::label(ui, title);
        }
        if let Some(s) = &b.subtitle {
            ui.add_space(2.0);
            toned(ui, cx, s);
        }
        for m in b.meta.iter().flatten() {
            ui.scope(|ui| {
                ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
                toned(ui, cx, m);
            });
        }
        if let Some(c) = b.badges.as_deref().filter(|c| !c.is_empty()) {
            ui.add_space(2.0);
            super::card::chips(c, ui, cx);
        }
        if let Some(id) = fold {
            under(b, id, ui, cx);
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
    blocks_core::hit_runs(spans, text.len())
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

fn draw_figure(f: &blocks_core::Figure, id: &str, ui: &mut Ui, cx: &Cx<'_>) {
    if super::stack::has(f) {
        let own = super::stack::draw(f, FACE_ROW, cx.look.bg(ui), ui, cx, id).width();
        ui.add_space((cx.slot - own).max(0.0));
        return;
    }
    if cx.art.figure(f, ui) {
        return;
    }
    if f.avatar.as_deref().map(str::trim).is_none_or(str::is_empty)
        && super::craft::draw_figure_tile(ui, cx, f, super::craft::ROW_TILE, super::craft::ICON_SM)
    {
        return;
    }
    if let Some(src) = f.avatar.as_deref().map(str::trim).filter(|s| crate::art::is_picture_src(s)) {
        let size = vec2(FACE, FACE);
        let pic = PicFrame {
            size: Size::Exact(size),
            fit: Fit::Thumb,
            crop: Crop::Cover,
        };
        let have = cx.have(ui, src, &pic);
        let (rect, _) = ui.allocate_exact_size(size, Sense::hover());
        if let Have::Ready(t) = have {
            pic.image(t, rect.size()).corner_radius(FACE / 2.0).paint_at(ui, rect);
        } else {
            ui.painter().circle_filled(rect.center(), FACE / 2.0, cx.look.card(ui));
        }
    }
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
