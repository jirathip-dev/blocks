mod detail;
mod fill;
mod layout;

use std::collections::{BTreeMap, BTreeSet};

use blocks_core::gesture::{Dir, Nudge, Rules};
use blocks_core::{
    Act, ButtonStyle, Cell, CellBadge, CellValue, Column, ColumnKind, ColumnLayout, Fields, FilterClause, FilterField, GridChange,
    GridGrab, GridReach, SortDir, Table, TableDensity, TablePart, TableRow, TableSort, Tap, Tone, Total,
};
use egui::emath::Numeric;
use egui::{
    pos2, vec2, Align, Button, Checkbox, Grid, Key, Layout, Rect, RichText, ScrollArea, Sense, Shape, Stroke,
    TextStyle, TextWrapMode, Ui, UiBuilder, WidgetInfo,
};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::Look;
use crate::menu;

use fill::{fill_grip, finish_fill, key_fill, paint_fill, FillDrag};
use layout::{col_width, paint_seam, resize_handle, split_pins, Resizing};
use super::filter::{self, BarCtx};

pub(super) const DRAW: Option<Draw<Table>> = Some(draw);

#[derive(Clone, Default)]
struct St {
    started: bool,
    sort: Option<TableSort>,
    q: String,
    layout: ColumnLayout,
    filters: Vec<FilterClause>,
    f_seed: String,
    q_dirty_at: Option<f64>,
    sel: BTreeSet<String>,
    menu: String,
    typing: Option<Typing>,
    resizing: Option<Resizing>,
    col_w: BTreeMap<String, f32>,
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
    let fresh = !st.started;
    if fresh {
        st.started = true;
        st.sort.clone_from(&b.sort);
        st.layout = ui.data_mut(|m| m.get_temp(kept)).unwrap_or_else(|| sent(b));
    }
    filter::sync_table(b, &mut st.q, &mut st.filters, &mut st.f_seed, &mut st.q_dirty_at, fresh);
    let fields = b.filter_fields();
    let thai = cx.locale().lang == Some(blocks_core::Lang::Th);
    let d = shows(b, &mut st);
    if ui.input(|i| i.key_pressed(Key::Escape)) && st.fill.is_some() {
        st.fill = None;
        st.fill_cancelled = true;
    }
    key_fill(b, &d, &mut st, ui, cx);
    let (mut f_changed, q_changed, q_commit) = if d.n > 0 || b.title.is_some() || !st.filters.is_empty() || b.filters.is_some() {
        bar(b, &d, &fields, thai, &mut st, ui, cx)
    } else {
        (false, false, false)
    };
    if st.sel.is_empty() && !st.filters.is_empty() && !fields.is_empty() && (d.n > 0 || b.filters.is_some()) {
        let bctx = BarCtx { fields: &fields, table: Some(b), count: None, thai };
        f_changed |= filter::strip(&bctx, &mut st.filters, &mut st.q, ui, cx);
    }
    if !st.menu.is_empty() && st.sel.is_empty() && d.n > 0 {
        menu(b, &mut st, ui, cx);
    }
    draw_grid(b, &d, id, &mut st, ui, cx);
    finish_fill(b, &mut st, ui, cx);
    ui.data_mut(|m| m.insert_temp(kept, st.layout.clone()));
    if d.items.is_empty() {
        f_changed |= empty(b, &mut st, ui, cx);
    }
    if let Some(p) = &b.next {
        if act::press_as(ui, cx, Some(&p.action), cx.act_on(Some(&p.action)), Some(&p.action), Button::new(bidi::text(ui, "load more"))) {
            act::send(cx, &p.action, Fields::from_iter([("cursor".into(), Value::from(p.cursor.as_str()))]));
        }
    }
    filter::notify_table(b, &st.q, &st.filters, &mut st.q_dirty_at, (f_changed, q_changed, q_commit), ui, cx);
    ui.data_mut(|m| m.insert_temp(id, st));
}

