use std::collections::{BTreeMap, BTreeSet};

use blocks::gesture::{Dir, Nudge, Rules};
use blocks::{
    Align as Edge, Cell, CellBadge, CellEdit, CellValue, Column, ColumnKind, ColumnLayout, Facets, Fields, GridChange,
    GridGrab, GridReach, SortDir, Table, TablePart, TablePhone, TableRow, TableSort, Tap, Tone, Total,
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
    layout: ColumnLayout,
    facets: Facets,
    sel: BTreeSet<String>,
    menu: String,
    typing: Option<Typing>,
    active: Option<(String, String)>,
    fill: Option<FillDrag>,
    fill_cancelled: bool,
    ys: BTreeMap<String, (f32, f32)>,
}

#[derive(Clone)]
struct Typing {
    row: String,
    column: String,
    text: String,
    fresh: bool,
}

#[derive(Clone)]
struct FillDrag {
    row: String,
    column: String,
    value: Cell,
    targets: Vec<String>,
    count: usize,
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
    let kept = egui::Id::unique(("blocks-table-layout", b.id.as_deref()));
    let mut st: St = ui.data_mut(|m| m.get_temp(id)).unwrap_or_default();
    if !st.started {
        st = St {
            started: true,
            sort: b.sort.clone(),
            layout: ui.data_mut(|m| m.get_temp(kept)).unwrap_or_else(|| sent(b)),
            ..St::default()
        };
    }
    let d = shows(b, &mut st);
    if ui.input(|i| i.key_pressed(Key::Escape)) && st.fill.is_some() {
        st.fill = None;
        st.fill_cancelled = true;
    }
    key_fill(b, &d, &mut st, ui, cx);
    if d.n > 0 || b.title.is_some() {
        bar(b, &d, &mut st, ui, cx);
    }
    if !st.menu.is_empty() && st.sel.is_empty() && d.n > 0 {
        menu(b, &mut st, ui, cx);
    }
    parts(b, &d, id, &mut st, ui, cx);
    finish_fill(b, &mut st, ui, cx);
    ui.data_mut(|m| m.insert_temp(kept, st.layout.clone()));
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

fn parts(b: &Table, d: &Shown<'_>, id: egui::Id, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    st.ys.clear();
    let pins: [f32; 2] = ui.data_mut(|m| m.get_temp(id.with("pins"))).unwrap_or_default();
    let pinned = pins[0] + pins[1] < ui.available_width() / 2.0;
    let first = d.cols.first().filter(|_| b.phone == Some(TablePhone::Grid) && d.cols.len() > 1);
    let side = |c: &Column| match c
        .pin
        .as_ref()
        .or_else(|| first.filter(|f| f.id == c.id).map(|_| &Edge::Start))
        .filter(|_| pinned)
    {
        Some(Edge::Start) => 0,
        Some(Edge::End) => 2,
        _ => 1,
    };
    let part_of = |k: u8| d.cols.iter().filter(|c| side(c) == k).copied().collect::<Vec<&Column>>();
    let (start, mid, end) = (&part_of(0), &part_of(1), &part_of(2));
    ui.horizontal_top(|ui| {
        let mut w = pins;
        if !start.is_empty() {
            w[0] = ui.scope(|ui| part(b, d, start, true, id.with("start"), st, ui, cx)).response.rect.width();
        }
        let wide = ScrollArea::horizontal().id_salt(id.with("wide")).max_width((ui.available_width() - w[1]).max(0.0));
        wide.show(ui, |ui| part(b, d, mid, start.is_empty(), id.with("grid"), st, ui, cx));
        if !end.is_empty() {
            w[1] = ui.scope(|ui| part(b, d, end, false, id.with("end-grid"), st, ui, cx)).response.rect.width();
        }
        ui.data_mut(|m| m.insert_temp(id.with("pins"), w));
    });
}

fn sent(b: &Table) -> ColumnLayout {
    let hidden = b.columns.iter().filter(|c| c.hide == Some(true));
    ColumnLayout {
        hidden: hidden.map(|c| c.id.clone()).collect(),
        order: vec![],
    }
}

fn part(b: &Table, d: &Shown<'_>, cols: &[&Column], lead: bool, id: egui::Id, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let tall = ui.spacing().interact_size.y;
    Grid::new(id).striped(true).min_row_height(tall).show(ui, |ui| {
        bands(b, d, cols, lead, ui, cx);
        head(b, d, cols, lead, st, ui, cx);
        let mut shut = false;
        for (i, r) in d.rows.iter().enumerate() {
            if r.is_group() {
                shut = r.is_shut();
                toned(r, ui, cx, |ui, cx| group(b, d, cols, lead, i, r, st, ui, cx));
            } else if !shut {
                toned(r, ui, cx, |ui, cx| item(b, d, cols, lead, r, st, ui, cx));
            }
        }
        foot(b, d, cols, lead, narrowed(st), ui, cx);
    });
}

fn narrowed(st: &St) -> bool {
    !st.q.is_empty() || st.facets.values().any(|s| !s.is_empty())
}

fn shows<'a>(b: &'a Table, st: &mut St) -> Shown<'a> {
    let cols: Vec<&Column> = b.laid(&st.layout);
    let words: Vec<String> = st.q.to_lowercase().split_whitespace().map(String::from).collect();
    let hit = |r: &TableRow| {
        if !b.faceted(r, &st.facets) {
            return false;
        }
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
    let preview = st.fill.as_ref().filter(|f| f.count > 0);
    let rows: Vec<TableRow> = all
        .into_iter()
        .zip(keep)
        .filter_map(|(mut r, k)| {
            if !k {
                return None;
            }
            if let Some(f) = preview.filter(|f| f.targets.iter().take(f.count).any(|id| id == &r.id)) {
                let next = f.value.clone().keeping_badge(r.cells.get(&f.column));
                r.cells.insert(f.column.clone(), next);
                r = b.worked(&r);
            }
            Some(r)
        })
        .collect();
    let items: Vec<TableRow> = rows.iter().filter(|r| !r.is_group()).cloned().collect();
    st.sel.retain(|s| items.iter().any(|r| &r.id == s));
    Shown {
        cols,
        n: b.rows.iter().filter(|r| !r.is_group()).count(),
        pick: b.select.is_some() && !b.rows.is_empty(),
        handles: b.reorder.is_some() && st.sort.is_none() && !narrowed(st),
        rows,
        items,
    }
}

