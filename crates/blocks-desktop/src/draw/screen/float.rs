use std::time::Duration;

use blocks_core::{Block, Fields, Figure, HeaderLook, Screen};
use egui::{
    pos2, vec2, Align, Align2, Button, CornerRadius, FontId, Frame, Id, Layout, Margin, Pos2, Rect, RichText,
    ScrollArea, TextStyle, TextWrapMode, Ui, UiBuilder,
};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::draw::fade::{self, FadeEdges, FollowAnchor};
use crate::look::TAP;
use crate::menu;

const HEAD: f32 = 88.0;
const FADE_PHONE: f32 = 72.0;
const FADE_WIDE: f32 = 64.0;
const IDLE: f64 = 0.24;
const WIDE: f32 = 600.0;
const COMPACT: f32 = 36.0;
const SINGLE_PHONE: f32 = 40.0;

pub(super) fn floating(b: &Screen) -> bool {
    b.header.as_ref().is_some_and(|h| matches!(h.look, Some(HeaderLook::Floating)))
}

pub(super) fn draw(b: &Screen, ui: &mut Ui, cx: &mut Cx<'_>) {
    let all = b.blocks.as_deref().unwrap_or_default();
    scroll_viewport(b, all, true, ui, cx);
}

pub(super) fn draw_follow(b: &Screen, all: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) {
    scroll_viewport(b, all, false, ui, cx);
}

fn scroll_viewport(b: &Screen, all: &[Block], is_float: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let follows = b.follows();
    let follow_key = ui.scope_id().with(("follow-anchor", is_float));
    let start_following = !b.at.as_deref().is_some_and(|id| fade::has_message(all, id));
    let mut anchor = follows.then(|| {
        ui.data_mut(|d| d.get_temp::<FollowAnchor>(follow_key))
            .unwrap_or_else(|| FollowAnchor::new(start_following))
    });
    let mut area = ScrollArea::vertical()
        .id_salt(if is_float { "float" } else { "follow" })
        .auto_shrink([false, false])
        .stick_to_bottom(anchor.as_ref().is_some_and(|a| a.following));
    if let Some(y) = anchor.as_mut().and_then(|a| a.pending_offset.take()) {
        area = area.vertical_scroll_offset(y);
    }
    let start_out = cx.drawn_len();
    let was_sent = cx.sent;
    cx.sent = false;
    let shown = area.show(ui, |ui| {
        let origin_y = ui.cursor().top();
        if is_float {
            ui.add_space(HEAD);
        }
        super::body(b, all, ui, cx);
        if let Some(f) = &b.footer {
            super::footer(f, ui, cx);
        }
        origin_y
    });
    let origin_y = shown.inner;
    let view = shown.inner_rect;
    let offset = shown.state.clamped_offset().y;
    let content_h = shown.content_size.y;
    let edges = FadeEdges::compute(offset, view.height(), content_h);
    let top_depth = if is_float {
        if view.width() < WIDE { FADE_PHONE } else { FADE_WIDE }
    } else {
        fade::DEPTH
    };
    fade::paint_y(ui, view, edges, top_depth, fade::DEPTH, cx.look.bg(ui));
    if let Some(a) = anchor.as_mut() {
        apply_follow(a, all, start_out, is_float, (view, origin_y, offset, content_h), ui, cx);
    }
    if is_float {
        let rest = resting(ui, shown.id, offset);
        let strip = Rect::from_min_size(view.min, vec2(view.width(), HEAD));
        ui.scope_builder(UiBuilder::new().max_rect(strip), |ui| chrome(b, rest, ui, cx));
    }
    if cx.sent {
        if let Some(a) = anchor.as_mut() {
            a.jump();
            a.pending_offset = Some((content_h - view.height()).max(0.0));
            ui.ctx().request_repaint();
        }
    }
    cx.sent = was_sent;
    if let Some(a) = anchor {
        ui.data_mut(|d| d.insert_temp(follow_key, a));
    }
}

fn apply_follow(
    a: &mut FollowAnchor,
    scroll: &[Block],
    start_out: usize,
    is_float: bool,
    geom: (Rect, f32, f32, f32),
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) {
    let (view, origin_y, offset, content_h) = geom;
    let overflow = content_h - view.height() > fade::EPS;
    a.on_content(fade::stream_signature(scroll), overflow);
    let spans = cx.drawn_spans(start_out);
    let anchor_top = view.top() + if is_float { HEAD } else { 0.0 };
    let target = if let Some(compensated) = a.compensate_paused(&spans, origin_y, offset, view.height(), content_h) {
        Some(compensated)
    } else {
        let pin = a.step_scroll(offset, view.height(), content_h);
        a.record_visible(&spans, origin_y, anchor_top);
        pin.filter(|t| (t - offset).abs() > 0.5)
    };
    if !a.following && overflow && fade::jump_pill(view, a.unread, ui, cx) {
        a.jump();
        a.pending_offset = Some((content_h - view.height()).max(0.0));
        ui.ctx().request_repaint();
    } else if let Some(next) = target {
        a.pending_offset = Some(next);
        ui.ctx().request_repaint();
    }
}

