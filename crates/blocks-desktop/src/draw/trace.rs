use std::time::Duration;

use blocks_core::syntax::Run;
use blocks_core::theme::ProseMetrics;
use blocks_core::{highlight_set, Block, Tone, ToolKind};
use egui::emath::Numeric;
use egui::{
    pos2, text::LayoutJob, vec2, Align, Button, Color32, CursorIcon, FontSelection, Frame, Id, Label, Layout, Margin,
    Rect, RichText, Role, ScrollArea, Sense, Shape, Stroke, TextStyle, TextWrapMode, Ui, UiBuilder, WidgetInfo,
    WidgetText,
};

use crate::bidi;
use crate::cx::Cx;
use crate::look::{Look, MARK, TAP};

const COPIED: f64 = 1.5;
const WASH: f32 = 0.16;
const GLYPH_W: f32 = 16.0;
const RAIL_PAD: f32 = 12.0;

pub(super) struct CodeBoxArgs<'a> {
    pub(super) label: Option<&'a str>,
    pub(super) shown: &'a str,
    pub(super) full: &'a str,
    pub(super) key: Id,
    pub(super) salt: usize,
    pub(super) highlight: Option<&'a [u32]>,
    pub(super) metrics: Option<&'a ProseMetrics>,
    pub(super) failed: bool,
    pub(super) max_height: Option<f32>,
    pub(super) framed: bool,
    pub(super) caret: bool,
    pub(super) runs: Option<&'a [Vec<Run>]>,
    pub(super) gutter: Option<CodeGutter>,
}

#[derive(Clone, Copy)]
pub(super) struct CodeGutter {
    pub(super) first: u64,
    pub(super) digits: usize,
    pub(super) tap: bool,
    pub(super) mark: Option<u64>,
}

const PHONE: f32 = 600.0;

pub(super) fn pad_i8(v: f64) -> i8 {
    format!("{:.0}", v.round().clamp(0.0, 127.0)).parse().unwrap_or(8)
}

fn mono_rich(text: &str, color: Color32, metrics: Option<&ProseMetrics>) -> RichText {
    let base = RichText::new(text).monospace().color(color);
    match metrics {
        Some(m) => base
            .size(f32::from_f64(m.code_size))
            .line_height(Some(f32::from_f64(m.code_line_height))),
        None => base,
    }
}

pub(super) fn elapsed_ms(now: f64, iso: &str) -> Option<u64> {
    let start = crate::text::unix(iso)?;
    let ms = ((now - start).max(0.0) * 1000.0).round();
    format!("{ms:.0}").parse().ok()
}

pub(super) fn caret(ui: &mut Ui, look: &Look) {
    let tall = ui.text_style_height(&TextStyle::Body);
    let (rect, _) = ui.allocate_exact_size(vec2(tall / 2.0, tall), Sense::hover());
    let shown = look.still || ui.input(|i| i.time).rem_euclid(1.0) < 0.5;
    if shown {
        let fg = ui.visuals().override_text_color.unwrap_or_else(|| look.fg(ui));
        ui.painter().rect_filled(rect, 0.0, fg);
    }
    if !look.still {
        ui.ctx().request_repaint_after(Duration::from_millis(500));
    }
}

fn unwrapped_width(ui: &Ui, text: &str, color: Color32, metrics: Option<&ProseMetrics>) -> f32 {
    text.split('\n')
        .map(|line| {
            bidi::text(ui, mono_rich(line, color, metrics))
                .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Monospace)
                .size()
                .x
        })
        .fold(0.0_f32, f32::max)
}

pub(super) fn code_box(args: &CodeBoxArgs<'_>, ui: &mut Ui, cx: &Cx<'_>) -> Option<u64> {
    let look = cx.look;
    let copy_id = args.key.with("copied");
    let wrap_id = args.key.with("wrap");
    let now = ui.input(|i| i.time);
    let since = ui
        .data(|d| d.get_temp::<f64>(copy_id))
        .map(|t| now - t)
        .filter(|s| (0.0..COPIED).contains(s));
    if let Some(s) = since {
        ui.ctx().request_repaint_after(Duration::from_secs_f64(COPIED - s));
    }
    let fg = ui.visuals().override_text_color.unwrap_or_else(|| look.fg(ui));
    let pad_inline = args.metrics.map_or(10.0, |m| f32::from_f64(m.code_pad_inline));
    let avail = (ui.available_width() - pad_inline * 2.0).max(0.0);
    let need = unwrapped_width(ui, args.shown, fg, args.metrics);
    let over = avail > 0.0 && need > avail + 1.0;
    let mut wrapped = ui.data(|d| d.get_temp::<bool>(wrap_id)).unwrap_or_default();
    if !over && wrapped {
        wrapped = false;
        ui.data_mut(|d| d.insert_temp(wrap_id, false));
    }
    let frame = if args.framed {
        Frame::group(ui.style())
            .fill(look.card(ui))
            .stroke((1.0, look.edge(ui)))
            .corner_radius(look.radius())
            .inner_margin(Margin::ZERO)
    } else {
        Frame::new()
            .fill(look.bg(ui))
            .stroke(Stroke::NONE)
            .inner_margin(Margin::ZERO)
    };
    frame
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            code_header(args, ui, cx, (copy_id, wrap_id), (since.is_some(), over, wrapped, now));
            ui.painter().hline(
                ui.available_rect_before_wrap().x_range(),
                ui.cursor().top(),
                Stroke::new(1.0, look.edge(ui)),
            );
            ui.add_space(1.0);
            code_body(args, ui, look, fg, wrapped, need)
        })
        .inner
}

