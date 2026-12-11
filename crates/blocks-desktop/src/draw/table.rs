use std::collections::BTreeSet;

use blocks::gesture::{Dir, Nudge, Rules};
use blocks::{
    Cell, Column, ColumnKind, Fields, GridChange, GridGrab, GridReach, SortDir, Table, TablePart, TableRow, TableSort, Tap, Tone,
    Total,
};
use egui::emath::Numeric;
use egui::{ScrollArea, pos2, vec2, Align, Button, Checkbox, Grid, Key, Layout, Rect, RichText, Sense, Shape, Stroke, TextStyle, Ui, UiBuilder, WidgetInfo};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::Look;
use crate::menu;

pub(super) const DRAW: Option<Draw<Table>> = Some(draw);

#[derive(Clone, Default)]
struct St {
    started: bool,
    sort: Option<TableSort>,
    q: String,
    hidden: BTreeSet<String>,
    sel: BTreeSet<String>,
    menu: bool,
    typing: Option<Typing>,
}

#[derive(Clone)]
struct Typing {
    row: String,
    column: String,
    text: String,
    fresh: bool,
}

struct Shown<'a> {
    cols: Vec<&'a Column>,
    rows: Vec<TableRow>,
    items: Vec<TableRow>,
    n: usize,
    pick: bool,
    handles: bool,
}

fn draw(b: &Table, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("table");
    let mut st: St = ui.data_mut(|m| m.get_temp(id)).unwrap_or_default();
    if !st.started {
        let hidden = b.columns.iter().filter(|c| c.hide == Some(true));
        st = St {
            started: true,
            sort: b.sort.clone(),
            hidden: hidden.map(|c| c.id.clone()).collect(),
            ..St::default()
        };
    }
    let d = shows(b, &mut st);
    bar(b, &d, &mut st, ui, cx);
    if st.menu && st.sel.is_empty() && d.n > 0 {
        menu(b, &mut st, ui, cx);
    }
    ScrollArea::horizontal().id_salt(id.with("wide")).show(ui, |ui| {
        Grid::new(id.with("grid")).striped(true).show(ui, |ui| {
            head(b, &d, &mut st, ui, cx);
            let mut shut = false;
            for (i, r) in d.rows.iter().enumerate() {
                if r.is_group() {
                    shut = r.is_shut();
                    toned(r, ui, cx, |ui, cx| group(b, &d, i, r, &mut st, ui, cx));
                } else if !shut {
                    toned(r, ui, cx, |ui, cx| item(b, &d, r, &mut st, ui, cx));
                }
            }
            foot(b, &d, &st.q, ui, cx);
        });
    });
    if d.items.is_empty() {
        empty(b, &mut st, ui, cx);
    }
    if let Some(p) = &b.next {
        if act::press_as(ui, cx, Some(&p.action), cx.act_on(Some(&p.action)), Some(&p.action), Button::new(bidi::text(ui, "load more"))) {
            act::send(cx, &p.action, Fields::from_iter([("cursor".into(), Value::from(p.cursor.as_str()))]));
        }
    }
    ui.data_mut(|m| m.insert_temp(id, st));
}

fn shows<'a>(b: &'a Table, st: &mut St) -> Shown<'a> {
    let cols: Vec<&Column> = (b.columns.iter().enumerate())
        .filter(|(i, c)| *i == 0 || !st.hidden.contains(&c.id))
        .map(|(_, c)| c)
        .collect();
    let words: Vec<String> = st.q.to_lowercase().split_whitespace().map(String::from).collect();
    let hit = |r: &TableRow| {
        let said = |c: &&Column| r.cells.get(&c.id).map(|v| c.shown(v, false).to_lowercase());
        words.iter().all(|w| cols.iter().filter_map(said).any(|s| s.contains(w.as_str())))
    };
    let all = Table {
        sort: st.sort.clone(),
        ..b.clone()
    }
    .sorted();
    let keep: Vec<bool> = (all.iter().enumerate())
        .map(|(i, r)| {
            if r.is_group() {
                all.iter().skip(i + 1).take_while(|x| !x.is_group()).any(hit)
            } else {
                hit(r)
            }
        })
        .collect();
    let rows: Vec<TableRow> = all.into_iter().zip(keep).filter_map(|(r, k)| k.then_some(r)).collect();
    let items: Vec<TableRow> = rows.iter().filter(|r| !r.is_group()).cloned().collect();
    st.sel.retain(|s| items.iter().any(|r| &r.id == s));
    Shown {
        cols,
        n: b.rows.iter().filter(|r| !r.is_group()).count(),
        pick: b.select.is_some() && !b.rows.is_empty(),
        handles: b.reorder.is_some() && st.sort.is_none() && st.q.is_empty(),
        rows,
        items,
    }
}

