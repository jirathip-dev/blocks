mod diff;
mod extract;
mod extract_helpers;
mod extract_kinds;

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use super::{finding, Finding, Reason};
use crate::built::Built;

/// Current schema version of `inventory.json` and `.blocks/contract-waivers.json`.
pub const INVENTORY_VERSION: u16 = 1;

pub use diff::check;
pub use extract::{extract, extract_many};

const fn default_version() -> u16 {
    INVENTORY_VERSION
}

/// Canonical, sorted manifest of actions, fields, displayed data and reachable views for a screen or set of screens.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Inventory {
    #[serde(default = "default_version")]
    pub version: u16,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub sources: Vec<String>,
    #[serde(default)]
    pub actions: Vec<ActionItem>,
    #[serde(default)]
    pub fields: Vec<FieldItem>,
    #[serde(default)]
    pub data: Vec<DataItem>,
    #[serde(default)]
    pub views: Vec<ViewItem>,
}

impl Default for Inventory {
    fn default() -> Self {
        Self {
            version: INVENTORY_VERSION,
            sources: vec![],
            actions: vec![],
            fields: vec![],
            data: vec![],
            views: vec![],
        }
    }
}

/// One interactive button, menu item or link captured in an inventory.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ActionItem {
    pub label: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub href: Option<String>,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub destructive: bool,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub confirm: bool,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub container: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub at: String,
}

/// One input, select, filter or facet field captured in an inventory.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct FieldItem {
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(default)]
    pub kind: String,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub required: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub options: Vec<String>,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub container: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub at: String,
}

/// Category of a displayed data item.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DataKind {
    Column,
    Stat,
    Field,
    Summary,
}

/// One table column, KPI/stat, description-list/row key or summary/total captured in an inventory.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DataItem {
    pub kind: DataKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub key: Option<String>,
    pub label: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub container: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub at: String,
}

/// Category of a reachable progressive-disclosure view.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ViewKind {
    Tab,
    Section,
    Modal,
    Drawer,
    Popover,
}

/// One reachable tab, collapsible section, modal, drawer or popover captured in an inventory.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ViewItem {
    pub kind: ViewKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    pub label: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub at: String,
}

const CONTRACT_RULES: [&str; 4] = [
    "contract/missing-action",
    "contract/missing-field",
    "contract/missing-data",
    "contract/lost-confirm",
];

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RawContractWaiver {
    rule: String,
    target: String,
    reason: Reason,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RawContractWaivers {
    #[serde(default = "default_version")]
    version: u16,
    waivers: Vec<RawContractWaiver>,
}

/// One explicit waiver for an intentionally removed contract item, requiring a non-empty human `reason`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ContractWaiver {
    pub rule: String,
    pub target: String,
    pub reason: Reason,
}

/// `.blocks/contract-waivers.json`: explicit contract waivers validated at parse time.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "RawContractWaivers")]
pub struct ContractWaivers {
    pub version: u16,
    pub waivers: Vec<ContractWaiver>,
}

impl Default for ContractWaivers {
    fn default() -> Self {
        Self {
            version: INVENTORY_VERSION,
            waivers: vec![],
        }
    }
}

impl TryFrom<RawContractWaivers> for ContractWaivers {
    type Error = String;

    fn try_from(raw: RawContractWaivers) -> Result<Self, Self::Error> {
        let mut waivers = Vec::with_capacity(raw.waivers.len());
        for w in raw.waivers {
            if !CONTRACT_RULES.contains(&w.rule.as_str()) {
                return Err(format!(
                    "contract waiver rule `{}` is not valid; expected one of: {}",
                    w.rule,
                    CONTRACT_RULES.join(", ")
                ));
            }
            if w.target.trim().is_empty() {
                return Err(format!(
                    "contract waiver for `{}` requires a non-empty `target`",
                    w.rule
                ));
            }
            waivers.push(ContractWaiver {
                rule: w.rule,
                target: w.target,
                reason: w.reason,
            });
        }
        Ok(Self {
            version: raw.version,
            waivers,
        })
    }
}

/// One item preserved during refactor in a different container (for example row button to toolbar overflow menu).
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct RelocatedItem {
    pub category: String,
    pub item: String,
    pub from: String,
    pub to: String,
}

