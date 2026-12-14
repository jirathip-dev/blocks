use serde_json::Value;

use crate::site::write::{get, shown, W};

use super::affix::AffixPair;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let value = shown(x.get("value"));
    let pair = AffixPair::from_field(w, x, true);
    let mut attrs = attrs.to_vec();
    attrs.extend([
        ("type", "search"),
        ("autocomplete", "off"),
        ("placeholder", get(x, "placeholder").unwrap_or_default()),
    ]);
    pair.push_attrs(&mut attrs);
    if !value.is_empty() {
        attrs.push(("value", &value));
    }
    w.open("span", "sb", &[]);
    pair.draw_pre(w);
    w.open("input", "", &attrs);
    w.open("span", "sbn", &[("aria-live", "polite")]);
    w.close("span");
    let hide: &[(&str, &str)] = if value.is_empty() {
        &[("type", "button"), ("hidden", "")]
    } else {
        &[("type", "button")]
    };
    w.open("button", "sbx", hide);
    w.el("span", "as-button-label", w.locale.word("clear"));
    w.close("button");
    pair.draw_suf(w, !value.is_empty() && pair.suf_is_kbd());
    w.close("span");
}
