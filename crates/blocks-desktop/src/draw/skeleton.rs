use blocks_core::{Skeleton, SkeletonHeight, SkeletonVariant, SkeletonWidth, COLUMNS, LOADING};
use egui::emath::Numeric;
use egui::{pos2, vec2, CornerRadius, Rect, Sense, Stroke, StrokeKind, Ui};

use crate::cx::{Cx, Draw};
use crate::look::TAP;

pub(super) const DRAW: Option<Draw<Skeleton>> = Some(draw);

const GAP: f32 = 8.0;
const PAD: f32 = 12.0;
const LINE: f32 = 12.0;
const AVATAR: f32 = 32.0;
const SWEEP: f64 = 1.6;
const PHONE: f32 = 600.0;
const RAGGED: [f32; 3] = [1.0, 0.92, 0.86];
const PRIMARY: [f32; 4] = [0.68, 0.82, 0.54, 0.74];
const SECONDARY: [f32; 4] = [0.42, 0.46, 0.36, 0.40];

struct Bones {
    at: Vec<(Rect, CornerRadius)>,
    pill: CornerRadius,
}

impl Bones {
    fn add(&mut self, r: Rect) {
        self.at.push((r, self.pill));
    }
}

fn lines(s: &Skeleton) -> u8 {
    s.lines.unwrap_or_else(|| s.variant.clone().unwrap_or_default().lines())
}

fn rows(s: &Skeleton) -> u8 {
    s.rows.unwrap_or_else(|| s.variant.clone().unwrap_or_default().rows())
}

fn columns(s: &Skeleton) -> u8 {
    s.columns.unwrap_or(COLUMNS)
}

fn fraction(w: Option<&SkeletonWidth>) -> f32 {
    match w {
        Some(SkeletonWidth::Xs) => 0.25,
        Some(SkeletonWidth::Sm) => 0.4,
        Some(SkeletonWidth::Md) => 0.65,
        Some(SkeletonWidth::Lg) => 0.85,
        _ => 1.0,
    }
}

fn diameter(w: Option<&SkeletonWidth>) -> f32 {
    match w {
        Some(SkeletonWidth::Xs) => 24.0,
        Some(SkeletonWidth::Sm) => 32.0,
        Some(SkeletonWidth::Lg) => 56.0,
        Some(SkeletonWidth::Full) => 72.0,
        _ => 40.0,
    }
}

fn tall(h: Option<&SkeletonHeight>, or: f32) -> f32 {
    match h {
        Some(SkeletonHeight::Xs) => 12.0,
        Some(SkeletonHeight::Sm) => 16.0,
        Some(SkeletonHeight::Md) => TAP,
        Some(SkeletonHeight::Lg) => 120.0,
        Some(SkeletonHeight::Xl) => 200.0,
        _ => or,
    }
}

fn bar(left: f32, top: f32, w: f32, h: f32) -> Rect {
    Rect::from_min_size(pos2(left, top), vec2(w.max(0.0), h))
}

fn ragged(n: u8, left: f32, top: f32, w: f32, bones: &mut Bones) -> f32 {
    let mut y = top;
    let widths = RAGGED.iter().cycle().take(usize::from(n));
    for (i, f) in widths.enumerate() {
        let last = n > 1 && i + 1 == usize::from(n);
        bones.add(bar(left, y, w * if last { 0.68 } else { *f }, LINE));
        y += LINE + GAP;
    }
    (y - GAP - top).max(0.0)
}

fn height(s: &Skeleton) -> f32 {
    let lines = f32::from(lines(s));
    let rows = f32::from(rows(s));
    match s.variant.as_ref() {
        Some(SkeletonVariant::Text) => lines * (LINE + GAP) - GAP,
        Some(SkeletonVariant::Rect) => tall(s.height.as_ref(), 120.0),
        Some(SkeletonVariant::Circle) => diameter(s.width.as_ref()),
        Some(SkeletonVariant::Card) => PAD * 2.0 + AVATAR + GAP + lines * (LINE + GAP) - GAP,
        Some(SkeletonVariant::List) => rows * TAP,
        Some(SkeletonVariant::Table) => (rows + 1.0) * TAP,
        _ => tall(s.height.as_ref(), 16.0),
    }
}

fn table(s: &Skeleton, r: Rect, bones: &mut Bones, lines: &mut Vec<f32>) {
    let all = columns(s);
    let cols = if r.width() < PHONE { all.min(2) } else { all };
    let step = r.width() / f32::from(cols.max(1));
    for row in 0..=rows(s) {
        let top = r.top() + f32::from(row) * TAP;
        for c in 0..cols {
            let left = r.left() + f32::from(c) * step;
            let w = if row == 0 { 0.5 } else { 0.7 };
            bones.add(bar(left, top + (TAP - LINE) / 2.0, (step - GAP) * w, LINE));
        }
        lines.push(top + TAP);
    }
}

