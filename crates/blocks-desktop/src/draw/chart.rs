use std::borrow::Cow;

use blocks_core::gesture::Rules;
use blocks_core::{Chart, ChartKind, Named, Fields, PointGrab, PointMove, PointReach, Series, Tap, Tone};
use egui::accesskit::Role;
use egui::emath::Numeric;
use egui::{
    pos2, vec2, Align, Align2, Area as Float, CollapsingHeader, Color32, Grid, Id, Layout, Order, Pos2, Rect, Response,
    RichText, Sense, Shape, Stroke, StrokeKind, TextWrapMode, Ui, UiBuilder, WidgetInfo,
};
use serde_json::{Number, Value};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{Look, MARK, TAP};

pub(super) const DRAW: Option<Draw<Chart>> = Some(draw);

const H: f32 = 180.0;
const H_NARROW: f32 = 150.0;
const NARROW: f32 = 520.0;
const WIDE: f32 = 700.0;
const TICKS: f32 = 40.0;
const X_ROW: f32 = 18.0;
const KEY: f32 = 8.0;
const LINE_KEY: f32 = 12.0;
const RING: f32 = 180.0;
const RING_NARROW: f32 = 160.0;

struct Held {
    series: usize,
    at: usize,
    from: f64,
    to: PointMove,
}

fn f(n: usize) -> f32 {
    f32::from(u16::try_from(n).unwrap_or(u16::MAX))
}

fn thai(b: &Named) -> bool {
    b.lang.as_deref() == Some("th")
}

fn at(s: &Series, i: usize) -> Option<f64> {
    s.values.get(i).and_then(Number::as_f64)
}

fn value(b: &Named, v: Option<f64>) -> String {
    Named::written(v, b.format.as_ref(), b.currency.as_deref())
}

fn label(b: &Named, x: &str, long: bool) -> String {
    Named::month(x, long, thai(b), b.era.as_ref())
}

fn pct(share: f64) -> String {
    format!("{:.0}%", share.round())
}

fn draw(c: &Chart, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Chart::Named(b) = c else { return };
    let look = cx.look;
    look.surface(ui, None).show(ui, |ui| {
        ui.set_width(ui.available_width());
        bidi::label(ui, RichText::new(&b.title).strong().color(look.fg(ui)));
        if b.chart == ChartKind::Donut {
            donut(b, ui, cx);
        } else {
            plot(b, ui, cx);
        }
    });
}

fn tap_at(t: &Tap, x: &str, sel: Option<&str>) -> Tap {
    let mut t = t.clone();
    if sel == Some(x) {
        t.action = None;
    }
    t.values.get_or_insert_default().insert("x".into(), x.into());
    t
}

fn selected(b: &Named, ui: &Ui, id: Id) -> Option<String> {
    ui.data(|d| d.get_temp::<(Option<String>, Option<String>)>(id.with("pick")))
        .filter(|(from, _)| *from == b.selected)
        .map_or_else(|| b.selected.clone(), |(_, to)| to)
}

fn choose(b: &Named, ui: &Ui, id: Id, x: &str, sel: Option<&str>) {
    let to = (sel != Some(x)).then(|| x.to_owned());
    ui.data_mut(|d| d.insert_temp(id.with("pick"), (b.selected.clone(), to)));
}

fn over(ui: &Ui, id: Id) -> Option<usize> {
    ui.data(|d| d.get_temp::<Option<usize>>(id.with("over"))).flatten()
}

fn hover(ui: &Ui, id: Id, at: Option<usize>) {
    if over(ui, id) != at {
        ui.data_mut(|d| d.insert_temp(id.with("over"), at));
        ui.ctx().request_repaint();
    }
}

fn put(ui: &mut Ui, r: Rect, layout: Layout, fit: TextWrapMode, text: RichText) -> Response {
    let mut c = ui.new_child(UiBuilder::new().max_rect(r).layout(layout));
    c.style_mut().wrap_mode = Some(fit);
    bidi::label(&mut c, text)
}

