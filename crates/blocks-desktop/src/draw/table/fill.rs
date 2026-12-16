use blocks_core::{Cell, CellEdit, Column, Fields, GridChange, Table, TableRow};
use egui::{pos2, vec2, Key, Rect, RichText, Sense, Shape, Stroke, Ui};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::look::Look;

use super::{Shown, St};

#[derive(Clone)]
pub(super) struct FillDrag {
    pub(super) row: String,
    pub(super) column: String,
    pub(super) value: Cell,
    pub(super) targets: Vec<String>,
    pub(super) count: usize,
}

fn fill_key(ui: &Ui) -> bool {
    ui.input(|i| {
        i.events.iter().any(|e| match e {
            egui::Event::Key { key: Key::D, pressed: true, modifiers, .. } => {
                modifiers.ctrl || modifiers.command || i.modifiers.ctrl || i.modifiers.command
            }
            egui::Event::Key { key: Key::ArrowDown, pressed: true, modifiers, .. } => modifiers.alt || i.modifiers.alt,
            _ => false,
        })
    })
}

fn fill_value(b: &Table, r: &TableRow, c: &Column, st: &St) -> Option<Cell> {
    if let Some(t) = st.typing.as_ref().filter(|t| t.row == r.id && t.column == c.id) {
        if let Some(v) = c.parse(&t.text) {
            return Some(v);
        }
    }
    r.cells
        .get(&c.id)
        .or_else(|| b.rows.iter().find(|x| x.id == r.id).and_then(|x| x.cells.get(&c.id)))
        .map(|v| Cell::from(v.plain()))
}

fn send_fill(b: &Table, column: &str, value: &Cell, targets: &[String], count: usize, cx: &mut Cx<'_>) {
    let Some(edit) = &b.edit else { return };
    for id in targets.iter().take(count) {
        let change = GridChange::Cell(Box::new(CellEdit {
            row: id.clone(),
            column: column.to_owned(),
            value: value.clone(),
        }));
        let v = serde_json::to_value(&change).unwrap_or_default();
        act::send(cx, &edit.action, Fields::from_iter([(edit.name.clone(), v)]));
    }
}

pub(super) fn key_fill(b: &Table, d: &Shown<'_>, st: &mut St, ui: &Ui, cx: &mut Cx<'_>) {
    if !cx.on || b.edit.is_none() || !fill_key(ui) {
        return;
    }
    let at = st
        .typing
        .as_ref()
        .map(|t| (t.row.clone(), t.column.clone()))
        .or_else(|| st.active.clone());
    let Some((row, col)) = at else { return };
    let targets = b.fill_targets(&d.rows, &row, &col);
    if targets.is_empty() {
        return;
    }
    let (Some(c), Some(r)) = (b.columns.iter().find(|c| c.id == col), d.rows.iter().find(|r| r.id == row)) else {
        return;
    };
    let Some(val) = fill_value(b, r, c, st) else { return };
    let mut ids = targets;
    if r.cells.get(&col).map(Cell::plain) != Some(val.plain()) {
        ids.insert(0, row);
    }
    send_fill(b, &col, &val, &ids, ids.len(), cx);
    st.typing = None;
}

pub(super) fn fill_grip(
    b: &Table,
    r: &TableRow,
    c: &Column,
    targets: &[String],
    cell: &egui::Response,
    st: &mut St,
    ui: &mut Ui,
    cx: &Cx<'_>,
) {
    let rect = Rect::from_min_size(pos2(cell.rect.right() - 4.0, cell.rect.bottom() - 8.0), vec2(8.0, 8.0));
    let grip = ui.interact(rect, ui.scope_id().with(("fill", &r.id, &c.id)), Sense::drag());
    let said = format!("Fill down {}, {}", c.label, b.name(r));
    ui.ctx().accesskit_node_builder(grip.id, |n| n.set_label(said.as_str()));
    let mine = |p: &(String, String)| p.0 == r.id && p.1 == c.id;
    let lit = cell.hovered()
        || grip.hovered()
        || grip.dragged()
        || st.typing.as_ref().is_some_and(|t| t.row == r.id && t.column == c.id)
        || st.active.as_ref().is_some_and(mine)
        || st.fill.as_ref().is_some_and(|f| f.row == r.id && f.column == c.id);
    if lit {
        ui.painter().rect(rect, 0.0, cx.look.link(ui), Stroke::new(1.0, cx.look.card(ui)), egui::StrokeKind::Inside);
    }
    if cx.on && !st.fill_cancelled && (grip.drag_started() || grip.dragged()) && st.fill.is_none() {
        if let Some(val) = fill_value(b, r, c, st) {
            st.typing = None;
            st.fill = Some(FillDrag {
                row: r.id.clone(),
                column: c.id.clone(),
                value: val,
                targets: targets.to_vec(),
                count: 0,
            });
        }
    }
}

pub(super) fn paint_fill(slot: egui::layers::ShapeIdx, rect: Rect, r: &TableRow, c: &Column, st: &St, ui: &Ui, look: &Look) {
    let Some(f) = &st.fill else { return };
    if f.column != c.id {
        return;
    }
    if f.row == r.id {
        let edge = Shape::rect_stroke(rect, 0.0, Stroke::new(1.0, look.link(ui)), egui::StrokeKind::Inside);
        ui.painter().set(slot, edge);
    } else if f.targets.iter().take(f.count).any(|id| id == &r.id) {
        let fill = Shape::rect_filled(rect, 0.0, look.accent_tint(ui));
        let edge = Shape::rect_stroke(rect, 0.0, Stroke::new(1.0, look.link(ui)), egui::StrokeKind::Inside);
        ui.painter().set(slot, Shape::Vec(vec![fill, edge]));
    }
}

pub(super) fn finish_fill(b: &Table, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let down = ui.input(|i| i.pointer.primary_down());
    if !down {
        st.fill_cancelled = false;
    }
    if st.fill.is_none() {
        return;
    }
    if ui.input(|i| i.key_pressed(Key::Escape)) {
        st.fill = None;
        st.fill_cancelled = down;
        return;
    }
    let pos = ui.input(|i| i.pointer.interact_pos());
    if down {
        if let (Some(f), Some(p)) = (st.fill.as_mut(), pos) {
            f.count = f.targets.iter().enumerate().fold(0, |k, (i, id)| {
                if st.ys.get(id).is_some_and(|(top, _)| p.y >= *top) {
                    i + 1
                } else {
                    k
                }
            });
        }
        if let Some(f) = st.fill.as_ref().filter(|f| f.count > 0) {
            if let Some(c) = b.columns.iter().find(|c| c.id == f.column) {
                let text = Table::fill_status(c, &f.value, f.count, false);
                bidi::label(ui, RichText::new(text).small().color(cx.look.mute(ui)));
            }
        }
        return;
    }
    if let Some(f) = st.fill.take().filter(|f| f.count > 0) {
        send_fill(b, &f.column, &f.value, &f.targets, f.count, cx);
    }
}
