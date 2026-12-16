use serde_json::Value;

use crate::site::write::W;
use blocks_core::TimeField;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let Ok(f) = serde_json::from_value::<TimeField>(x.clone()) else {
        return super::plain::view(w, x, attrs);
    };
    let mut attrs = attrs.to_vec();
    attrs.push(("type", "time"));
    let bounds = [("min", &f.min), ("max", &f.max)];
    attrs.extend(bounds.iter().filter_map(|(k, v)| Some((*k, v.as_deref()?))));
    let step = f.step.filter(|&s| s > 0).map(|s| (u64::from(s) * 60).to_string());
    if let Some(ref s) = step {
        attrs.push(("step", s.as_str()));
    }
    if let Some(value) = f.value.as_deref().filter(|s| !s.is_empty()) {
        attrs.push(("value", value));
    }
    w.open("input", "", &attrs);
}
