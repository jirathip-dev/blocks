use blocks::{Shown, Stat, Tone};
use egui::emath::Numeric;
use egui::{pos2, vec2, RichText, Sense, Stroke, Ui};
use serde_json::Number;

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Stat>> = Some(draw);

const MIN_TILE_W: f32 = 124.0;
const MAX_COLS: usize = 4;

struct Tile<'a> {
    label: Option<&'a str>,
    value: Option<&'a Shown>,
    unit: Option<&'a str>,
    tone: Option<&'a Tone>,
    spark: &'a [Number],
}

fn grid_cols(avail: f32, count: usize, gap: f32) -> usize {
    if count <= 1 {
        return 1;
    }
    let cap = count.min(MAX_COLS);
    let mut cols = 1usize;
    for c in 2..=cap {
        let c_f = f32::from(u16::try_from(c).unwrap_or(u16::MAX));
        let needed = c_f * MIN_TILE_W + (c_f - 1.0) * gap;
        if avail >= needed {
            cols = c;
        }
    }
    cols
}

fn draw(b: &Stat, ui: &mut Ui, cx: &mut Cx<'_>) {
    let one = Tile {
        label: b.label.as_deref(),
        value: b.value.as_ref(),
        unit: b.unit.as_deref(),
        tone: b.tone.as_ref(),
        spark: b.spark.as_deref().unwrap_or_default(),
    };
    let tiles: Vec<Tile<'_>> = match &b.items {
        Some(items) => items
            .iter()
            .map(|i| Tile {
                label: Some(&i.label),
                value: Some(&i.value),
                unit: i.unit.as_deref(),
                tone: i.tone.as_ref(),
                spark: i.spark.as_deref().unwrap_or_default(),
            })
            .collect(),
        None => vec![one],
    };
    if tiles.is_empty() {
        ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
        return;
    }
    let look = cx.look;
    let gap = ui.spacing().item_spacing.x.max(8.0);
    let avail = ui.available_width().max(MIN_TILE_W);
    let cols = grid_cols(avail, tiles.len(), gap);
    let cols_f = f32::from(u16::try_from(cols).unwrap_or(1));
    let tile_w = ((avail - gap * (cols_f - 1.0)) / cols_f).floor().max(80.0);
    let pad_x = 14i8;
    let inner_w = (tile_w - f32::from(pad_x) * 2.0 - 2.0).max(40.0);

    for chunk in tiles.chunks(cols) {
        ui.horizontal_top(|ui| {
            ui.spacing_mut().item_spacing.x = gap;
            for t in chunk {
                egui::Frame::new()
                    .fill(look.card(ui))
                    .stroke(Stroke::new(1.0, look.line(ui)))
                    .corner_radius(look.radius())
                    .inner_margin(egui::Margin::symmetric(pad_x, 10))
                    .show(ui, |ui| {
                        ui.set_width(inner_w);
                        ui.vertical(|ui| tile(t, inner_w, ui, cx));
                    });
            }
        });
    }
}

fn tile(t: &Tile<'_>, width: f32, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    if let Some(l) = t.label {
        bidi::label(ui, RichText::new(l).small().color(look.mute(ui)));
    }
    ui.add_space(2.0);
    let value = t.value.map(|v| shown(v, cx.values(), cx.now)).unwrap_or_default();
    let unit = t.unit.map(|u| format!(" {u}")).unwrap_or_default();
    bidi::label(
        ui,
        RichText::new(format!("{value}{unit}"))
            .strong()
            .size(20.0)
            .color(look.tone(ui, t.tone)),
    );
    let points: Vec<f64> = t.spark.iter().filter_map(Number::as_f64).collect();
    if points.len() < 2 {
        return;
    }
    ui.add_space(4.0);
    let hi = points.iter().copied().fold(1.0, f64::max);
    let (r, painter) = ui.allocate_painter(vec2(width.min(120.0), 14.0), Sense::hover());
    let step = r.rect.width() / f32::from(u16::try_from(points.len() - 1).unwrap_or(u16::MAX));
    let line: Vec<_> = (0u16..)
        .zip(&points)
        .map(|(x, v)| {
            let y = f32::from_f64(v / hi * 12.0);
            pos2(r.rect.left() + f32::from(x) * step, r.rect.bottom() - y)
        })
        .collect();
    painter.add(egui::Shape::line(line, Stroke::new(1.5, look.tone(ui, t.tone))));
}