fn key(ui: &mut Ui, color: Color32, line: bool, dash: bool) {
    let side = ui.text_style_height(&egui::TextStyle::Small);
    let (r, _) = ui.allocate_exact_size(vec2(if line { LINE_KEY } else { KEY }, side), Sense::hover());
    let c = r.center();
    if !line {
        ui.painter().rect_filled(Rect::from_center_size(c, vec2(KEY, KEY)), 0.0, color);
        return;
    }
    let ends = [pos2(r.left(), c.y), pos2(r.right(), c.y)];
    let pen = Stroke::new(2.0, color);
    if dash {
        ui.painter().extend(Shape::dashed_line(&ends, pen, 3.0, 2.0));
    } else {
        ui.painter().line_segment(ends, pen);
    }
}

fn grabbed(b: &Named, ui: &Ui, base: Id, h: f32) -> Option<Held> {
    let dy = ui.input(|i| i.pointer.total_drag_delta())?.y;
    let (lo, hi) = b.axis();
    let held = b.series.iter().enumerate().find_map(|(si, s)| {
        let i = (0..s.values.len()).find(|i| ui.ctx().is_being_dragged(base.with((si, *i))))?;
        let grab = PointGrab {
            series: s.name.clone(),
            at: b.x.get(i)?.clone(),
        };
        let px = f64::from(h) * b.step(s) / (hi - lo);
        let steps = <i32 as Numeric>::from_f64((-f64::from(dy) / px).round());
        Some(Held {
            series: si,
            at: i,
            from: at(s, i)?,
            to: b.candidate(&grab, &PointReach { steps })?,
        })
    })?;
    ui.data_mut(|d| d.insert_temp(base, held.to.clone()));
    Some(held)
}

fn moved<'a>(b: &'a Named, held: Option<&Held>) -> Cow<'a, Named> {
    let Some(h) = held else { return Cow::Borrowed(b) };
    let mut c = b.clone();
    if let Some(v) = c.series.get_mut(h.series).and_then(|s| s.values.get_mut(h.at)) {
        *v = h.to.y.clone();
    }
    Cow::Owned(c)
}

fn legend(b: &Named, ui: &mut Ui, look: &Look, at_x: Option<usize>, held: Option<&Held>) {
    ui.horizontal_wrapped(|ui| {
        if let Some(x) = at_x.and_then(|i| b.x.get(i)) {
            bidi::label(ui, RichText::new(label(b, x, true)).small().strong().color(look.fg(ui)));
        }
        for (si, s) in b.series.iter().enumerate() {
            key(ui, look.series(ui, s.tone.as_ref(), si), b.is_line(s), s.dash == Some(true));
            bidi::label(ui, RichText::new(&s.name).small().color(look.mute(ui)));
            let Some(i) = at_x else { continue };
            let Some(h) = held.filter(|h| h.series == si) else {
                bidi::label(ui, RichText::new(value(b, at(s, i))).small().strong().color(look.fg(ui)));
                continue;
            };
            let to = h.to.y.as_f64().unwrap_or(h.from);
            bidi::label(ui, RichText::new(b.shown(s, to)).small().strong().color(look.fg(ui)));
            let d = to - h.from;
            if d.abs() > 0.0 {
                let sign = if d > 0.0 { "+" } else { "−" };
                let said = format!("{sign}{} from {}", b.shown(s, d.abs()), b.shown(s, h.from));
                bidi::label(ui, RichText::new(said).small().color(look.mute(ui)));
            }
        }
    });
}

struct Area {
    all: Rect,
    p: Rect,
    h: f32,
    lo: f64,
    hi: f64,
    cw: f32,
}

impl Area {
    fn y(&self, v: f64) -> f32 {
        self.p.bottom() - f32::from_f64((v - self.lo) / (self.hi - self.lo)) * self.h
    }

    fn mid(&self, i: usize) -> f32 {
        self.p.left() + (f(i) + 0.5) * self.cw
    }

    fn col(&self, i: usize) -> Rect {
        let left = self.p.left() + f(i) * self.cw;
        Rect::from_x_y_ranges(left..=left + self.cw, self.p.y_range())
    }
}