fn count(b: &Table, d: &Shown<'_>, st: &St, locale: &blocks::Locale) -> String {
    let (n, q) = (d.n, narrowed(st));
    match (b.next.is_some(), q) {
        (false, true) => locale
            .word("rowsOf")
            .replace("{n}", &d.items.len().to_string())
            .replace("{m}", &n.to_string()),
        (false, false) => locale
            .word(if n == 1 { "row1" } else { "rowsN" })
            .replace("{n}", &n.to_string()),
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
                bidi::label(ui, RichText::new(count(b, d, st, cx.locale())).color(look.mute(ui)));
            }
        } else {
            bulk(b, d, st, ui, cx);
        }
        if b.reorder.is_some() && quiet && (st.sort.is_some() || narrowed(st)) {
            let why = if st.sort.is_some() { "sorted" } else { "filtered" };
            bidi::label(ui, RichText::new(format!("{why}, so rows stay put")).color(look.mute(ui)));
            if local(ui, cx, cx.locale().word("asSent")) {
                st.sort = None;
                st.q.clear();
                st.facets.clear();
            }
        }
        if d.n > 0 && quiet {
            filters(b, st, ui, cx);
        }
        exports(b, d, st, ui, cx);
        if !quiet && local(ui, cx, cx.locale().word("clear")) {
            st.sel.clear();
        }
    });
}

