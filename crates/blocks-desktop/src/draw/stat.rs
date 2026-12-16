use blocks_core::theme::Current;
use blocks_core::{Figure, Shown, Stat, Tone};
use egui::emath::Numeric;
use egui::{pos2, vec2, CursorIcon, Rect, RichText, Sense, Stroke, Ui};
use serde_json::{Number, Value};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{MARK, TAP};
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Stat>> = Some(draw);

const MIN_TILE_W: f32 = 124.0;
const MAX_COLS: usize = 4;

struct Tile<'a> {
    id: Option<&'a str>,
    label: Option<&'a str>,
    value: Option<&'a Shown>,
    unit: Option<&'a str>,
    tone: Option<&'a Tone>,
    figure: Option<&'a Figure>,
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
    let tiles: Vec<Tile<'_>> = match &b.items {
        Some(items) => items
            .iter()
            .map(|i| Tile {
                id: i.id.as_deref().filter(|id| !id.is_empty()),
                label: Some(&i.label),
                value: Some(&i.value),
                unit: i.unit.as_deref(),
                tone: i.tone.as_ref(),
                figure: i.figure.as_ref(),
                spark: i.spark.as_deref().unwrap_or_default(),
            })
            .collect(),
        None => vec![Tile {
            id: None,
            label: b.label.as_deref(),
            value: b.value.as_ref(),
            unit: b.unit.as_deref(),
            tone: b.tone.as_ref(),
            figure: b.figure.as_ref(),
            spark: b.spark.as_deref().unwrap_or_default(),
        }],
    };
    if tiles.is_empty() {
        ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
        return;
    }
    let pick = b.items.as_ref().and(b.pick.as_ref()).filter(|p| !p.name.is_empty());
    let picked = pick
        .and_then(|p| cx.held(&p.name).map_or(p.default.as_deref(), Value::as_str))
        .map(str::to_owned);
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
                let target = pick.and_then(|p| Some((p.name.as_str(), t.id?)));
                card(t, target, picked.as_deref(), pad_x, inner_w, ui, cx);
            }
        });
    }
}

fn card(
    t: &Tile<'_>,
    target: Option<(&str, &str)>,
    picked: Option<&str>,
    pad_x: i8,
    inner_w: f32,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) {
    let look = cx.look;
    let fill_style = look.style.as_ref().is_some_and(|s| s.current == Current::Fill);
    let on = target.is_some_and(|(_, id)| picked == Some(id));
    let fill = if on && fill_style { look.edge(ui) } else { look.card(ui) };
    let border = if on && !fill_style {
        look.lead(ui)
    } else if on {
        look.edge(ui)
    } else {
        look.line(ui)
    };
    let framed = egui::Frame::new()
        .fill(fill)
        .stroke(Stroke::new(1.0, border))
        .corner_radius(look.radius())
        .inner_margin(egui::Margin::symmetric(pad_x, 10))
        .show(ui, |ui| {
            ui.set_width(inner_w);
            if target.is_some() {
                ui.set_min_height((TAP - 20.0).max(0.0));
            }
            ui.vertical(|ui| tile(t, inner_w, ui, cx));
        });
    if on && !fill_style {
        let rect = framed.response.rect;
        let bar = Rect::from_min_max(rect.min, pos2(rect.min.x + MARK, rect.max.y));
        ui.painter().rect_filled(bar, 0.0, look.lead(ui));
    }
    if let Some((name, id)) = target {
        let resp = ui
            .interact(framed.response.rect, ui.scope_id().with(("stat-pick", name, id)), Sense::click())
            .on_hover_cursor(CursorIcon::PointingHand);
        if resp.clicked() {
            let next = if on { Value::Null } else { Value::from(id) };
            act::pick(cx, name, next);
        }
    }
}

fn tile(t: &Tile<'_>, width: f32, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let has_fig = t
        .figure
        .is_some_and(|f| super::craft::draw_figure_tile(ui, cx, f, super::craft::STAT_TILE, super::craft::ICON_SM));
    if has_fig {
        ui.add_space(4.0);
    }
    if let Some(l) = t.label {
        bidi::label(ui, RichText::new(l).small().color(look.mute(ui)));
    }
    ui.add_space(2.0);
    let value = t.value.map(|v| shown(v, cx.values(), cx.now)).unwrap_or_default();
    let unit = t.unit.map(|u| format!(" {u}")).unwrap_or_default();
    let ink = if has_fig { look.fg(ui) } else { look.tone(ui, t.tone) };
    bidi::label(
        ui,
        RichText::new(format!("{value}{unit}"))
            .strong()
            .size(20.0)
            .color(ink),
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
