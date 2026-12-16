use serde_json::Value;

use crate::site::write::{get, W};
use blocks_core::ColourField;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let Ok(f) = serde_json::from_value::<ColourField>(x.clone()) else {
        return super::plain::view(w, x, attrs);
    };
    let now = f.value.as_ref().map(blocks_core::SeriesHue::name).unwrap_or_default();
    let label = get(x, "label").unwrap_or(&f.name).to_owned();
    w.open("span", "swb", &[]);
    w.open("span", "sw", &[("role", "radiogroup"), ("aria-label", &label)]);
    for (k, hue) in f.swatches() {
        let mut at = attrs.to_vec();
        at.retain(|a| a.0 != "autofocus");
        at.extend([("type", "radio"), ("value", hue.as_str()), ("aria-label", hue.as_str())]);
        if hue == now {
            at.push(("checked", ""));
        }
        w.open("label", "", &[("style", &format!("--sw:var(--cat-{k})"))]);
        w.open("input", "", &at);
        w.close("label");
    }
    w.close("span");
    w.close("span");
}