fn filters(b: &Table, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    if b.filter != Some(false) {
        let hint = bidi::text(ui, cx.locale().word("filter"));
        let r = bidi::edit(ui, &mut st.q, cx.on, |e| e.hint_text(hint).desired_width(160.0));
        let said = format!("Filter {}", b.title.as_deref().unwrap_or("rows"));
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said.as_str()));
    }
    for c in b.columns.iter().filter(|c| c.facet == Some(true)) {
        let n = st.facets.get(&c.id).map_or(0, BTreeSet::len);
        let name = c.label.to_lowercase();
        let label = if n > 0 { format!("{name} · {n}") } else { name };
        if local(ui, cx, &label) {
            toggle(st, &format!("facet:{}", c.id));
        }
    }
    if b.columns.len() > 2 && b.shows(&TablePart::Columns) {
        let n = st.layout.hidden.len();
        let label = if n > 0 {
            cx.locale().word("colsHidden").replace("{n}", &n.to_string())
        } else {
            cx.locale().word("columns").to_owned()
        };
        if local(ui, cx, &label) {
            toggle(st, "columns");
        }
    }
}

fn exports(b: &Table, d: &Shown<'_>, st: &St, ui: &mut Ui, cx: &mut Cx<'_>) {
    for f in b.export.iter().flatten().filter(|_| d.n > 0) {
        let format = serde_json::to_value(f).unwrap_or_default();
        let name = format.as_str().unwrap_or_default().replace("xlsx", "excel");
        let label = format!("{} {name}", cx.locale().word("export"));
        if act::press_as(ui, cx, Some(&format!("export:{name}")), cx.act_on(Some("export")), Some("export"), Button::new(bidi::text(ui, label))) {
            let values = [
                ("format", format),
                ("columns", d.cols.iter().map(|c| c.id.as_str()).collect()),
                ("sort", serde_json::to_value(&st.sort).unwrap_or_default()),
                ("q", Value::from(st.q.as_str())),
                ("facets", serde_json::to_value(st.facets.iter().filter(|(_, v)| !v.is_empty()).collect::<std::collections::BTreeMap<_, _>>()).unwrap_or_default()),
                ("rows", st.sel.iter().map(String::as_str).collect()),
            ];
            act::send(cx, "export", values.into_iter().map(|(k, v)| (k.into(), v)).collect());
        }
    }
}

fn bulk(b: &Table, d: &Shown<'_>, st: &St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let selected = cx.locale().word("selected").replace("{n}", &st.sel.len().to_string());
    bidi::label(ui, RichText::new(selected).strong().color(look.fg(ui)));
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

fn toggle(st: &mut St, name: &str) {
    st.menu = if st.menu == name { String::new() } else { name.into() };
}

fn menu(b: &Table, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    if let Some(c) = b.columns.iter().find(|c| st.menu == format!("facet:{}", c.id)) {
        return facet(b, c, st, ui, cx);
    }
    let all: Vec<String> = b.arranged(&st.layout).iter().map(|c| c.id.clone()).collect();
    ui.vertical(|ui| {
        for (i, c) in b.arranged(&st.layout).into_iter().enumerate() {
            ui.horizontal(|ui| {
                let mut on = i == 0 || !st.layout.hidden.contains(&c.id);
                let r = ui.add_enabled(cx.on && i > 0, Checkbox::new(&mut on, bidi::text(ui, c.label.as_str())));
                let shown = format!("Show {}", c.label);
                ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(shown.as_str()));
                if r.changed() && on {
                    st.layout.hidden.retain(|h| *h != c.id);
                } else if r.changed() {
                    st.layout.hidden.push(c.id.clone());
                }
                for (word, by, name) in [("↑", -1, "earlier"), ("↓", 1, "later")] {
                    let ok = i > 0 && i.checked_add_signed(by).is_some_and(|t| t > 0 && t < all.len());
                    let r = ui.add_enabled(cx.on && ok, Button::new(bidi::text(ui, word)).small());
                    let said = format!("Move {} {name}", c.label);
                    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said.as_str()));
                    if r.clicked() {
                        st.layout = b.moved(&st.layout, &c.id, by);
                    }
                }
            });
        }
    });
}

fn facet(b: &Table, c: &Column, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    ui.horizontal_wrapped(|ui| {
        let on = st.facets.entry(c.id.clone()).or_default();
        for v in b.facets(c) {
            let mut ticked = on.contains(&v);
            let r = ui.add_enabled(cx.on, Checkbox::new(&mut ticked, bidi::text(ui, v.as_str())));
            let said = format!("{} {v}", c.label);
            ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said.as_str()));
            if r.changed() && ticked {
                on.insert(v);
            } else if r.changed() {
                on.remove(&v);
            }
        }
        if !on.is_empty() && local(ui, cx, "clear") {
            on.clear();
        }
    });
}

