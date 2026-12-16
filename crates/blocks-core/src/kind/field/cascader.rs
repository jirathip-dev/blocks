use serde::{Deserialize, Serialize};

use super::{PickerField, Word};
use crate::expr::Expr;
use crate::kind::Check;

wire! {
    /// One choice of a cascader: the `value` its path sends, the `label` it shows, an optional built-in `icon`, `disabled` to grey it out, and the choices one level under it.
    pub struct CascaderOption {
        value: String,
        label: String,
        icon: Option<String>,
        disabled: Option<bool>,
        children: Option<Vec<CascaderOption>>,
    }
}

impl CascaderOption {
    /// A choice with its value and label and nothing under it.
    #[must_use]
    pub fn new(value: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            value: value.into(),
            label: label.into(),
            ..Self::default()
        }
    }

    /// The choice with `children` one level under it.
    #[must_use]
    pub fn children(mut self, children: Vec<CascaderOption>) -> Self {
        self.children = Some(children);
        self
    }

    /// The choice greyed out: it cannot be picked or opened.
    #[must_use]
    pub fn disabled(mut self) -> Self {
        self.disabled = Some(true);
        self
    }

    /// Whether it has choices under it.
    #[must_use]
    pub fn branch(&self) -> bool {
        self.children.as_ref().is_some_and(|c| !c.is_empty())
    }
}

field! {
    /// A choice in a tree of levels (fleet → repo → branch): a trigger showing the picked path joined by `path_separator` (default ` / `) opens one column a level on a wide screen and a drill-down list with a back button on a phone. It sends the picked path of option values as a list; `change_on_select` lets a branch be picked, not only a leaf. `search` filters every path as typed (on by default at eight or more choices in all unless `search: false`); `clear` adds a ✕ that empties it.
    pub struct CascaderField {
        options: Vec<CascaderOption>,
        value: Option<Vec<String>>,
        path_separator: Option<String>,
        change_on_select: Option<bool>,
        search: Option<bool>,
        clear: Option<bool>,
        placeholder: Option<String>,
    }
}

/// One pickable path of a cascader: its options' values, then their labels.
pub type CascaderPath<'a> = (Vec<&'a str>, Vec<&'a str>);

impl CascaderField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "combobox";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("casPick", "Select…", "เลือก…"),
        ("casFind", "Type to filter paths…", "พิมพ์เพื่อกรอง…"),
        ("casNone", "No matching paths", "ไม่พบรายการที่ตรงกัน"),
        ("casBack", "Back", "ย้อนกลับ"),
        ("casSelect", "Select {path}", "เลือก {path}"),
    ];

    /// The options along `path`, root first; `None` when a value is no child of the one before.
    #[must_use]
    pub fn walk(&self, path: &[String]) -> Option<Vec<&CascaderOption>> {
        let mut level = self.options.as_slice();
        let mut out = vec![];
        for v in path {
            let o = level.iter().find(|o| o.value == *v)?;
            level = o.children.as_deref().unwrap_or_default();
            out.push(o);
        }
        Some(out)
    }

    /// The join between a path's labels: `path_separator`, else ` / `.
    #[must_use]
    pub fn separator(&self) -> &str {
        self.path_separator.as_deref().unwrap_or(" / ")
    }

    /// `path`'s labels joined by the separator, as its trigger shows it; empty when the path is no path of its options.
    #[must_use]
    pub fn said(&self, path: &[String]) -> String {
        self.walk(path)
            .map(|os| {
                os.iter()
                    .map(|o| o.label.as_str())
                    .collect::<Vec<_>>()
                    .join(self.separator())
            })
            .unwrap_or_default()
    }

    /// Whether `path` can be sent: every step a choice not greyed out, ending on a leaf unless `change_on_select`.
    #[must_use]
    pub fn fits(&self, path: &[String]) -> bool {
        let Some(os) = self.walk(path) else {
            return false;
        };
        let open = os.iter().all(|o| o.disabled != Some(true));
        let end = os
            .last()
            .is_some_and(|o| !o.branch() || self.change_on_select == Some(true));
        open && end
    }

    /// Every path it can send, depth first: each leaf, and with `change_on_select` each branch too; a greyed out choice and all under it are left out.
    #[must_use]
    pub fn paths(&self) -> Vec<CascaderPath<'_>> {
        let mut out = vec![];
        self.gather(&self.options, &mut (vec![], vec![]), &mut out);
        out
    }

    fn gather<'a>(&self, level: &'a [CascaderOption], at: &mut CascaderPath<'a>, out: &mut Vec<CascaderPath<'a>>) {
        for o in level.iter().filter(|o| o.disabled != Some(true)) {
            at.0.push(&o.value);
            at.1.push(&o.label);
            if !o.branch() || self.change_on_select == Some(true) {
                out.push(at.clone());
            }
            self.gather(o.children.as_deref().unwrap_or_default(), at, out);
            at.0.pop();
            at.1.pop();
        }
    }

    /// Whether it draws its search box: `search`, else at least `PickerField::AUTO_SEARCH` choices in all.
    #[must_use]
    pub fn searched(&self) -> bool {
        fn count(level: &[CascaderOption]) -> usize {
            level
                .iter()
                .map(|o| 1 + count(o.children.as_deref().unwrap_or_default()))
                .sum()
        }
        self.search
            .unwrap_or_else(|| count(&self.options) >= PickerField::AUTO_SEARCH)
    }

    /// The paths whose joined labels hold every word of `q` in any case.
    #[must_use]
    pub fn found(&self, q: &str) -> Vec<CascaderPath<'_>> {
        let words: Vec<String> = q.split_whitespace().map(str::to_lowercase).collect();
        self.paths()
            .into_iter()
            .filter(|(_, labels)| {
                let all = labels.join(" ").to_lowercase();
                words.iter().all(|w| all.contains(w.as_str()))
            })
            .collect()
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        let branches = |names: &[&str]| names.iter().map(|n| CascaderOption::new(*n, *n)).collect();
        let repos = vec![
            CascaderOption::new("blocks", "blocks").children(branches(&["main", "staging"])),
            CascaderOption::new("relay", "relay").children(branches(&["main", "staging"])),
            CascaderOption::new("archive", "archive").disabled(),
        ];
        CascaderField::new(
            "target",
            vec![
                CascaderOption::new("prod", "prod").children(repos),
                CascaderOption::new("lab", "lab")
                    .children(vec![CascaderOption::new("shed", "shed").children(branches(&["main"]))]),
            ],
        )
        .label("Target branch")
        .value(vec!["prod".into(), "blocks".into(), "staging".into()])
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for CascaderField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        match crate::kind::sent::path(sent) {
            Ok(path) => (!self.fits(&path)).then_some(crate::kind::Misfit::Choice),
            Err(m) => Some(m),
        }
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        self.value = crate::kind::sent::path(sent).ok();
    }
}

reads!(CascaderField: path => [Vec<String>], leaf => [String]);