/// One contract violation intentionally waived via `.blocks/contract-waivers.json`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct WaivedItem {
    pub rule: String,
    pub target: String,
    pub reason: String,
}

/// Verdict of comparing a refactored inventory against its pre-refactor contract manifest.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct ContractReport {
    pub pass: bool,
    pub guard: u16,
    pub preserved: usize,
    pub relocated: Vec<RelocatedItem>,
    pub waived: Vec<WaivedItem>,
    pub findings: Vec<Finding>,
}

impl Inventory {
    /// Merges another inventory into `self` and re-canonicalizes deterministically.
    pub fn merge(&mut self, other: Inventory) {
        self.sources.extend(other.sources);
        self.actions.extend(other.actions);
        self.fields.extend(other.fields);
        self.data.extend(other.data);
        self.views.extend(other.views);
        self.canonicalize();
    }

    /// Trims, deduplicates and deterministically sorts every list in this inventory.
    pub fn canonicalize(&mut self) {
        if self.version == 0 {
            self.version = INVENTORY_VERSION;
        }
        self.sources = clean_strings(std::mem::take(&mut self.sources));
        self.actions = canonicalize_actions(std::mem::take(&mut self.actions));
        self.fields = canonicalize_fields(std::mem::take(&mut self.fields));
        self.data = canonicalize_data(std::mem::take(&mut self.data));
        self.views = canonicalize_views(std::mem::take(&mut self.views));
    }
}

/// Returns any `guard/no-inline-waiver` findings present in `screen`.
pub fn inline_waivers(screen: &Built, file: &str) -> Vec<Finding> {
    super::lint(screen, &[])
        .into_iter()
        .filter(|s| s.rule == "guard/no-inline-waiver")
        .filter_map(|s| finding(s, file))
        .collect()
}

pub(crate) fn norm(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut space = false;
    for ch in s.trim().chars() {
        if ch.is_alphanumeric() {
            if space && !out.is_empty() {
                out.push(' ');
            }
            space = false;
            for lc in ch.to_lowercase() {
                out.push(lc);
            }
        } else {
            space = true;
        }
    }
    out
}

pub(crate) fn norm_opt(s: Option<&str>) -> String {
    s.map(norm).unwrap_or_default()
}

pub(crate) fn norm_href(s: &str) -> String {
    let trimmed = s.trim();
    if trimmed == "/" {
        return "/".to_owned();
    }
    trimmed.trim_end_matches('/').to_ascii_lowercase()
}

fn clean_opt(opt: Option<String>) -> Option<String> {
    opt.map(|s| collapse_ws(&s)).filter(|s| !s.is_empty())
}

