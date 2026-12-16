use serde_json::Value;

use crate::site::write::{get, list, on, W};

const MIMES: &[(&str, &str)] = &[
    ("image", "image/*"),
    ("pdf", ".pdf,application/pdf"),
    ("sheet", ".csv,.xlsx,text/csv"),
];

const EXT: &[(&str, &str)] = &[
    ("text/plain", ".txt"),
    ("wordprocessingml.document", ".docx"),
    ("presentationml.presentation", ".pptx"),
    ("application/msword", ".doc"),
    ("application/vnd.ms-excel", ".xls"),
];

fn kind_of(accept: &str) -> String {
    let a = accept.trim().to_lowercase();
    if a == "image" || a.starts_with("image/") {
        return "image".to_owned();
    }
    if ["pdf", ".pdf", "application/pdf"].contains(&a.as_str()) {
        return "pdf".to_owned();
    }
    if ["sheet", ".csv", ".xlsx", "text/csv"].contains(&a.as_str()) || a.ends_with("spreadsheetml.sheet") {
        return "sheet".to_owned();
    }
    if let Some((_, ext)) = EXT.iter().find(|(m, _)| a.ends_with(m)) {
        return (*ext).to_owned();
    }
    match a.split_once('/') {
        None => a,
        Some((main, "*")) => main.to_owned(),
        Some((_, sub)) => format!(".{}", sub.rsplit(['.', '+', '-']).next().unwrap_or(sub)),
    }
}

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let photo = get(x, "style") == Some("photo");
    let mut kinds: Vec<&str> = list(x, "accept").iter().filter_map(Value::as_str).collect();
    if photo && kinds.is_empty() {
        kinds.push("image");
    }
    let accept: Vec<&str> = kinds
        .iter()
        .map(|k| MIMES.iter().find(|m| m.0 == *k).map_or(*k, |m| m.1))
        .collect();
    let accept = accept.join(",");
    let mut attrs = attrs.to_vec();
    attrs.push(("type", "file"));
    if !accept.is_empty() {
        attrs.push(("accept", &accept));
    }
    if photo || on(x, "capture") {
        attrs.push(("capture", "environment"));
    }
    if on(x, "many") && !photo {
        attrs.push(("multiple", ""));
    }
    let mut keys: Vec<String> = Vec::new();
    for k in &kinds {
        let key = match kind_of(k) {
            key if photo && key == "image" => "photo".to_owned(),
            key => key,
        };
        if !keys.contains(&key) {
            keys.push(key);
        }
    }
    let names: Vec<&str> = keys
        .iter()
        .map(|k| Some(w.locale.word(k)).filter(|t| !t.is_empty()).unwrap_or(k))
        .collect();
    let mb = x.get("mb").and_then(Value::as_u64).map(|mb| {
        let key = if on(x, "many") { "each" } else { "upTo" };
        w.locale.word(key).replace("{mb}", &mb.to_string())
    });
    let types = Some(names.join(w.locale.word("or"))).filter(|t| !t.is_empty());
    let hint: Vec<String> = types.into_iter().chain(mb).collect();
    w.open("span", "fu", &[]);
    w.open("span", "fub", &[]);
    w.open("input", "sf as-button-label", &attrs);
    w.el("span", "fuh", &hint.join(" · "));
    w.close("span");
    w.close("span");
}
