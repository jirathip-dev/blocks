use std::time::Duration;

use blocks_core::{format_duration_ms, item_glyph, Tone, Tool, ToolKind, ToolState, TraceItem, TraceItemState};
use egui::{
    pos2, vec2, Align, Align2, Color32, CursorIcon, Frame, Id, Label, Layout, Margin, Rect, RichText, Role, Sense,
    Shape, Stroke, TextStyle, TextWrapMode, Ui, UiBuilder, WidgetInfo,
};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{MARK, TAP};

use super::trace::{code_box, elapsed_ms, CodeBoxArgs};

pub(super) const DRAW: Option<Draw<Tool>> = Some(draw);

const LINES: f32 = 12.0;
const NAME_SHARE: f32 = 0.4;
const GLYPH_W: f32 = 16.0;

fn draw(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>) {
    cx.prose = blocks_core::theme::ProseRole::Compact;
    super::settle::or(ui, cx, b.settled.as_ref(), b.id.as_deref(), |ui, cx| full(b, ui, cx));
}

fn full(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    if b.state == ToolState::Running {
        ui.ctx().accesskit_node_builder(ui.unique_id(), egui::accesskit::Node::set_busy);
        if b.since.is_some() && !look.still {
            ui.ctx().request_repaint_after(Duration::from_secs(1));
        }
    }
    let in_trace = cx.in_trace;
    let kind = b.kind.as_ref().unwrap_or(&ToolKind::Tool);
    let edge = if b.state == ToolState::Failed {
        look.tone(ui, Some(&Tone::Bad))
    } else {
        look.line(ui)
    };
    let frame = if in_trace {
        Frame::new().fill(Color32::TRANSPARENT).stroke(Stroke::NONE)
    } else {
        Frame::new()
            .fill(look.card(ui))
            .stroke(Stroke::new(1.0, edge))
            .corner_radius(look.radius())
    };
    let resp = frame.show(ui, |ui| {
        ui.set_width(ui.available_width());
        match kind {
            ToolKind::Source => source_step(b, ui, cx),
            ToolKind::Thought => thought_step(b, ui, cx, in_trace),
            ToolKind::Plan => plan_step(b, ui, cx, in_trace),
            ToolKind::Tool | ToolKind::Other(_) => standard_step(b, ui, cx, in_trace),
        }
    });
    if in_trace && b.state == ToolState::Failed {
        let r = resp.response.rect;
        let bar = Rect::from_min_max(r.min, pos2(r.min.x + MARK, r.max.y));
        ui.painter().rect_filled(bar, 0.0, look.tone(ui, Some(&Tone::Bad)));
    }
}

fn step_key(b: &Tool, ui: &Ui) -> Id {
    b.id.as_deref()
        .map_or_else(|| ui.scope_id().with("open"), |id| Id::unique(("tool-open", id)))
}

fn duration_text(b: &Tool, cx: &Cx<'_>) -> Option<String> {
    if let Some(ms) = b.duration_ms {
        return Some(format_duration_ms(ms));
    }
    if b.state == ToolState::Running {
        return b
            .since
            .as_deref()
            .and_then(|iso| elapsed_ms(cx.now, iso))
            .map(format_duration_ms);
    }
    None
}

fn nested_blocks(blocks: &[blocks_core::Block], ui: &mut Ui, cx: &mut Cx<'_>, in_trace: bool) {
    if blocks.is_empty() {
        return;
    }
    let prev_trace = cx.in_trace;
    let prev_src = cx.source_idx;
    cx.in_trace = false;
    cx.source_idx = None;
    let left = if in_trace { 36 } else { 12 };
    Frame::new()
        .inner_margin(Margin { left, right: 12, top: 0, bottom: 8 })
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            cx.blocks(ui, blocks);
        });
    cx.in_trace = prev_trace;
    cx.source_idx = prev_src;
}

fn standard_step(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>, in_trace: bool) {
    let key = step_key(b, ui);
    let fold = b.body.is_some() || b.blocks.is_some();
    let open = fold && ui.data(|d| d.get_temp::<bool>(key)).unwrap_or_default();
    let sum = b.summary.as_deref().unwrap_or_default();
    if head(b, ui, cx, (fold, open, true, in_trace), sum) {
        ui.data_mut(|d| d.insert_temp(key, !open));
        ui.ctx().request_repaint();
    }
    if !open {
        return;
    }
    if let Some(body) = b.body.as_deref() {
        tool_body(b, body, key, ui, cx, in_trace);
    }
    nested_blocks(b.blocks.as_deref().unwrap_or_default(), ui, cx, in_trace);
}

