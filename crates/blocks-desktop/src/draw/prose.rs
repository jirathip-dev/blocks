use std::time::Duration;

use blocks::{CellAlign, Part, Span, Text};
use egui::{vec2, Align, Button, Checkbox, Color32, Frame, Grid, Id, Layout, RichText, ScrollArea, Sense, Stroke, TextStyle, Ui, WidgetInfo};

use crate::cx::{Cx, Draw};
use crate::look::{Look, MARK, TAP};
use crate::picture::{Crop, Fit, Frame as Fitted, Size};
use crate::{act, bidi};

pub(super) const DRAW: Option<Draw<Text>> = super::text::DRAW;

pub(super) fn parts(all: &[Part], id: Option<&str>, body: &TextStyle, streaming: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let last = all.len().checked_sub(1);
    for (i, p) in all.iter().enumerate() {
        let key = id.map_or_else(|| ui.scope_id().with(("fold", i)), |id| Id::unique(("fold", id, i)));
        part(p, (i, key), body, ui, cx, (streaming, streaming && Some(i) == last));
    }
    match all.last() {
        None | Some(Part::Rule) if streaming => caret(ui, look),
        None => {
            ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
        }
        _ => {}
    }
}

fn part(p: &Part, at: (usize, Id), body: &TextStyle, ui: &mut Ui, cx: &mut Cx<'_>, (streaming, end): (bool, bool)) {
    let look = cx.look;
    match p {
        Part::Heading { level, spans: s } => {
            let style = if *level <= 2 {
                TextStyle::Heading
            } else {
                body.clone()
            };
            spans(ui, cx, s, &style, end);
        }
        Part::Para { spans: s } => spans(ui, cx, s, body, end),
        Part::List {
            ordered,
            items,
            depth,
            start,
        } => list(ui, cx, (*ordered, *depth, *start), items, body, end),
        Part::Table { align, head, rows } => table(ui, cx, at.0, (align, head, rows), body, end),
        Part::Quote { spans: s } => {
            let r = ui.horizontal_top(|ui| {
                ui.add_space(ui.spacing().indent);
                spans(ui, cx, s, body, end);
            });
            let rect = r.response.rect;
            let x = rect.left() + MARK / 2.0;
            ui.painter().vline(x, rect.y_range(), Stroke::new(MARK, look.line(ui)));
        }
        Part::Code { lang, text, fold } => {
            let lines = text.split('\n').count();
            let shut = Part::code_fold(*fold, lines, streaming)
                .filter(|_| !ui.data(|d| d.get_temp::<bool>(at.1)).unwrap_or_default());
            let Some(n) = shut else {
                return code((lang.as_deref(), text, text), at, ui, cx, end);
            };
            let head: Vec<&str> = text.split('\n').take(n).collect();
            code((lang.as_deref(), &head.join("\n"), text), at, ui, cx, false);
            let more = Button::new(bidi::text(ui, format!("Show all {lines} lines")));
            if act::press(ui, cx, None, more) {
                ui.data_mut(|d| d.insert_temp(at.1, true));
                ui.ctx().request_repaint();
            }
        }
        Part::Rule => {
            ui.separator();
        }
    }
}

fn list(ui: &mut Ui, cx: &mut Cx<'_>, (ordered, depth, start): (bool, Option<u8>, Option<u32>), items: &[Vec<Span>], body: &TextStyle, end: bool) {
    let look = cx.look;
    let last = items.len().checked_sub(1);
    let first = start.map_or(1, u64::from);
    for ((i, item), n) in items.iter().enumerate().zip(first..) {
        let task = item.first().is_some_and(|s| s.check.is_some());
        let mark = match (task, ordered) {
            (true, _) => String::new(),
            (_, true) => format!("{n}."),
            _ => "•".into(),
        };
        ui.horizontal_top(|ui| {
            ui.add_space(ui.spacing().indent * f32::from(depth.unwrap_or_default()));
            if !mark.is_empty() {
                bidi::label(ui, RichText::new(mark).color(look.mute(ui)));
            }
            spans(ui, cx, item, body, end && Some(i) == last);
        });
    }
}

fn ink(ui: &Ui, look: &Look) -> Color32 {
    ui.visuals().override_text_color.unwrap_or_else(|| look.fg(ui))
}

type Rows<'a> = (&'a [CellAlign], &'a [Vec<Span>], &'a [Vec<Vec<Span>>]);