fn plot(b: &Named, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let n = b.x.len();
    let empty = n == 0 || b.series.iter().all(|s| s.values.is_empty());
    let id = ui.scope_id().with("chart");
    let sel = selected(b, ui, id);
    let picked = sel
        .as_ref()
        .and_then(|s| b.x.iter().position(|x| x == s))
        .filter(|_| !empty);
    let hovered = over(ui, id).filter(|i| *i < n && !empty);
    let width = ui.available_width();
    let h = if width < NARROW { H_NARROW } else { H };
    let held = b
        .moves
        .as_ref()
        .and_then(|_| grabbed(b, ui, ui.scope_id().with("points"), h));
    let c = moved(b, held.as_ref());
    let readout = held
        .as_ref()
        .map(|h| h.at)
        .or(hovered)
        .or(picked)
        .or_else(|| n.checked_sub(1));
    legend(&c, ui, look, readout.filter(|_| !empty), held.as_ref());
    let (lo, hi) = b.axis();
    let gap = ui.spacing().item_spacing.x;
    let (all, _) = ui.allocate_exact_size(vec2(width, h + X_ROW), Sense::hover());
    let p = Rect::from_min_max(pos2(all.left() + TICKS + gap, all.top()), pos2(all.right(), all.top() + h));
    let a = Area {
        all,
        p,
        h,
        lo,
        hi,
        cw: p.width() / f(n.max(1)),
    };
    paint(&c, ui, look, &a, picked);
    ticks(b, ui, look, &a, empty);
    xlabels(b, ui, look, picked, &a);
    if empty {
        let said = b.empty.as_deref().unwrap_or("No data yet");
        let middle = Layout::centered_and_justified(egui::Direction::TopDown);
        put(ui, p, middle, TextWrapMode::Wrap, RichText::new(said).color(look.mute(ui)));
    } else {
        let now = columns(b, ui, cx, (id, sel.as_deref(), picked), &a);
        hover(ui, id, now);
        if let Some(i) = hovered.filter(|_| held.is_none()) {
            float(b, ui, look, &a, (id, i));
        }
    }
    if let Some(g) = &b.moves {
        points(b, &c, ui, cx, held.as_ref(), (g.action.as_str(), g.name.as_str()), &a);
    }
    data(b, ui, look);
}

fn paint(c: &Named, ui: &Ui, look: &Look, a: &Area, picked: Option<usize>) {
    if let Some(i) = picked {
        ui.painter().rect_filled(a.col(i), 0.0, look.line(ui));
    }
    let has_zero = a.lo < 0.0 && a.hi >= 0.0;
    let base_y = if has_zero { a.y(0.0) } else { a.p.bottom() };
    for t in [0.0_f32, 0.5, 1.0] {
        let gy = a.p.bottom() - t * a.h;
        if (has_zero || t > 0.0) && (gy - base_y).abs() > 0.5 {
            ui.painter()
                .hline(a.p.x_range(), gy, Stroke::new(1.0, look.line(ui)));
        }
    }
    bars(c, ui, look, a);
    ui.painter()
        .hline(a.p.x_range(), base_y, Stroke::new(1.0, look.edge(ui)));
    lines(c, ui, look, a);
    for (si, s) in c.series.iter().enumerate().filter(|(_, s)| c.is_line(s)) {
        let Some((i, v)) = picked.and_then(|i| Some((i, at(s, i)?))) else { continue };
        let dot = Rect::from_center_size(pos2(a.mid(i), a.y(v)), vec2(KEY, KEY));
        let k = look.series(ui, s.tone.as_ref(), si);
        ui.painter()
            .rect(dot, 0.0, k, Stroke::new(2.0, look.card(ui)), StrokeKind::Outside);
    }
}

fn ticks(b: &Named, ui: &mut Ui, look: &Look, a: &Area, empty: bool) {
    for (t, v) in Named::y_ticks(a.lo, a.hi) {
        let text = if empty { String::new() } else { value(b, Some(v)) };
        let at_y = a.p.bottom() - f32::from_f64(t) * a.h;
        let left = a.all.left();
        let r = Rect::from_x_y_ranges(left..=left + TICKS, at_y - a.h / 2.0..=at_y + a.h / 2.0);
        let text = RichText::new(text).small().color(look.mute(ui));
        put(ui, r, Layout::right_to_left(Align::Center), TextWrapMode::Extend, text);
    }
}

fn data(b: &Named, ui: &mut Ui, look: &Look) {
    let names: Vec<String> = std::iter::once(String::new())
        .chain(b.series.iter().map(|s| s.name.clone()))
        .collect();
    let rows: Vec<Vec<String>> = b
        .x
        .iter()
        .enumerate()
        .map(|(i, x)| {
            std::iter::once(label(b, x, true))
                .chain(b.series.iter().map(|s| value(b, at(s, i))))
                .collect()
        })
        .collect();
    table(b, ui, look, &names, &rows);
}

