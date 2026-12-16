use serde_json::Value;

use crate::site::write::{get, shown, W};
use blocks_core::behave;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    if let Some(n) = x.get("code").and_then(Value::as_u64).filter(|&n| n > 0) {
        code_view(w, x, attrs, n);
        return;
    }
    if let Some(code) = get(x, "currency") {
        let pair = super::affix::AffixPair::from_field(w, x, false);
        let mut attrs = attrs.to_vec();
        attrs.push(("inputmode", "decimal"));
        if pair.suf.is_some() {
            pair.push_attrs(&mut attrs);
            w.open("span", "fed cur", &[]);
            w.el("span", "cuc", code);
            let mut stripped = x.clone();
            if let Some(o) = stripped.as_object_mut() {
                o.remove("prefix");
                o.remove("suffix");
            }
            super::plain::view(w, &stripped, &attrs);
            pair.draw_suf(w, false);
            w.close("span");
        } else {
            w.open("span", "cur", &[]);
            w.el("span", "cuc", code);
            super::plain::view(w, x, &attrs);
            w.close("span");
        }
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

fn code_view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)], n: u64) {
    let len = u8::try_from(n).unwrap_or(u8::MAX).max(1);
    let value = blocks_core::TextField::digits(&shown(x.get("value")), len);
    let count = len.to_string();
    let hints = behave::hints(x);
    let mut attrs = attrs.to_vec();
    attrs.extend([
        ("type", "text"),
        ("inputmode", "numeric"),
        ("autocomplete", "one-time-code"),
        ("pattern", "[0-9]*"),
    ]);
    attrs.extend(
        hints
            .iter()
            .filter(|(k, _)| !matches!(*k, "type" | "maxlength" | "pattern"))
            .map(|(k, v)| (*k, v.as_str())),
    );
    if !value.is_empty() {
        attrs.push(("value", &value));
    }
    w.open("span", "otp", &[("data-code", count.as_str())]);
    w.open("span", "otb", &[("aria-hidden", "true")]);
    let mut chars = value.chars();
    for _ in 0..usize::from(len) {
        let mut buf = [0_u8; 4];
        let s = chars.next().map_or("", |c| c.encode_utf8(&mut buf));
        w.el("span", "otc", s);
    }
    w.close("span");
    w.open("input", "", &attrs);
    w.close("span");
}
