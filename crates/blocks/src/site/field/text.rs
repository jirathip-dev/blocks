use serde_json::Value;

use crate::behave;
use crate::site::write::{get, shown, W};

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    if let Some(code) = get(x, "currency") {
        let mut attrs = attrs.to_vec();
        attrs.push(("inputmode", "decimal"));
        w.open("span", "cur", &[]);
        w.el("span", "cuc", code);
        super::plain::view(w, x, &attrs);
        w.close("span");
        return;
    }
    let Some(lines) = x.get("lines").and_then(Value::as_u64) else {
        return super::plain::view(w, x, attrs);
    };
    let rows = lines.max(1).to_string();
    let max = x.get("max").and_then(Value::as_u64).map(|m| m.to_string());
    let hints = behave::hints(x);
    let mut attrs = attrs.to_vec();
    attrs.extend([("rows", rows.as_str()), ("autocomplete", "off")]);
    attrs.extend(
        hints
            .iter()
            .filter(|(k, _)| *k != "type" && (max.is_none() || *k != "maxlength"))
            .map(|(k, v)| (*k, v.as_str())),
    );
    if let Some(m) = &max {
        attrs.push(("maxlength", m));
    }
    attrs.push(("placeholder", get(x, "placeholder").unwrap_or_default()));
    let value = shown(x.get("value"));
    w.open("span", "ml", &[]);
    w.open("textarea", "", &attrs);
    if value.starts_with('\n') {
        w.raw("\n");
    }
    w.text(&value);
    w.close("textarea");
    if let Some(m) = &max {
        w.el("span", "mc", &format!("{}/{m}", value.encode_utf16().count()));
    }
    w.close("span");
}
