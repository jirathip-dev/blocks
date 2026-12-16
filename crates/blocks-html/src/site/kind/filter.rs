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
        w.open("span", "fbc", &[("role", "group"), ("aria-label", &group_name)]);
        w.el("span", "fbc-f", &field.label);
        w.el("span", "fbc-op", op);
        w.open("span", "fbc-v", &[("title", &full)]);
        w.text(&short);
        w.close("span");
        if let Some(act) = s.action {
            let mut next = s.active.to_vec();
            if idx < next.len() {
                next.remove(idx);
            }
            let vals = payload(s.query, &next);
            let rm_label = format!("Remove {} filter", field.label);
            w.submit("×", "fbc-x", s.block_id, act, &vals, &[("aria-label", &rm_label)]);
        }
        w.close("span");
    }
    w.close("div");
}

pub(super) fn draw_table_strip(w: &mut W<'_>, s: &Strip<'_>) {
    if s.active.is_empty() {
        return;
    }
    w.open("div", "fb", &[("role", "region"), ("aria-label", "Filters")]);
    draw_chips(w, s);
    if let Some(act) = s.action {
        let vals = payload(s.query, &[]);
        w.open("div", "fb-acts", &[]);
        w.submit("Clear all", "fb-clr", s.block_id, act, &vals, &[]);
        w.close("div");
    }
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
    draw_chips(
        w,
        &Strip {
            block_id: b.get("id"),
            action,
            fields: &f.fields,
            active,
            query,
        },
    );
    let show_acts = f.count.is_some() || (!active.is_empty() && action.is_some());
    if show_acts {
        w.open("div", "fb-acts", &[]);
        if let Some(cnt) = &f.count {
            w.el("span", "fb-cnt", cnt);
        }
        if let Some(act) = action.filter(|_| !active.is_empty()) {
            let vals = payload("", &[]);
            w.submit("Clear all", "fb-clr", b.get("id"), act, &vals, &[]);
        }
        w.close("div");
    }
    w.close("div");
}
