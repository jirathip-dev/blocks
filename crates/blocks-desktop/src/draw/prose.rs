use std::time::Duration;

use blocks_core::theme::{ProseMetrics, ProsePartKind, PROSE_CARET_GAP, PROSE_CARET_HEIGHT, PROSE_CARET_WIDTH};
use blocks_core::{CellAlign, Part, Span, Text};
use egui::emath::Numeric;
use egui::accesskit::Role;
use egui::{
    pos2, vec2, Align, Button, Checkbox, Color32, CursorIcon, Frame, Grid, Id, Layout, Margin, Rect, RichText,
    ScrollArea, Sense, Stroke, StrokeKind, TextStyle, TextWrapMode, Ui, WidgetInfo,
};

use super::trace::pad_i8;
use crate::cx::{Cx, Draw};
use crate::look::{Look, MARK, TAP};
use crate::picture::{Crop, Fit, Frame as Fitted, Size};
use crate::{act, bidi};

pub(super) const DRAW: Option<Draw<Text>> = super::text::DRAW;

const FOOT_SIZE: f32 = 11.0;

#[derive(Clone, Copy)]
struct FontSpec {
    size: f32,
    line_height: f32,
    bold: bool,
}

fn part_kind(p: &Part) -> ProsePartKind {
    match p {
        Part::Heading { level, .. } => ProsePartKind::Heading(*level),
        Part::Para { .. } => ProsePartKind::Para,
        Part::Quote { .. } => ProsePartKind::Quote,
        Part::List { depth, .. } if depth.unwrap_or(0) > 0 => ProsePartKind::NestedList,
        Part::List { .. } => ProsePartKind::List,
        Part::Code { .. } => ProsePartKind::Code,
        Part::Table { .. } => ProsePartKind::Table,
        Part::Rule => ProsePartKind::Rule,
    }
}

pub(super) fn parts(
    all: &[Part],
    id: Option<&str>,
    metrics: &ProseMetrics,
    foot: bool,
    streaming: bool,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) {
    let look = cx.look;
    let body = if foot {
        FontSpec {
            size: FOOT_SIZE,
            line_height: FOOT_SIZE * f32::from_f64(metrics.leading),
            bold: false,
        }
    } else {
        FontSpec {
            size: f32::from_f64(metrics.body_size),
            line_height: f32::from_f64(metrics.line_height),
            bold: false,
        }
    };
    ui.scope(|ui| {
        if let Some(m) = metrics.measure {
            ui.set_max_width(f32::from_f64(m).min(ui.available_width()));
        }
        ui.spacing_mut().item_spacing.y = 0.0;
        let last = all.len().checked_sub(1);
        let mut prev: Option<ProsePartKind> = None;
        for (i, p) in all.iter().enumerate() {
            let kind = part_kind(p);
            let gap = metrics.gap_before(prev, kind);
            if gap > 0.0 {
                ui.add_space(f32::from_f64(gap));
            }
            let key = id.map_or_else(|| ui.scope_id().with(("fold", i)), |id| Id::unique(("fold", id, i)));
            part(p, (i, key), metrics, body, ui, cx, (streaming, streaming && Some(i) == last));
            prev = Some(kind);
        }
        match all.last() {
            None if streaming => caret_slot(ui, look, body.size, body.line_height),
            Some(Part::Rule) if streaming => {
                let gap = metrics.gap_before(Some(ProsePartKind::Rule), ProsePartKind::Para);
                if gap > 0.0 {
                    ui.add_space(f32::from_f64(gap));
                }
                caret_slot(ui, look, body.size, body.line_height);
            }
            None => {
                ui.allocate_space(vec2(ui.available_width(), body.line_height));
            }
            _ => {}
        }
    });
}

fn part(
    p: &Part,
    at: (usize, Id),
    metrics: &ProseMetrics,
    body: FontSpec,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    (streaming, end): (bool, bool),
) {
    match p {
        Part::Heading { level, spans: s } => {
            let spec = FontSpec {
                size: f32::from_f64(metrics.heading_size(*level)),
                line_height: f32::from_f64(metrics.heading_line_height(*level)),
                bold: true,
            };
            spans(ui, cx, s, spec, end);
        }
        Part::Para { spans: s } => spans(ui, cx, s, body, end),
        Part::List {
            ordered,
            items,
            depth,
            start,
        } => list(ui, cx, (*ordered, *depth, *start), items, metrics, body, end),
        Part::Table { align, head, rows } => table(ui, cx, at.0, (align, head, rows), metrics, end),
        Part::Quote { spans: s } => quote(ui, cx, s, metrics, body, end),
        Part::Code {
            lang,
            text,
            fold,
            highlight,
            first,
            line,
            mark,
        } => {
            let numbers = (*first, line.as_deref(), *mark);
            let code = (lang.as_deref(), text.as_str(), *fold, highlight.as_deref());
            code_part(code, numbers, at, metrics, ui, cx, (streaming, end));
        }
        Part::Rule => {
            ui.separator();
        }
    }
}

