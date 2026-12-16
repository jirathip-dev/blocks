use std::collections::BTreeMap;
use std::time::Duration;

use blocks_core::{
    CellValue, ColumnKind, Fields, Filter, FilterClause, FilterField, FilterKind, FilterOp, Table, Tone,
};
use egui::{Button, Checkbox, Frame, Id, Key, Margin, Response, RichText, ScrollArea, Stroke, TextWrapMode, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::menu;

pub(super) const DRAW: Option<Draw<Filter>> = Some(draw);

const DEBOUNCE: f64 = 0.25;

#[derive(Clone, Default)]
struct FilterSt {
    started: bool,
    seed: String,
    active: Vec<FilterClause>,
    query: String,
    dirty_at: Option<f64>,
}

#[derive(Clone, Default)]
struct PickerSt {
    step: u8,
    search: String,
    opt_search: String,
    field_id: String,
    op: Option<FilterOp>,
    selected: Vec<String>,
    text_a: String,
    text_b: String,
    error: Option<String>,
    edit_idx: Option<usize>,
}

pub(super) struct BarCtx<'a> {
    pub(super) fields: &'a [FilterField],
    pub(super) table: Option<&'a Table>,
    pub(super) count: Option<&'a str>,
    pub(super) thai: bool,
}

fn draw(b: &Filter, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("filter");
    let seed = serde_json::to_string(&(&b.active, &b.query)).unwrap_or_default();
    let mut st: FilterSt = ui.data_mut(|m| m.get_temp(id)).unwrap_or_default();
    if !st.started || st.seed != seed {
        st.started = true;
        st.seed = seed;
        st.active = b.active.clone().unwrap_or_default();
        st.query = b.query.clone().unwrap_or_default();
        st.dirty_at = None;
    }
    let thai = cx.locale().lang == Some(blocks_core::Lang::Th);
    let mut send_now = false;
    let mut query_changed = false;
    ui.vertical(|ui| {
        if b.search != Some(false) {
            let (edited, commit) = search_row(b, &mut st, ui, cx);
            query_changed |= edited;
            send_now |= commit;
        }
        let bar = BarCtx {
            fields: &b.fields,
            table: None,
            count: b.count.as_deref(),
            thai,
        };
        if strip(&bar, &mut st.active, &mut st.query, ui, cx) {
            st.dirty_at = None;
            sync_named(b, &st, cx);
            send_now = true;
        }
    });
    let now = ui.input(|i| i.time);
    if query_changed {
        sync_named(b, &st, cx);
        if b.action.is_some() && !send_now {
            st.dirty_at = Some(now);
            ui.ctx().request_repaint_after(Duration::from_millis(250));
        }
    }
    if let Some(at) = st.dirty_at {
        if now - at >= DEBOUNCE {
            st.dirty_at = None;
            send_now = true;
        }
    }
    if send_now {
        if let Some(action) = b.action.as_deref().filter(|a| !a.is_empty()) {
            emit(cx, action, &st.query, &st.active);
        }
    }
    ui.data_mut(|m| m.insert_temp(id, st));
}

fn search_row(b: &Filter, st: &mut FilterSt, ui: &mut Ui, cx: &Cx<'_>) -> (bool, bool) {
    let mut edited = false;
    let mut commit = false;
    ui.horizontal(|ui| {
        let hint = bidi::text(ui, b.placeholder.as_deref().unwrap_or("Search…"));
        let before = st.query.clone();
        let r = bidi::edit(ui, &mut st.query, cx.on, |e| e.hint_text(hint).desired_width(200.0));
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label("Search"));
        if st.query != before {
            edited = true;
        }
        if r.lost_focus() && ui.input(|i| i.key_pressed(Key::Enter)) {
            commit = true;
        }
        if !st.query.is_empty() && ui.add_enabled(cx.on, Button::new(bidi::text(ui, "×"))).clicked() {
            st.query.clear();
            edited = true;
            commit = true;
        }
    });
    (edited, commit)
}