fn draw_grid(b: &Table, d: &Shown<'_>, id: egui::Id, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    st.ys.clear();
    let (start, mid, end) = split_pins(b, d, st, ui);
    let mut end_w: f32 = ui.data_mut(|m| m.get_temp(id.with("end-w"))).unwrap_or_default();
    ui.horizontal_top(|ui| {
        let start_rect = (!start.is_empty()).then(|| ui.scope(|ui| part(b, d, &start, true, id.with("start"), st, ui, cx)).response.rect);
        let max_w = if end.is_empty() { ui.available_width() } else { (ui.available_width() - end_w).max(0.0) };
        let wide = ScrollArea::horizontal().id_salt(id.with("wide")).max_width(max_w);
        let scroll = wide.show(ui, |ui| part(b, d, &mid, start.is_empty(), id.with("grid"), st, ui, cx));
        let end_rect = (!end.is_empty()).then(|| ui.scope(|ui| part(b, d, &end, false, id.with("end-grid"), st, ui, cx)).response.rect);
        end_w = end_rect.map_or(0.0, |r| r.width());
        let max_scroll = (scroll.content_size.x - scroll.inner_rect.width()).max(0.0);
        let band_top = scroll.inner_rect.top();
        let band_bottom = scroll.inner_rect.bottom();
        let mut edges = super::fade::FadeEdges::compute(scroll.state.clamped_offset().x, scroll.inner_rect.width(), scroll.content_size.x);
        edges.start &= start.is_empty();
        edges.end &= end.is_empty();
        super::fade::paint_x(ui, scroll.inner_rect, edges, cx.look.card(ui));
        if let Some(sr) = start_rect.filter(|_| max_scroll > 1.0 && scroll.state.clamped_offset().x > 1.0) {
            paint_seam(ui, cx.look, sr.right(), band_top, band_bottom, true);
        }
        if let Some(er) = end_rect.filter(|_| max_scroll > 1.0 && (max_scroll - scroll.state.clamped_offset().x) > 1.0) {
            paint_seam(ui, cx.look, er.left(), band_top, band_bottom, false);
        }
    });
    ui.data_mut(|m| m.insert_temp(id.with("end-w"), end_w));
}

fn sent(b: &Table) -> ColumnLayout {
    let hidden = b.columns.iter().filter(|c| c.hide == Some(true));
    ColumnLayout {
        hidden: hidden.map(|c| c.id.clone()).collect(),
        ..ColumnLayout::default()
    }
}

fn density_of(b: &Table, st: &St) -> TableDensity {
    st.layout.density.clone().unwrap_or_else(|| b.row_density())
}

fn part(b: &Table, d: &Shown<'_>, cols: &[&Column], lead: bool, id: egui::Id, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) {
    let base = ui.spacing().interact_size.y;
    let gap_x = ui.spacing().item_spacing.x;
    let (tall, gap_y) = match density_of(b, st) {
        TableDensity::Compact => ((base * 0.72).max(16.0), 2.0),
        TableDensity::Default | TableDensity::Other(_) => (base, ui.spacing().item_spacing.y),
        TableDensity::Comfortable => ((base * 1.45).max(34.0), 10.0),
    };
    let mut spots = vec![];
    let grid = Grid::new(id).striped(true).spacing(vec2(gap_x, gap_y)).min_row_height(tall).show(ui, |ui| {
        bands(b, d, cols, lead, st, ui, cx);
        head(b, d, cols, lead, st, ui, cx);
        let mut shut = false;
        for (i, r) in d.rows.iter().enumerate() {
            if r.is_group() {
                shut = r.is_shut();
                toned(r, ui, cx, |ui, cx| group(b, d, cols, lead, i, r, st, ui, cx));
            } else if !shut {
                toned(r, ui, cx, |ui, cx| item(b, d, cols, lead, r, st, ui, cx));
                detail::reserve(b, r, ui, &mut spots);
            }
        }
        foot(b, d, cols, lead, narrowed(st), st, ui, cx);
    });
    if lead {
        detail::draw(&spots, grid.response.rect, ui, cx);
    }
}

fn narrowed(st: &St) -> bool {
    !st.q.is_empty() || !st.filters.is_empty()
}