fn code_header(
    args: &CodeBoxArgs<'_>,
    ui: &mut Ui,
    cx: &Cx<'_>,
    (copy_id, wrap_id): (Id, Id),
    (copied, over, wrapped, now): (bool, bool, bool, f64),
) {
    let look = cx.look;
    Frame::new()
        .fill(look.card(ui))
        .inner_margin(Margin {
            left: 10,
            right: 4,
            top: 0,
            bottom: 0,
        })
        .show(ui, |ui| {
            ui.allocate_ui_with_layout(
                vec2(ui.available_width(), TAP),
                Layout::left_to_right(Align::Center),
                |ui| {
                    if let Some(l) = args.label.filter(|s| !s.is_empty()) {
                        bidi::label(ui, RichText::new(l).small().monospace().color(look.mute(ui)));
                    }
                    ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                        let label = cx.locale().word(if copied { "copied" } else { "copy" });
                        let cpy = ui.add(
                            Button::new(bidi::text(ui, RichText::new(label).small().color(look.mute(ui))))
                                .frame(false)
                                .min_size(vec2(TAP, TAP)),
                        );
                        if cpy.clicked() {
                            ui.ctx().copy_text(args.full.to_owned());
                            ui.data_mut(|d| d.insert_temp(copy_id, now));
                            ui.ctx().request_repaint_after(Duration::from_secs_f64(COPIED));
                        }
                        if over {
                            let wtext = if wrapped { "✓ Wrap" } else { "Wrap" };
                            let wcolor = if wrapped { look.fg(ui) } else { look.mute(ui) };
                            let wfill = if wrapped { look.edge(ui) } else { Color32::TRANSPARENT };
                            let wrp = ui.add(
                                Button::new(bidi::text(ui, RichText::new(wtext).small().color(wcolor)))
                                    .fill(wfill)
                                    .stroke(Stroke::NONE)
                                    .min_size(vec2(TAP, TAP)),
                            );
                            wrp.widget_info(|| WidgetInfo::selected(Role::Button, cx.on, wrapped, "Wrap lines"));
                            if wrp.clicked() {
                                ui.data_mut(|d| d.insert_temp(wrap_id, !wrapped));
                                ui.ctx().request_repaint();
                            }
                        }
                    });
                },
            );
        });
}

fn draw_code_caret(args: &CodeBoxArgs<'_>, ui: &mut Ui, look: &Look) {
    if let Some(m) = args.metrics {
        super::prose::caret(ui, look, f32::from_f64(m.code_size));
    } else {
        caret(ui, look);
    }
}

fn row_text(
    args: &CodeBoxArgs<'_>,
    ui: &Ui,
    look: &Look,
    fg: Color32,
    (idx, raw, lit): (usize, &str, bool),
) -> WidgetText {
    let Some(runs) = args.runs.and_then(|r| r.get(idx)).filter(|r| !r.is_empty() && !lit) else {
        return mono_rich(raw, fg, args.metrics).into();
    };
    let mut job = LayoutJob::default();
    for (role, t) in runs {
        let ink = role.map_or(fg, |r| look.shade(ui, r.shade()));
        mono_rich(t, ink, args.metrics).append_to(&mut job, ui.style(), FontSelection::Default, Align::Center);
    }
    job.into()
}

fn row_height(args: &CodeBoxArgs<'_>, ui: &Ui) -> f32 {
    let line = args.metrics.map_or_else(
        || ui.text_style_height(&TextStyle::Monospace),
        |m| f32::from_f64(m.code_line_height),
    );
    let phone = ui.ctx().content_rect().width() < PHONE;
    if args.gutter.is_some_and(|g| g.tap) && phone {
        line.max(TAP)
    } else {
        line
    }
}

