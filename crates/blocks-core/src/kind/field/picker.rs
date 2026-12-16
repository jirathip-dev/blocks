use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, FieldValue};

words!(PickerLook { Dropdown, Segmented });

field! {
    /// One of a list of options; `as: "segmented"` draws up to four as a segmented control. `clear` adds an empty choice and a ✕ that picks it, sent as `""`. `search` draws a box that filters the options as typed, the arrow keys and Return picking one (on by default at eight or more options unless `search: false`); `multi` picks several, drawn as chips and sent as a list, `values` the ones picked at the start; `create` offers the typed text as a new option; `query` sends the typed text as that action, under the field's name, and the host answers with new `options`. `multi`, `create` and `query` draw the search box too.
    pub struct PickerField {
        value: Option<FieldValue>,
        options: Option<Vec<String>>,
        #[serde(rename = "as")]
        look: Option<PickerLook>,
        clear: Option<bool>,
        search: Option<bool>,
        multi: Option<bool>,
        values: Option<Vec<String>>,
        create: Option<bool>,
        query: Option<String>,
    }
}

impl PickerField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "combobox";

    /// The most options a segmented picker draws as segments; with more it draws as a dropdown.
    pub const SEGMENTS: usize = 4;

    /// The fewest options at which a dropdown picker draws its search box by default.
    pub const AUTO_SEARCH: usize = 8;

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("pickFind", "Type to search", "พิมพ์เพื่อค้นหา"),
        ("pickAdd", "Add “{q}”", "เพิ่ม “{q}”"),
        ("pickDrop", "Remove {x}", "เอา {x} ออก"),
    ];

    fn unique_options(&self) -> Vec<String> {
        let value = self.value.as_ref().map(|v| match v {
            FieldValue::Text(t) => t.clone(),
            FieldValue::Number(n) => n.to_string(),
            FieldValue::Flag(b) => b.to_string(),
        });
        let mut all: Vec<String> = vec![];
        for o in value.into_iter().chain(self.options.iter().flatten().cloned()) {
            if !o.is_empty() && !all.contains(&o) {
                all.push(o);
            }
        }
        all
    }

    fn is_segmented(&self) -> bool {
        self.look == Some(PickerLook::Segmented) && self.unique_options().len() <= Self::SEGMENTS
    }

    /// Whether it draws the search box: `search`, `multi`, `create`, `query`, or at least `AUTO_SEARCH` options unless `search: false`.
    #[must_use]
    pub fn searched(&self) -> bool {
        self.multi == Some(true)
            || self.create == Some(true)
            || self.query.is_some()
            || self.search == Some(true)
            || (self.search.is_none()
                && !self.is_segmented()
                && self.options.as_ref().is_some_and(|o| o.len() >= Self::AUTO_SEARCH))
    }

    /// What its search box lists for the typed `q`: the options holding every typed word in any case, its value first, the `picked` ones left out of a multi picker; then, with `create`, the trimmed text as a new option when no option is it.
    #[must_use]
    pub fn shortlist(&self, q: &str, picked: &[String]) -> (Vec<String>, Option<String>) {
        let all = self.unique_options();
        let words: Vec<String> = q.split_whitespace().map(str::to_lowercase).collect();
        let hit = |o: &String| words.iter().all(|w| o.to_lowercase().contains(w.as_str()));
        let multi = self.multi == Some(true);
        let typed = q.trim();
        let known = all
            .iter()
            .chain(picked)
            .any(|o| o.to_lowercase() == typed.to_lowercase());
        let add = (self.create == Some(true) && !typed.is_empty() && !known).then(|| typed.to_owned());
        (
            all.into_iter()
                .filter(|o| hit(o) && !(multi && picked.contains(o)))
                .collect(),
            add,
        )
    }

    #[cfg(feature = "schema")]
    #[doc(hidden)]
    pub fn sample() -> Self {
        PickerField::new("plan")
            .label("Plan")
            .value(FieldValue::Text("team".into()))
            .options(vec!["free".into(), "team".into()])
    }

    #[cfg(feature = "schema")]
    #[doc(hidden)]
    pub fn sample_multi() -> Self {
        PickerField::new("crew")
            .label("Crew")
            .options(vec![
                "Anong".into(),
                "Niran".into(),
                "Somchai".into(),
                "Ploy".into(),
                "Kittisak".into(),
            ])
            .values(vec!["Anong".into(), "Ploy".into()])
            .multi(true)
            .create(true)
    }
}

#[cfg(feature = "input")]
impl PickerField {
    fn strange(&self, text: Option<&str>) -> Option<crate::kind::Misfit> {
        if self.create == Some(true) || self.query.is_some() {
            return None;
        }
        let options = self.options.as_deref().filter(|o| !o.is_empty())?;
        (!options.iter().any(|o| Some(o.as_str()) == text)).then_some(crate::kind::Misfit::Choice)
    }
}

#[doc(hidden)]
pub fn segments(x: &Value) -> Option<Vec<String>> {
    if x.get("type").and_then(Value::as_str) != Some("picker")
        || x.get("as").and_then(Value::as_str) != Some("segmented")
    {
        return None;
    }
    let options = x.get("options").and_then(Value::as_array).into_iter().flatten();
    let mut out: Vec<String> = vec![];
    for o in options.chain(x.get("value")) {
        let o = match o {
            Value::String(s) => s.clone(),
            Value::Number(n) => n.to_string(),
            Value::Bool(b) => b.to_string(),
            _ => continue,
        };
        if !o.is_empty() && !out.contains(&o) {
            out.push(o);
        }
    }
    (out.len() <= PickerField::SEGMENTS).then_some(out)
}

#[doc(hidden)]
pub fn picker_searched(x: &Value) -> bool {
    if x.get("type").and_then(Value::as_str) != Some("picker") {
        return false;
    }
    let on = |k: &str| x.get(k).and_then(Value::as_bool) == Some(true);
    if on("multi") || on("create") || x.get("query").and_then(Value::as_str).is_some() || on("search") {
        return true;
    }
    if x.get("search").and_then(Value::as_bool) == Some(false) || segments(x).is_some() {
        return false;
    }
    x.get("options")
        .and_then(Value::as_array)
        .is_some_and(|o| o.len() >= PickerField::AUTO_SEARCH)
}

#[cfg(feature = "input")]
impl crate::kind::Sends for PickerField {
    fn refuses(&self, sent: &Value) -> Option<crate::kind::Misfit> {
        if self.multi != Some(true) {
            return self.strange(crate::kind::sent::text(sent).ok().as_deref());
        }
        match crate::kind::sent::ids(sent) {
            Ok(picked) => picked.iter().find_map(|p| self.strange(Some(p))),
            Err(m) => Some(m),
        }
    }

    fn keep(&mut self, sent: &Value) {
        if self.refuses(sent).is_some() {
            return;
        }
        if self.multi == Some(true) {
            self.values = crate::kind::sent::ids(sent).ok();
        } else {
            self.value = crate::kind::sent::text(sent).ok().map(FieldValue::Text);
        }
    }
}

reads!(PickerField: text => [String], ids => [Vec<String>]);