fn shows<'a>(b: &'a Table, st: &mut St) -> Shown<'a> {
    let cols: Vec<&Column> = b.laid(&st.layout);
    let server = b.filters.as_ref().and_then(|f| f.action.as_deref()).is_some_and(|a| !a.is_empty());
    let words: Vec<String> = st.q.to_lowercase().split_whitespace().map(String::from).collect();
    let hit = |r: &TableRow| {
        if server {
            return true;
        }
        if !b.matches_clauses(r, &st.filters) {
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
                let next = f.value.clone().keeping_dress(r.cells.get(&f.column));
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

fn count(b: &Table, d: &Shown<'_>, st: &St, locale: &blocks_core::Locale) -> String {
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

fn bar(
    b: &Table,
    d: &Shown<'_>,
    fields: &[FilterField],
    thai: bool,
    st: &mut St,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> (bool, bool, bool) {
    let look = cx.look;
    let (mut f_changed, mut q_changed, mut q_commit) = (false, false, false);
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
                st.filters.clear();
                f_changed = true;
            }
        }
        if (d.n > 0 || b.filters.is_some()) && quiet {
            let (fc, qc, qm) = filters(b, fields, thai, st, ui, cx);
            f_changed |= fc;
            q_changed |= qc;
            q_commit |= qm;
        }
        exports(b, d, st, ui, cx);
        if !quiet && local(ui, cx, cx.locale().word("clear")) {
            st.sel.clear();
        }
    });
    (f_changed, q_changed, q_commit)
}

fn filters(
    b: &Table,
    fields: &[FilterField],
    thai: bool,
    st: &mut St,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> (bool, bool, bool) {
    let (mut f_changed, mut q_changed, mut q_commit) = (false, false, false);
    if b.filter != Some(false) {
        let hint = bidi::text(ui, cx.locale().word("filter"));
        let before = st.q.clone();
        let r = bidi::edit(ui, &mut st.q, cx.on, |e| e.hint_text(hint).desired_width(160.0));
        let said = format!("Filter {}", b.title.as_deref().unwrap_or("rows"));
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said.as_str()));
        if st.q != before {
            q_changed = true;
        }
        if r.lost_focus() && ui.input(|i| i.key_pressed(Key::Enter)) {
            q_commit = true;
        }
    }
    if st.filters.is_empty() && !fields.is_empty() {
        let bctx = BarCtx { fields, table: Some(b), count: None, thai };
        f_changed |= filter::inline_add(&bctx, &mut st.filters, &st.q, ui, cx);
    }
    if b.shows(&TablePart::Density) {
        let label = match density_of(b, st) {
            TableDensity::Compact => "density · compact",
            TableDensity::Comfortable => "density · comfortable",
            TableDensity::Default | TableDensity::Other(_) => "density",
        };
        if local(ui, cx, label) {
            toggle(st, "density");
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
    (f_changed, q_changed, q_commit)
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
                ("facets", serde_json::to_value(FilterClause::legacy_facets(&st.filters)).unwrap_or_default()),
                ("filters", serde_json::to_value(&st.filters).unwrap_or_default()),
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
        let tone = (a.bad == Some(true)).then_some(&blocks_core::Tone::Bad);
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
    if st.menu == "density" {
        return density_menu(b, st, ui, cx);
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
        if !st.layout.widths.is_empty() && local(ui, cx, "reset widths") {
            st.layout.widths.clear();
        }
    });
}

