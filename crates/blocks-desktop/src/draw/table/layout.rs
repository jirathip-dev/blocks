use std::collections::BTreeSet;

use blocks_core::{Align as Edge, Column, Table, TablePhone};
use egui::{pos2, vec2, Color32, CursorIcon, Key, Rect, Response, Sense, Stroke, TextStyle, Ui};

use crate::cx::Cx;
use crate::look::Look;

use super::{Shown, St};

const COL_MIN: f32 = 72.0;
const COL_MAX: f32 = 640.0;
const COL_DEFAULT: f32 = 120.0;
const COL_STEP: f32 = 16.0;
const COL_BIG_STEP: f32 = 48.0;
const RESIZE_HIT: f32 = 8.0;
const SEAM_STEPS: u16 = 12;

#[derive(Clone)]
pub(super) struct Resizing {
    column: String,
    start: f32,
    was: Option<u16>,
    delta: f32,
}

pub(super) fn split_pins<'a>(b: &Table, d: &Shown<'a>, st: &St, ui: &mut Ui) -> (Vec<&'a Column>, Vec<&'a Column>, Vec<&'a Column>) {
    let first = d.cols.first().filter(|_| b.phone == Some(TablePhone::Grid) && d.cols.len() > 1);
    let mut starts: Vec<&Column> = Vec::new();
    let mut ends: Vec<&Column> = Vec::new();
    for c in &d.cols {
        match c.pin.as_ref().or_else(|| first.filter(|f| f.id == c.id).map(|_| &Edge::Start)) {
            Some(Edge::Start) => starts.push(c),
            Some(Edge::End) => ends.push(c),
            _ => {}
        }
    }
    let released = released_pins(d, &starts, &ends, st, ui);
    let (mut out_s, mut out_m, mut out_e) = (Vec::new(), Vec::new(), Vec::new());
    for c in &d.cols {
        if starts.iter().any(|s| s.id == c.id) && !released.contains(&c.id) {
            out_s.push(*c);
        } else if ends.iter().any(|e| e.id == c.id) && !released.contains(&c.id) {
            out_e.push(*c);
        } else {
            out_m.push(*c);
        }
    }
    (out_s, out_m, out_e)
}

fn released_pins(d: &Shown<'_>, starts: &[&Column], ends: &[&Column], st: &St, ui: &mut Ui) -> BTreeSet<String> {
    let avail = ui.available_width();
    let total_est: f32 = d.cols.iter().map(|c| est_width(ui, c, st)).sum();
    let mut released = BTreeSet::new();
    if avail <= 0.0 || total_est <= avail + 1.0 || (starts.is_empty() && ends.is_empty()) {
        return released;
    }
    let budget = avail * 0.5;
    let mut order: Vec<&Column> = Vec::new();
    if let Some(s0) = starts.first() {
        order.push(s0);
    }
    if let Some(e0) = ends.last() {
        order.push(e0);
    }
    order.extend(starts.iter().skip(1).copied());
    order.extend(ends.iter().rev().skip(1).copied());
    let mut used = 0.0;
    for c in order {
        let w = est_width(ui, c, st);
        if used + w <= budget {
            used += w;
        } else {
            released.insert(c.id.clone());
        }
    }
    released
}

pub(super) fn paint_seam(ui: &Ui, look: &Look, x: f32, top: f32, bottom: f32, start_side: bool) {
    let painter = ui.painter();
    let edge = look.edge(ui);
    painter.line_segment([pos2(x, top), pos2(x, bottom)], Stroke::new(1.0, edge));
    let [r, g, b, base_a] = look.scrim(ui).to_srgba_unmultiplied();
    for k in 0..SEAM_STEPS {
        let a = u32::from(base_a) * 36 * u32::from(SEAM_STEPS - k) / (100 * u32::from(SEAM_STEPS));
        let alpha = u8::try_from(a).unwrap_or(u8::MAX);
        let tint = Color32::from_rgba_unmultiplied(r, g, b, alpha);
        let sx = if start_side { x + 1.0 + f32::from(k) } else { x - 1.0 - f32::from(k) };
        let rect = Rect::from_min_max(pos2(sx, top), pos2(sx + 1.0, bottom));
        painter.rect_filled(rect, 0.0, tint);
    }
}

pub(super) fn resize_handle(d: &Shown<'_>, c: &Column, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    let h = ui.spacing().interact_size.y;
    let sense = if cx.on { Sense::click_and_drag() } else { Sense::hover() };
    let (rect, r) = ui.allocate_exact_size(vec2(RESIZE_HIT, h), sense);
    let r = if cx.on { r.on_hover_cursor(CursorIcon::ResizeHorizontal) } else { r };
    let cur = est_width(ui, c, st);
    let cur_u16 = f32_to_u16(cur);
    let label = format!("Resize {} column", c.label);
    let value = format!("{cur_u16} px");
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_label(label.as_str());
        n.set_value(value.as_str());
    });
    if cx.on && r.clicked() {
        r.request_focus();
    }
    let active = st.resizing.as_ref().is_some_and(|s| s.column == c.id);
    if active || r.hovered() || r.has_focus() {
        let ink = if active || r.has_focus() { cx.look.link(ui) } else { cx.look.edge(ui) };
        let x = rect.center().x;
        ui.painter().line_segment([pos2(x, rect.top()), pos2(x, rect.bottom())], Stroke::new(1.0, ink));
    }
    if !cx.on {
        return;
    }
    resize_drag(&r, c, cur, active, st, ui);
    if r.double_clicked() {
        toggle_auto_fit(ui, d, c, st);
    }
    if r.has_focus() {
        resize_keys(d, c, cur, st, ui);
    }
}

