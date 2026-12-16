use blocks_core::List;
use egui::{vec2, Align, Layout, Stroke, Ui};

use crate::cx::Cx;

const NARROW: f32 = 600.0;
const GAP: f32 = 16.0;

pub(super) fn draw(b: &List, ui: &mut Ui, cx: &mut Cx<'_>) {
    let narrow = ui.available_width().min(ui.ctx().content_rect().width()) < NARROW;
    let n = if narrow { 1 } else { b.columns.unwrap_or(2).clamp(1, 3) };
    let line = Stroke::new(1.0, cx.look.line(ui));
    let was = cx.pair.replace(narrow);
    let each = ((ui.available_width() - GAP * (f32::from(n) - 1.0)) / f32::from(n)).max(0.0);
    for (i, run) in b.rows.chunks(usize::from(n)).enumerate() {
        if i > 0 {
            ui.add_space(4.0);
            let at = ui.available_rect_before_wrap();
            ui.painter().hline(at.x_range(), at.top(), line);
            ui.add_space(4.0);
        }
        let mut splits = vec![];
        let r = ui.horizontal_top(|ui| {
            ui.spacing_mut().item_spacing.x = GAP;
            for (j, row) in run.iter().enumerate() {
                if j > 0 {
                    splits.push(ui.cursor().left() - GAP * 0.5);
                }
                ui.allocate_ui_with_layout(vec2(each, 0.0), Layout::top_down(Align::Min), |ui| {
                    ui.set_width(each);
                    cx.block(ui, row);
                });
            }
        });
        for x in splits {
            ui.painter().vline(x, r.response.rect.y_range(), line);
        }
    }
    cx.pair = was;
}
