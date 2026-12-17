use std::sync::Arc;
use std::time::Duration;

use blocks_core::{
    CursorShape, Fields, Press, TermColour, TermCursor, TermEvent, TermKey, TermRow, TermRun, TermSize, Terminal,
};
use egui::scroll_area::ScrollAreaOutput;
use egui::text::{LayoutJob, TextFormat};
use egui::{
    pos2, vec2, Color32, CursorIcon, Event, EventFilter, Frame, Id, Key, OpenUrl,  Rect, RichText,
    Response, ScrollArea, Sense, Stroke, StrokeKind, TextStyle, Ui, WidgetInfo, Role,
};

use crate::bidi::{self, Fit};
use crate::cx::{Cx, Draw};
use crate::look::{Look, S4};
use crate::act;

pub(super) const DRAW: Option<Draw<Terminal>> = Some(draw);

const SETTLE_S: f64 = 0.3;
const TALL: u16 = 24;

#[derive(Clone, Default)]
struct Kept {
    boxed: Option<[f32; 2]>,
    since: Option<f64>,
    sent: Option<TermSize>,
    focused: bool,
    asked: Option<String>,
}

struct Grid<'a> {
    look: &'a Look,
    cell: [f32; 2],
    font: egui::FontId,
    origin: egui::Pos2,
    clip: Rect,
}

fn n(i: usize) -> f32 {
    u16::try_from(i).map_or(f32::MAX, f32::from)
}

fn named(key: Key) -> Option<String> {
    let name = match key {
        Key::Enter => "enter",
        Key::Tab => "tab",
        Key::Escape => "esc",
        Key::Backspace => "backspace",
        Key::Delete => "delete",
        Key::Insert => "insert",
        Key::ArrowUp => "up",
        Key::ArrowDown => "down",
        Key::ArrowLeft => "left",
        Key::ArrowRight => "right",
        Key::Home => "home",
        Key::End => "end",
        Key::PageUp => "page-up",
        Key::PageDown => "page-down",
        _ => "",
    };
    let f = key.name().to_lowercase();
    let one = key.symbol_or_name();
    if !name.is_empty() {
        Some(name.into())
    } else if TermKey::NAMED.contains(&f.as_str()) {
        Some(f)
    } else {
        (one.chars().count() == 1).then(|| one.to_lowercase())
    }
}

fn shade(g: &Grid<'_>, ui: &Ui, c: Option<&TermColour>) -> Option<Color32> {
    c.map(|c| g.look.shade(ui, &c.shade()))
}

fn run(g: &Grid<'_>, ui: &Ui, r: &TermRun, at: Rect) {
    let fg = shade(g, ui, r.fg.as_ref()).unwrap_or_else(|| g.look.fg(ui));
    let bg = shade(g, ui, r.bg.as_ref());
    let (fg, bg) = if r.inverse == Some(true) {
        (bg.unwrap_or_else(|| g.look.bg(ui)), Some(fg))
    } else {
        (fg, bg)
    };
    if let Some(bg) = bg {
        ui.painter().rect_filled(at, 0.0, bg);
    }
    let format = TextFormat {
        font_id: g.font.clone(),
        color: fg,
        italics: r.italic == Some(true),
        ..TextFormat::default()
    };
    let job = LayoutJob::single_section(r.text.clone(), format);
    let galley = bidi::lay(ui, &job, Fit::Own).map_or_else(|| ui.fonts_mut(|f| f.layout_job(job)), |l| Arc::clone(&l.galley));
    let top = at.top() + (at.height() - galley.size().y) / 2.0;
    let painter = ui.painter().with_clip_rect(if r.cells.is_some() { at.intersect(g.clip) } else { g.clip });
    painter.galley(pos2(at.left(), top), Arc::clone(&galley), fg);
    if r.bold == Some(true) {
        painter.galley(pos2(at.left() + 0.5, top), galley, fg);
    }
    if r.underline == Some(true) {
        painter.hline(at.x_range(), at.bottom() - 1.0, Stroke::new(1.0, fg));
    }
}

