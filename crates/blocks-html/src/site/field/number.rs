use serde_json::Value;

use crate::site::write::W;
use blocks_core::NumberField;

pub(super) fn view(w: &mut W<'_>, x: &Value, attrs: &[(&str, &str)]) {
    let Ok(f) = serde_json::from_value::<NumberField>(x.clone()) else {
        return super::plain::view(w, x, attrs);
    };
    let num = |n: Option<&blocks_core::Num>| n.map(|n| f.shown(n.get()));
    let (min, max, value) = (num(f.min.as_ref()), num(f.max.as_ref()), num(f.value.as_ref()));
    let step = f.shown(f.stride());
    let mut attrs = attrs.to_vec();
    attrs.extend([
        ("type", "number"),
        ("inputmode", if f.precision == Some(0) { "numeric" } else { "decimal" }),
        ("step", step.as_str()),
    ]);
    let bounds = [("min", &min), ("max", &max), ("value", &value)];
    attrs.extend(bounds.iter().filter_map(|(k, v)| Some((*k, v.as_deref()?))));
    attrs.extend(f.placeholder.as_deref().map(|p| ("placeholder", p)));
    let flags = [
        ("disabled", f.disabled),
        ("readonly", f.read_only),
        ("required", f.required),
    ];
    attrs.extend(flags.iter().filter(|(_, on)| *on == Some(true)).map(|(k, _)| (*k, "")));
    w.open("span", "num", &[]);
    if let Some(p) = f.prefix.as_deref() {
        w.el("span", "nx", p);
    }
    w.open("input", "", &attrs);
    if let Some(s) = f.suffix.as_deref() {
        w.el("span", "nx", s);
    }
    w.close("span");
}