fn plural(n: usize) -> &'static str {
    if n == 1 {
        ""
    } else {
        "s"
    }
}

fn count(b: &Table, d: &Shown<'_>, st: &St) -> String {
    let (n, q) = (d.n, !st.q.is_empty());
    match (b.next.is_some(), q) {
        (false, true) => format!("{} of {n} rows", d.items.len()),
        (false, false) => format!("{n} row{}", plural(n)),
        (true, true) => format!("{} of {n} loaded", d.items.len()),
        (true, false) => {
            let sorted = if st.sort.is_some() { " · sorted among these" } else { "" };
            format!("{n} loaded, more below{sorted}")
        }
    }
}

fn local(ui: &mut Ui, cx: &Cx<'_>, label: &str) -> bool {
    ui.add_enabled(cx.on, Button::new(bidi::text(ui, label))).clicked()
}

fn bar(b: &Table, d: &Shown<'_>, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        let quiet = st.sel.is_empty();
        if quiet {
            if let Some(t) = &b.title {
                bidi::label(ui, RichText::new(t).strong().color(look.fg(ui)));
            }
            if b.shows(&TablePart::Count) {
                bidi::label(ui, RichText::new(count(b, d, st)).color(look.mute(ui)));
            }
        } else {
            bulk(b, d, st, ui, cx);
        }
        if b.reorder.is_some() && quiet && (st.sort.is_some() || !st.q.is_empty()) {
            let why = if st.sort.is_some() { "sorted" } else { "filtered" };
            bidi::label(ui, RichText::new(format!("{why}, so rows stay put")).color(look.mute(ui)));
            if local(ui, cx, "as sent") {
                st.sort = None;
                st.q.clear();
            }
        }
        if d.n > 0 && quiet {
            if b.filter != Some(false) {
                let hint = bidi::text(ui, "filter");
                bidi::edit(ui, &mut st.q, cx.on, |e| e.hint_text(hint).desired_width(160.0));
            }
            if b.columns.len() > 2 && b.shows(&TablePart::Columns) {
                let n = st.hidden.len();
                let label = if n > 0 { format!("columns · {n} hidden") } else { "columns".into() };
                if local(ui, cx, &label) {
                    st.menu = !st.menu;
                }
            }
        }
        for f in b.export.iter().flatten().filter(|_| d.n > 0) {
            let format = serde_json::to_value(f).unwrap_or_default();
            let name = format.as_str().unwrap_or_default().replace("xlsx", "excel");
            if act::press_as(ui, cx, Some(&format!("export:{name}")), cx.act_on(Some("export")), Some("export"), Button::new(bidi::text(ui, format!("export {name}")))) {
                let values = [
                    ("format", format),
                    ("columns", d.cols.iter().map(|c| c.id.as_str()).collect()),
                    ("sort", serde_json::to_value(&st.sort).unwrap_or_default()),
                    ("q", Value::from(st.q.as_str())),
                    ("rows", st.sel.iter().map(String::as_str).collect()),
                ];
                act::send(cx, "export", values.into_iter().map(|(k, v)| (k.into(), v)).collect());
            }
        }
        if !quiet && local(ui, cx, "clear") {
            st.sel.clear();
        }
    });
}

fn bulk(b: &Table, d: &Shown<'_>, st: &St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    bidi::label(ui, RichText::new(format!("{} selected", st.sel.len())).strong().color(look.fg(ui)));
    for a in b.select.iter().flat_map(|s| &s.actions) {
        let tone = (a.bad == Some(true)).then_some(&blocks::Tone::Bad);
        let label = Button::new(bidi::text(ui, RichText::new(&a.label).color(look.tone(ui, tone))));
        if act::press_as(ui, cx, Some(&a.action), cx.act_on(Some(&a.action)), Some(&a.action), label) {
            let rows: Value = st.sel.iter().map(String::as_str).collect();
            act::send(cx, &a.action, Fields::from_iter([("rows".into(), rows)]));
        }
    }
    if b.next.is_some() {
        bidi::label(ui, RichText::new(format!("of {} loaded", d.n)).color(look.mute(ui)));
    }
}