fn resting(ui: &Ui, id: Id, y: f32) -> bool {
    let now = ui.input(|i| i.time);
    let key = id.with("moved");
    let (was, at) = ui
        .data(|d| d.get_temp::<(f32, f64)>(key))
        .unwrap_or((y, f64::NEG_INFINITY));
    let at = if (y - was).abs() > 0.5 { now } else { at };
    ui.data_mut(|d| d.insert_temp(key, (y, at)));
    let idle = now - at;
    if idle < IDLE {
        ui.ctx().request_repaint_after(Duration::from_secs_f64(IDLE - idle));
    }
    y <= 8.0 || idle >= IDLE
}

fn chrome(b: &Screen, rest: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let strip = ui.max_rect();
    let narrow = strip.width() < WIDE;
    let hit = if narrow { TAP } else { COMPACT };
    let top = strip.shrink2(vec2(8.0, 6.0));
    let figs = b.header.as_ref().and_then(|h| h.figures.as_deref()).unwrap_or_default();
    let low = figures(b, figs, narrow, ui, cx, pos2(strip.center().x, top.top()));
    pill(b, rest, low, ui, cx);
    ui.scope_builder(
        UiBuilder::new().max_rect(top).layout(Layout::left_to_right(Align::Min)),
        |ui| {
            round(ui, hit);
            if let Some(back) = &b.back {
                back_button(back, hit, ui, cx);
            }
            ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
                for a in b.actions.iter().flatten().rev() {
                    menu::act(ui, cx, a);
                }
            });
        },
    );
}

fn round(ui: &mut Ui, hit: f32) {
    let w = &mut ui.visuals_mut().widgets;
    for s in [&mut w.inactive, &mut w.hovered, &mut w.active, &mut w.open] {
        s.corner_radius = CornerRadius::same(255);
    }
    ui.spacing_mut().interact_size = vec2(hit, hit);
    ui.spacing_mut().button_padding = vec2(12.0, 8.0);
}

fn back_button(back: &str, hit: f32, ui: &mut Ui, cx: &mut Cx<'_>) {
    let on = cx.act_on(Some("back"));
    let b = Button::new(bidi::text(ui, "\u{2039}")).min_size(vec2(hit, hit));
    let r = act::pressed(ui, cx, Some("back"), on, Some("back"), b);
    let name = back.to_owned();
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
    if r.on_hover_text(bidi::text(ui, back)).clicked() {
        act::send(cx, "back", Fields::new());
    }
}

fn figures(b: &Screen, figs: &[Figure], narrow: bool, ui: &Ui, cx: &Cx<'_>, at: Pos2) -> f32 {
    let single = if narrow { SINGLE_PHONE } else { COMPACT };
    let (d, step) = if figs.len() > 1 { (32.0, 22.0) } else { (single, 0.0) };
    let shown = figs.iter().take(3);
    let wide = d + shown.clone().skip(1).map(|_| step).sum::<f32>();
    let (mut x, y) = (at.x - wide / 2.0 + d / 2.0, at.y + d / 2.0);
    let (bg, title) = (cx.look.bg(ui), b.title.as_deref().unwrap_or_default());
    for f in shown {
        let said = f.avatar.as_deref().filter(|a| !a.is_empty() && !a.contains(['/', '.', ':']));
        let word = said.unwrap_or(title);
        let (fill, ink) = crate::art::coat_palette(f.coat.as_deref(), word);
        let initial: String = word.chars().take(1).flat_map(char::to_uppercase).collect();
        let c = pos2(x, y);
        ui.painter().circle_filled(c, d / 2.0 + 2.0, bg);
        ui.painter().circle_filled(c, d / 2.0, fill);
        ui.painter()
            .text(c, Align2::CENTER_CENTER, initial, FontId::proportional(d * 0.42), ink);
        x += step;
    }
    if figs.is_empty() { at.y } else { at.y + d }
}

fn pill(b: &Screen, rest: bool, top: f32, ui: &mut Ui, cx: &Cx<'_>) {
    let Some(t) = &b.title else { return };
    let k = ui.ctx().animate_bool_with_time(ui.scope_id().with("pill"), rest, 0.18);
    let rise = if cx.look.still { 0.0 } else { (1.0 - k) * 6.0 };
    let look = cx.look;
    let said = RichText::new(t).small().strong().color(look.fg(ui));
    let wide = bidi::text(ui, said.clone())
        .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body)
        .size()
        .x
        + 26.0;
    let strip = ui.max_rect();
    let left = (strip.center().x - wide / 2.0).max(strip.left());
    let at = Rect::from_min_max(pos2(left, top + 4.0 - rise), pos2(strip.right().min(left + wide), strip.bottom()));
    ui.scope_builder(
        UiBuilder::new().max_rect(at).layout(Layout::left_to_right(Align::Min)),
        |ui| {
            ui.multiply_opacity(k);
            ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
            look.floating(ui)
                .unwrap_or_else(|| Frame::new().fill(look.card(ui)).stroke((1.0, look.edge(ui))))
                .corner_radius(CornerRadius::same(255))
                .inner_margin(Margin::symmetric(12, 3))
                .show(ui, |ui| bidi::label(ui, said));
        },
    );
}
