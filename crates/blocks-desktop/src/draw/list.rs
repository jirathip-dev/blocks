use blocks_core::{Block, Density, List, ListStyle};
use egui::{vec2, ScrollArea, Ui};

use crate::cx::{Cx, Draw};
use crate::look::FACE_ROW;

pub(super) const DRAW: Option<Draw<List>> = Some(draw);

mod pairs;

fn draw(b: &List, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.rows.is_empty() {
        if let Some(e) = &b.empty {
            super::craft::draw_empty(e, ui, cx);
        } else {
            ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
        }
        return;
    }
    if b.style == Some(ListStyle::Pairs) {
        return pairs::draw(b, ui, cx);
    }
    if b.style == Some(ListStyle::Feed) && b.rows.iter().any(|r| matches!(r, Block::Row(_))) {
        let tight = b.density == Some(Density::Compact);
        return super::row::feed(&b.rows, tight, b.next.as_ref(), ui, cx);
    }
    if b.style == Some(ListStyle::Sources) && b.rows.iter().any(|r| matches!(r, Block::Row(_))) {
        return super::row::sources(&b.rows, b.id.as_deref(), ui, cx);
    }
    if b.across == Some(true) {
        cx.tile = true;
        let shown = ScrollArea::horizontal().show(ui, |ui| ui.horizontal(|ui| cx.blocks(ui, &b.rows)));
        let edges = super::fade::FadeEdges::compute(
            shown.state.clamped_offset().x,
            shown.inner_rect.width(),
            shown.content_size.x,
        );
        super::fade::paint_x(ui, shown.inner_rect, edges, cx.look.bg(ui));
        cx.tile = false;
        return;
    }
    cx.slot = b
        .rows
        .iter()
        .filter_map(|r| match r {
            Block::Row(r) => r.figure.as_ref().filter(|f| super::stack::has(f)),
            _ => None,
        })
        .map(|f| super::stack::width(f, FACE_ROW))
        .fold(0.0, f32::max);
    cx.blocks(ui, &b.rows);
    cx.slot = 0.0;
}