fn gutter((first, line, mark): (Option<u32>, Option<&str>, Option<u32>), lines: usize) -> Option<super::trace::CodeGutter> {
    if first.is_none() && line.is_none() && mark.is_none() {
        return None;
    }
    let first = u64::from(first.unwrap_or(1));
    let last = first + u64::try_from(lines).unwrap_or(1) - 1;
    Some(super::trace::CodeGutter {
        first,
        digits: last.to_string().len(),
        tap: line.is_some(),
        mark: mark.map(u64::from),
    })
}

fn code_part(
    (lang, text, fold, highlight): (Option<&str>, &str, Option<u32>, Option<&[u32]>),
    numbers: (Option<u32>, Option<&str>, Option<u32>),
    at: (usize, Id),
    metrics: &ProseMetrics,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    (streaming, end): (bool, bool),
) {
    let lines = text.split('\n').count();
    let shut = Part::code_fold(fold, lines, streaming)
        .filter(|_| !ui.data(|d| d.get_temp::<bool>(at.1)).unwrap_or_default());
    let joined = shut.map(|n| text.split('\n').take(n).collect::<Vec<_>>().join("\n"));
    let runs = lang.and_then(blocks_core::syntax::code_lang).map(|_| blocks_core::syntax::code_lines(lang, text));
    let args = super::trace::CodeBoxArgs {
        label: lang,
        shown: joined.as_deref().unwrap_or(text),
        full: text,
        key: at.1,
        salt: at.0,
        highlight,
        metrics: Some(metrics),
        failed: false,
        max_height: None,
        framed: true,
        caret: end && shut.is_none(),
        runs: runs.as_deref(),
        gutter: gutter(numbers, lines),
    };
    let tapped = super::trace::code_box(&args, ui, cx);
    if let (Some(n), Some(action)) = (tapped, numbers.1) {
        let mut values = blocks_core::Fields::new();
        values.insert("line".into(), n.into());
        crate::act::send(cx, action, values);
    }
    if shut.is_some() {
        let more = Button::new(bidi::text(ui, format!("Show all {lines} lines")));
        if act::press(ui, cx, None, more) {
            ui.data_mut(|d| d.insert_temp(at.1, true));
            ui.ctx().request_repaint();
        }
    }
}

fn quote(ui: &mut Ui, cx: &Cx<'_>, s: &[Span], metrics: &ProseMetrics, body: FontSpec, end: bool) {
    let look = cx.look;
    let pad_x = f32::from_f64(metrics.quote_pad_start);
    let pad_y = f32::from_f64(metrics.quote_pad_block);
    let r = ui.horizontal_top(|ui| {
        ui.spacing_mut().item_spacing.x = 0.0;
        ui.add_space(pad_x);
        ui.vertical(|ui| {
            ui.spacing_mut().item_spacing.y = 0.0;
            ui.visuals_mut().override_text_color = Some(look.mute(ui));
            if pad_y > 0.0 {
                ui.add_space(pad_y);
            }
            spans(ui, cx, s, body, end);
            if pad_y > 0.0 {
                ui.add_space(pad_y);
            }
        });
    });
    let rect = r.response.rect;
    ui.painter()
        .vline(rect.left() + MARK / 2.0, rect.y_range(), Stroke::new(MARK, look.edge(ui)));
}

fn list(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    (ordered, depth, start): (bool, Option<u8>, Option<u32>),
    items: &[Vec<Span>],
    metrics: &ProseMetrics,
    body: FontSpec,
    end: bool,
) {
    let look = cx.look;
    let last = items.len().checked_sub(1);
    let first = start.map_or(1, u64::from);
    let step = f32::from_f64(metrics.indent);
    let indent = step * f32::from(depth.unwrap_or_default());
    let gap = f32::from_f64(metrics.list_item_gap);
    for ((i, item), n) in items.iter().enumerate().zip(first..) {
        if i > 0 && gap > 0.0 {
            ui.add_space(gap);
        }
        let task = item.first().is_some_and(|s| s.check.is_some());
        let mark = match (task, ordered) {
            (true, _) => String::new(),
            (_, true) => format!("{n}."),
            _ => "•".into(),
        };
        ui.horizontal_top(|ui| {
            if indent > 0.0 {
                ui.add_space(indent);
            }
            if mark.is_empty() {
                ui.add_space(step);
            } else {
                ui.vertical(|ui| {
                    ui.set_min_width(step);
                    bidi::label(
                        ui,
                        RichText::new(mark)
                            .size(body.size)
                            .line_height(Some(body.line_height))
                            .color(look.mute(ui)),
                    );
                });
            }
            spans(ui, cx, item, body, end && Some(i) == last);
        });
    }
}

