use blocks_core::{Figure, Person};
use egui::{pos2, vec2, Align2, Color32, FontId, Rect, Sense, Stroke, Ui, WidgetInfo};

use super::mood::Turned;
use crate::art::is_picture_src;
use crate::cx::Cx;
use crate::look::RING;
use crate::picture::{Crop, Fit, Frame, Have, Size};

const STEP: f32 = 0.75;
const SETTLE: f32 = 0.92;
const LETTER: f32 = 0.42;

pub(super) fn has(f: &Figure) -> bool {
    f.avatars.as_ref().is_some_and(|a| !a.is_empty())
}

pub(super) fn width(f: &Figure, size: f32) -> f32 {
    let (faces, more) = f.stack();
    let n = faces.len() + usize::from(more.is_some());
    let rest = u16::try_from(n.saturating_sub(1)).map_or(0.0, f32::from);
    if n == 0 {
        0.0
    } else {
        size + size * STEP * rest
    }
}

pub(super) fn draw(f: &Figure, size: f32, ring: Color32, ui: &mut Ui, cx: &Cx<'_>, block: &str) -> Rect {
    let (faces, more) = f.stack();
    let (rect, r) = ui.allocate_exact_size(vec2(width(f, size), size), Sense::hover());
    let said = f.said(cx.locale());
    r.widget_info(|| WidgetInfo::labeled(egui::Role::Image, true, &said));
    let at = |i: usize| {
        let i = u16::try_from(i).map_or(0.0, f32::from);
        Rect::from_min_size(pos2(rect.min.x + size * STEP * i, rect.min.y), vec2(size, size))
    };
    for (i, p) in faces.iter().enumerate() {
        let key = format!("{block}:{}", p.name);
        let k = cx.arrival(ui, &key);
        let t = super::mood::pose(ui, cx, &key, p.mood.as_ref(), at(i), true);
        face(p, at(i), ring, k, t, ui, cx);
    }
    if let Some(n) = more {
        let spot = at(faces.len());
        let paint = ui.painter();
        paint.circle_filled(spot.center(), size / 2.0, cx.look.line(ui));
        rim(ui, spot, ring);
        let font = FontId::proportional(size * LETTER * 0.8);
        paint.text(
            spot.center(),
            Align2::CENTER_CENTER,
            format!("+{n}"),
            font,
            cx.look.fg(ui),
        );
    }
    rect
}

fn rim(ui: &Ui, spot: Rect, ring: Color32) {
    let r = spot.width() / 2.0 + RING / 2.0;
    ui.painter().circle_stroke(spot.center(), r, Stroke::new(RING, ring));
}

pub(super) fn face(p: &Person, spot: Rect, ring: Color32, k: f32, t: Turned, ui: &Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let paint = ui.painter();
    let centre = t.at(spot.center());
    if k < 1.0 {
        paint.circle_filled(centre, spot.width() / 2.0, look.card(ui));
        paint.circle_stroke(centre, spot.width() / 2.0 - 0.5, Stroke::new(1.0, look.edge(ui)));
    }
    rim(ui, spot.translate(centre - spot.center()), ring);
    super::mood::ring(ui, cx, p.mood.as_ref(), spot, t, true);
    let grow = if look.still { 1.0 } else { SETTLE + (1.0 - SETTLE) * k };
    let shown = Rect::from_center_size(centre, spot.size() * grow);
    let frame = Frame {
        size: Size::Exact(shown.size()),
        fit: Fit::Thumb,
        crop: Crop::Cover,
    };
    let src = p.image.as_deref().filter(|s| is_picture_src(s));
    if let Some(Have::Ready(t2)) = src.map(|s| cx.have(ui, s, &frame)) {
        frame
            .image(t2, shown.size())
            .corner_radius(shown.width() / 2.0)
            .rotate(t.angle(), vec2(0.5, 0.5))
            .tint(Color32::WHITE.gamma_multiply(k))
            .paint_at(ui, shown);
        return;
    }
    paint.circle_filled(
        shown.center(),
        shown.width() / 2.0,
        look.cat(ui, p.hue()).gamma_multiply(k),
    );
    let initial: String = p.name.trim().chars().take(1).flat_map(char::to_uppercase).collect();
    let font = FontId::proportional(spot.width() * LETTER);
    t.letter(ui, spot.center(), initial, font, look.bg(ui).gamma_multiply(k));
}