fn bars(c: &Named, ui: &Ui, look: &Look, a: &Area) {
    let n = c.x.len();
    let u = a.cw / 10.0;
    let gap = if n > 16 { 1.5 } else { 2.5 };
    let bars: Vec<(usize, &Series)> = c.series.iter().enumerate().filter(|(_, s)| !c.is_line(s)).collect();
    let fill = |x: f32, w: f32, top: f32, bottom: f32, k: Color32| {
        let r = Rect::from_min_max(pos2(x, top), pos2(x + w, bottom.max(top)));
        ui.painter().rect_filled(r, 0.0, k);
    };
    let zero = a.y(a.lo.max(0.0));
    for i in 0..n {
        let left = a.p.left() + (f(i) * 10.0 + gap) * u;
        if c.chart == ChartKind::Bar {
            let each = (10.0 - 2.0 * gap) / f(bars.len().max(1));
            let thin = if bars.len() > 1 { 0.4 } else { 0.0 };
            for (j, (si, s)) in bars.iter().enumerate() {
                let Some(v) = at(s, i) else { continue };
                let k = look.series(ui, s.tone.as_ref(), *si);
                let at_v = a.y(v.clamp(a.lo, a.hi));
                fill(left + f(j) * each * u, (each - thin).max(0.2) * u, at_v.min(zero), at_v.max(zero), k);
            }
            continue;
        }
        let (mut pos, mut neg) = (0.0, 0.0);
        for (si, s) in &bars {
            let Some(v) = at(s, i) else { continue };
            let k = look.series(ui, s.tone.as_ref(), *si);
            if v > 0.0 {
                let cut = if pos > 0.0 { 2.0 * a.h / H } else { 0.0 };
                fill(left, (10.0 - 2.0 * gap) * u, a.y(pos + v), a.y(pos) - cut, k);
                pos += v;
            } else if v < 0.0 {
                let cut = if neg < 0.0 { 2.0 * a.h / H } else { 0.0 };
                fill(left, (10.0 - 2.0 * gap) * u, a.y(neg) + cut, a.y(neg + v), k);
                neg += v;
            }
        }
    }
}

fn lines(c: &Named, ui: &Ui, look: &Look, a: &Area) {
    for (si, s) in c.series.iter().enumerate().filter(|(_, s)| c.is_line(s)) {
        let pts: Vec<Pos2> = (0..c.x.len())
            .filter_map(|i| Some(pos2(a.mid(i), a.y(at(s, i)?))))
            .collect();
        let k = look.series(ui, s.tone.as_ref(), si);
        let pen = Stroke::new(2.0, k);
        if s.dash == Some(true) {
            ui.painter().extend(Shape::dashed_line(&pts, pen, 4.0, 3.0));
        } else {
            if c.chart == ChartKind::Line && pts.len() >= 2 {
                let mut mesh = egui::Mesh::default();
                let tint = k.gamma_multiply(0.16);
                for (p0, p1) in pts.iter().copied().zip(pts.iter().copied().skip(1)) {
                    let base = u32::try_from(mesh.vertices.len()).unwrap_or(u32::MAX);
                    let (b0, b1) = (pos2(p0.x, a.p.bottom()), pos2(p1.x, a.p.bottom()));
                    for pos in [p0, p1, b1, b0] {
                        mesh.colored_vertex(pos, tint);
                    }
                    mesh.add_triangle(base, base + 1, base + 2);
                    mesh.add_triangle(base, base + 2, base + 3);
                }
                ui.painter().add(Shape::mesh(mesh));
            }
            ui.painter().add(Shape::line(pts, pen));
        }
    }
}