fn sync_named(b: &Filter, st: &FilterSt, cx: &mut Cx<'_>) {
    let Some(name) = b.name.as_deref().filter(|n| !n.is_empty()) else {
        return;
    };
    for (k, v) in Filter::state_values(name, &b.fields, &st.active, &st.query) {
        act::pick(cx, &k, v);
    }
}

pub(super) fn emit(cx: &mut Cx<'_>, action: &str, query: &str, active: &[FilterClause]) {
    let values = Fields::from_iter([
        ("query".into(), Value::from(query)),
        ("filters".into(), serde_json::to_value(active).unwrap_or_default()),
    ]);
    act::send(cx, action, values);
}

pub(super) fn inline_add(
    bar: &BarCtx<'_>,
    active: &mut Vec<FilterClause>,
    query: &str,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    if bar.fields.is_empty() {
        return false;
    }
    add_button(bar, active, query, ui, cx)
}

pub(super) fn strip(
    bar: &BarCtx<'_>,
    active: &mut Vec<FilterClause>,
    query: &mut String,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    let mut changed = false;
    let mut remove_idx = None;
    let mut op_update: Option<(usize, FilterClause)> = None;
    ui.horizontal_wrapped(|ui| {
        for idx in 0..active.len() {
            let Some(clause) = active.get(idx).cloned() else {
                continue;
            };
            let Some(field) = bar.fields.iter().find(|f| f.id == clause.field) else {
                continue;
            };
            let act_res = chip(bar, &ChipRef { field, clause: &clause, idx }, active, query.as_str(), ui, cx);
            match act_res {
                ChipAction::None => {}
                ChipAction::Remove => remove_idx = Some(idx),
                ChipAction::Replace(next) => op_update = Some((idx, next)),
            }
        }
        if !bar.fields.is_empty() && add_button(bar, active, query.as_str(), ui, cx) {
            changed = true;
        }
        if !active.is_empty() || !query.is_empty() {
            let r = ui.add_enabled(cx.on, Button::new(bidi::text(ui, "Clear all")).frame(false));
            if r.clicked() {
                active.clear();
                query.clear();
                changed = true;
            }
        }
        if let Some(count) = bar.count.filter(|s| !s.is_empty()) {
            bidi::label(ui, RichText::new(count).small().color(cx.look.mute(ui)));
        }
    });
    if let Some(i) = remove_idx {
        if i < active.len() {
            active.remove(i);
            changed = true;
        }
    } else if let Some((i, next)) = op_update {
        if let Some(slot) = active.get_mut(i) {
            *slot = next;
            changed = true;
        }
    }
    changed
}

enum ChipAction {
    None,
    Remove,
    Replace(FilterClause),
}

struct ChipRef<'a> {
    field: &'a FilterField,
    clause: &'a FilterClause,
    idx: usize,
}

struct PickerAnchor<'a> {
    anchor: &'a Response,
    open: bool,
    pid: Id,
    name: &'a str,
    query: &'a str,
}

