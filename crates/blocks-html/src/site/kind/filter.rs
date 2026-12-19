use serde_json::{Map, Value};

use super::fallback;
use blocks_core::{Filter, FilterClause, FilterField};
use crate::site::write::W;

fn payload(query: &str, active: &[FilterClause]) -> Map<String, Value> {
    let mut v = Map::new();
    v.insert("query".into(), Value::String(query.into()));
    v.insert("filters".into(), serde_json::to_value(active).unwrap_or_default());
    v
}

pub(super) struct Strip<'a> {
    pub block_id: Option<&'a Value>,
    pub action: Option<&'a str>,
    pub fields: &'a [FilterField],
    pub active: &'a [FilterClause],
    pub query: &'a str,
}

fn op_button(w: &mut W<'_>, s: &Strip<'_>, field: &FilterField, clause: &FilterClause, idx: usize) {
    let op = clause.op.label();
    let said = format!("{} operator: {op}", field.label);
    let next = clause.next_compatible_op(field);
    let form = s.action.zip(next.as_ref()).map(|(act, n)| {
        let mut all = s.active.to_vec();
        if let Some(c) = all.get_mut(idx) {
            n.clone_into(c);
        }
        w.post(s.block_id, act, &payload(s.query, &all))
    });
    let mut at = vec![("aria-label", said.as_str())];
    match form.as_deref() {
        Some(f) => at.extend([("type", "submit"), ("form", f)]),
        None => at.push(("type", "button")),
    }
    if next.is_none() && field.ops_for().len() < 2 {
        at.push(("disabled", ""));
    }
    w.open("button", "fbc-op", &at);
    w.text(op);
    w.close("button");
}

fn draw_chips(w: &mut W<'_>, s: &Strip<'_>) {
    if s.active.is_empty() {
        return;
    }
    w.open("div", "fb-rail", &[]);
    for (idx, clause) in s.active.iter().enumerate() {
        let Some(field) = s.fields.iter().find(|f| f.id == clause.field) else {
            continue;
        };
        let (short, full) = clause.format_values(field, w.thai);
        let op = clause.op.label();
        let group_name = format!("Filter: {} {op} {full}", field.label);
        w.open(
            "span",
            "fbc",
            &[
                ("role", "group"),
                ("aria-label", &group_name),
                ("data-field", &clause.field),
                ("data-op", clause.op.wire()),
            ],
        );
        w.el("span", "fbc-f", &field.label);
        op_button(w, s, field, clause, idx);
        let edit = format!("Edit {} filter: {full}", field.label);
        w.open(
            "button",
            "fbc-v",
            &[
                ("type", "button"),
                ("title", &full),
                ("aria-label", &edit),
                ("aria-haspopup", "dialog"),
                ("aria-expanded", "false"),
            ],
        );
        w.text(&short);
        w.close("button");
        let rm_label = format!("Remove {} filter", field.label);
        if let Some(act) = s.action {
            let mut next = s.active.to_vec();
            if idx < next.len() {
                next.remove(idx);
            }
            let vals = payload(s.query, &next);
            w.submit("×", "fbc-x", s.block_id, act, &vals, &[("aria-label", &rm_label)]);
        } else {
            w.open("button", "fbc-x", &[("type", "button"), ("aria-label", &rm_label)]);
            w.text("×");
            w.close("button");
        }
        w.close("span");
    }
    w.close("div");
}

fn draw_acts(w: &mut W<'_>, s: &Strip<'_>, count: Option<&str>, clear: &Map<String, Value>) {
    w.open("div", "fb-acts", &[]);
    if !s.fields.is_empty() {
        w.open(
            "button",
            "fb-add",
            &[("type", "button"), ("aria-haspopup", "dialog"), ("aria-expanded", "false")],
        );
        w.text("+ Add filter");
        w.close("button");
    }
    let any = !s.active.is_empty() || !s.query.is_empty();
    if count.is_some() || any {
        w.open("div", "fb-trail", &[]);
        if let Some(c) = count {
            w.el("span", "fb-cnt", c);
        }
        match s.action.filter(|_| any) {
            Some(act) => w.submit("Clear all", "fb-clr", s.block_id, act, clear, &[]),
            None if any => {
                w.open("button", "fb-clr", &[("type", "button")]);
                w.text("Clear all");
                w.close("button");
            }
            None => {}
        }
        w.close("div");
    }
    w.close("div");
}

pub(super) fn draw_table_strip(w: &mut W<'_>, s: &Strip<'_>) {
    if s.active.is_empty() {
        return;
    }
    w.open("div", "fb", &[("role", "region"), ("aria-label", "Filters")]);
    draw_chips(w, s);
    draw_acts(w, s, None, &payload(s.query, &[]));
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(f) = serde_json::from_value::<Filter>(b.clone()) else {
        return fallback(w, b);
    };
    let active = f.active.as_deref().unwrap_or(&[]);
    let query = f.query.as_deref().unwrap_or_default();
    let action = f.action.as_deref().filter(|a| !a.is_empty());
    w.open_block(
        "div",
        "fb fb-standalone as-surface",
        b,
        &[("role", "region"), ("aria-label", "Filters")],
    );
    if f.search != Some(false) {
        let ph = f.placeholder.as_deref().unwrap_or("Search…");
        let mut attrs = vec![
            ("type", "search"),
            ("name", "query"),
            ("value", query),
            ("placeholder", ph),
            ("aria-label", ph),
        ];
        let form_id = action.map(|act| {
            let mut v = Map::new();
            v.insert("filters".into(), serde_json::to_value(active).unwrap_or_default());
            w.post(b.get("id"), act, &v)
        });
        if let Some(fid) = form_id.as_deref() {
            attrs.push(("form", fid));
        } else {
            attrs.push(("disabled", ""));
        }
        w.open("input", "fb-q", &attrs);
    }
    let strip = Strip {
        block_id: b.get("id"),
        action,
        fields: &f.fields,
        active,
        query,
    };
    draw_chips(w, &strip);
    draw_acts(w, &strip, f.count.as_deref(), &payload("", &[]));
    w.close("div");
}