fn xlabels(b: &Named, ui: &mut Ui, look: &Look, picked: Option<usize>, a: &Area) {
    let n = b.x.len();
    let every = if a.p.width() + TICKS > WIDE {
        n.div_ceil(12)
    } else {
        n.div_ceil(6)
    }
    .max(1);
    for (i, x) in b.x.iter().enumerate().filter(|(i, _)| i % every == 0) {
        let r = Rect::from_center_size(pos2(a.mid(i), a.p.bottom() + X_ROW / 2.0), vec2(a.cw * f(every), X_ROW));
        let text = RichText::new(label(b, x, false)).small();
        let text = if picked == Some(i) {
            text.strong().color(look.fg(ui))
        } else {
            text.color(look.mute(ui))
        };
        put(ui, r, Layout::top_down(Align::Center), TextWrapMode::Truncate, text);
    }
}

fn float(b: &Named, ui: &Ui, look: &Look, a: &Area, (id, i): (Id, usize)) {
    let Some(x) = b.x.get(i).filter(|_| b.series.len() > 1) else { return };
    let (col, gap) = (a.col(i), ui.spacing().item_spacing.x / 2.0);
    let (spot, pivot) = if 2 * i < b.x.len() {
        (pos2(col.right() + gap, a.p.top()), Align2::LEFT_TOP)
    } else {
        (pos2(col.left() - gap, a.p.top()), Align2::RIGHT_TOP)
    };
    let area = Float::new(id.with("float")).order(Order::Tooltip).fixed_pos(spot).pivot(pivot);
    area.interactable(false).show(ui.ctx(), |ui| {
        look.surface(ui, None).show(ui, |ui| {
            bidi::label(ui, RichText::new(label(b, x, true)).small().strong().color(look.fg(ui)));
            for (si, s) in b.series.iter().enumerate() {
                ui.horizontal(|ui| {
                    key(ui, look.series(ui, s.tone.as_ref(), si), b.is_line(s), s.dash == Some(true));
                    bidi::label(ui, RichText::new(&s.name).small().color(look.mute(ui)));
                    bidi::label(ui, RichText::new(value(b, at(s, i))).small().strong().color(look.fg(ui)));
                });
            }
        });
    });
}

fn columns(b: &Named, ui: &mut Ui, cx: &mut Cx<'_>, (id, sel, picked): (Id, Option<&str>, Option<usize>), a: &Area) -> Option<usize> {
    let look = cx.look;
    let sense = if b.tap.is_some() && cx.on {
        Sense::click()
    } else {
        Sense::hover()
    };
    let mut now = None;
    for (i, x) in b.x.iter().enumerate() {
        let vals: Vec<String> = b
            .series
            .iter()
            .map(|s| format!("{} {}", s.name, value(b, at(s, i))))
            .collect();
        let name = format!("{}: {}", label(b, x, true), vals.join(", "));
        let r = ui.interact(a.col(i), ui.scope_id().with(("column", i)), sense);
        r.widget_info(|| WidgetInfo::selected(Role::Button, cx.on, picked == Some(i), &name));
        if r.hovered() {
            now = Some(i);
            ui.painter()
                .vline(r.rect.center().x, r.rect.y_range(), Stroke::new(1.0, look.edge(ui)));
        }
        let Some(t) = &b.tap else { continue };
        if let Some(a) = &t.action {
            let author = format!("action:{a}");
            ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
        }
        act::tapped(ui, cx, &tap_at(t, x, sel), &r);
        if cx.on && r.clicked() {
            choose(b, ui, id, x, sel);
        }
    }
    now
}

struct Point<'a> {
    series: usize,
    at: usize,
    y: f64,
    grab: PointGrab,
    held: Option<&'a Held>,
    action: &'a str,
    name: &'a str,
}

fn points(b: &Named, c: &Named, ui: &mut Ui, cx: &mut Cx<'_>, held: Option<&Held>, (action, name): (&str, &str), a: &Area) {
    for (si, s) in c.series.iter().enumerate() {
        for (i, v) in s.values.iter().enumerate() {
            let (Some(x), Some(v)) = (b.x.get(i), v.as_f64()) else { continue };
            let grab = PointGrab {
                series: s.name.clone(),
                at: x.clone(),
            };
            if b.word(&grab).is_none() {
                continue;
            }
            let pt = Point {
                series: si,
                at: i,
                y: v,
                grab,
                held: held.filter(|h| h.series == si && h.at == i),
                action,
                name,
            };
            point(b, ui, cx, &pt, a);
        }
    }
}