fn row(g: &Grid<'_>, ui: &Ui, cx: &mut Cx<'_>, key: Id, i: usize, r: &TermRow) {
    let [w, h] = g.cell;
    let top = g.origin.y + n(i) * h;
    if top > g.clip.bottom() || top + h < g.clip.top() {
        return;
    }
    let mut col = 0;
    for (j, x) in r.runs.iter().enumerate() {
        let at = Rect::from_min_size(pos2(g.origin.x + n(col) * w, top), vec2(n(x.column()) * w, h));
        col += x.column();
        run(g, ui, x, at);
        if let Some(url) = x.link.as_deref().filter(|_| cx.on) {
            let link = ui.interact(at, key.with(("link", i, j)), Sense::click());
            if link.on_hover_cursor(CursorIcon::PointingHand).clicked() {
                ui.ctx().open_url(OpenUrl::new_tab(url));
            }
        }
    }
}

fn cursor(g: &Grid<'_>, ui: &Ui, c: &TermCursor, above: usize, focused: bool) {
    if c.hidden == Some(true) {
        return;
    }
    let [w, h] = g.cell;
    let at = pos2(g.origin.x + f32::from(c.col) * w, g.origin.y + (n(above) + f32::from(c.row)) * h);
    let ring = ui.visuals().text_cursor.stroke.width;
    let fg = g.look.fg(ui);
    match c.shape {
        Some(CursorShape::Bar) => ui.painter().rect_filled(Rect::from_min_size(at, vec2(ring, h)), 0.0, fg),
        Some(CursorShape::Underline) => {
            let line = Rect::from_min_size(pos2(at.x, at.y + h - ring), vec2(w, ring));
            ui.painter().rect_filled(line, 0.0, fg)
        }
        _ if focused => ui.painter().rect_filled(Rect::from_min_size(at, vec2(w, h)), 0.0, fg.gamma_multiply(0.5)),
        _ => {
            let r = Rect::from_min_size(at, vec2(w, h));
            ui.painter().rect_stroke(r, 0.0, Stroke::new(1.0, fg), StrokeKind::Inside)
        }
    };
}

fn typed(ui: &Ui) -> Vec<TermEvent> {
    let apple = ui.ctx().os() == egui::os::OperatingSystem::Mac;
    let events = ui.input(|i| i.events.clone());
    let one = |e: Event| match e {
        Event::Text(text) if !text.is_empty() => Some(TermEvent::Text { text }),
        Event::Paste(text) if !text.is_empty() => Some(TermEvent::Paste { text }),
        Event::Key {
            key,
            pressed: true,
            modifiers: m,
            ..
        } => {
            let p = Press {
                key: named(key)?,
                ctrl: m.ctrl,
                alt: m.alt,
                shift: m.shift,
                meta: m.mac_cmd || (m.command && !m.ctrl),
                apple,
            };
            TermEvent::typed(&p).filter(|t| matches!(t, TermEvent::Key(_)))
        }
        _ => None,
    };
    events.into_iter().filter_map(one).collect()
}

fn resize(s: &TermSize) -> TermEvent {
    TermEvent::Resize { cols: s.cols, rows: s.rows }
}

fn settle(kept: &mut Kept, ui: &Ui, fit: &TermSize, boxed: [f32; 2], now: f64, out: &mut Vec<TermEvent>) {
    if kept.boxed != Some(boxed) {
        kept.boxed = Some(boxed);
        kept.since = Some(now);
    }
    let Some(since) = kept.since else { return };
    let left = since + SETTLE_S - now;
    if left > 0.0 {
        ui.ctx().request_repaint_after(Duration::from_secs_f64(left));
        return;
    }
    kept.since = None;
    if kept.sent.as_ref() != Some(fit) {
        kept.sent = Some(fit.clone());
        out.push(resize(fit));
    }
}

fn listen(
    b: &Terminal,
    ui: &Ui,
    cx: &mut Cx<'_>,
    shown: &ScrollAreaOutput<Response>,
    [wide, tall]: [f32; 2],
    cell: [f32; 2],
    kept: &mut Kept,
) -> Vec<TermEvent> {
    let (r, mut out) = (&shown.inner, vec![]);
    if r.hovered() {
        ui.ctx().set_cursor_icon(CursorIcon::Text);
    }
    if let Some(me) = cx.me {
        cx.rec.field(me, shown.inner_rect, true);
    }
    if r.clicked() {
        r.request_focus();
    }
    let focused = r.has_focus();
    if focused {
        let all = EventFilter {
            tab: true,
            horizontal_arrows: true,
            vertical_arrows: true,
            escape: true,
        };
        ui.memory_mut(|m| m.set_focus_lock_filter(r.id, all));
    }
    let fit = Terminal::fit(f64::from(wide), f64::from(tall), f64::from(cell[0]), f64::from(cell[1]));
    settle(kept, ui, &fit, [wide, tall], cx.now, &mut out);
    if focused && !kept.focused {
        out.push(TermEvent::Focus);
        let grid = TermSize {
            cols: b.cols,
            rows: u16::try_from(b.rows.len()).unwrap_or(Terminal::MOST),
        };
        if fit != grid {
            kept.sent = Some(fit.clone());
            out.push(resize(&fit));
        }
    }
    if focused {
        out.extend(typed(ui));
    } else if kept.focused {
        out.push(TermEvent::Blur);
    }
    kept.focused = focused;
    out
}