fn thought_step(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>, in_trace: bool) {
    let key = step_key(b, ui);
    let body = b.body.as_deref().filter(|s| !s.is_empty());
    let blocks = b.blocks.as_deref().unwrap_or_default();
    let fold = body.is_some() || !blocks.is_empty();
    let default_open = body.is_some() && blocks.is_empty();
    let open = fold && ui.data(|d| d.get_temp::<bool>(key)).unwrap_or(default_open);
    let sum = b.summary.as_deref().unwrap_or_default();
    if head(b, ui, cx, (fold, open, false, in_trace), sum) {
        ui.data_mut(|d| d.insert_temp(key, !open));
        ui.ctx().request_repaint();
    }
    if !open {
        return;
    }
    if let Some(body) = body {
        Frame::new()
            .inner_margin(Margin { left: 36, right: 12, top: 0, bottom: 6 })
            .show(ui, |ui| {
                ui.set_width(ui.available_width());
                bidi::para(ui, RichText::new(body).small().color(cx.look.mute(ui)));
            });
    }
    nested_blocks(blocks, ui, cx, in_trace);
}

fn plan_step(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>, in_trace: bool) {
    let key = step_key(b, ui);
    let items = b.items.as_deref().unwrap_or_default();
    let done = items.iter().filter(|it| it.state == TraceItemState::Done).count();
    let auto = if items.is_empty() {
        b.summary.as_deref().unwrap_or_default().to_string()
    } else {
        format!("{done}/{}", items.len())
    };
    head(b, ui, cx, (false, false, false, in_trace), &auto);
    if !items.is_empty() {
        Frame::new()
            .inner_margin(Margin { left: 36, right: 12, top: 0, bottom: 6 })
            .show(ui, |ui| {
                ui.set_width(ui.available_width());
                for item in items {
                    plan_item(item, ui, cx);
                }
            });
    }
    if let Some(body) = b.body.as_deref() {
        tool_body(b, body, key, ui, cx, in_trace);
    }
    nested_blocks(b.blocks.as_deref().unwrap_or_default(), ui, cx, in_trace);
}

fn plan_item(item: &TraceItem, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let mark_color = match item.state {
        TraceItemState::Done | TraceItemState::Running => look.tone(ui, Some(&Tone::Ok)),
        TraceItemState::Failed => look.tone(ui, Some(&Tone::Bad)),
        TraceItemState::Todo | TraceItemState::Other(_) => look.mute(ui),
    };
    let text_color = if item.state == TraceItemState::Todo {
        look.mute(ui)
    } else {
        look.fg(ui)
    };
    ui.horizontal_top(|ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        bidi::label(ui, RichText::new(item_glyph(&item.state)).small().strong().color(mark_color));
        bidi::para(ui, RichText::new(&item.label).small().color(text_color));
    });
}

fn source_step(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let (rect, _) = ui.allocate_exact_size(vec2(ui.available_width(), TAP), Sense::hover());
    let inner = rect.shrink2(vec2(12.0, 0.0));
    let idx = cx.source_idx.unwrap_or(1);
    let mut row = ui.new_child(UiBuilder::new().max_rect(inner).layout(Layout::left_to_right(Align::Center)));
    let (badge, _) = row.allocate_exact_size(vec2(GLYPH_W, GLYPH_W), Sense::hover());
    row.painter().circle_filled(badge.center(), GLYPH_W / 2.0, look.card(ui));
    row.painter()
        .circle_stroke(badge.center(), GLYPH_W / 2.0, Stroke::new(1.0, look.edge(ui)));
    row.painter().text(
        badge.center(),
        Align2::CENTER_CENTER,
        idx.to_string(),
        TextStyle::Small.resolve(row.style()),
        look.mute(ui),
    );
    let quiet = |ui: &mut Ui, t: RichText| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
        let t = bidi::text(ui, t);
        ui.add(Label::new(t).truncate().selectable(false))
    };
    row.with_layout(Layout::right_to_left(Align::Center), |ui| {
        if b.tap.is_some() {
            quiet(ui, RichText::new("↗").small().color(look.mute(ui)));
        }
        ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
            quiet(ui, RichText::new(&b.name).small().strong().color(look.link(ui)));
            if let Some(sum) = b.summary.as_deref().filter(|s| !s.is_empty()) {
                quiet(ui, RichText::new(sum).small().color(look.mute(ui)));
            }
        });
    });
    let Some(tap) = &b.tap else {
        return;
    };
    let r = ui
        .interact(rect, ui.scope_id().with("src"), Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand);
    if cx.on && r.hovered() {
        ui.painter().rect_filled(rect, look.radius(), look.hover(ui).gamma_multiply(0.35));
    }
    let role = if tap.url.is_some() { Role::Link } else { Role::Button };
    r.widget_info(|| WidgetInfo::labeled(role, cx.on, &b.name));
    if let Some(me) = cx.me {
        cx.rec.tap(me, rect, cx.on);
    }
    if r.clicked() && cx.on {
        act::tap(ui, cx, tap);
    }
}

fn tool_body(b: &Tool, body: &str, key: Id, ui: &mut Ui, cx: &Cx<'_>, in_trace: bool) {
    let lines = body.split('\n').count();
    let tall = (lines > 12).then(|| ui.text_style_height(&TextStyle::Monospace) * LINES);
    let args = CodeBoxArgs {
        label: Some("output"),
        shown: body,
        full: body,
        key: key.with("body"),
        salt: 0,
        highlight: b.highlight.as_deref(),
        metrics: None,
        failed: b.state == ToolState::Failed,
        max_height: tall,
        framed: in_trace,
        caret: false,
        runs: None,
        gutter: None,
    };
    if in_trace {
        Frame::new()
            .inner_margin(Margin { left: 36, right: 12, top: 0, bottom: 6 })
            .show(ui, |ui| {
                ui.set_width((ui.available_width()).max(0.0));
                code_box(&args, ui, cx);
            });
    } else {
        code_box(&args, ui, cx);
    }
}

