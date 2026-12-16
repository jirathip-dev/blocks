use serde_json::Value;

use crate::site::write::{get, on, shown, W};
use blocks_core::behave;

use super::affix::AffixPair;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    input(w, x, attrs, false, get(x, "placeholder").unwrap_or_default());
}

pub(super) fn input(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)], password: bool, placeholder: &str) {
    let hints = behave::hints(x);
    let kb = get(x, "keyboard").unwrap_or_default();
    let typed = hints.iter().find(|(k, _)| *k == "type").map(|(_, v)| v.as_str());
    let kind = match (password, kb, typed) {
        (true, _, _) => "password",
        (false, _, Some(t)) => t,
        (false, "url", None) => "url",
        _ => "text",
    };
    let pair = AffixPair::from_field(w, x, true);
    let mut attrs = attrs.to_vec();
    attrs.extend([("type", kind), ("autocomplete", "off")]);
    attrs.extend(
        hints
            .iter()
            .filter(|(k, _)| *k != "type")
            .map(|(k, v)| (*k, v.as_str())),
    );
    match kb {
        "url" => attrs.push(("inputmode", "url")),
        "number" => attrs.push(("inputmode", "decimal")),
        _ => {}
    }
    attrs.push(("placeholder", placeholder));
    pair.push_attrs(&mut attrs);
    let value = shown(x.get("value"));
    let kept = password && on(x, "set") && on(x, "reveal");
    if (!password || kept) && !value.is_empty() {
        attrs.push(("value", &value));
    }
    let has_tools = !value.is_empty() && (kept || (!password && locked(x)));
    if !has_tools && !pair.has_any() {
        w.open("input", "", &attrs);
        return;
    }
    w.open("span", "fed", &[]);
    pair.draw_pre(w);
    w.open("input", "", &attrs);
    pair.draw_suf(w, false);
    if has_tools {
        if kept {
            w.open("button", "fet", &[("type", "button"), ("aria-pressed", "false")]);
            w.el("span", "as-button-label", w.locale.word("reveal"));
            w.close("button");
        }
        w.open("button", "fet", &[("type", "button"), ("data-copy", &value)]);
        w.el("span", "as-button-label", w.locale.word("copy"));
        w.close("button");
    }
    w.close("span");
}

fn locked(x: &Value) -> bool {
    x.get("enabled") == Some(&Value::Bool(false))
}
