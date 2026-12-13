use serde_json::Value;

use super::{ActionItem, DataItem, DataKind, FieldItem, Inventory, ViewItem, ViewKind};
use crate::guard::cx::{list, sends, text, Fields};

pub(super) fn extract_generic_disclosure(o: &Fields, kind: &str, at: &str, container: &str, inv: &mut Inventory) {
    for act in list(o, "overflow") {
        push_act(act, "toolbar.menu", at, inv);
    }
    if !is_core_kind(kind) {
        extract_custom_kind(o, at, container, inv);
    }
    for tab in list(o, "tabs") {
        let label = text(tab, "label")
            .or_else(|| text(tab, "title"))
            .or_else(|| text(tab, "id"))
            .unwrap_or("tab");
        inv.views.push(ViewItem {
            kind: ViewKind::Tab,
            id: text(tab, "id").map(ToOwned::to_owned),
            label: label.to_owned(),
            at: at.to_owned(),
        });
    }
}

fn is_core_kind(kind: &str) -> bool {
    matches!(
        kind,
        "screen"
            | "modal"
            | "sheet"
            | "section"
            | "button"
            | "row"
            | "card"
            | "table"
            | "form"
            | "config"
            | "stat"
            | "gauge"
            | "nav"
            | "sidebar"
            | "choice"
            | "chips"
            | "composer"
            | "import"
            | "text"
            | "prose"
            | "lines"
            | "list"
    )
}

fn extract_custom_kind(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    for act in list(o, "actions") {
        push_act(act, container, at, inv);
    }
    for act in list(o, "menu") {
        push_act(act, &format!("{container}.menu"), at, inv);
    }
    push_submit_val(o, container, at, inv);
    for key in ["facets", "filters", "fields"] {
        for field in list(o, key) {
            push_field_obj(field, container, at, inv);
        }
    }
    for key in ["items", "entries"] {
        for item in list(o, key) {
            if item.get("type").and_then(Value::as_str).is_none() {
                push_kv_data(item, container, at, inv);
            }
        }
    }
}

pub(super) fn push_act(act: &Fields, container: &str, at: &str, inv: &mut Inventory) {
    let has_menu = act.get("menu").and_then(Value::as_array).is_some_and(|m| !m.is_empty());
    let id = sends(act).map(ToOwned::to_owned);
    let href = tap_href(act.get("tap").and_then(Value::as_object)).or_else(|| text(act, "href").map(ToOwned::to_owned));
    let label = text(act, "label").unwrap_or_default().to_owned();
    let confirm = is_enabled(act, "confirm");
    let destructive = matches!(text(act, "tone"), Some("bad" | "danger"))
        || text(act, "style") == Some("destructive")
        || act.get("destructive").and_then(Value::as_bool) == Some(true)
        || confirm_destructive(act);
    if !has_menu || id.is_some() || href.is_some() {
        inv.actions.push(ActionItem {
            label,
            id,
            href,
            destructive,
            confirm,
            container: container.to_owned(),
            at: at.to_owned(),
        });
    }
    if has_menu {
        let menu_ctx = if container.strip_suffix(".menu").is_some() {
            container.to_owned()
        } else {
            format!("{container}.menu")
        };
        for sub in list(act, "menu") {
            push_act(sub, &menu_ctx, at, inv);
        }
    }
}

pub(super) fn push_submit(
    submit: &Fields,
    fallback_action: Option<&str>,
    container: &str,
    at: &str,
    inv: &mut Inventory,
) {
    let label = text(submit, "label").unwrap_or("Submit").to_owned();
    let id = text(submit, "action").or(fallback_action).map(ToOwned::to_owned);
    let confirm = is_enabled(submit, "confirm");
    let destructive = matches!(text(submit, "tone"), Some("bad" | "danger"))
        || text(submit, "style") == Some("destructive")
        || submit.get("destructive").and_then(Value::as_bool) == Some(true)
        || confirm_destructive(submit);
    inv.actions.push(ActionItem {
        label,
        id,
        href: None,
        destructive,
        confirm,
        container: container.to_owned(),
        at: at.to_owned(),
    });
}