fn head(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>, (fold, open, mono, in_trace): (bool, bool, bool, bool), summary: &str) -> bool {
    let look = cx.look;
    let (rect, _) = ui.allocate_exact_size(vec2(ui.available_width(), TAP), Sense::hover());
    let pad = if in_trace { 12.0 } else { ui.spacing().button_padding.x };
    let inner = rect.shrink2(vec2(pad, 0.0));
    let toned = state_color(b, ui, cx, in_trace);
    let quiet = |ui: &mut Ui, t: RichText| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
        let t = bidi::text(ui, t);
        ui.add(Label::new(t).truncate().selectable(false))
    };
    let mut row = ui.new_child(UiBuilder::new().max_rect(inner).layout(Layout::left_to_right(Align::Center)));
    mark(b, &mut row, toned, in_trace, look.card(ui));
    row.scope(|ui| {
        ui.set_max_width(inner.width() * NAME_SHARE);
        let title = if mono {
            RichText::new(&b.name).monospace().strong().color(look.fg(ui))
        } else {
            RichText::new(&b.name).strong().color(look.fg(ui))
        };
        quiet(ui, title);
    });
    let dur = duration_text(b, cx);
    row.with_layout(Layout::right_to_left(Align::Center), |ui| {
        if fold {
            quiet(ui, RichText::new(if open { "⌄" } else { "›" }).monospace().color(look.mute(ui)));
        }
        if let Some(d) = dur.as_deref() {
            quiet(ui, RichText::new(d).small().color(look.mute(ui)));
        }
        let color = if b.state == ToolState::Failed {
            toned
        } else {
            look.mute(ui)
        };
        ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
            quiet(ui, RichText::new(summary).color(color));
        });
    });
    fold && head_click(b, ui, cx, rect, open)
}

fn head_click(b: &Tool, ui: &mut Ui, cx: &mut Cx<'_>, rect: Rect, open: bool) -> bool {
    let look = cx.look;
    let r = ui
        .interact(rect, ui.scope_id().with("head"), Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand);
    if cx.on && r.hovered() {
        ui.painter().rect_filled(rect, look.radius(), look.hover(ui).gamma_multiply(0.35));
    }
    r.widget_info(|| WidgetInfo::selected(Role::Button, cx.on, open, &b.name));
    if let Some(me) = cx.me {
        cx.rec.tap(me, rect, cx.on);
    }
    r.clicked() && cx.on
}

fn state_color(b: &Tool, ui: &Ui, cx: &Cx<'_>, in_trace: bool) -> Color32 {
    let tone = match b.state {
        ToolState::Running => Some(Tone::Ok),
        ToolState::Done if in_trace => return cx.look.mute(ui),
        ToolState::Done => None,
        ToolState::Failed => Some(Tone::Bad),
        ToolState::Other(_) => Some(Tone::Mute),
    };
    cx.look.tone(ui, tone.as_ref())
}

fn mark(b: &Tool, ui: &mut Ui, color: Color32, in_trace: bool, card: Color32) {
    let side = if in_trace {
        GLYPH_W
    } else {
        ui.text_style_height(&TextStyle::Body)
    };
    let (rect, _) = ui.allocate_exact_size(vec2(side, side), Sense::hover());
    let painter = ui.painter();
    if in_trace {
        painter.circle_filled(rect.center(), side / 2.0, card);
    }
    let kind = b.kind.as_ref().unwrap_or(&ToolKind::Tool);
    if b.state == ToolState::Done && matches!(kind, ToolKind::Thought | ToolKind::Plan) {
        let glyph = if *kind == ToolKind::Thought { "◦" } else { "☑" };
        let font = TextStyle::Small.resolve(ui.style());
        painter.text(rect.center(), Align2::CENTER_CENTER, glyph, font, color);
        return;
    }
    let at = |x: f32, y: f32| rect.lerp_inside(vec2(x, y));
    let pen = Stroke::new(MARK / 2.0, color);
    match b.state {
        ToolState::Running => {
            let font = TextStyle::Monospace.resolve(ui.style());
            painter.text(rect.center(), Align2::CENTER_CENTER, "↻", font, color);
        }
        ToolState::Done => {
            painter.add(Shape::line(vec![at(0.2, 0.55), at(0.42, 0.75), at(0.8, 0.3)], pen));
        }
        ToolState::Failed => {
            painter.line_segment([at(0.25, 0.25), at(0.75, 0.75)], pen);
            painter.line_segment([at(0.75, 0.25), at(0.25, 0.75)], pen);
        }
        ToolState::Other(_) => {
            painter.circle_filled(rect.center(), side / 8.0, color);
        }
    }
}