fn chip(
    bar: &BarCtx<'_>,
    item: &ChipRef<'_>,
    active: &[FilterClause],
    query: &str,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> ChipAction {
    let (field, clause, idx) = (item.field, item.clause, item.idx);
    let look = cx.look;
    let (short, full) = clause.format_values(field, bar.thai);
    let ops = field.ops_for();
    let tone = chip_tone(bar.table, field, clause);
    let mut out = ChipAction::None;
    let pill = pill_frame(ui, cx);
    let wid = wrap_before(ui, idx);
    let room = (ui.max_rect().width() * 0.4).min(240.0);
    let shown = pill.show(ui, |ui| {
        ui.horizontal(|ui| {
            ui.spacing_mut().item_spacing.x = 4.0;
            if let Some(t) = tone {
                let ink = look.tone(ui, Some(&t));
                bidi::label(ui, RichText::new("●").small().color(ink));
            }
            field_label(ui, &field.label, room, cx);
            let op_r = chip_op(field, clause, &ops, ui, cx);
            let mut open_edit = false;
            if let Some(next_or_open) = op_r {
                match next_or_open {
                    OpClick::Cycle(next) => out = ChipAction::Replace(next),
                    OpClick::OpenPicker => open_edit = true,
                }
            }
            let val_r = value_button(ui, (&short, &full), room, cx);
            if val_r.clicked() {
                open_edit = true;
            }
            let pid = ui.scope_id().with(("chip-edit", idx));
            if open_edit {
                ui.data_mut(|m| m.insert_temp(pid, PickerSt::from_clause(field, clause, idx)));
            }
            let title = format!("Edit {}", field.label);
            let at = PickerAnchor { anchor: &val_r, open: open_edit, pid, name: &title, query };
            if let Some(res) = run_picker(bar, active, &at, ui, cx) {
                match res {
                    PickResult::Apply(next) => out = ChipAction::Replace(next),
                    PickResult::Remove => out = ChipAction::Remove,
                }
            }
            let rm_r = ui.add_enabled(cx.on, Button::new(bidi::text(ui, "×")).frame(false));
            let rm_said = format!("Remove {} filter", field.label);
            ui.ctx().accesskit_node_builder(rm_r.id, |n| n.set_label(rm_said.as_str()));
            if rm_r.clicked() {
                out = ChipAction::Remove;
            }
        });
    });
    ui.data_mut(|m| m.insert_temp(wid, shown.response.rect.width()));
    out
}

fn pill_frame(ui: &Ui, cx: &Cx<'_>) -> Frame {
    Frame::new()
        .fill(cx.look.card(ui))
        .stroke(Stroke::new(1.0, cx.look.line(ui)))
        .corner_radius(999.0)
        .inner_margin(Margin::symmetric(8, 3))
}

fn value_button(ui: &mut Ui, (short, full): (&str, &str), room: f32, cx: &Cx<'_>) -> Response {
    let btn = Button::new(bidi::text(ui, RichText::new(short).strong().color(cx.look.fg(ui))))
        .frame(false)
        .truncate();
    ui.scope(|ui| {
        ui.set_max_width(room);
        ui.add_enabled(cx.on, btn)
    })
    .inner
    .on_hover_text(bidi::text(ui, full))
}

fn wrap_before(ui: &mut Ui, idx: usize) -> Id {
    let wid = ui.scope_id().with(("chip-w", idx));
    let last: Option<f32> = ui.data_mut(|m| m.get_temp(wid));
    if last.is_some_and(|w| w > ui.available_size_before_wrap().x) && ui.cursor().min.x > ui.max_rect().min.x {
        ui.end_row();
    }
    wid
}

fn field_label(ui: &mut Ui, label: &str, room: f32, cx: &Cx<'_>) {
    ui.scope(|ui| {
        ui.set_max_width(room);
        ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
        bidi::label(ui, RichText::new(label).small().color(cx.look.mute(ui)))
    })
    .inner
    .on_hover_text(bidi::text(ui, label));
}

enum OpClick {
    Cycle(FilterClause),
    OpenPicker,
}

fn chip_op(field: &FilterField, clause: &FilterClause, ops: &[FilterOp], ui: &mut Ui, cx: &Cx<'_>) -> Option<OpClick> {
    let text = RichText::new(clause.op.label()).small().color(cx.look.mute(ui));
    if ops.len() < 2 {
        bidi::label(ui, text);
        return None;
    }
    let r = ui.add_enabled(cx.on, Button::new(bidi::text(ui, text)).frame(false));
    let said = format!("Change {} operator", field.label);
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said.as_str()));
    if !r.clicked() {
        return None;
    }
    Some(match clause.next_compatible_op(field) {
        Some(next) => OpClick::Cycle(next),
        None => OpClick::OpenPicker,
    })
}

fn chip_tone(table: Option<&Table>, field: &FilterField, clause: &FilterClause) -> Option<Tone> {
    if field.kind != FilterKind::Pick || clause.values.len() != 1 {
        return None;
    }
    let t = table?;
    let col = t.columns.iter().find(|c| c.id == field.id)?;
    if col.kind != ColumnKind::Tone {
        return None;
    }
    let target = clause.values.first()?;
    for r in &t.rows {
        if let Some(cell) = r.cells.get(&col.id) {
            if let CellValue::Label(l) = cell.plain() {
                if col.shown(cell, false).eq_ignore_ascii_case(target) {
                    return l.tone;
                }
            }
        }
    }
    None
}