fn line_no(ui: &mut Ui, look: &Look, g: CodeGutter, n: u64, rh: f32) -> bool {
    let w = f32::from(u16::try_from(g.digits).unwrap_or(4))
        * ui.fonts_mut(|f| f.glyph_width(&TextStyle::Monospace.resolve(ui.style()), '0'))
        + 16.0;
    let ink = if g.mark == Some(n) { look.fg(ui) } else { look.mute(ui) };
    let text = bidi::text(ui, RichText::new(n.to_string()).monospace().color(ink));
    if !g.tap {
        ui.add_sized(vec2(w, rh), Label::new(text).selectable(false));
        return false;
    }
    let r = ui.add(Button::new(text).frame(false).min_size(vec2(w, rh)));
    r.widget_info(|| WidgetInfo::labeled(Role::Button, true, format!("Line {n}")));
    r.clicked()
}

fn gutter_column(args: &CodeBoxArgs<'_>, ui: &mut Ui, look: &Look, g: CodeGutter, rh: f32) -> Option<u64> {
    let mut tapped = None;
    let r = ui.vertical(|ui| {
        ui.spacing_mut().item_spacing.y = 0.0;
        for i in 0..args.shown.split('\n').count() {
            let n = g.first + u64::try_from(i).unwrap_or(0);
            if line_no(ui, look, g, n, rh) {
                tapped = Some(n);
            }
        }
    });
    let x = r.response.rect.right();
    ui.painter()
        .vline(x, r.response.rect.y_range(), Stroke::new(1.0, look.edge(ui)));
    tapped
}

fn code_lines(
    args: &CodeBoxArgs<'_>,
    ui: &mut Ui,
    look: &Look,
    (fg, accent, tint): (Color32, Color32, Color32),
    (pad_inline, wrapped, need): (i8, bool, f32),
) -> Option<u64> {
    let hl = highlight_set(args.highlight);
    let lines: Vec<&str> = args.shown.split('\n').collect();
    let last = lines.len().checked_sub(1);
    let rh = row_height(args, ui);
    let mut tapped = None;
    ui.vertical(|ui| {
        ui.spacing_mut().item_spacing.y = 0.0;
        for (idx, line) in lines.iter().enumerate() {
            let n = args.gutter.map(|g| g.first + u64::try_from(idx).unwrap_or(0));
            let lit = hl.contains(&(idx + 1)) || n.is_some_and(|n| args.gutter.and_then(|g| g.mark) == Some(n));
            let raw = if line.is_empty() { " " } else { *line };
            let r = Frame::new()
                .fill(if lit { tint } else { Color32::TRANSPARENT })
                .inner_margin(Margin::symmetric(pad_inline, 0))
                .show(ui, |ui| {
                    let row_w = if wrapped {
                        ui.available_width()
                    } else {
                        ui.available_width().max(need)
                    };
                    ui.set_width(row_w);
                    ui.horizontal(|ui| {
                        ui.set_min_height(rh);
                        ui.style_mut().wrap_mode = Some(if wrapped {
                            TextWrapMode::Wrap
                        } else {
                            TextWrapMode::Extend
                        });
                        if let (Some(g), Some(n), true) = (args.gutter, n, wrapped) {
                            if line_no(ui, look, g, n, rh) {
                                tapped = Some(n);
                            }
                        }
                        bidi::label(ui, row_text(args, ui, look, fg, (idx, raw, lit)));
                        if args.caret && Some(idx) == last {
                            draw_code_caret(args, ui, look);
                        }
                    });
                })
                .response
                .rect;
            if lit {
                let stripe = Rect::from_min_max(r.min, pos2(r.min.x + MARK, r.max.y));
                ui.painter().rect_filled(stripe, 0.0, accent);
            }
        }
    });
    tapped
}

fn code_body(args: &CodeBoxArgs<'_>, ui: &mut Ui, look: &Look, fg: Color32, wrapped: bool, need: f32) -> Option<u64> {
    let hl = highlight_set(args.highlight);
    let accent = if args.failed {
        look.tone(ui, Some(&Tone::Bad))
    } else {
        look.lead(ui)
    };
    let tint = look.tint(ui, accent, WASH);
    let pad_inline = args.metrics.map_or(10_i8, |m| pad_i8(m.code_pad_inline));
    let pad_block = args.metrics.map_or(8_i8, |m| pad_i8(m.code_pad_block));
    let lined = !hl.is_empty() || wrapped || args.runs.is_some() || args.gutter.is_some();
    let body = |ui: &mut Ui| {
        if let Some(m) = args.metrics {
            ui.set_min_height(f32::from_f64(m.code_line_height));
        }
        if !lined {
            ui.horizontal(|ui| {
                ui.add_space(f32::from(pad_inline));
                if !args.shown.is_empty() {
                    bidi::label(ui, mono_rich(args.shown, fg, args.metrics));
                }
                if args.caret {
                    draw_code_caret(args, ui, look);
                }
                ui.add_space(f32::from(pad_inline));
            });
            return None;
        }
        code_lines(args, ui, look, (fg, accent, tint), (pad_inline, wrapped, need))
    };
    Frame::new()
        .inner_margin(Margin::symmetric(0, pad_block))
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            if let Some(g) = args.gutter.filter(|_| !wrapped) {
                let rh = row_height(args, ui);
                return ui
                    .horizontal_top(|ui| {
                        ui.spacing_mut().item_spacing.x = 0.0;
                        let tapped = gutter_column(args, ui, look, g, rh);
                        let area = ScrollArea::horizontal().id_salt(("code", args.salt, args.key));
                        area.show(ui, body).inner.or(tapped)
                    })
                    .inner;
            }
            let mut area = match (wrapped, args.max_height) {
                (true, Some(_)) => ScrollArea::vertical(),
                (true, None) => return body(ui),
                (false, Some(_)) => ScrollArea::both(),
                (false, None) => ScrollArea::horizontal(),
            };
            if let Some(h) = args.max_height {
                area = area.max_height(h);
            }
            area.id_salt(("code", args.salt, args.key)).show(ui, body).inner
        })
        .inner
}

