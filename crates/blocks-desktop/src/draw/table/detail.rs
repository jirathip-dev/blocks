use blocks_core::{Column, RowDetail, Table, TableRow};
use egui::{pos2, vec2, Button, Id, Rect, RichText, Shape, Ui, UiBuilder};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::look::Look;

pub(super) fn lit<R>(c: &Column, look: &Look, ui: &mut Ui, add: impl FnOnce(&mut Ui) -> R) -> R {
    if c.highlight != Some(true) {
        return add(ui);
    }
    let slot = ui.painter().add(Shape::Noop);
    let inner = ui.scope(add);
    let tint = look.tint(ui, look.lead(ui), 0.14);
    ui.painter().set(slot, Shape::rect_filled(inner.response.rect.expand(2.0), 0.0, tint));
    inner.inner
}

fn toggle(b: &Table, r: &TableRow, d: &RowDetail, c: Option<&Column>, label: &str, ui: &mut Ui, cx: &mut Cx<'_>) {
    let open = d.is_open();
    let what = c.map_or_else(|| b.name(r), |c| format!("{} of {}", c.label, b.name(r)));
    let name = format!("{} {what}", if open { "Close" } else { "Open" });
    let mark = format!("{label}{}{}", if label.is_empty() { "" } else { " " }, if open { "▾" } else { "▸" });
    let key = format!("fold:{}:{}", r.id, c.map_or("", |c| c.id.as_str()));
    let text = RichText::new(mark).color(cx.look.fg(ui));
    let on = cx.act_on(Some("fold"));
    let pressed = act::pressed(ui, cx, Some(&key), on, Some("fold"), Button::new(bidi::text(ui, text)).frame(false));
    ui.ctx().accesskit_node_builder(pressed.id, |n| {
        n.set_label(name.as_str());
        n.set_expanded(open);
    });
    if pressed.clicked() {
        act::send(cx, "fold", d.flip(&r.id));
    }
}

pub(super) fn cell(b: &Table, r: &TableRow, c: &Column, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(d) = r.detail_of(Some(&c.id)) {
        let text = r.cells.get(&c.id).map(|v| c.shown(v, false)).unwrap_or_default();
        toggle(b, r, d, Some(c), &text, ui, cx);
    }
}

pub(super) fn row(b: &Table, r: &TableRow, ui: &mut Ui, cx: &mut Cx<'_>, add: impl FnOnce(&mut Ui, &mut Cx<'_>)) {
    let Some(d) = r.detail_of(None) else { return add(ui, cx) };
    ui.horizontal(|ui| {
        toggle(b, r, d, None, "", ui, cx);
        add(ui, cx);
    });
}

fn spot(b: &Table, r: &TableRow, d: &RowDetail) -> Id {
    Id::unique(("blocks-table-detail", b.id.as_deref(), r.id.as_str(), d.column.as_deref()))
}

pub(super) fn reserve<'a>(b: &Table, r: &'a TableRow, ui: &mut Ui, spots: &mut Vec<(&'a RowDetail, Id, f32)>) {
    for d in r.opened() {
        let id = spot(b, r, d);
        let tall: f32 = ui.data_mut(|m| m.get_temp(id)).unwrap_or_default();
        spots.push((d, id, ui.cursor().top()));
        ui.allocate_space(vec2(0.0, tall));
        ui.end_row();
    }
}

pub(super) fn draw(spots: &[(&RowDetail, Id, f32)], grid: Rect, ui: &mut Ui, cx: &mut Cx<'_>) {
    for (d, id, top) in spots {
        let room = Rect::from_min_size(pos2(grid.left(), *top), vec2(grid.width(), f32::INFINITY));
        let tall = ui.scope_builder(UiBuilder::new().max_rect(room), |ui| cx.blocks(ui, &d.blocks)).response.rect.height();
        let was: f32 = ui.data_mut(|m| m.get_temp(*id)).unwrap_or_default();
        if (was - tall).abs() > 0.5 {
            ui.data_mut(|m| m.insert_temp(*id, tall));
            ui.ctx().request_discard("a table detail changed height");
        }
    }
}