fn point(b: &Named, ui: &mut Ui, cx: &mut Cx<'_>, pt: &Point<'_>, a: &Area) {
    let (si, i, v, held, action) = (pt.series, pt.at, pt.y, pt.held, pt.action);
    let look = cx.look;
    let base = ui.scope_id().with("points");
    let Some((s, x)) = b.series.get(si).zip(b.x.get(i)) else { return };
    let spot = pos2(a.mid(i), a.y(v));
    let sense = if cx.on {
        Sense::click_and_drag()
    } else {
        Sense::hover()
    };
    let r = ui.interact(Rect::from_center_size(spot, vec2(a.cw, TAP)), base.with((si, i)), sense);
    let said = format!("{}, {}: {}", s.name, label(b, x, true), b.shown(s, v));
    r.widget_info(|| WidgetInfo::labeled(Role::Button, cx.on, &said));
    cx.rec.action(action);
    let author = format!("action:{action}");
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    let k = look.series(ui, s.tone.as_ref(), si);
    if let Some(h) = held {
        let ghost = Rect::from_center_size(pos2(spot.x, a.y(h.from)), vec2(KEY, KEY));
        ui.painter()
            .rect_stroke(ghost, 0.0, Stroke::new(1.0, look.mute(ui)), StrokeKind::Inside);
    }
    let side = if held.is_some() { KEY * 1.5 } else { KEY };
    let fill = if held.is_some() { k } else { look.card(ui) };
    let mark = Rect::from_center_size(spot, vec2(side, side));
    ui.painter()
        .rect(mark, 0.0, fill, Stroke::new(MARK * 2.0 / 3.0, k), StrokeKind::Inside);
    if r.drag_stopped() {
        let start = b.start(&pt.grab);
        let end = ui.data_mut(|d| d.get_temp::<PointMove>(base).inspect(|_| d.remove::<PointMove>(base)));
        if let Some(m) = end.filter(|m| Some(m) != start.as_ref()) {
            let to = serde_json::to_value(&m).unwrap_or(Value::Null);
            act::send(cx, action, Fields::from_iter([(pt.name.to_owned(), to)]));
        }
    } else if r.clicked() {
        if let Some(t) = &b.tap {
            act::tap(ui, cx, &tap_at(t, x, None));
        }
    }
}

fn table(b: &Named, ui: &mut Ui, look: &Look, head: &[String], rows: &[Vec<String>]) {
    let said = if thai(b) { "ตาราง" } else { "Table" };
    let title = bidi::text(ui, RichText::new(said).small().color(look.mute(ui)));
    CollapsingHeader::new(title).id_salt("table").show(ui, |ui| {
        Grid::new("cells").striped(false).show(ui, |ui| {
            for (i, r) in std::iter::once(head).chain(rows.iter().map(Vec::as_slice)).enumerate() {
                for cell in r {
                    let t = RichText::new(cell).small();
                    bidi::label(ui, if i == 0 { t.color(look.mute(ui)) } else { t.color(look.fg(ui)) });
                }
                ui.end_row();
            }
        });
    });
}

struct Ring {
    parts: Vec<(String, f64, Option<Tone>)>,
    total: f64,
    sel: Option<usize>,
    over: Option<usize>,
    side: f32,
    id: Id,
}

impl Ring {
    fn share(&self, v: f64) -> f64 {
        if self.total > 0.0 {
            v / self.total * 100.0
        } else {
            0.0
        }
    }
}

fn donut(b: &Named, ui: &mut Ui, cx: &mut Cx<'_>) {
    let parts = b.slices();
    let narrow = ui.available_width() < NARROW;
    let id = ui.scope_id().with("chart");
    let sel = selected(b, ui, id);
    let d = Ring {
        total: parts.iter().map(|p| p.1).sum(),
        sel: parts.iter().position(|p| sel.as_ref() == Some(&p.0)),
        over: over(ui, id).filter(|i| *i < parts.len()),
        side: if narrow { RING_NARROW } else { RING },
        parts,
        id,
    };
    let (mut on_ring, mut on_row) = (None, None);
    if narrow {
        ui.vertical_centered(|ui| on_ring = ring(b, ui, cx.look, &d));
        ui.vertical(|ui| on_row = slices(b, ui, cx, &d));
    } else {
        ui.horizontal(|ui| {
            on_ring = ring(b, ui, cx.look, &d);
            ui.vertical(|ui| on_row = slices(b, ui, cx, &d));
        });
    }
    hover(ui, id, on_ring.or(on_row));
    let head = ["", b.series.first().map_or("", |s| s.name.as_str()), "%"].map(String::from);
    let cells: Vec<Vec<String>> = d
        .parts
        .iter()
        .map(|(name, v, _)| vec![name.clone(), value(b, Some(*v)), pct(d.share(*v))])
        .collect();
    table(b, ui, cx.look, &head, &cells);
}