pub(crate) fn collapse_ws(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn clean_strings(items: Vec<String>) -> Vec<String> {
    let mut set = BTreeSet::new();
    for item in items {
        let cleaned = collapse_ws(&item);
        if !cleaned.is_empty() {
            set.insert(cleaned);
        }
    }
    set.into_iter().collect()
}

fn canonicalize_actions(items: Vec<ActionItem>) -> Vec<ActionItem> {
    let mut cleaned: Vec<ActionItem> = items
        .into_iter()
        .filter_map(|mut a| {
            a.label = collapse_ws(&a.label);
            a.id = clean_opt(a.id);
            a.href = clean_opt(a.href);
            a.container = collapse_ws(&a.container);
            a.at = collapse_ws(&a.at);
            let empty = a.label.is_empty() && a.id.is_none() && a.href.is_none();
            (!empty).then_some(a)
        })
        .collect();
    cleaned.sort_by(|a, b| {
        (
            norm(&a.label),
            norm_opt(a.id.as_deref()),
            a.href.as_deref().map(norm_href).unwrap_or_default(),
            &a.container,
            &a.at,
        )
            .cmp(&(
                norm(&b.label),
                norm_opt(b.id.as_deref()),
                b.href.as_deref().map(norm_href).unwrap_or_default(),
                &b.container,
                &b.at,
            ))
    });
    let mut out: Vec<ActionItem> = vec![];
    for item in cleaned {
        let key = (
            norm(&item.label),
            norm_opt(item.id.as_deref()),
            item.href.as_deref().map(norm_href).unwrap_or_default(),
        );
        if let Some(prev) = out.last_mut().filter(|p| {
            (
                norm(&p.label),
                norm_opt(p.id.as_deref()),
                p.href.as_deref().map(norm_href).unwrap_or_default(),
            ) == key
        }) {
            prev.destructive |= item.destructive;
            prev.confirm |= item.confirm;
            if prev.container.is_empty() {
                prev.container = item.container;
            }
            if prev.at.is_empty() {
                prev.at = item.at;
            }
        } else {
            out.push(item);
        }
    }
    out
}

fn canonicalize_fields(items: Vec<FieldItem>) -> Vec<FieldItem> {
    let mut cleaned: Vec<FieldItem> = items
        .into_iter()
        .filter_map(|mut f| {
            f.name = collapse_ws(&f.name);
            f.label = clean_opt(f.label);
            f.kind = collapse_ws(&f.kind).to_ascii_lowercase();
            f.options = clean_strings(f.options);
            f.container = collapse_ws(&f.container);
            f.at = collapse_ws(&f.at);
            if f.name.is_empty() {
                f.name = f.label.clone().unwrap_or_default();
            }
            (!f.name.is_empty()).then_some(f)
        })
        .collect();
    cleaned.sort_by(|a, b| {
        (norm(&a.name), norm_opt(a.label.as_deref()), &a.container, &a.at).cmp(&(
            norm(&b.name),
            norm_opt(b.label.as_deref()),
            &b.container,
            &b.at,
        ))
    });
    let mut out: Vec<FieldItem> = vec![];
    for item in cleaned {
        if let Some(prev) = out.last_mut().filter(|p| norm(&p.name) == norm(&item.name)) {
            prev.required |= item.required;
            if prev.label.is_none() {
                prev.label = item.label;
            }
            if prev.kind.is_empty() {
                prev.kind = item.kind;
            }
            let mut opts: Vec<String> = std::mem::take(&mut prev.options);
            opts.extend(item.options);
            prev.options = clean_strings(opts);
        } else {
            out.push(item);
        }
    }
    out
}

fn canonicalize_data(items: Vec<DataItem>) -> Vec<DataItem> {
    let mut cleaned: Vec<DataItem> = items
        .into_iter()
        .filter_map(|mut d| {
            d.label = collapse_ws(&d.label);
            d.key = clean_opt(d.key);
            d.container = collapse_ws(&d.container);
            d.at = collapse_ws(&d.at);
            let empty = d.label.is_empty() && d.key.is_none();
            (!empty).then_some(d)
        })
        .collect();
    cleaned.sort_by(|a, b| {
        (a.kind, norm_opt(a.key.as_deref()), norm(&a.label), &a.container, &a.at).cmp(&(
            b.kind,
            norm_opt(b.key.as_deref()),
            norm(&b.label),
            &b.container,
            &b.at,
        ))
    });
    let mut out: Vec<DataItem> = vec![];
    for item in cleaned {
        let key = (item.kind, norm_opt(item.key.as_deref()), norm(&item.label));
        if out
            .last()
            .is_some_and(|p| (p.kind, norm_opt(p.key.as_deref()), norm(&p.label)) == key)
        {
            continue;
        }
        out.push(item);
    }
    out
}

fn canonicalize_views(items: Vec<ViewItem>) -> Vec<ViewItem> {
    let mut cleaned: Vec<ViewItem> = items
        .into_iter()
        .filter_map(|mut v| {
            v.label = collapse_ws(&v.label);
            v.id = clean_opt(v.id);
            v.at = collapse_ws(&v.at);
            let empty = v.label.is_empty() && v.id.is_none();
            (!empty).then_some(v)
        })
        .collect();
    cleaned.sort_by(|a, b| {
        (a.kind, norm_opt(a.id.as_deref()), norm(&a.label), &a.at).cmp(&(
            b.kind,
            norm_opt(b.id.as_deref()),
            norm(&b.label),
            &b.at,
        ))
    });
    let mut out: Vec<ViewItem> = vec![];
    for item in cleaned {
        let key = (item.kind, norm_opt(item.id.as_deref()), norm(&item.label));
        if out
            .last()
            .is_some_and(|p| (p.kind, norm_opt(p.id.as_deref()), norm(&p.label)) == key)
        {
            continue;
        }
        out.push(item);
    }
    out
}