fn ink(ui: &Ui, look: &Look) -> Color32 {
    ui.visuals().override_text_color.unwrap_or_else(|| look.fg(ui))
}

type Rows<'a> = (&'a [CellAlign], &'a [Vec<Span>], &'a [Vec<Vec<Span>>]);

fn table(ui: &mut Ui, cx: &Cx<'_>, at: usize, (align, head, rows): Rows<'_>, metrics: &ProseMetrics, end: bool) {
    let look = cx.look;
    let cell_size = f32::from_f64(metrics.table_size);
    let spec = FontSpec {
        size: cell_size,
        line_height: cell_size * f32::from_f64(metrics.leading),
        bold: false,
    };
    let frame = Frame::group(ui.style())
        .stroke((1.0, look.line(ui)))
        .inner_margin(Margin::symmetric(
            pad_i8(metrics.table_pad_inline),
            pad_i8(metrics.table_pad_block),
        ));
    frame.show(ui, |ui| {
        ui.set_width(ui.available_width());
        let columns = rows
            .iter()
            .map(Vec::len)
            .max()
            .unwrap_or_default()
            .max(head.len())
            .max(1);
        let count = f32::from(u16::try_from(columns).unwrap_or(u16::MAX));
        let gap = f32::from_f64(metrics.table_pad_inline);
        let width = ((ui.available_width() - (count - 1.0) * gap) / count)
            .floor()
            .max(cell_size * 9.0);
        ScrollArea::horizontal().id_salt(("table", at)).show(ui, |ui| {
            Grid::new(("cells", at))
                .min_col_width(width)
                .max_col_width(width)
                .striped(true)
                .spacing(vec2(
                    f32::from_f64(metrics.table_pad_inline),
                    f32::from_f64(metrics.table_pad_block),
                ))
                .show(ui, |ui| cells(ui, cx, (align, head, rows), (width, spec), end));
        });
    });
}

fn cells(ui: &mut Ui, cx: &Cx<'_>, (align, head, rows): Rows<'_>, (width, spec): (f32, FontSpec), end: bool) {
    let strong: Vec<Vec<Span>> = head
        .iter()
        .map(|c| {
            c.iter()
                .map(|s| Span {
                    bold: Some(true),
                    ..s.clone()
                })
                .collect()
        })
        .collect();
    let all = std::iter::once(strong.as_slice()).chain(rows.iter().map(Vec::as_slice));
    let n = rows.len();
    for (r, cells) in all.enumerate() {
        let last = cells.len().checked_sub(1);
        for (i, c) in cells.iter().enumerate() {
            let lean = match align.get(i) {
                Some(CellAlign::Center) => Align::Center,
                Some(CellAlign::End) => Align::Max,
                _ => Align::Min,
            };
            let tail = end && r == n && Some(i) == last;
            ui.with_layout(Layout::top_down(lean), |ui| {
                ui.set_width(width);
                spans(ui, cx, c, spec, tail);
            });
        }
        ui.end_row();
    }
}

fn tick(ui: &mut Ui, on: bool, name: &str) {
    let mut v = on;
    let r = ui.add_enabled(false, Checkbox::without_text(&mut v));
    r.widget_info(|| WidgetInfo::selected(egui::Role::CheckBox, false, on, name));
}

fn span_text(ui: &mut Ui, look: &Look, s: &Span, spec: FontSpec) {
    let mut t = RichText::new(&s.text)
        .size(spec.size)
        .line_height(Some(spec.line_height))
        .color(ink(ui, look));
    if s.bold == Some(true) || spec.bold {
        t = t.strong();
    }
    if s.italic == Some(true) {
        t = t.italics();
    }
    if s.code == Some(true) {
        t = t.code();
    }
    if s.strike == Some(true) {
        t = t.strikethrough();
    }
    match &s.link {
        Some(url) => bidi::link(ui, t.color(look.link(ui)).underline(), url),
        None => bidi::label(ui, t),
    };
}