fn add_button(
    bar: &BarCtx<'_>,
    active: &mut Vec<FilterClause>,
    query: &str,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    let r = ui.add_enabled(cx.on, Button::new(bidi::text(ui, "+ Add filter")));
    let pid = ui.scope_id().with("add-filter");
    let open = r.clicked();
    if open {
        let init = if let [only] = bar.fields {
            PickerSt {
                step: 1,
                field_id: only.id.clone(),
                op: Some(only.default_op()),
                ..PickerSt::default()
            }
        } else {
            PickerSt::default()
        };
        ui.data_mut(|m| m.insert_temp(pid, init));
    }
    let at = PickerAnchor { anchor: &r, open, pid, name: "Add filter", query };
    if let Some(PickResult::Apply(next)) = run_picker(bar, active, &at, ui, cx) {
        *active = FilterClause::upsert(active, next);
        return true;
    }
    false
}

enum PickResult {
    Apply(FilterClause),
    Remove,
}

fn text_picks(field: &FilterField, op: &FilterOp) -> bool {
    field.kind == FilterKind::Text
        && matches!(op, FilterOp::Is | FilterOp::IsNot)
        && field.options.as_ref().is_some_and(|o| !o.is_empty())
}

impl PickerSt {
    fn from_clause(field: &FilterField, clause: &FilterClause, idx: usize) -> Self {
        let mut st = Self {
            step: 1,
            field_id: field.id.clone(),
            op: Some(clause.op.clone()),
            edit_idx: Some(idx),
            ..Self::default()
        };
        if matches!(field.kind, FilterKind::Pick | FilterKind::Bool) || text_picks(field, &clause.op) {
            st.selected.clone_from(&clause.values);
        } else {
            st.text_a = clause.values.first().cloned().unwrap_or_default();
            st.text_b = clause.values.get(1).cloned().unwrap_or_default();
        }
        st
    }
}

fn run_picker(
    bar: &BarCtx<'_>,
    active: &[FilterClause],
    at: &PickerAnchor<'_>,
    ui: &Ui,
    cx: &Cx<'_>,
) -> Option<PickResult> {
    let mut st: PickerSt = ui.data_mut(|m| m.get_temp(at.pid)).unwrap_or_default();
    let res = menu::pane(ui, cx, at.anchor, at.open, at.name, |ui| {
        if st.step == 0 {
            step_fields(bar, &mut st, ui, cx);
            None
        } else {
            step_value(bar, active, at.query, &mut st, ui, cx)
        }
    });
    ui.data_mut(|m| m.insert_temp(at.pid, st));
    res.flatten()
}

fn step_fields(bar: &BarCtx<'_>, st: &mut PickerSt, ui: &mut Ui, cx: &Cx<'_>) {
    ui.horizontal(|ui| {
        bidi::label(ui, RichText::new("Add filter").strong().color(cx.look.fg(ui)));
        if ui.add(Button::new(bidi::text(ui, "×")).frame(false)).clicked() {
            ui.close();
        }
    });
    if bar.fields.len() > 6 {
        let hint = bidi::text(ui, "Find field…");
        bidi::edit(ui, &mut st.search, true, |e| e.hint_text(hint).desired_width(f32::INFINITY));
    }
    let needle = st.search.trim().to_lowercase();
    ScrollArea::vertical().max_height(220.0).show(ui, |ui| {
        for f in bar.fields {
            if !needle.is_empty() && !f.label.to_lowercase().contains(&needle) && !f.id.to_lowercase().contains(&needle) {
                continue;
            }
            let r = ui.add(Button::new(bidi::text(ui, &f.label)).frame(false));
            let said = format!("Filter by {}", f.label);
            ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said.as_str()));
            if r.clicked() {
                st.step = 1;
                st.field_id.clone_from(&f.id);
                st.op = Some(f.default_op());
                st.selected.clear();
                st.text_a.clear();
                st.text_b.clear();
                st.opt_search.clear();
                st.error = None;
            }
        }
    });
}

