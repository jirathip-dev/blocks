use serde_json::Value;

use super::extract_helpers::{push_act, push_tap_action};
use super::{ActionItem, FieldItem, Inventory};
use crate::guard::cx::{list, text, Fields};

const ZOOM: [&str; 3] = ["zoom out", "fit to width", "zoom in"];

fn push_named(label: &str, id: Option<&str>, container: &str, at: &str, inv: &mut Inventory) {
    inv.actions.push(ActionItem {
        label: label.to_owned(),
        id: id.map(ToOwned::to_owned),
        container: container.to_owned(),
        at: at.to_owned(),
        ..ActionItem::default()
    });
}

pub(super) fn extract_toolbar(o: &Fields, at: &str, inv: &mut Inventory) {
    let status = text(o, "style") == Some("status");
    let items = ["start", "center", "end"].into_iter().flat_map(|slot| list(o, slot));
    for item in items.flat_map(|i| {
        let group: Vec<&Fields> = list(i, "group").collect();
        if group.is_empty() {
            vec![i]
        } else {
            group
        }
    }) {
        if !status {
            push_act(item, "toolbar", at, inv);
        } else if let Some(tap) = item.get("tap").and_then(Value::as_object) {
            push_tap_action(tap, text(item, "label").unwrap_or_default(), "toolbar", at, inv);
        }
    }
}

pub(super) fn extract_timeline(o: &Fields, at: &str, inv: &mut Inventory) {
    if list(o, "tracks").next().is_none() {
        return;
    }
    for name in ZOOM {
        push_named(name, None, "timeline", at, inv);
    }
    inv.fields.push(FieldItem {
        name: "zoom".to_owned(),
        label: Some("Zoom".to_owned()),
        kind: "zoom".to_owned(),
        options: ZOOM.map(ToOwned::to_owned).to_vec(),
        container: "timeline".to_owned(),
        at: at.to_owned(),
        ..FieldItem::default()
    });
    for track in list(o, "tracks") {
        extract_track(track, at, inv);
    }
}

fn extract_track(r: &Fields, at: &str, inv: &mut Inventory) {
    let title = text(r, "title").unwrap_or_default();
    for act in list(r, "actions") {
        push_act(act, "timeline", at, inv);
    }
    if let Some(tap) = r.get("tap").and_then(Value::as_object) {
        push_tap_action(tap, title, "timeline", at, inv);
    }
    if list(r, "children").next().is_some() {
        push_named(title, None, "timeline", at, inv);
        for child in list(r, "children") {
            extract_track(child, at, inv);
        }
    }
}

pub(super) fn extract_table_builtins(o: &Fields, at: &str, inv: &mut Inventory) {
    let hidden = |part: &str| {
        o.get("hide")
            .and_then(Value::as_array)
            .is_some_and(|h| h.iter().any(|p| p.as_str() == Some(part)))
    };
    let columns: Vec<&Fields> = list(o, "columns").collect();
    if o.get("filter").and_then(Value::as_bool) != Some(false) {
        inv.fields
            .push(table_field("filter", "Filter", "search", vec![], "table.filter", at));
    }
    let sortable = columns
        .iter()
        .filter(|c| c.get("sort").and_then(Value::as_bool) != Some(false))
        .filter_map(|c| text(c, "label").map(ToOwned::to_owned))
        .collect();
    inv.fields
        .push(table_field("sort", "Sort", "sort", sortable, "table", at));
    if columns.len() > 2 && !hidden("columns") {
        push_named("columns", None, "table", at, inv);
    }
    if !hidden("density") {
        push_named("density", None, "table", at, inv);
    }
    if columns.iter().any(|c| c.get("total").is_some_and(|t| !t.is_null())) {
        push_named("Total", None, "table.total", at, inv);
    }
    if let Some(more) = o.get("more").and_then(Value::as_object) {
        push_named("Show more", text(more, "action"), "table", at, inv);
    }
    let formats: Vec<&str> = o
        .get("export")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .collect();
    for fmt in &formats {
        let shown = if fmt.eq_ignore_ascii_case("xlsx") {
            "Excel".to_owned()
        } else {
            fmt.to_ascii_uppercase()
        };
        let label = if formats.len() == 1 {
            format!("export {}", shown.to_lowercase())
        } else {
            shown
        };
        let id = format!("export-{}", fmt.to_ascii_lowercase());
        push_named(&label, Some(&id), "table.export", at, inv);
    }
}

fn table_field(name: &str, label: &str, kind: &str, options: Vec<String>, container: &str, at: &str) -> FieldItem {
    FieldItem {
        name: name.to_owned(),
        label: Some(label.to_owned()),
        kind: kind.to_owned(),
        options,
        container: container.to_owned(),
        at: at.to_owned(),
        ..FieldItem::default()
    }
}

pub(super) fn extract_modal_dismiss(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    let alert = text(o, "variant") == Some("alert");
    if !alert {
        push_named("close", None, container, at, inv);
    }
    let footer = alert || o.get("ok").is_some_and(|v| !v.is_null()) || o.get("done").is_some_and(|v| !v.is_null());
    if let Some(cancel) = text(o, "cancel").filter(|c| footer && !c.trim().is_empty()) {
        push_named(cancel, None, container, at, inv);
    }
}
