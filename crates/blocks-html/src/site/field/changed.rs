use serde_json::Value;

use crate::site::write::{badge, get, shown, W};

pub(super) struct Meta {
    pub(super) changed: bool,
    pub(super) note_cls: &'static str,
    pub(super) note: String,
    pub(super) desc: Option<String>,
}

pub(super) fn meta(w: &W<'_>, x: &Value) -> Meta {
    let parsed = serde_json::from_value::<blocks_core::Field>(x.clone()).ok();
    let changed = parsed.as_ref().is_some_and(|f| f.is_changed(None));
    let def_note = parsed.as_ref().and_then(|f| f.default_note(None, &w.locale));
    let was = x.get("was").filter(|v| !v.is_null());
    let (note_cls, note) = match (get(x, "error").filter(|e| !e.is_empty()), def_note.as_deref(), was) {
        (Some(e), _, _) => ("fn err", e.to_owned()),
        (None, Some(d), _) => ("fn def", d.to_owned()),
        (None, None, Some(v)) => ("fn was", format!("{} {}", w.locale.word("was"), shown(Some(v)))),
        (None, None, None) => ("fn", get(x, "doc").unwrap_or_default().to_owned()),
    };
    let desc = changed.then(|| def_note.unwrap_or_else(|| w.locale.word("changed").to_owned()));
    Meta {
        changed,
        note_cls,
        note,
        desc,
    }
}

pub(super) fn head(w: &mut W<'_>, label: &str, badge_v: Option<&Value>, toggle: bool, m: &Meta) {
    w.open("span", "fl", &[]);
    w.open("span", "fk", &[]);
    w.text(label);
    if toggle && m.changed {
        let said = w.locale.word("changed");
        w.open(
            "span",
            "b-changed",
            &[("role", "img"), ("aria-label", said), ("title", said)],
        );
        w.close("span");
    }
    w.close("span");
    badge(w, "b-field__badge", badge_v);
    w.el("span", m.note_cls, &m.note);
    w.close("span");
}