fn step_value(
    bar: &BarCtx<'_>,
    active: &[FilterClause],
    query: &str,
    st: &mut PickerSt,
    ui: &mut Ui,
    cx: &Cx<'_>,
) -> Option<PickResult> {
    let Some(field) = bar.fields.iter().find(|f| f.id == st.field_id) else {
        st.step = 0;
        return None;
    };
    let ops = field.ops_for();
    let op = st.op.clone().unwrap_or_else(|| field.default_op());
    ui.horizontal(|ui| {
        if st.edit_idx.is_none() && bar.fields.len() > 1 && ui.add(Button::new(bidi::text(ui, "‹ Fields")).frame(false)).clicked() {
            st.step = 0;
            st.error = None;
        }
        bidi::label(ui, RichText::new(&field.label).strong().color(cx.look.fg(ui)));
        if ui.add(Button::new(bidi::text(ui, "×")).frame(false)).clicked() {
            ui.close();
        }
    });
    if ops.len() > 1 {
        ui.horizontal_wrapped(|ui| {
            for cand in &ops {
                if ui.add(Button::selectable(*cand == op, bidi::text(ui, cand.label()))).clicked() {
                    st.op = Some(cand.clone());
                    st.error = None;
                }
            }
        });
    }
    let op = st.op.clone().unwrap_or_else(|| field.default_op());
    let counts = bar.table.map(|t| t.facet_counts(field, active, query, bar.thai));
    value_editor(field, &op, counts.as_ref(), st, ui);
    if let Some(err) = &st.error {
        bidi::label(ui, RichText::new(err).small().color(cx.look.tone(ui, Some(&Tone::Bad))));
    }
    picker_footer(field, &op, st, ui)
}

fn value_editor(field: &FilterField, op: &FilterOp, counts: Option<&BTreeMap<String, usize>>, st: &mut PickerSt, ui: &mut Ui) {
    if field.kind == FilterKind::Pick || text_picks(field, op) {
        pick_editor(field, counts, st, ui);
    } else if field.kind == FilterKind::Bool {
        ui.horizontal(|ui| {
            for (val, label) in [("true", "Yes"), ("false", "No")] {
                let on = st.selected.first().map(String::as_str) == Some(val);
                if ui.add(Button::selectable(on, bidi::text(ui, label))).clicked() {
                    st.selected = vec![val.into()];
                    st.error = None;
                }
            }
        });
    } else if matches!(field.kind, FilterKind::Number | FilterKind::Date) && *op == FilterOp::Between {
        let (l1, l2) = if field.kind == FilterKind::Date { ("YYYY-MM-DD", "YYYY-MM-DD") } else { ("Min", "Max") };
        ui.horizontal(|ui| {
            let h1 = bidi::text(ui, l1);
            bidi::edit(ui, &mut st.text_a, true, |e| e.hint_text(h1).desired_width(120.0));
            bidi::label(ui, "–");
            let h2 = bidi::text(ui, l2);
            bidi::edit(ui, &mut st.text_b, true, |e| e.hint_text(h2).desired_width(120.0));
        });
    } else {
        let fallback = match field.kind {
            FilterKind::Date => "YYYY-MM-DD",
            FilterKind::Number => "Number",
            _ => "Value…",
        };
        let hint = bidi::text(ui, field.placeholder.as_deref().unwrap_or(fallback));
        bidi::edit(ui, &mut st.text_a, true, |e| e.hint_text(hint).desired_width(f32::INFINITY));
    }
}

