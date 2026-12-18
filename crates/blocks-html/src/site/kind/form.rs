use serde_json::{Map, Value};

use crate::site::write::{fields, get, list, on, shown, Go, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let cls = if b.get("submit").is_some_and(Value::is_object) && columns(b).is_none() && !on(b, "inline") {
        "form say"
    } else {
        "form as-surface"
    };
    form_of(w, b, cls, false);
}

fn columns(b: &Value) -> Option<u64> {
    b.get("columns").and_then(Value::as_u64).filter(|n| *n > 1)
}

fn has_upload(b: &Value) -> bool {
    let grouped = list(b, "groups").iter().flat_map(|g| list(g, "fields"));
    list(b, "fields")
        .iter()
        .chain(grouped)
        .any(|x| matches!(get(x, "type"), Some("upload" | "scan" | "signature")))
}

fn draw_group_check(w: &mut W<'_>, gfields: &[Value], label: &str) {
    let toggles: Vec<&Value> = gfields
        .iter()
        .filter(|f| {
            f.is_object()
                && get(f, "type") == Some("toggle")
                && !get(f, "name").is_some_and(|n| w.view.hidden.contains(n))
        })
        .collect();
    if toggles.is_empty() {
        return;
    }
    let on_count = toggles.iter().filter(|f| on(f, "value")).count();
    let all_on = on_count == toggles.len();
    let mixed = on_count > 0 && !all_on;
    let locked = toggles
        .iter()
        .all(|f| get(f, "name").is_some_and(|n| w.view.disabled.contains(n)));
    let aria_checked = if all_on {
        "true"
    } else if mixed {
        "mixed"
    } else {
        "false"
    };
    let mut attrs = vec![
        ("type", "checkbox"),
        ("aria-label", label),
        ("aria-checked", aria_checked),
    ];
    if all_on {
        attrs.push(("checked", ""));
    }
    if mixed {
        attrs.push(("data-mixed", ""));
    }
    if locked {
        attrs.push(("disabled", ""));
    }
    w.open("input", "cfg-chk", &attrs);
}

fn draw_group(w: &mut W<'_>, b: &Value, g: &Value, tie: &[(&str, &str)]) {
    let label = get(g, "label").unwrap_or_default();
    let key = get(g, "id").filter(|s| !s.is_empty()).unwrap_or(label);
    let meta = get(g, "meta").filter(|s| !s.is_empty());
    let fold = g.get("fold").and_then(|f| f.get("open")).and_then(Value::as_bool);
    let gfields = list(g, "fields");
    w.open("div", "cfg-g", &[("data-group", key)]);
    w.open("div", "cfg-gh", &[]);
    draw_group_check(w, gfields, label);
    if let Some(open) = fold {
        let v = Map::from_iter([
            ("group".into(), Value::String(key.into())),
            ("open".into(), Value::Bool(!open)),
        ]);
        let form = w.post(b.get("id"), "fold", &v);
        w.open(
            "button",
            "cfg-fold",
            &[
                ("type", "submit"),
                ("form", &form),
                ("data-action", "fold"),
                ("aria-expanded", if open { "true" } else { "false" }),
            ],
        );
        w.open("span", "cfg-gt", &[]);
        w.el("span", "cfg-gl", label);
        if let Some(m) = meta {
            w.el("span", "cfg-gm", m);
        }
        w.close("span");
        w.open("span", "cfg-ch", &[("aria-hidden", "true")]);
        w.close("span");
        w.close("button");
    } else {
        w.open("div", "cfg-gt", &[]);
        w.el("span", "cfg-gl", label);
        if let Some(m) = meta {
            w.el("span", "cfg-gm", m);
        }
        w.close("div");
    }
    w.close("div");
    if fold != Some(false) {
        w.open("div", "cfg-gb", &[]);
        for x in gfields.iter().filter(|x| x.is_object()) {
            crate::site::field::field(w, x, tie, "");
        }
        w.close("div");
    }
    w.close("div");
}

pub(super) fn saved(w: &mut W<'_>, b: &Value) {
    let Some(a) = b.get("autosave").and_then(|a| serde_json::from_value::<blocks_core::Autosave>(a.clone()).ok()) else {
        return;
    };
    let state = a.state.as_ref().map(|s| serde_json::to_value(s).ok().and_then(|v| v.as_str().map(str::to_owned)).unwrap_or_default()).unwrap_or_default();
    w.open("p", "save", &[("role", "status"), ("data-state", &state)]);
    w.text(a.state.as_ref().map_or("", |s| s.said()));
    w.close("p");
}

pub(super) fn form_of(w: &mut W<'_>, b: &Value, cls: &str, bar: bool) {
    let submit = b.get("submit").filter(|s| s.is_object());
    let cls = if on(b, "inline") { format!("{cls} inline") } else { cls.to_owned() };
    match columns(b) {
        Some(n) => w.open_block("div", &format!("{cls} cols"), b, &[("style", &format!("--cols:{n}"))]),
        None => w.open_block("div", &cls, b, &[]),
    }
    let action = submit.and_then(|s| get(s, "action")).or_else(|| get(b, "action"));
    w.multipart = has_upload(b);
    let f = action.map(|a| w.post(b.get("id"), a, &fields(&[submit.and_then(|s| s.get("values"))])));
    w.multipart = false;
    let owner = f.clone().unwrap_or_default();
    let tie: &[(&str, &str)] = if f.is_some() { &[("form", &owner)] } else { &[] };
    let all = list(b, "fields");
    let groups = list(b, "groups");
    let solo = if !bar && submit.is_none() && all.len() == 1 && groups.is_empty() {
        " solo"
    } else {
        ""
    };
    for x in all.iter().filter(|x| x.is_object()) {
        crate::site::field::field(w, x, tie, solo);
    }
    for g in groups.iter().filter(|g| g.is_object()) {
        draw_group(w, b, g, tie);
    }
    saved(w, b);
    if let (Some(s), Some(f)) = (submit, f) {
        let beside = b.get("beside").filter(|a| a.is_object());
        let foot = match (bar, beside.is_some()) {
            (true, true) => "bar foot",
            (true, false) => "bar",
            (false, true) => "foot",
            (false, false) => "",
        };
        if !foot.is_empty() {
            w.open("div", foot, &[]);
        }
        if let Some(a) = beside {
            w.act(a, if get(a, "tone") == Some("bad") { "bad" } else { "" }, None, &[]);
        }
        let off: &[(&str, &str)] = if bar && on(s, "off") { &[("disabled", "")] } else { &[] };
        w.btn(
            &shown(s.get("label")),
            "",
            &Go::Post(f, action.unwrap_or_default().into()),
            off,
            None,
        );
        if !foot.is_empty() {
            w.close("div");
        }
    }
    w.close("div");
}