fn tick(ui: &mut Ui, cx: &Cx<'_>, on: &mut bool, mixed: bool, name: &str) -> bool {
    let r = ui.add_enabled(cx.on, Checkbox::without_text(on).indeterminate(mixed));
    let (now, name) = (*on, name.to_owned());
    r.widget_info(|| WidgetInfo::selected(egui::Role::CheckBox, cx.on, now, &name));
    r.changed()
}

fn lead(d: &Shown<'_>, on: bool, ui: &mut Ui) {
    for _ in 0..usize::from(on) * (usize::from(d.handles) + usize::from(d.pick)) {
        ui.allocate_space(vec2(0.0, 0.0));
    }
}

fn bands(b: &Table, d: &Shown<'_>, cols: &[&Column], on: bool, ui: &mut Ui, cx: &Cx<'_>) {
    let runs = Table::banded(b.bands.as_deref().unwrap_or_default(), &d.cols);
    if runs.is_empty() {
        return;
    }
    lead(d, on, ui);
    let mut at = 0;
    for (label, span) in runs {
        let run = d.cols.iter().skip(at).take(span);
        at += span;
        for (k, c) in run.enumerate().filter(|(_, c)| cols.iter().any(|x| x.id == c.id)) {
            let text = label.as_deref().filter(|_| k == 0 || cols.first().is_some_and(|f| f.id == c.id)).unwrap_or_default();
            bidi::label(ui, RichText::new(text).strong().color(cx.look.fg(ui)));
        }
    }
    ui.end_row();
}