fn list(s: &Skeleton, r: Rect, bones: &mut Bones, lines: &mut Vec<f32>) {
    let text = r.width() - AVATAR - GAP * 3.0 - r.width() * 0.14;
    let pairs = PRIMARY.iter().zip(SECONDARY.iter()).cycle().take(usize::from(rows(s)));
    for (row, (p, q)) in (0_u8..).zip(pairs) {
        let top = r.top() + f32::from(row) * TAP;
        let round = Rect::from_min_size(pos2(r.left(), top + (TAP - AVATAR) / 2.0), vec2(AVATAR, AVATAR));
        bones.at.push((round, CornerRadius::same(255)));
        let left = r.left() + AVATAR + GAP;
        bones.add(bar(left, top + 10.0, text * p, LINE));
        bones.add(bar(left, top + 26.0, text * q, 8.0));
        let end = r.width() * 0.14;
        bones.add(bar(r.right() - end, top + (TAP - LINE) / 2.0, end, LINE));
        if row + 1 < rows(s) {
            lines.push(top + TAP);
        }
    }
}

fn card(s: &Skeleton, r: Rect, bones: &mut Bones) {
    let inner = r.shrink(PAD);
    let round = Rect::from_min_size(inner.min, vec2(AVATAR, AVATAR));
    bones.at.push((round, CornerRadius::same(255)));
    let mid = inner.top() + (AVATAR - LINE) / 2.0;
    bones.add(bar(inner.left() + AVATAR + GAP, mid, inner.width() * 0.48, LINE));
    let meta = inner.width() * 0.18;
    bones.at.push((bar(inner.right() - meta, mid, meta, LINE), CornerRadius::same(255)));
    ragged(lines(s), inner.left(), inner.top() + AVATAR + GAP, inner.width(), bones);
}

fn layout(s: &Skeleton, r: Rect, cx: &Cx<'_>, bones: &mut Bones, rules: &mut Vec<f32>) {
    let look = cx.look;
    match s.variant.as_ref() {
        Some(SkeletonVariant::Text) => {
            ragged(lines(s), r.left(), r.top(), r.width(), bones);
        }
        Some(SkeletonVariant::Rect) => {
            let w = r.width() * fraction(s.width.as_ref());
            bones.at.push((bar(r.left(), r.top(), w, r.height()), look.radius()));
        }
        Some(SkeletonVariant::Circle) => {
            let d = r.height();
            bones.at.push((bar(r.left(), r.top(), d, d), CornerRadius::same(255)));
        }
        Some(SkeletonVariant::Card) => card(s, r, bones),
        Some(SkeletonVariant::List) => list(s, r, bones, rules),
        Some(SkeletonVariant::Table) => table(s, r, bones, rules),
        _ => bones.add(bar(r.left(), r.top(), r.width() * fraction(s.width.as_ref()), r.height())),
    }
}

fn shimmer(r: Rect, bones: &Bones, ui: &Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let motion = look.style.as_ref().map_or(1.0, |st| f64::from(st.motion));
    if look.still || motion <= 0.0 {
        return;
    }
    let t = ui.input(|i| i.time);
    let k = f32::from_f64((t / (SWEEP * motion)).fract());
    let band = r.width() * 0.4;
    let x = r.left() - band + (r.width() + band) * k;
    let sheen = look.fg(ui).gamma_multiply(0.07);
    let window = Rect::from_min_max(pos2(x, r.top()), pos2(x + band, r.bottom()));
    for (b, round) in &bones.at {
        let clip = b.intersect(window);
        if clip.is_positive() {
            ui.painter_at(*b).rect_filled(clip, *round, sheen);
        }
    }
    ui.ctx().request_repaint();
}

fn draw(s: &Skeleton, ui: &mut Ui, cx: &mut Cx<'_>) {
    let name = s.label.as_deref().unwrap_or(LOADING);
    ui.ctx().accesskit_node_builder(ui.unique_id(), |n| {
        n.set_busy();
        n.set_label(name);
    });
    let look = cx.look;
    let wide = ui.available_width();
    let (r, _) = ui.allocate_exact_size(vec2(wide, height(s)), Sense::hover());
    let mut bones = Bones {
        at: vec![],
        pill: look.control_radius(),
    };
    let mut rules = vec![];
    layout(s, r, cx, &mut bones, &mut rules);
    let painter = ui.painter();
    let fill = if s.variant == Some(SkeletonVariant::Card) {
        let card = look.card(ui);
        painter.rect(r, look.radius(), card, Stroke::new(1.0, look.edge(ui)), StrokeKind::Inside);
        look.tint(ui, look.edge(ui), 0.65)
    } else {
        look.line(ui)
    };
    let hair = Stroke::new(1.0, look.line(ui));
    for y in rules {
        painter.hline(r.x_range(), y, hair);
    }
    for (b, round) in &bones.at {
        painter.rect_filled(*b, *round, fill);
    }
    shimmer(r, &bones, ui, cx);
}