fn earlier(b: &Terminal, cx: &mut Cx<'_>, shown: &ScrollAreaOutput<Response>, kept: &mut Kept) {
    let top = cx.on && shown.state.clamped_offset().y <= 0.0 && shown.content_size.y > shown.inner_rect.height() + 1.0;
    if let Some(e) = b.earlier.as_ref().filter(|e| top && kept.asked.as_ref() != Some(&e.cursor)) {
        kept.asked = Some(e.cursor.clone());
        let mut values = Fields::new();
        values.insert("cursor".into(), e.cursor.clone().into());
        act::send(cx, &e.action, values);
    }
}

fn height(b: &Terminal, drawer: bool, count: usize, ui: &Ui) -> f32 {
    match (drawer, b.input.is_some()) {
        (true, _) if ui.available_height().is_finite() => ui.available_height().max(S4),
        (_, true) => f32::from(TALL) * S4,
        _ => n(count) * S4,
    }
}

fn framed(drawer: bool, cx: &Cx<'_>, ui: &Ui) -> Frame {
    if drawer {
        return Frame::NONE;
    }
    Frame::new()
        .fill(cx.look.bg(ui))
        .stroke(Stroke::new(1.0, cx.look.edge(ui)))
        .corner_radius(ui.visuals().widgets.inactive.corner_radius)
        .inner_margin(ui.spacing().item_spacing.x)
}

fn draw(b: &Terminal, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let key = ui.scope_id().with("terminal");
    let mut kept: Kept = ui.data(|d| d.get_temp(key)).unwrap_or_default();
    let live = b.input.is_some() && cx.on;
    let font = TextStyle::Monospace.resolve(ui.style());
    let cell = [ui.fonts_mut(|f| f.glyph_width(&font, 'M')), S4];
    let held = b.history.as_deref().unwrap_or_default();
    let drawer = cx.terminal_drawer && b.input.is_some();
    let count = if drawer { b.used_rows() } else { b.rows.len() };
    let tall = height(b, drawer, count, ui);
    let out = framed(drawer, cx, ui)
        .show(ui, |ui| {
            let wide = ui.available_width();
            let sense = if live { Sense::click() } else { Sense::hover() };
            let scroll = ScrollArea::both();
            let scroll = if drawer { scroll.min_scrolled_height(S4) } else { scroll };
            let shown = scroll
                .id_salt("grid")
                .auto_shrink([false, true])
                .max_height(tall)
                .stick_to_bottom(true)
                .show(ui, |ui| {
                    let min = if b.input.is_some() { tall } else { 0.0 };
                    let size = vec2((f32::from(b.cols) * cell[0]).max(wide), (n(held.len() + count) * S4).max(min));
                    let (rect, r) = ui.allocate_exact_size(size, sense);
                    let g = Grid {
                        look,
                        cell,
                        font: font.clone(),
                        origin: rect.min,
                        clip: ui.clip_rect(),
                    };
                    for (i, x) in held.iter().chain(b.rows.iter().take(count)).enumerate() {
                        row(&g, ui, cx, key, i, x);
                    }
                    cursor(&g, ui, &b.cursor, held.len(), r.has_focus());
                    r
                });
            shown.inner.widget_info(|| WidgetInfo::labeled(Role::TextInput, live, &b.title));
            let out = if live { listen(b, ui, cx, &shown, [wide, tall], cell, &mut kept) } else { vec![] };
            earlier(b, cx, &shown, &mut kept);
            out
        })
        .inner;
    if b.input.is_none() {
        bidi::label(ui, RichText::new("Read only").small().color(look.mute(ui)));
    }
    if let (Some(input), false) = (&b.input, out.is_empty()) {
        let mut values = Fields::new();
        values.insert("events".into(), serde_json::to_value(TermEvent::batch(&out)).unwrap_or_default());
        act::send(cx, input, values);
    }
    ui.data_mut(|d| d.insert_temp(key, kept));
}