fn menu(b: &Table, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    ui.horizontal_wrapped(|ui| {
        for (i, c) in b.columns.iter().enumerate() {
            let mut on = i == 0 || !st.hidden.contains(&c.id);
            let r = ui.add_enabled(cx.on && i > 0, Checkbox::new(&mut on, bidi::text(ui, c.label.as_str())));
            if r.changed() && on {
                st.hidden.remove(&c.id);
            } else if r.changed() {
                st.hidden.insert(c.id.clone());
            }
        }
    });
}

fn tick(ui: &mut Ui, cx: &Cx<'_>, on: &mut bool, mixed: bool, name: &str) -> bool {
    let r = ui.add_enabled(cx.on, Checkbox::without_text(on).indeterminate(mixed));
    let (now, name) = (*on, name.to_owned());
    r.widget_info(|| WidgetInfo::selected(egui::Role::CheckBox, cx.on, now, &name));
    r.changed()
}

fn lead(d: &Shown<'_>, ui: &mut Ui) {
    for _ in 0..usize::from(d.handles) + usize::from(d.pick) {
        ui.allocate_space(vec2(0.0, 0.0));
    }
}

fn head(b: &Table, d: &Shown<'_>, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    if d.handles {
        ui.allocate_space(vec2(0.0, 0.0));
    }
    if d.pick {
        let all = !st.sel.is_empty() && st.sel.len() == d.items.len();
        let mut on = all;
        if tick(ui, cx, &mut on, !st.sel.is_empty() && !all, "Select all shown rows") {
            st.sel = if on { d.items.iter().map(|r| r.id.clone()).collect() } else { BTreeSet::new() };
        }
    }
    for c in &d.cols {
        let at = st.sort.as_ref().filter(|s| s.by == c.id).map(|s| s.dir.clone());
        let arrow = match at {
            Some(SortDir::Asc) => " asc",
            Some(SortDir::Desc) => " desc",
            _ => "",
        };
        let unit = c.unit().map(|u| format!(" {u}")).unwrap_or_default();
        let text = RichText::new(format!("{}{unit}{arrow}", c.label)).strong().color(look.mute(ui));
        let worked = b.calc.as_ref().is_some_and(|m| m.contains_key(&c.id));
        aligned(ui, c, |ui| {
            let r = if c.sort == Some(false) {
                bidi::label(ui, text)
            } else {
                ui.add_enabled(cx.on, Button::new(bidi::text(ui, text)).frame(false))
            };
            let r = if worked { r.on_hover_text(bidi::text(ui, "worked out")) } else { r };
            if r.clicked() {
                st.sort = match at {
                    Some(SortDir::Desc) => None,
                    Some(SortDir::Asc) => Some(TableSort { by: c.id.clone(), dir: SortDir::Desc }),
                    _ => Some(TableSort { by: c.id.clone(), dir: SortDir::Asc }),
                };
            }
        });
    }
    ui.end_row();
}

fn aligned<R>(ui: &mut Ui, c: &Column, add: impl FnOnce(&mut Ui) -> R) -> R {
    let font = TextStyle::Body.resolve(ui.style());
    let ch = ui.fonts_mut(|f| f.glyph_width(&font, '0'));
    let layout = if c.end() { Layout::right_to_left(Align::Center) } else { Layout::left_to_right(Align::Center) };
    ui.with_layout(layout, |ui| {
        if let Some(w) = c.width {
            ui.set_max_width(f32::from(w) * ch);
        }
        add(ui)
    })
    .inner
}

fn toned(r: &TableRow, ui: &mut Ui, cx: &mut Cx<'_>, add: impl FnOnce(&mut Ui, &mut Cx<'_>)) {
    let (slot, top) = (ui.painter().add(Shape::Noop), ui.cursor().top());
    add(ui, cx);
    if let Some(t) = &r.tone {
        let look = cx.look;
        let all = ui.min_rect();
        let row = Rect::from_min_max(pos2(all.left(), top), all.right_bottom());
        let ink = look.tone(ui, Some(t));
        let edge = Rect::from_min_size(row.min, vec2(3.0, row.height()));
        let tint = Shape::rect_filled(row, 0.0, look.tint(ui, ink, 0.14));
        ui.painter().set(slot, Shape::Vec(vec![tint, Shape::rect_filled(edge, 0.0, ink)]));
    }
    ui.end_row();
}