fn head(b: &Table, d: &Shown<'_>, cols: &[&Column], on: bool, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    if d.handles && on {
        ui.allocate_space(vec2(0.0, 0.0));
    }
    if d.pick && on {
        let all = !st.sel.is_empty() && st.sel.len() == d.items.len();
        let mut on = all;
        if tick(ui, cx, &mut on, !st.sel.is_empty() && !all, "Select all shown rows") {
            st.sel = if on { d.items.iter().map(|r| r.id.clone()).collect() } else { BTreeSet::new() };
        }
    }
    for c in cols {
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

fn group(b: &Table, d: &Shown<'_>, cols: &[&Column], on: bool, i: usize, r: &TableRow, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    if d.handles && on {
        grip(b, r, ui, cx);
    }
    if d.pick && on {
        ui.allocate_space(vec2(0.0, 0.0));
    }
    let n = d.rows.iter().skip(i + 1).take_while(|x| !x.is_group()).count();
    let first = d.cols.first().map(|c| c.id.as_str());
    for c in cols {
        if Some(c.id.as_str()) == first {
            let v = r.cells.get(&c.id);
            let name = v.map(|v| c.shown(v, false)).unwrap_or_default();
            aligned(ui, c, |ui| {
                if let Some(f) = &r.fold {
                    fold(b, r, f.open, ui, cx);
                }
                if let Some(badge) = v.and_then(Cell::badge) {
                    bidi::label(ui, RichText::new(name).strong().color(look.fg(ui)));
                    cell_badge(badge, ui, look);
                    bidi::label(ui, RichText::new(n.to_string()).strong().color(look.fg(ui)));
                } else {
                    bidi::label(ui, RichText::new(format!("{name}  {n}")).strong().color(look.fg(ui)));
                }
            });
        } else if r.cells.contains_key(&c.id) {
            field(b, d, r, c, None, st, ui, cx);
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

fn item(b: &Table, d: &Shown<'_>, cols: &[&Column], on: bool, r: &TableRow, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let top = ui.cursor().top();
    if d.handles && on {
        grip(b, r, ui, cx);
    }
    if d.pick && on {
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
    for c in cols {
        field(b, d, r, c, tap, st, ui, cx);
    }
    st.ys.insert(r.id.clone(), (top, ui.min_rect().bottom()));
}

fn field(b: &Table, d: &Shown<'_>, r: &TableRow, c: &Column, tap: Option<&Tap>, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let grab = GridGrab::Cell { row: r.id.clone(), column: c.id.clone() };
    let edits = b.edit.is_some() && b.word(&grab).is_some();
    let targets = if edits && !r.is_group() { b.fill_targets(&d.rows, &r.id, &c.id) } else { vec![] };
    let slot = ui.painter().add(Shape::Noop);
    let res = ui
        .scope(|ui| match c.kind {
            ColumnKind::Check if edits => ticked(b, r, c, &grab, ui, cx),
            ColumnKind::Pick if edits => picked(b, r, c, &grab, ui, cx),
            _ if edits => typed(b, r, c, &grab, st, ui, cx),
            _ => tapped(ui, cx, tap, |ui, cx| aligned(ui, c, |ui| cell(b, c, r, ui, cx))),
        })
        .response;
    if !targets.is_empty() {
        fill_grip(b, r, c, &targets, &res, st, ui, cx);
    }
    if edits && !r.is_group() && (res.hovered() || res.has_focus()) {
        st.active = Some((r.id.clone(), c.id.clone()));
    }
    paint_fill(slot, res.rect, r, c, st, ui, cx.look);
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

fn cell_badge(b: &CellBadge, ui: &mut Ui, look: &Look) {
    let inner = ui.scope(|ui| {
        ui.style_mut().interaction.selectable_labels = false;
        look.badge_pill(ui, &b.text, b.tone.as_ref())
    });
    if let Some(hint) = b.hint.as_deref().filter(|s| !s.is_empty()) {
        ui.ctx().accesskit_node_builder(inner.inner.id, |n| n.set_description(hint));
        inner.response.on_hover_text(bidi::text(ui, hint));
    }
}

fn with_badge<R>(ui: &mut Ui, b: Option<&CellBadge>, look: &Look, add: impl FnOnce(&mut Ui) -> R) -> R {
    let Some(badge) = b else { return add(ui) };
    ui.horizontal(|ui| {
        let out = add(ui);
        cell_badge(badge, ui, look);
        out
    })
    .inner
}

fn cell(b: &Table, c: &Column, r: &TableRow, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let Some(v) = r.cells.get(&c.id) else {
        ui.allocate_space(vec2(0.0, 0.0));
        return;
    };
    let text = c.shown(v, false);
    with_badge(ui, v.badge(), look, |ui| match v.plain() {
        CellValue::Label(l) => {
            bidi::label(ui, guessed(r, c, RichText::new(text).color(look.tone(ui, l.tone.as_ref())), ui, look));
        }
        CellValue::Bool(on) if c.kind == ColumnKind::Check => {
            let (mut on, now) = (on, on);
            let r = ui.add_enabled(false, Checkbox::without_text(&mut on));
            r.widget_info(|| WidgetInfo::selected(egui::Role::CheckBox, false, now, &c.label));
        }
        CellValue::Points(ps) if c.kind == ColumnKind::Spark && !ps.is_empty() => {
            let points: Vec<f64> = ps.iter().filter_map(serde_json::Number::as_f64).collect();
            spark(&points, ui, look.tone(ui, c.tone.as_ref()));
        }
        CellValue::Number(n) if c.kind == ColumnKind::Bar => {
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
    });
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
    let now = r.cells.get(&c.id);
    let mut on = matches!(now.map(Cell::plain), Some(CellValue::Bool(true)));
    let name = format!("{}, {}", c.label, b.name(r));
    let look = cx.look;
    let flipped = aligned(ui, c, |ui| {
        with_badge(ui, now.and_then(Cell::badge), look, |ui| tick(ui, cx, &mut on, false, &name))
    });
    let Some(edit) = b.edit.as_ref().filter(|_| flipped) else { return };
    if let Some(change) = b.candidate(grab, &GridReach::Text(on.to_string())) {
        let v = serde_json::to_value(&change).unwrap_or_default();
        act::send(cx, &edit.action, Fields::from_iter([(edit.name.clone(), v)]));
    }
}

fn picked(b: &Table, r: &TableRow, c: &Column, grab: &GridGrab, ui: &mut Ui, cx: &mut Cx<'_>) {
    let now = r.cells.get(&c.id);
    let shown = now.map(|v| c.shown(v, false)).unwrap_or_default();
    let cur = match now.map(Cell::plain) {
        Some(CellValue::Text(v)) => c.option(&v).map(|o| o.label.as_str()),
        _ => None,
    };
    let all: Vec<String> = c.options.iter().flatten().map(|o| o.label.clone()).collect();
    let name = format!("{}, {}", c.label, b.name(r));
    let key = format!("{}:{}", r.id, c.id);
    let on = cx.on;
    let look = cx.look;
    let label = |ui: &Ui| guessed(r, c, RichText::new(shown.as_str()).color(look.fg(ui)), ui, look);
    let picked = aligned(ui, c, |ui| {
        with_badge(ui, now.and_then(Cell::badge), look, |ui| {
            let button = Button::new(bidi::text(ui, label(ui))).frame(false);
            let (r, picked) = menu::options(ui, cx, &key, button, on, &all, cur);
            ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name.as_str()));
            picked.map(str::to_owned)
        })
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
    let badge = r.cells.get(&c.id).and_then(Cell::badge);
    let look = cx.look;
    let mine = st.typing.as_ref().is_some_and(|t| t.row == r.id && t.column == c.id);
    let Some(t) = st.typing.as_mut().filter(|_| mine) else {
        let text = r.cells.get(&c.id).map(|v| c.shown(v, false)).unwrap_or_default();
        let label = guessed(r, c, RichText::new(text).color(look.fg(ui)), ui, look);
        let pressed = aligned(ui, c, |ui| {
            with_badge(ui, badge, look, |ui| {
                ui.add_enabled(cx.on, Button::new(bidi::text(ui, label)).frame(false)).clicked()
            })
        });
        if pressed {
            let was = match b.rows.iter().find(|x| x.id == r.id).and_then(|x| x.cells.get(&c.id)).map(Cell::plain) {
                Some(CellValue::Number(n)) => n.to_string(),
                Some(CellValue::Text(s)) => s,
                _ => String::new(),
            };
            st.active = Some((r.id.clone(), c.id.clone()));
            st.typing = Some(Typing { row: r.id.clone(), column: c.id.clone(), text: was, fresh: true });
        }
        return;
    };
    let field = with_badge(ui, badge, look, |ui| bidi::edit(ui, &mut t.text, cx.on, |e| e.desired_width(96.0)));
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

fn key_fill(b: &Table, d: &Shown<'_>, st: &mut St, ui: &Ui, cx: &mut Cx<'_>) {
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

fn fill_grip(b: &Table, r: &TableRow, c: &Column, targets: &[String], cell: &egui::Response, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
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

fn paint_fill(slot: egui::layers::ShapeIdx, rect: Rect, r: &TableRow, c: &Column, st: &St, ui: &Ui, look: &Look) {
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

fn finish_fill(b: &Table, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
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

fn foot(b: &Table, d: &Shown<'_>, cols: &[&Column], on: bool, narrow: bool, ui: &mut Ui, cx: &Cx<'_>) {
    if d.items.is_empty() || !d.cols.iter().any(|c| c.total.is_some()) {
        return;
    }
    let look = cx.look;
    lead(d, on, ui);
    let items: Vec<&TableRow> = d.items.iter().collect();
    let first = d.cols.first().map(|c| c.id.as_str());
    for c in cols {
        let text = if Some(c.id.as_str()) == first {
            let of = match (b.next.is_some(), narrow) {
                (false, _) => String::new(),
                (true, true) => format!(" of {} shown", d.items.len()),
                (true, false) => format!(" of {} loaded", d.n),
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

fn empty(b: &Table, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    if b.rows.is_empty() {
        let fallback = blocks::EmptyState::Text("No rows yet.".into());
        super::craft::draw_empty(b.empty.as_ref().unwrap_or(&fallback), ui, cx);
        return;
    }
    ui.horizontal_wrapped(|ui| {
        let why = if st.q.is_empty() { "No rows match the filters.".into() } else { format!("No rows match “{}”.", st.q) };
        bidi::label(ui, RichText::new(why).color(look.mute(ui)));
        if local(ui, cx, "clear") {
            st.q.clear();
            st.facets.clear();
        }
    });
}