pub(super) fn push_tap_action(tap: &Fields, label: &str, container: &str, at: &str, inv: &mut Inventory) {
    let id = text(tap, "action").map(ToOwned::to_owned);
    let href = tap_href(Some(tap));
    if id.is_none() && href.is_none() {
        return;
    }
    inv.actions.push(ActionItem {
        label: label.to_owned(),
        id,
        href,
        destructive: false,
        confirm: is_enabled(tap, "confirm"),
        container: container.to_owned(),
        at: at.to_owned(),
    });
}

pub(super) fn push_field_obj(field: &Fields, container: &str, at: &str, inv: &mut Inventory) {
    let name = text(field, "name")
        .or_else(|| text(field, "id"))
        .or_else(|| text(field, "key"))
        .or_else(|| text(field, "label"))
        .unwrap_or_default();
    if name.is_empty() {
        return;
    }
    let label = text(field, "label")
        .or_else(|| text(field, "placeholder"))
        .map(ToOwned::to_owned);
    let kind = text(field, "type").unwrap_or("text").to_owned();
    let required = field.get("required").and_then(Value::as_bool) == Some(true);
    let options = collect_option_labels(field.get("options").or_else(|| field.get("values")));
    inv.fields.push(FieldItem {
        name: name.to_owned(),
        label,
        kind,
        required,
        options,
        container: container.to_owned(),
        at: at.to_owned(),
    });
}

pub(super) fn push_kv_data(item: &Fields, container: &str, at: &str, inv: &mut Inventory) {
    let label = text(item, "label")
        .or_else(|| text(item, "term"))
        .or_else(|| text(item, "title"))
        .or_else(|| text(item, "key"))
        .unwrap_or_default();
    let key = text(item, "key").or_else(|| text(item, "id")).map(ToOwned::to_owned);
    if !label.is_empty() || key.is_some() {
        inv.data.push(DataItem {
            kind: DataKind::Field,
            key,
            label: label.to_owned(),
            container: container.to_owned(),
            at: at.to_owned(),
        });
    }
}

pub(super) fn tap_href(tap: Option<&Fields>) -> Option<String> {
    let tap = tap?;
    text(tap, "url")
        .or_else(|| text(tap, "open"))
        .or_else(|| text(tap, "sheet"))
        .or_else(|| text(tap, "href"))
        .map(ToOwned::to_owned)
}

pub(super) fn is_enabled(o: &Fields, key: &str) -> bool {
    match o.get(key) {
        None | Some(Value::Null | Value::Bool(false)) => false,
        Some(Value::String(s)) => !s.trim().is_empty(),
        Some(_) => true,
    }
}

pub(super) fn push_submit_val(o: &Fields, container: &str, at: &str, inv: &mut Inventory) {
    let Some(submit) = o.get("submit") else {
        return;
    };
    let fallback = text(o, "action");
    if let Some(obj) = submit.as_object() {
        push_submit(obj, fallback, container, at, inv);
    } else if let Some(label) = submit.as_str() {
        inv.actions.push(ActionItem {
            label: label.to_owned(),
            id: fallback.map(ToOwned::to_owned),
            container: container.to_owned(),
            at: at.to_owned(),
            ..ActionItem::default()
        });
    }
}

pub(super) fn confirm_destructive(o: &Fields) -> bool {
    o.get("confirm")
        .and_then(Value::as_object)
        .and_then(|c| c.get("destructive"))
        .and_then(Value::as_bool)
        == Some(true)
}

pub(super) fn shown_text(v: Option<&Value>) -> Option<String> {
    match v? {
        Value::String(s) => Some(s.clone()),
        Value::Number(n) => Some(n.to_string()),
        Value::Object(o) => text(o, "label").or_else(|| text(o, "get")).map(ToOwned::to_owned),
        _ => None,
    }
}

pub(super) fn collect_option_labels(v: Option<&Value>) -> Vec<String> {
    let Some(arr) = v.and_then(Value::as_array) else {
        return vec![];
    };
    arr.iter()
        .filter_map(|item| match item {
            Value::String(s) => Some(s.clone()),
            Value::Object(o) => text(o, "label").or_else(|| text(o, "value")).map(ToOwned::to_owned),
            _ => None,
        })
        .collect()
}