fn resize_drag(r: &Response, c: &Column, cur: f32, active: bool, st: &mut St, ui: &Ui) {
    if r.drag_started() {
        st.resizing = Some(Resizing {
            column: c.id.clone(),
            start: cur,
            was: st.layout.widths.get(&c.id).copied(),
            delta: 0.0,
        });
    }
    if r.dragged() {
        if let Some(drag) = st.resizing.as_mut().filter(|s| s.column == c.id) {
            if ui.input(|i| i.key_pressed(Key::Escape)) {
                match drag.was {
                    Some(w) => {
                        st.layout.widths.insert(c.id.clone(), w);
                    }
                    None => {
                        st.layout.widths.remove(&c.id);
                    }
                }
                st.resizing = None;
                return;
            }
            drag.delta += r.drag_delta().x;
            let next = f32_to_u16((drag.start + drag.delta).clamp(COL_MIN, COL_MAX));
            st.layout.widths.insert(c.id.clone(), next);
        }
    }
    if r.drag_stopped() && active {
        st.resizing = None;
    }
}

fn resize_keys(d: &Shown<'_>, c: &Column, cur: f32, st: &mut St, ui: &mut Ui) {
    let shift = ui.input(|i| i.modifiers.shift);
    let step = if shift { COL_BIG_STEP } else { COL_STEP };
    if ui.input(|i| i.key_pressed(Key::ArrowLeft)) {
        st.layout.widths.insert(c.id.clone(), f32_to_u16((cur - step).clamp(COL_MIN, COL_MAX)));
    } else if ui.input(|i| i.key_pressed(Key::ArrowRight)) {
        st.layout.widths.insert(c.id.clone(), f32_to_u16((cur + step).clamp(COL_MIN, COL_MAX)));
    } else if ui.input(|i| i.key_pressed(Key::Enter)) {
        toggle_auto_fit(ui, d, c, st);
    } else if ui.input(|i| i.key_pressed(Key::Home)) {
        st.layout.widths.remove(&c.id);
    }
}

fn toggle_auto_fit(ui: &mut Ui, d: &Shown<'_>, c: &Column, st: &mut St) {
    let fit = auto_fit(ui, c, d);
    if st.layout.widths.get(&c.id).copied() == Some(fit) {
        st.layout.widths.remove(&c.id);
    } else {
        st.layout.widths.insert(c.id.clone(), fit);
    }
}

pub(super) fn col_width(c: &Column, st: &St) -> Option<f32> {
    st.layout.widths.get(&c.id).map(|w| f32::from(*w).clamp(COL_MIN, COL_MAX))
}

fn est_width(ui: &mut Ui, c: &Column, st: &St) -> f32 {
    if let Some(w) = col_width(c, st) {
        return w;
    }
    if let Some(w) = st.col_w.get(&c.id).copied().filter(|w| *w >= COL_MIN) {
        return w.clamp(COL_MIN, COL_MAX);
    }
    let font = TextStyle::Body.resolve(ui.style());
    let ch = ui.fonts_mut(|f| f.glyph_width(&font, '0'));
    c.width.map_or(COL_DEFAULT, |w| (f32::from(w) * ch).clamp(COL_MIN, COL_MAX))
}

fn auto_fit(ui: &mut Ui, c: &Column, d: &Shown<'_>) -> u16 {
    let font = TextStyle::Body.resolve(ui.style());
    let unit = c.unit().map(|u| format!(" {u}")).unwrap_or_default();
    let head_text = format!("{}{unit}", c.label);
    let mut best = ui.fonts_mut(|f| f.layout_no_wrap(head_text, font.clone(), Color32::WHITE).size().x);
    for r in &d.items {
        if let Some(v) = r.cells.get(&c.id) {
            let text = c.shown(v, false);
            let w = ui.fonts_mut(|f| f.layout_no_wrap(text, font.clone(), Color32::WHITE).size().x);
            if w > best {
                best = w;
            }
        }
    }
    f32_to_u16((best + 24.0).clamp(COL_MIN, COL_MAX))
}

fn f32_to_u16(v: f32) -> u16 {
    let target = v.round().clamp(0.0, f32::from(u16::MAX));
    let mut lo = 0u16;
    let mut hi = u16::MAX;
    while lo < hi {
        let mid = lo + (hi - lo).div_ceil(2);
        if f32::from(mid) <= target {
            lo = mid;
        } else {
            hi = mid - 1;
        }
    }
    lo
}