fn group(b: &Table, d: &Shown<'_>, i: usize, r: &TableRow, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    if d.handles {
        grip(b, r, ui, cx);
    }
    if d.pick {
        ui.allocate_space(vec2(0.0, 0.0));
    }
    let n = d.rows.iter().skip(i + 1).take_while(|x| !x.is_group()).count();
    for (j, c) in d.cols.iter().enumerate() {
        if j == 0 {
            let name = r.cells.get(&c.id).map(|v| c.shown(v, false)).unwrap_or_default();
            aligned(ui, c, |ui| {
                if let Some(f) = &r.fold {
                    fold(b, r, f.open, ui, cx);
                }
                bidi::label(ui, RichText::new(format!("{name}  {n}")).strong().color(look.fg(ui)));
            });
        } else if r.cells.contains_key(&c.id) {
            field(b, r, c, None, st, ui, cx);
        } else {
            let sub = c.total.as_ref().filter(|t| **t != Total::Count).and_then(|_| Table::subtotal(c, &d.rows, i));
            let text = sub.map(|(_, v)| v).unwrap_or_default();
            aligned(ui, c, |ui| bidi::label(ui, RichText::new(text).strong().color(look.fg(ui))));
        }
    }
}

fn fold(b: &Table, r: &TableRow, open: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let name = format!("{} {}", if open { "Collapse" } else { "Expand" }, b.name(r));
    let mark = RichText::new(if open { "▾" } else { "▸" }).color(cx.look.mute(ui));
    let (key, on) = (format!("fold:{}", r.id), cx.act_on(Some("fold")));
    let pressed = act::pressed(ui, cx, Some(&key), on, Some("fold"), Button::new(bidi::text(ui, mark)).frame(false));
    ui.ctx().accesskit_node_builder(pressed.id, |n| {
        n.set_label(name.as_str());
        n.set_expanded(open);
    });
    if pressed.clicked() {
        let values = [("row".into(), Value::from(r.id.as_str())), ("open".into(), Value::Bool(!open))];
        act::send(cx, "fold", Fields::from_iter(values));
    }
}

fn item(b: &Table, d: &Shown<'_>, r: &TableRow, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    if d.handles {
        grip(b, r, ui, cx);
    }
    if d.pick {
        let mut on = st.sel.contains(&r.id);
        if tick(ui, cx, &mut on, false, &format!("Select {}", r.id)) {
            if on {
                st.sel.insert(r.id.clone());
            } else {
                st.sel.remove(&r.id);
            }
        }
    }
    let tap = r.tap.as_ref().filter(|_| b.edit.is_none());
    if let Some(a) = tap.and_then(|t| t.action.as_deref()) {
        cx.rec.action(a);
    }
    for c in &d.cols {
        field(b, r, c, tap, st, ui, cx);
    }
}

fn field(b: &Table, r: &TableRow, c: &Column, tap: Option<&Tap>, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let grab = GridGrab::Cell { row: r.id.clone(), column: c.id.clone() };
    let edits = b.edit.is_some() && b.word(&grab).is_some();
    match c.kind {
        ColumnKind::Check if edits => ticked(b, r, c, &grab, ui, cx),
        ColumnKind::Pick if edits => picked(b, r, c, &grab, ui, cx),
        _ if edits => typed(b, r, c, &grab, st, ui, cx),
        _ => tapped(ui, cx, tap, |ui, cx| aligned(ui, c, |ui| cell(b, c, r, ui, cx))),
    }
}

fn guessed(r: &TableRow, c: &Column, text: RichText, ui: &Ui, look: &Look) -> RichText {
    if r.is_estimated(&c.id) {
        text.italics().color(look.tone(ui, Some(&Tone::Warn)))
    } else {
        text
    }
}

fn tapped(ui: &mut Ui, cx: &mut Cx<'_>, tap: Option<&Tap>, add: impl FnOnce(&mut Ui, &mut Cx<'_>)) {
    let Some(t) = tap.filter(|_| cx.on) else { return add(ui, cx) };
    let r = ui.scope_builder(UiBuilder::new().sense(Sense::click()), |ui| {
            ui.style_mut().interaction.selectable_labels = false;
            add(ui, cx);
        }).response;
    if r.on_hover_cursor(egui::CursorIcon::PointingHand).clicked() {
        act::tap(ui, cx, t);
    }
}