fn pick_editor(field: &FilterField, counts: Option<&BTreeMap<String, usize>>, st: &mut PickerSt, ui: &mut Ui) {
    let opts = field.options.as_deref().unwrap_or(&[]);
    if opts.len() > 6 {
        let hint = bidi::text(ui, "Filter options…");
        bidi::edit(ui, &mut st.opt_search, true, |e| e.hint_text(hint).desired_width(f32::INFINITY));
    }
    let needle = st.opt_search.trim().to_lowercase();
    ScrollArea::vertical().max_height(200.0).show(ui, |ui| {
        for o in opts {
            if !needle.is_empty() && !o.label.to_lowercase().contains(&needle) && !o.value.to_lowercase().contains(&needle) {
                continue;
            }
            let mut on = st.selected.contains(&o.value);
            let label = match counts.and_then(|c| c.get(&o.value).or_else(|| c.get(&o.label))) {
                Some(n) => format!("{} ({n})", o.label),
                None => o.label.clone(),
            };
            let r = ui.add(Checkbox::new(&mut on, bidi::text(ui, label)));
            if r.changed() {
                if on && !st.selected.contains(&o.value) {
                    st.selected.push(o.value.clone());
                } else if !on {
                    st.selected.retain(|v| v != &o.value);
                }
                st.error = None;
            }
        }
    });
}

fn picker_footer(field: &FilterField, op: &FilterOp, st: &mut PickerSt, ui: &mut Ui) -> Option<PickResult> {
    let mut out = None;
    ui.horizontal(|ui| {
        if st.edit_idx.is_some() && ui.add(Button::new(bidi::text(ui, "Remove")).frame(false)).clicked() {
            ui.close();
            out = Some(PickResult::Remove);
        }
        if ui.add(Button::new(bidi::text(ui, "Apply"))).clicked() {
            let values = collect_values(field, op, st);
            let clause = FilterClause { field: field.id.clone(), op: op.clone(), values };
            if let Some(err) = clause.validate(field) {
                st.error = Some(err);
                } else {
                    st.error = None;
                    ui.close();
                    out = Some(PickResult::Apply(clause));
                }
        }
    });
    out
}

fn collect_values(field: &FilterField, op: &FilterOp, st: &PickerSt) -> Vec<String> {
    if matches!(field.kind, FilterKind::Pick | FilterKind::Bool) || text_picks(field, op) {
        st.selected.clone()
    } else if *op == FilterOp::Between {
        vec![st.text_a.trim().to_owned(), st.text_b.trim().to_owned()]
    } else {
        let v = st.text_a.trim();
        if v.is_empty() { vec![] } else { vec![v.to_owned()] }
    }
}

pub(super) fn sync_table(
    b: &Table,
    q: &mut String,
    filters: &mut Vec<FilterClause>,
    f_seed: &mut String,
    q_dirty_at: &mut Option<f64>,
    fresh: bool,
) {
    let seed = serde_json::to_string(&b.filters.as_ref().map(|f| (&f.active, &f.query))).unwrap_or_default();
    if fresh {
        *q = b.filters.as_ref().and_then(|f| f.query.clone()).unwrap_or_default();
        *filters = b.filters.as_ref().and_then(|f| f.active.clone()).unwrap_or_default();
        *f_seed = seed;
        *q_dirty_at = None;
    } else if *f_seed != seed {
        *f_seed = seed;
        if let Some(f) = &b.filters {
            if let Some(a) = &f.active {
                filters.clone_from(a);
            }
            if let Some(next_q) = &f.query {
                q.clone_from(next_q);
            }
        }
        *q_dirty_at = None;
    }
}

pub(super) fn notify_table(
    b: &Table,
    q: &str,
    filters: &[FilterClause],
    q_dirty_at: &mut Option<f64>,
    flags: (bool, bool, bool),
    ui: &Ui,
    cx: &mut Cx<'_>,
) {
    let (f_changed, q_changed, q_commit) = flags;
    let Some(action) = b.filters.as_ref().and_then(|f| f.action.as_deref()).filter(|a| !a.is_empty()) else {
        return;
    };
    let now = ui.input(|i| i.time);
    let mut send_now = f_changed || q_commit;
    if q_changed && !send_now {
        *q_dirty_at = Some(now);
        ui.ctx().request_repaint_after(Duration::from_millis(250));
    }
    if f_changed || q_commit {
        *q_dirty_at = None;
    } else if let Some(at) = *q_dirty_at {
        if now - at >= DEBOUNCE {
            *q_dirty_at = None;
            send_now = true;
        }
    }
    if send_now {
        emit(cx, action, q, filters);
    }
}
