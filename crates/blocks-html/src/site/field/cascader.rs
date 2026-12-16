use serde_json::Value;

use crate::site::write::W;
use blocks_core::CascaderField;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let Ok(f) = serde_json::from_value::<CascaderField>(x.clone()) else {
        return super::plain::view(w, x, attrs);
    };
    let picked = f.value.clone().unwrap_or_default();
    let hint = f
        .placeholder
        .clone()
        .unwrap_or_else(|| w.locale.word("casPick").to_owned());
    w.open("select", "", attrs);
    w.option("", &hint, picked.is_empty());
    for (values, labels) in f.paths() {
        let sent = serde_json::to_string(&values).unwrap_or_default();
        w.option(&sent, &labels.join(f.separator()), values == picked);
    }
    w.close("select");
}