fn cell(b: &Table, c: &Column, r: &TableRow, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let Some(v) = r.cells.get(&c.id) else {
        ui.allocate_space(vec2(0.0, 0.0));
        return;
    };
    let text = c.shown(v, false);
    match v {
        Cell::Label(l) => {
            bidi::label(ui, guessed(r, c, RichText::new(text).color(look.tone(ui, l.tone.as_ref())), ui, look));
        }
        Cell::Bool(on) if c.kind == ColumnKind::Check => {
            let (mut on, now) = (*on, *on);
            let r = ui.add_enabled(false, Checkbox::without_text(&mut on));
            r.widget_info(|| WidgetInfo::selected(egui::Role::CheckBox, false, now, &c.label));
        }
        Cell::Points(ps) if c.kind == ColumnKind::Spark && !ps.is_empty() => {
            let points: Vec<f64> = ps.iter().filter_map(serde_json::Number::as_f64).collect();
            spark(&points, ui, look.tone(ui, c.tone.as_ref()));
        }
        Cell::Number(n) if c.kind == ColumnKind::Bar => {
            bidi::label(ui, guessed(r, c, RichText::new(text).color(look.fg(ui)), ui, look));
            let full = (n.as_f64().unwrap_or_default() / b.bar_max(c)).clamp(0.0, 1.0);
            let (r, painter) = ui.allocate_painter(vec2(48.0, 6.0), Sense::hover());
            painter.rect_filled(r.rect, 3.0, look.line(ui));
            let mut done = r.rect;
            done.set_width(r.rect.width() * f32::from_f64(full));
            painter.rect_filled(done, 3.0, look.tone(ui, c.tone.as_ref()));
        }
        _ => {
            bidi::label(ui, guessed(r, c, RichText::new(text).color(look.fg(ui)), ui, look));
        }
    }
}

fn spark(points: &[f64], ui: &mut Ui, color: egui::Color32) {
    let (lo, hi) = points.iter().fold((f64::MAX, f64::MIN), |(l, h), v| (l.min(*v), h.max(*v)));
    let span = if hi > lo { hi - lo } else { 1.0 };
    let (r, painter) = ui.allocate_painter(vec2(72.0, 16.0), Sense::hover());
    let steps = f32::from(u16::try_from(points.len().saturating_sub(1).max(1)).unwrap_or(u16::MAX));
    let line: Vec<_> = (0u16..)
        .zip(points)
        .map(|(x, v)| {
            let y = f32::from_f64((v - lo) / span) * r.rect.height();
            pos2(r.rect.left() + f32::from(x) * r.rect.width() / steps, r.rect.bottom() - y)
        })
        .collect();
    painter.add(Shape::line(line, Stroke::new(1.5, color)));
}

fn ticked(b: &Table, r: &TableRow, c: &Column, grab: &GridGrab, ui: &mut Ui, cx: &mut Cx<'_>) {
    let mut on = r.cells.get(&c.id) == Some(&Cell::Bool(true));
    let name = format!("{}, {}", c.label, b.name(r));
    let flipped = aligned(ui, c, |ui| tick(ui, cx, &mut on, false, &name));
    let Some(edit) = b.edit.as_ref().filter(|_| flipped) else { return };
    if let Some(change) = b.candidate(grab, &GridReach::Text(on.to_string())) {
        let v = serde_json::to_value(&change).unwrap_or_default();
        act::send(cx, &edit.action, Fields::from_iter([(edit.name.clone(), v)]));
    }
}

fn picked(b: &Table, r: &TableRow, c: &Column, grab: &GridGrab, ui: &mut Ui, cx: &mut Cx<'_>) {
    let now = r.cells.get(&c.id);
    let shown = now.map(|v| c.shown(v, false)).unwrap_or_default();
    let cur = match now {
        Some(Cell::Text(v)) => c.option(v).map(|o| o.label.as_str()),
        _ => None,
    };
    let all: Vec<String> = c.options.iter().flatten().map(|o| o.label.clone()).collect();
    let name = format!("{}, {}", c.label, b.name(r));
    let key = format!("{}:{}", r.id, c.id);
    let on = cx.on;
    let label = |ui: &Ui| guessed(r, c, RichText::new(shown.as_str()).color(cx.look.fg(ui)), ui, cx.look);
    let picked = aligned(ui, c, |ui| {
        let button = Button::new(bidi::text(ui, label(ui))).frame(false);
        let (r, picked) = menu::options(ui, cx, &key, button, on, &all, cur);
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name.as_str()));
        picked.map(str::to_owned)
    });
    let option = picked.and_then(|l| c.options.iter().flatten().find(|o| o.label == l));
    let (Some(edit), Some(o)) = (&b.edit, option) else { return };
    match b.candidate(grab, &GridReach::Text(o.value.clone())) {
        Some(change) if Some(&change) != b.start(grab).as_ref() => {
            let v = serde_json::to_value(&change).unwrap_or_default();
            act::send(cx, &edit.action, Fields::from_iter([(edit.name.clone(), v)]));
        }
        _ => {}
    }
}