pub(super) fn source_index(blocks: &[Block], at: usize) -> Option<usize> {
    let mut n = 0usize;
    for (i, b) in blocks.iter().enumerate() {
        if matches!(b, Block::Tool(t) if t.kind == Some(ToolKind::Source)) {
            n += 1;
            if i == at {
                return Some(n);
            }
        }
    }
    None
}

pub(super) fn rail<F>(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    key: Id,
    head: &str,
    (running, failed, open): (bool, bool, bool),
    draw_steps: F,
) -> bool
where
    F: FnOnce(&mut Ui, &mut Cx<'_>) -> Vec<Rect>,
{
    let look = cx.look;
    if running {
        ui.ctx()
            .accesskit_node_builder(ui.unique_id(), egui::accesskit::Node::set_busy);
    }
    let mut flipped = false;
    Frame::new()
        .fill(look.card(ui))
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(look.radius())
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            flipped = rail_head(ui, cx, key, head, (running, failed, open));
            if !open {
                return;
            }
            ui.painter().hline(
                ui.available_rect_before_wrap().x_range(),
                ui.cursor().top(),
                Stroke::new(1.0, look.edge(ui)),
            );
            ui.add_space(4.0);
            let slot = ui.painter().add(Shape::Noop);
            let rects = draw_steps(ui, cx);
            ui.add_space(4.0);
            if let (Some(first), Some(last)) = (rects.first(), rects.last()) {
                if rects.len() >= 2 {
                    let x = first.left() + RAIL_PAD + GLYPH_W / 2.0;
                    let y0 = first.top() + TAP / 2.0;
                    let y1 = last.top() + TAP / 2.0;
                    if y1 > y0 {
                        ui.painter().set(
                            slot,
                            Shape::line_segment([pos2(x, y0), pos2(x, y1)], Stroke::new(1.0, look.edge(ui))),
                        );
                    }
                }
            }
        });
    flipped
}

fn rail_head(ui: &mut Ui, cx: &mut Cx<'_>, key: Id, head: &str, (running, failed, open): (bool, bool, bool)) -> bool {
    let look = cx.look;
    let (rect, _) = ui.allocate_exact_size(vec2(ui.available_width(), TAP), Sense::hover());
    let inner = rect.shrink2(vec2(RAIL_PAD, 0.0));
    let (glyph, color) = if failed {
        ("✕", look.tone(ui, Some(&Tone::Bad)))
    } else if running {
        ("↻", look.tone(ui, Some(&Tone::Ok)))
    } else {
        ("✓", look.lead(ui))
    };
    let mut row = ui.new_child(
        UiBuilder::new()
            .max_rect(inner)
            .layout(Layout::left_to_right(Align::Center)),
    );
    row.allocate_ui(vec2(GLYPH_W, TAP), |ui| {
        ui.centered_and_justified(|ui| {
            bidi::label(ui, RichText::new(glyph).small().strong().color(color));
        });
    });
    row.with_layout(Layout::right_to_left(Align::Center), |ui| {
        let chev = bidi::text(
            ui,
            RichText::new(if open { "⌄" } else { "›" }).small().color(look.mute(ui)),
        );
        ui.add(Label::new(chev).selectable(false));
        ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
            ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
            let txt = bidi::text(ui, RichText::new(head).small().strong().color(look.fg(ui)));
            ui.add(Label::new(txt).truncate().selectable(false));
        });
    });
    let r = ui
        .interact(rect, key.with("head"), Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand);
    if cx.on && r.hovered() {
        ui.painter()
            .rect_filled(rect, look.radius(), look.hover(ui).gamma_multiply(0.35));
    }
    r.widget_info(|| WidgetInfo::selected(Role::Button, cx.on, open, head));
    if let Some(me) = cx.me {
        cx.rec.tap(me, rect, cx.on);
    }
    r.clicked() && cx.on
}