fn density_menu(b: &Table, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
    let cur = density_of(b, st);
    ui.horizontal_wrapped(|ui| {
        for (choice, label) in [
            (TableDensity::Compact, "compact"),
            (TableDensity::Default, "default"),
            (TableDensity::Comfortable, "comfortable"),
        ] {
            let selected = cur == choice;
            let r = ui.add_enabled(cx.on, Button::new(bidi::text(ui, label)).selected(selected));
            r.widget_info(|| WidgetInfo::selected(egui::Role::RadioButton, cx.on, selected, label));
            if r.clicked() {
                st.layout.density = Some(choice);
                st.menu.clear();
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

fn lead(d: &Shown<'_>, on: bool, ui: &mut Ui) {
    for _ in 0..usize::from(on) * (usize::from(d.handles) + usize::from(d.pick)) {
        ui.allocate_space(vec2(0.0, 0.0));
    }
}

fn bands(b: &Table, d: &Shown<'_>, cols: &[&Column], on: bool, st: &St, ui: &mut Ui, cx: &Cx<'_>) {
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
            aligned(ui, c, col_width(c, st), |ui| bidi::label(ui, RichText::new(text).strong().color(cx.look.fg(ui))));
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
        let width = col_width(c, st);
        let cell_w = detail::lit(c, look, ui, |ui| aligned(ui, c, width, |ui| {
            if c.end() {
                resize_handle(d, c, st, ui, cx);
                head_label(c, at.as_ref(), text, worked, st, ui, cx);
            } else {
                head_label(c, at.as_ref(), text, worked, st, ui, cx);
                resize_handle(d, c, st, ui, cx);
            }
            ui.min_rect().width()
        }));
        st.col_w.insert(c.id.clone(), cell_w);
    }
    ui.end_row();
}

fn head_label(c: &Column, at: Option<&SortDir>, text: RichText, worked: bool, st: &mut St, ui: &mut Ui, cx: &Cx<'_>) {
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
}

fn aligned<R>(ui: &mut Ui, c: &Column, width: Option<f32>, add: impl FnOnce(&mut Ui) -> R) -> R {
    let font = TextStyle::Body.resolve(ui.style());
    let ch = ui.fonts_mut(|f| f.glyph_width(&font, '0'));
    let layout = if c.end() { Layout::right_to_left(Align::Center) } else { Layout::left_to_right(Align::Center) };
    ui.with_layout(layout, |ui| {
        if let Some(w) = width {
            ui.set_min_width(w);
            ui.set_max_width(w);
            ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
        } else if let Some(w) = c.width {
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
        let w = col_width(c, st);
        if let (true, Some(h)) = (Some(c.id.as_str()) == first, &r.head) {
            aligned(ui, c, w, |ui| {
                if let Some(f) = &r.fold {
                    fold(b, r, f.open, ui, cx);
                }
                bidi::label(ui, RichText::new(&h.label).strong().color(look.fg(ui)));
                if let Some(m) = h.meta.as_deref() {
                    bidi::label(ui, RichText::new(format!("· {m}")).color(look.mute(ui)));
                }
                bidi::label(ui, RichText::new(n.to_string()).small().color(look.mute(ui)));
            });
        } else if r.head.is_some() {
            ui.allocate_space(vec2(0.0, 0.0));
        } else if Some(c.id.as_str()) == first {
            let v = r.cells.get(&c.id);
            let name = v.map(|v| c.shown(v, false)).unwrap_or_default();
            aligned(ui, c, w, |ui| {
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
            aligned(ui, c, w, |ui| bidi::label(ui, RichText::new(text).strong().color(look.fg(ui))));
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
    let w = col_width(c, st);
    let targets = if edits && !r.is_group() { b.fill_targets(&d.rows, &r.id, &c.id) } else { vec![] };
    let slot = ui.painter().add(Shape::Noop);
    let row = r.detail_of(None).filter(|_| d.cols.first().is_some_and(|f| f.id == c.id));
    let look = cx.look;
    let res = detail::lit(c, look, ui, |ui| ui
        .scope(|ui| match (&c.kind, r.cells.get(&c.id).map(Cell::plain)) {
            _ if r.detail_of(Some(&c.id)).is_some() => detail::cell(b, r, c, ui, cx),
            _ if row.is_some() => detail::row(b, r, ui, cx, |ui, cx| aligned(ui, c, w, |ui| cell(b, c, r, ui, cx))),
            (ColumnKind::Check, _) if edits => ticked(b, r, c, &grab, w, ui, cx),
            (ColumnKind::Pick, _) if edits => picked(b, r, c, &grab, w, ui, cx),
            _ if edits => typed(b, r, c, &grab, st, ui, cx),
            (ColumnKind::Act, Some(CellValue::Act(a))) => {
                aligned(ui, c, w, |ui| act_cell(r, c, &a, r.cells.get(&c.id).and_then(Cell::badge), ui, cx));
            }
            _ => tapped(ui, cx, tap, |ui, cx| aligned(ui, c, w, |ui| cell(b, c, r, ui, cx))),
        })
        .response);
    if !targets.is_empty() {
        fill_grip(b, r, c, &targets, &res, st, ui, cx);
    }
    if edits && !r.is_group() && (res.hovered() || res.has_focus()) {
        st.active = Some((r.id.clone(), c.id.clone()));
    }
    paint_fill(slot, res.rect, r, c, st, ui, cx.look);
}

fn act_cell(r: &TableRow, c: &Column, a: &Act, badge: Option<&CellBadge>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let (look, action) = (cx.look, act::sends(a));
    let key = format!("{}:{}:{}", r.id, c.id, action.unwrap_or(&a.label));
    let text = match (&a.style, &a.tone) {
        (Some(ButtonStyle::Primary), _) => RichText::new(&a.label).color(look.bg(ui)).strong(),
        (Some(ButtonStyle::Destructive), _) => RichText::new(&a.label).color(look.tone(ui, Some(&Tone::Bad))),
        (_, Some(t)) => RichText::new(&a.label).color(look.tone(ui, Some(t))),
        _ => RichText::new(&a.label).color(look.fg(ui)),
    };
    let btn = match (&a.style, &a.tone) {
        (Some(ButtonStyle::Primary), _) => Button::new(bidi::text(ui, text)).fill(look.lead(ui)).stroke(Stroke::NONE),
        (Some(ButtonStyle::Plain), _) => Button::new(bidi::text(ui, text)).fill(egui::Color32::TRANSPARENT).stroke(Stroke::NONE),
        (_, Some(t)) => Button::new(bidi::text(ui, text)).stroke(Stroke::new(1.0, look.tone(ui, Some(t)))),
        _ => Button::new(bidi::text(ui, text)),
    };
    if with_badge(ui, badge, look, |ui| act::press_as(ui, cx, Some(&key), cx.act_on(action), action, btn)) {
        act::run(ui, cx, a);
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
    let Some(sub) = v.sub() else { return valued(b, c, r, v, ui, look) };
    ui.vertical(|ui| {
        ui.style_mut().wrap_mode = Some(egui::TextWrapMode::Extend);
        valued(b, c, r, v, ui, look);
        bidi::label(ui, RichText::new(sub).small().color(look.mute(ui)));
    });
}

fn valued(b: &Table, c: &Column, r: &TableRow, v: &Cell, ui: &mut Ui, look: &Look) {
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

fn ticked(b: &Table, r: &TableRow, c: &Column, grab: &GridGrab, width: Option<f32>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let now = r.cells.get(&c.id);
    let mut on = matches!(now.map(Cell::plain), Some(CellValue::Bool(true)));
    let name = format!("{}, {}", c.label, b.name(r));
    let look = cx.look;
    let flipped = aligned(ui, c, width, |ui| {
        with_badge(ui, now.and_then(Cell::badge), look, |ui| tick(ui, cx, &mut on, false, &name))
    });
    let Some(edit) = b.edit.as_ref().filter(|_| flipped) else { return };
    if let Some(change) = b.candidate(grab, &GridReach::Text(on.to_string())) {
        let v = serde_json::to_value(&change).unwrap_or_default();
        act::send(cx, &edit.action, Fields::from_iter([(edit.name.clone(), v)]));
    }
}

fn picked(b: &Table, r: &TableRow, c: &Column, grab: &GridGrab, width: Option<f32>, ui: &mut Ui, cx: &mut Cx<'_>) {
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
    let picked = aligned(ui, c, width, |ui| {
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
    let w = col_width(c, st);
    let Some(t) = st.typing.as_mut().filter(|_| mine) else {
        let text = r.cells.get(&c.id).map(|v| c.shown(v, false)).unwrap_or_default();
        let label = guessed(r, c, RichText::new(text).color(look.fg(ui)), ui, look);
        let pressed = aligned(ui, c, w, |ui| {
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
    let field = with_badge(ui, badge, look, |ui| bidi::edit(ui, &mut t.text, cx.on, |e| e.desired_width(w.unwrap_or(96.0))));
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

fn foot(b: &Table, d: &Shown<'_>, cols: &[&Column], on: bool, narrow: bool, st: &St, ui: &mut Ui, cx: &Cx<'_>) {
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
        detail::lit(c, look, ui, |ui| aligned(ui, c, col_width(c, st), |ui| bidi::label(ui, RichText::new(text).strong().color(look.fg(ui)))));
    }
    ui.end_row();
}

fn empty(b: &Table, st: &mut St, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let look = cx.look;
    if b.rows.is_empty() {
        let fallback = blocks_core::EmptyState::Text("No rows yet.".into());
        super::craft::draw_empty(b.empty.as_ref().unwrap_or(&fallback), ui, cx);
        return false;
    }
    let mut cleared = false;
    ui.horizontal_wrapped(|ui| {
        let why = if st.q.is_empty() { "No rows match the filters.".into() } else { format!("No rows match “{}”.", st.q) };
        bidi::label(ui, RichText::new(why).color(look.mute(ui)));
        if local(ui, cx, "clear") {
            st.q.clear();
            st.filters.clear();
            cleared = true;
        }
    });
    cleared
}