fn spans(ui: &mut Ui, cx: &Cx<'_>, all: &[Span], spec: FontSpec, end: bool) {
    let look = cx.look;
    if all.is_empty() && end {
        caret_slot(ui, look, spec.size, spec.line_height);
        return;
    }
    let said: String = all.iter().map(|s| s.text.as_str()).collect();
    let row = |ui: &mut Ui| {
        ui.spacing_mut().item_spacing = vec2(0.0, 0.0);
        for s in all {
            if let Some(on) = s.check {
                tick(ui, on, &said);
                continue;
            }
            if let Some(src) = &s.image {
                let frame = Fitted {
                    size: Size::Tall {
                        height: 3.0 * TAP,
                        most: ui.available_width(),
                    },
                    fit: Fit::Full,
                    crop: Crop::Contain,
                };
                if cx.picture(ui, src, &s.text, &frame) {
                    continue;
                }
            }
            if let Some(n) = s.cite {
                cite(ui, cx, n, spec);
                continue;
            }
            if let Some(keys) = s.kbd.as_deref().filter(|k| !k.is_empty()) {
                crate::kbd::paint_caps(ui, cx, keys, crate::kbd::KbdTone::Plain);
                continue;
            }
            span_text(ui, look, s, spec);
        }
        if end {
            caret(ui, look, spec.size);
        }
    };
    if bidi::reads_rtl(&said) {
        let size = vec2(ui.available_size_before_wrap().x, spec.line_height);
        ui.allocate_ui_with_layout(size, Layout::right_to_left(Align::Center).with_main_wrap(true), row);
    } else {
        ui.horizontal_wrapped(row);
    }
}

fn cite(ui: &mut Ui, cx: &Cx<'_>, n: u32, spec: FontSpec) {
    let look = cx.look;
    let to = cx.cites.as_deref().map(|l| format!("{l}-{n}"));
    let size = spec.size * 0.75;
    let tall = (size * 1.35).min(spec.line_height);
    let text = bidi::text(ui, RichText::new(n.to_string()).size(size).strong());
    let laid = text.into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body);
    let wide = (laid.size().x + size * 0.7).max(tall);
    let gap = spec.size * 0.15;
    let linked = to.is_some() && cx.on;
    let sense = if linked { Sense::click() } else { Sense::hover() };
    let (slot, r) = ui.allocate_exact_size(vec2(gap + wide, spec.line_height), sense);
    let top = (slot.center().y - tall / 2.0 - spec.size * 0.12).max(slot.top());
    let pill = Rect::from_min_size(pos2(slot.left() + gap, top), vec2(wide, tall));
    let lit = linked && (r.hovered() || r.is_pointer_button_down_on());
    let (fill, edge, ink) = match (lit, to.is_some()) {
        (true, _) => (look.link(ui), look.link(ui), look.bg(ui)),
        (false, true) => (look.card(ui), look.edge(ui), look.link(ui)),
        (false, false) => (look.card(ui), look.edge(ui), look.mute(ui)),
    };
    let p = ui.painter();
    p.rect(pill, look.pill_radius(), fill, Stroke::new(1.0, edge), StrokeKind::Inside);
    p.galley(pill.center() - laid.size() / 2.0, laid, ink);
    let role = if to.is_some() { Role::Link } else { Role::DocNoteRef };
    r.widget_info(|| WidgetInfo::labeled(role, cx.on, format!("Source {n}")));
    if r.has_focus() {
        crate::kbd::focus_ring(ui, cx, pill, look.pill_radius());
    }
    let clicked = linked && r.on_hover_cursor(CursorIcon::PointingHand).clicked();
    if let Some(to) = to.filter(|_| clicked) {
        super::row::jump(ui, to);
    }
}

fn caret_slot(ui: &mut Ui, look: &Look, font_size: f32, line_height: f32) {
    let size = vec2(ui.available_width().max(font_size), line_height);
    ui.allocate_ui_with_layout(size, Layout::left_to_right(Align::Center), |ui| {
        ui.spacing_mut().item_spacing = vec2(0.0, 0.0);
        caret(ui, look, font_size);
    });
}

pub(super) fn caret(ui: &mut Ui, look: &Look, font_size: f32) {
    let gap = font_size * f32::from_f64(PROSE_CARET_GAP);
    let w = font_size * f32::from_f64(PROSE_CARET_WIDTH);
    let h = font_size * f32::from_f64(PROSE_CARET_HEIGHT);
    let (slot, _) = ui.allocate_exact_size(vec2(gap + w, h), Sense::hover());
    let rect = egui::Rect::from_min_size(egui::pos2(slot.left() + gap, slot.top()), vec2(w, h));
    let shown = look.still || ui.input(|i| i.time).rem_euclid(1.0) < 0.5;
    if shown {
        ui.painter().rect_filled(rect, 0.0, look.lead(ui));
    }
    if !look.still {
        ui.ctx().request_repaint_after(Duration::from_millis(500));
    }
}
