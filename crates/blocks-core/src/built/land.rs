use std::collections::BTreeMap;

use serde_json::Value;

use super::Fault;
use crate::kind::Fields;

pub(super) struct Land {
    holder: String,
    item: String,
    on: String,
}

pub(super) fn of(o: &Fields, at: &str) -> Vec<Land> {
    let items = o.get("backdrop").and_then(|b| b.get("items")).and_then(Value::as_array);
    let on = |it: &Value| it.get("land")?.get("on")?.as_str().map(String::from);
    let lands = items.into_iter().flatten().enumerate();
    lands
        .filter_map(|(i, it)| {
            Some(Land {
                holder: at.into(),
                item: format!("{at}/backdrop/items/{i}"),
                on: on(it)?,
            })
        })
        .collect()
}

pub(super) fn faults(lands: Vec<Land>, ids: &BTreeMap<String, String>) -> impl Iterator<Item = Fault> + '_ {
    lands.into_iter().filter_map(move |l| {
        let inside = |p: &String| *p == l.holder || p.starts_with(&format!("{}/", l.holder));
        ids.get(&l.on)
            .is_none_or(inside)
            .then_some(Fault::Land { item: l.item, on: l.on })
    })
}