fn table(ui: &mut Ui, cx: &Cx<'_>, at: usize, (align, head, rows): Rows<'_>, body: &TextStyle, end: bool) {
    let look = cx.look;
    let frame = Frame::group(ui.style()).stroke((1.0, look.line(ui)));
    frame.show(ui, |ui| {
        ui.set_width(ui.available_width());
        ScrollArea::horizontal().id_salt(("table", at)).show(ui, |ui| {
            Grid::new(("cells", at)).striped(true).show(ui, |ui| {
                let strong: Vec<Vec<Span>> = head
                    .iter()
                    .map(|c| c.iter().map(|s| Span { bold: Some(true), ..s.clone() }).collect())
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
                        ui.with_layout(Layout::top_down(lean), |ui| spans(ui, cx, c, body, tail));
                    }
                    ui.end_row();
                }
            });
        });
    });
}

fn tick(ui: &mut Ui, on: bool, name: &str) {
    let mut v = on;
    let r = ui.add_enabled(false, Checkbox::without_text(&mut v));
    r.widget_info(|| WidgetInfo::selected(egui::Role::CheckBox, false, on, name));
}

fn spans(ui: &mut Ui, cx: &Cx<'_>, all: &[Span], style: &TextStyle, end: bool) {
    let look = cx.look;
    let said: String = all.iter().map(|s| s.text.as_str()).collect();
    let row = |ui: &mut Ui| {
        ui.spacing_mut().item_spacing.x = 0.0;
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
            let mut t = RichText::new(&s.text).text_style(style.clone()).color(ink(ui, look));
            if s.bold == Some(true) || *style == TextStyle::Heading {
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
        if end {
            caret(ui, look);
        }
    };
    if bidi::reads_rtl(&said) {
        let size = vec2(ui.available_size_before_wrap().x, ui.spacing().interact_size.y);
        ui.allocate_ui_with_layout(size, Layout::right_to_left(Align::Center).with_main_wrap(true), row);
    } else {
        ui.horizontal_wrapped(row);
    }
}

const COPIED: f64 = 1.5;

fn code((lang, shown, full): (Option<&str>, &str, &str), (at, key): (usize, Id), ui: &mut Ui, cx: &Cx<'_>, end: bool) {
    let look = cx.look;
    let id = key.with("copied");
    let now = ui.input(|i| i.time);
    let since = ui.data(|d| d.get_temp::<f64>(id)).map(|t| now - t).filter(|s| (0.0..COPIED).contains(s));
    if let Some(s) = since {
        ui.ctx().request_repaint_after(Duration::from_secs_f64(COPIED - s));
    }
    let frame = Frame::group(ui.style())
        .fill(look.card(ui))
        .stroke((1.0, look.line(ui)))
        .corner_radius(look.radius())
        .inner_margin(egui::Margin::symmetric(10, 8));
    frame.show(ui, |ui| {
        ui.set_width(ui.available_width());
        ui.horizontal(|ui| {
            if let Some(l) = lang.filter(|s| !s.is_empty()) {
                bidi::label(ui, RichText::new(l).small().monospace().color(look.mute(ui)));
            }
            ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                let label = cx.locale().word(if since.is_some() { "copied" } else { "copy" });
                if ui
                    .add(Button::new(bidi::text(ui, RichText::new(label).small().color(look.mute(ui)))).frame(false))
                    .clicked()
                {
                    ui.ctx().copy_text(full.to_owned());
                    ui.data_mut(|d| d.insert_temp(id, now));
                    ui.ctx().request_repaint_after(Duration::from_secs_f64(COPIED));
                }
            });
        });
        ui.separator();
        ScrollArea::horizontal().id_salt(("code", at)).show(ui, |ui| {
            ui.horizontal(|ui| {
                bidi::label(ui, RichText::new(shown).monospace().color(ink(ui, look)));
                if end {
                    caret(ui, look);
                }
            });
        });
    });
}

fn caret(ui: &mut Ui, look: &Look) {
    let tall = ui.text_style_height(&TextStyle::Body);
    let (rect, _) = ui.allocate_exact_size(vec2(tall / 2.0, tall), Sense::hover());
    let shown = look.still || ui.input(|i| i.time).rem_euclid(1.0) < 0.5;
    if shown {
        ui.painter().rect_filled(rect, 0.0, ink(ui, look));
    }
    if !look.still {
        ui.ctx().request_repaint_after(Duration::from_millis(500));
    }
}