fn ring(b: &Named, ui: &mut Ui, look: &Look, d: &Ring) -> Option<usize> {
    let (r, seen) = ui.allocate_exact_size(vec2(d.side, d.side), Sense::hover());
    let (c, radius) = (r.center(), d.side * 0.4);
    let mut off = 0.0;
    for (i, (_, v, tone)) in d.parts.iter().enumerate() {
        let len = d.share(*v);
        let arc = |t: f64| {
            let a = f32::from_f64((off + t) / 100.0 * std::f64::consts::TAU) - std::f32::consts::FRAC_PI_2;
            c + radius * vec2(a.cos(), a.sin())
        };
        let steps = 2 + <usize as Numeric>::from_f64(len.max(0.0).ceil());
        let sweep = (len - 0.8).max(0.0);
        let pts: Vec<Pos2> = (0..=steps)
            .map(|k| arc(sweep * f64::from(f(k)) / f64::from(f(steps))))
            .collect();
        let width = d.side * if d.sel == Some(i) || d.over == Some(i) { 0.18 } else { 0.14 };
        ui.painter()
            .add(Shape::line(pts, Stroke::new(width, look.series(ui, tone.as_ref(), i))));
        off += len;
    }
    let total_said = if thai(b) { "รวม" } else { "Total" };
    let (big, small) = d
        .over
        .or(d.sel)
        .and_then(|i| d.parts.get(i))
        .map_or((d.total, total_said), |p| (p.1, p.0.as_str()));
    let mut mid = ui.new_child(
        UiBuilder::new()
            .max_rect(Rect::from_center_size(c, vec2(d.side * 0.6, d.side * 0.4)))
            .layout(Layout::top_down(Align::Center)),
    );
    bidi::label(&mut mid, RichText::new(value(b, Some(big))).strong().color(look.fg(ui)));
    bidi::label(&mut mid, RichText::new(small).small().color(look.mute(ui)));
    let at = seen.hover_pos()? - c;
    if (at.length() - radius).abs() > d.side * 0.1 {
        return None;
    }
    let turn = (f64::from(at.x.atan2(-at.y)) / std::f64::consts::TAU).rem_euclid(1.0) * 100.0;
    let mut start = 0.0;
    d.parts.iter().position(|p| {
        start += d.share(p.1);
        turn < start
    })
}

fn slices(b: &Named, ui: &mut Ui, cx: &mut Cx<'_>, d: &Ring) -> Option<usize> {
    let look = cx.look;
    let sel = d.sel.and_then(|i| d.parts.get(i)).map(|p| p.0.as_str());
    let mut now = None;
    for (i, (name, v, tone)) in d.parts.iter().enumerate() {
        let p = pct(d.share(*v));
        let aria = format!("{name}: {}, {p}", value(b, Some(*v)));
        let t = b.tap.as_ref().map(|t| tap_at(t, name, sel));
        let s = ui.scope(|ui| {
            act::whole(ui, cx, t.as_ref(), &aria, |ui, _| {
                ui.horizontal(|ui| {
                    ui.add_space(MARK);
                    key(ui, look.series(ui, tone.as_ref(), i), false, false);
                    bidi::label(ui, RichText::new(name).color(look.fg(ui)));
                    bidi::label(ui, RichText::new(value(b, Some(*v))).strong().color(look.fg(ui)));
                    bidi::label(ui, RichText::new(&p).small().color(look.mute(ui)));
                });
            })
        });
        let r = s.response;
        if s.inner {
            choose(b, ui, d.id, name, sel);
        }
        if r.contains_pointer() {
            now = Some(i);
        }
        if d.sel == Some(i) {
            let edge = Rect::from_min_size(r.rect.min, vec2(MARK, r.rect.height()));
            ui.painter().rect_filled(edge, 0.0, look.lead(ui));
        }
    }
    now
}