fn typed(b: &Table, r: &TableRow, c: &Column, grab: &GridGrab, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let mine = st.typing.as_ref().is_some_and(|t| t.row == r.id && t.column == c.id);
    let Some(t) = st.typing.as_mut().filter(|_| mine) else {
        let text = r.cells.get(&c.id).map(|v| c.shown(v, false)).unwrap_or_default();
        let label = guessed(r, c, RichText::new(text).color(cx.look.fg(ui)), ui, cx.look);
        let pressed = aligned(ui, c, |ui| ui.add_enabled(cx.on, Button::new(bidi::text(ui, label)).frame(false)).clicked());
        if pressed {
            let was = match b.rows.iter().find(|x| x.id == r.id).and_then(|x| x.cells.get(&c.id)) {
                Some(Cell::Number(n)) => n.to_string(),
                Some(Cell::Text(s)) => s.clone(),
                _ => String::new(),
            };
            st.typing = Some(Typing { row: r.id.clone(), column: c.id.clone(), text: was, fresh: true });
        }
        return;
    };
    let field = bidi::edit(ui, &mut t.text, cx.on, |e| e.desired_width(96.0));
    if std::mem::take(&mut t.fresh) {
        field.request_focus();
    }
    if !field.lost_focus() {
        return;
    }
    if ui.input(|i| i.key_pressed(Key::Escape)) {
        st.typing = None;
        return;
    }
    let Some(edit) = &b.edit else { return };
    match b.candidate(grab, &GridReach::Text(t.text.clone())) {
        Some(change) if Some(&change) != b.start(grab).as_ref() => {
            let v = serde_json::to_value(&change).unwrap_or_default();
            act::send(cx, &edit.action, Fields::from_iter([(edit.name.clone(), v)]));
            st.typing = None;
        }
        Some(_) => st.typing = None,
        None => {}
    }
}

fn grip(b: &Table, r: &TableRow, ui: &mut Ui, cx: &mut Cx<'_>) {
    let grab = GridGrab::Row(r.id.clone());
    let (Some(g), Some(start)) = (&b.reorder, b.start(&grab)) else {
        ui.allocate_space(vec2(0.0, 0.0));
        return;
    };
    ui.horizontal(|ui| {
        for (word, dir) in [("up", Dir::Up), ("down", Dir::Down)] {
            let to = b.nudge(&grab, &start, Nudge { dir, big: false });
            let key = format!("{}:{}:{word}", g.action, r.id);
            let on = to.is_some() && cx.act_on(Some(&g.action));
            if !act::press_as(ui, cx, Some(&key), on, Some(&g.action), Button::new(bidi::text(ui, word)).small()) {
                continue;
            }
            if let Some(GridChange::Order(o)) = to {
                act::send(cx, &g.action, Fields::from_iter([(g.name.clone(), o.into())]));
            }
        }
    });
}

fn foot(b: &Table, d: &Shown<'_>, q: &str, ui: &mut Ui, cx: &Cx<'_>) {
    if d.items.is_empty() || !d.cols.iter().any(|c| c.total.is_some()) {
        return;
    }
    let look = cx.look;
    lead(d, ui);
    let items: Vec<&TableRow> = d.items.iter().collect();
    for (i, c) in d.cols.iter().enumerate() {
        let text = if i == 0 {
            let of = match (b.next.is_some(), q.is_empty()) {
                (false, _) => String::new(),
                (true, false) => format!(" of {} shown", d.items.len()),
                (true, true) => format!(" of {} loaded", d.n),
            };
            format!("Total{of}")
        } else {
            let t = c.total(&items);
            t.map(|(w, v)| if w.is_empty() { v } else { format!("{w} {v}") }).unwrap_or_default()
        };
        aligned(ui, c, |ui| bidi::label(ui, RichText::new(text).strong().color(look.fg(ui))));
    }
    ui.end_row();
}

fn empty(b: &Table, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    ui.horizontal_wrapped(|ui| {
        if b.rows.is_empty() {
            let text = b.empty.as_deref().unwrap_or("No rows yet.");
            bidi::label(ui, RichText::new(text).color(look.mute(ui)));
            return;
        }
        bidi::label(ui, RichText::new(format!("No rows match “{}”.", st.q)).color(look.mute(ui)));
        if local(ui, cx, "clear") {
            st.q.clear();
        }
    });
}
