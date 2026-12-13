use std::collections::BTreeMap;

use serde_json::{Map, Value};

use super::{lint, PlanScheme, Seen};
use crate::built::Built;

/// Unbroken Thai organization compound word for layout stress.
pub const THAI_ORG: &str = "สำนักงานใหญ่กรุงเทพมหานคร";

/// Unbroken Thai invoice compound word for layout stress.
pub const THAI_INVOICE: &str = "ใบแจ้งหนี้ค่าบริการประจำเดือน";

/// Unbroken Thai status word fitting badge and action slots.
pub const THAI_TAG: &str = "รอดำเนินการอนุมัติ";

/// Large Thai Baht currency value for numeric width stress.
pub const THAI_BAHT: &str = "฿12,450,000.00";

/// Large Thai Baht numeric amount for typed money table cells.
pub const THAI_BAHT_AMOUNT: u64 = 12_450_000;

/// Buddhist-Era date range for Thai locale date stress.
pub const THAI_BE_DATE: &str = "18 ต.ค. – 30 พ.ย. 2569";

/// ISO date formatted as a Buddhist-Era date by `date` table columns.
pub const THAI_ISO_DATE: &str = "2026-10-18";

/// High-row cardinality stress count for lists and tables.
pub const HIGH_ROW_COUNT: usize = 500;

const THAI_LABELS: [&str; 3] = [THAI_ORG, THAI_INVOICE, THAI_TAG];
const THAI_CELLS: [&str; 3] = [THAI_ORG, THAI_INVOICE, THAI_BE_DATE];

/// One deterministic stress mutation applied to a screen without mutating the source fixture.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Mutation {
    Thai,
    Scale0,
    Scale1,
    Scale500,
}

impl Mutation {
    /// The kebab-case identifier used in variant names and scratch filenames.
    #[must_use]
    pub const fn slug(self) -> &'static str {
        match self {
            Self::Thai => "thai",
            Self::Scale0 => "scale-0",
            Self::Scale1 => "scale-1",
            Self::Scale500 => "scale-500",
        }
    }
}

/// One synthesized stress screen paired with the mutation that produced it.
#[derive(Clone, Debug, PartialEq)]
pub struct StressScreen {
    pub mutation: Mutation,
    pub screen: Built,
}

/// One viewport and color-scheme cell of the stress rendering matrix.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Target {
    pub width: &'static str,
    pub size: &'static str,
    pub scheme: PlanScheme,
}

impl Target {
    /// The canonical variant name such as `thai-390-dark` or `scale-500-390-light`.
    #[must_use]
    pub fn variant_name(self, mutation: Mutation) -> String {
        let mode = match self.scheme {
            PlanScheme::Light => "light",
            PlanScheme::Dark => "dark",
        };
        format!("{}-{}-{mode}", mutation.slug(), self.width)
    }
}

/// The four viewport and color-scheme cells rendered for each stress mutation.
pub const TARGETS: [Target; 4] = [
    Target {
        width: "390",
        size: "390x844",
        scheme: PlanScheme::Light,
    },
    Target {
        width: "390",
        size: "390x844",
        scheme: PlanScheme::Dark,
    },
    Target {
        width: "1440",
        size: "1440x900",
        scheme: PlanScheme::Light,
    },
    Target {
        width: "1440",
        size: "1440x900",
        scheme: PlanScheme::Dark,
    },
];

/// Synthesizes deterministic Thai and cardinality stress variants of `screen` without mutating it.
#[must_use]
pub fn variants(screen: &Built) -> Vec<StressScreen> {
    let mut out = vec![StressScreen {
        mutation: Mutation::Thai,
        screen: synthesize(screen, Mutation::Thai),
    }];
    let (has_collection, has_rows) = scan_collections(screen.value());
    if has_collection {
        out.push(StressScreen {
            mutation: Mutation::Scale0,
            screen: synthesize(screen, Mutation::Scale0),
        });
    }
    if has_rows {
        out.push(StressScreen {
            mutation: Mutation::Scale1,
            screen: synthesize(screen, Mutation::Scale1),
        });
        out.push(StressScreen {
            mutation: Mutation::Scale500,
            screen: synthesize(screen, Mutation::Scale500),
        });
    }
    out
}

/// Synthesizes one specific stress mutation of `screen` deterministically.
#[must_use]
pub fn synthesize(screen: &Built, mutation: Mutation) -> Built {
    let mut value = screen.value().clone();
    match mutation {
        Mutation::Thai => apply_thai(&mut value),
        Mutation::Scale0 => apply_scale(&mut value, 0),
        Mutation::Scale1 => apply_scale(&mut value, 1),
        Mutation::Scale500 => apply_scale(&mut value, HIGH_ROW_COUNT),
    }
    Built::new(value)
}

/// Runs the empty-state guard on a synthesized `scale-0` screen.
#[must_use]
pub fn empty_state_findings(scale0: &Built, app: &[&str]) -> Vec<Seen> {
    lint(scale0, app)
        .into_iter()
        .filter(|s| s.rule == "lint/empty-state")
        .collect()
}

fn scan_collections(v: &Value) -> (bool, bool) {
    let mut has_collection = false;
    let mut has_rows = false;
    match v {
        Value::Object(o) => {
            if matches!(o.get("type").and_then(Value::as_str), Some("list" | "table")) {
                has_collection = true;
                if o.get("rows").and_then(Value::as_array).is_some_and(|r| !r.is_empty()) {
                    has_rows = true;
                }
            }
            for child in o.values() {
                let (c, r) = scan_collections(child);
                has_collection |= c;
                has_rows |= r;
            }
        }
        Value::Array(items) => {
            for item in items {
                let (c, r) = scan_collections(item);
                has_collection |= c;
                has_rows |= r;
            }
        }
        _ => {}
    }
    (has_collection, has_rows)
}

fn pick<'a>(pool: &[&'a str], index: usize) -> &'a str {
    pool.get(index % pool.len()).copied().unwrap_or(THAI_ORG)
}

fn set_str(o: &mut Map<String, Value>, key: &str, text: &str) {
    if o.get(key).is_some_and(Value::is_string) {
        o.insert(key.into(), Value::String(text.into()));
    }
}

fn set_toned(o: &mut Map<String, Value>, key: &str, text: &str) {
    match o.get_mut(key) {
        Some(Value::String(s)) => *s = text.into(),
        Some(Value::Object(inner)) => set_str(inner, "text", text),
        _ => {}
    }
}

fn set_shown(o: &mut Map<String, Value>, key: &str, text: &str) {
    if matches!(o.get(key), Some(Value::String(_) | Value::Number(_))) {
        o.insert(key.into(), Value::String(text.into()));
    }
}

fn set_acts(o: &mut Map<String, Value>, key: &str, label: &str) {
    if let Some(Value::Array(acts)) = o.get_mut(key) {
        for act in acts {
            if let Some(act_obj) = act.as_object_mut() {
                if act_obj.get("type").is_none() {
                    set_str(act_obj, "label", label);
                }
            }
        }
    }
}

fn apply_thai_table(o: &mut Map<String, Value>) {
    set_str(o, "title", THAI_INVOICE);
    set_str(o, "empty", THAI_INVOICE);
    let mut kinds: BTreeMap<String, String> = BTreeMap::new();
    if let Some(Value::Array(cols)) = o.get_mut("columns") {
        for (i, col) in cols.iter_mut().enumerate() {
            let Some(col_obj) = col.as_object_mut() else { continue };
            set_str(col_obj, "label", pick(&THAI_LABELS, i));
            let kind = col_obj.get("kind").and_then(Value::as_str).unwrap_or("text").to_owned();
            if kind == "date" {
                col_obj.insert("era".into(), Value::String("be".into()));
            } else if kind == "money" {
                col_obj.insert("currency".into(), Value::String("THB".into()));
            }
            if let Some(id) = col_obj.get("id").and_then(Value::as_str) {
                kinds.insert(id.into(), kind);
            }
        }
    }
    if let Some(Value::Array(rows)) = o.get_mut("rows") {
        for (r_idx, row) in rows.iter_mut().enumerate() {
            let Some(cells) = row
                .as_object_mut()
                .and_then(|r| r.get_mut("cells"))
                .and_then(Value::as_object_mut)
            else {
                continue;
            };
            for (c_idx, (col_id, cell)) in cells.iter_mut().enumerate() {
                let kind = kinds.get(col_id).map_or("text", String::as_str);
                apply_thai_cell(cell, kind, r_idx + c_idx);
            }
        }
    }
}

fn apply_thai_cell(cell: &mut Value, kind: &str, index: usize) {
    if let Some(obj) = cell.as_object_mut() {
        if obj.contains_key("value") && obj.contains_key("badge") {
            if let Some(val) = obj.get_mut("value") {
                apply_thai_cell(val, kind, index);
            }
            if let Some(badge) = obj.get_mut("badge").and_then(Value::as_object_mut) {
                set_str(badge, "text", THAI_TAG);
            }
            return;
        }
        if kind == "tone" || obj.contains_key("text") {
            set_str(obj, "text", THAI_TAG);
        }
        return;
    }
    match kind {
        "text" if cell.is_string() => *cell = Value::String(pick(&THAI_CELLS, index).into()),
        "money" | "number" if cell.is_number() => *cell = Value::from(THAI_BAHT_AMOUNT),
        "date" if cell.is_string() => *cell = Value::String(THAI_ISO_DATE.into()),
        _ => {}
    }
}

fn apply_thai_row(o: &mut Map<String, Value>) {
    set_str(o, "title", THAI_ORG);
    set_toned(o, "subtitle", THAI_BE_DATE);
    set_shown(o, "value", THAI_BAHT);
    if let Some(badge) = o.get_mut("badge").and_then(Value::as_object_mut) {
        set_str(badge, "text", THAI_TAG);
    }
    if let Some(Value::Array(badges)) = o.get_mut("badges") {
        for chip in badges {
            if let Some(chip_obj) = chip.as_object_mut() {
                set_str(chip_obj, "text", THAI_TAG);
            }
        }
    }
    if let Some(Value::Array(meta)) = o.get_mut("meta") {
        for item in meta {
            match item {
                Value::String(s) => *s = THAI_BE_DATE.into(),
                Value::Object(inner) => set_str(inner, "text", THAI_BE_DATE),
                _ => {}
            }
        }
    }
    if let Some(btn) = o.get_mut("button").and_then(Value::as_object_mut) {
        set_str(btn, "label", THAI_TAG);
    }
    set_acts(o, "buttons", THAI_TAG);
    set_acts(o, "actions", THAI_TAG);
}

fn apply_thai_stat(o: &mut Map<String, Value>) {
    set_str(o, "label", THAI_ORG);
    set_shown(o, "value", THAI_BAHT);
    if let Some(Value::Array(items)) = o.get_mut("items") {
        for (i, item) in items.iter_mut().enumerate() {
            let Some(tile) = item.as_object_mut() else { continue };
            set_str(tile, "label", pick(&THAI_LABELS, i));
            set_shown(tile, "value", THAI_BAHT);
        }
    }
}

fn apply_thai_extra(kind: &str, o: &mut Map<String, Value>) {
    match kind {
        "form" => {
            if let Some(Value::Array(fields)) = o.get_mut("fields") {
                for (i, field) in fields.iter_mut().enumerate() {
                    if let Some(field_obj) = field.as_object_mut() {
                        set_str(field_obj, "label", pick(&THAI_LABELS, i));
                    }
                }
            }
            if let Some(submit) = o.get_mut("submit").and_then(Value::as_object_mut) {
                set_str(submit, "label", THAI_TAG);
            }
        }
        "nav" => {
            if let Some(Value::Array(groups)) = o.get_mut("groups") {
                for group in groups {
                    let Some(g_obj) = group.as_object_mut() else { continue };
                    set_str(g_obj, "label", THAI_TAG);
                    if let Some(Value::Array(links)) = g_obj.get_mut("links") {
                        for (i, link) in links.iter_mut().enumerate() {
                            if let Some(link_obj) = link.as_object_mut() {
                                set_str(link_obj, "label", pick(&THAI_LABELS, i));
                            }
                        }
                    }
                }
            }
        }
        "import" => {
            set_str(o, "title", THAI_INVOICE);
            if let Some(Value::Array(cols)) = o.get_mut("columns") {
                for (i, col) in cols.iter_mut().enumerate() {
                    if let Some(col_obj) = col.as_object_mut() {
                        set_str(col_obj, "label", pick(&THAI_LABELS, i));
                    }
                }
            }
        }
        "island" => {
            if let Some(fallback) = o.get_mut("fallback").and_then(Value::as_object_mut) {
                set_str(fallback, "title", THAI_ORG);
            }
        }
        _ => {}
    }
}

fn set_thai_locale(o: &mut Map<String, Value>) {
    let mut loc = o.get("locale").and_then(Value::as_object).cloned().unwrap_or_default();
    loc.insert("lang".into(), Value::String("th".into()));
    loc.insert("era".into(), Value::String("be".into()));
    o.insert("locale".into(), Value::Object(loc));
}

fn apply_thai_block(kind: &str, o: &mut Map<String, Value>) {
    match kind {
        "screen" | "modal" | "sheet" => {
            if kind == "screen" {
                set_thai_locale(o);
            }
            set_str(o, "title", THAI_ORG);
            set_acts(o, "actions", THAI_TAG);
            if let Some(done) = o.get_mut("done").and_then(Value::as_object_mut) {
                set_str(done, "label", THAI_TAG);
            }
        }
        "section" => set_str(o, "header", THAI_INVOICE),
        "card" => {
            set_str(o, "title", THAI_ORG);
            set_toned(o, "subtitle", THAI_BE_DATE);
            if let Some(badge) = o.get_mut("badge").and_then(Value::as_object_mut) {
                set_str(badge, "text", THAI_TAG);
            }
        }
        "hero" | "banner" => {
            set_str(o, "title", THAI_ORG);
            set_str(o, "subtitle", THAI_BE_DATE);
            set_str(o, "body", THAI_BE_DATE);
        }
        "text" => {
            let summary = format!("{THAI_ORG} {THAI_INVOICE} {THAI_BAHT} ({THAI_BE_DATE})");
            set_str(o, "markdown", &summary);
        }
        "button" => set_str(o, "label", THAI_INVOICE),
        "chips" | "choice" => {
            if let Some(Value::Array(opts)) = o.get_mut("options") {
                for (i, opt) in opts.iter_mut().enumerate() {
                    if let Some(opt_obj) = opt.as_object_mut() {
                        set_str(opt_obj, "label", pick(&THAI_LABELS, i));
                    }
                }
            }
        }
        "stat" => apply_thai_stat(o),
        "row" => apply_thai_row(o),
        "table" => apply_thai_table(o),
        "list" => set_str(o, "empty", THAI_INVOICE),
        _ => apply_thai_extra(kind, o),
    }
}

fn apply_thai(v: &mut Value) {
    let Some(o) = v.as_object_mut() else { return };
    let kind = o.get("type").and_then(Value::as_str).unwrap_or_default().to_owned();
    apply_thai_block(&kind, o);
    for key in ["blocks", "rows", "buttons", "cells", "peek"] {
        if let Some(Value::Array(items)) = o.get_mut(key) {
            for item in items {
                if item.as_object().is_some_and(|m| m.contains_key("type")) {
                    apply_thai(item);
                }
            }
        }
    }
    if let Some(Value::Array(rounds)) = o.get_mut("rounds") {
        for round in rounds {
            if let Some(Value::Array(blocks)) = round.as_object_mut().and_then(|r| r.get_mut("blocks")) {
                for block in blocks {
                    apply_thai(block);
                }
            }
        }
    }
}

fn rewrite_ids(v: &mut Value, suffix: &str) {
    match v {
        Value::Object(o) => {
            let is_block = o.contains_key("type");
            if is_block {
                if let Some(Value::String(id)) = o.get_mut("id") {
                    *id = format!("{id}-{suffix}");
                }
            }
            for (k, child) in o.iter_mut() {
                if !matches!(k.as_str(), "values" | "tap" | "confirm" | "set" | "props" | "cells") {
                    rewrite_ids(child, suffix);
                }
            }
        }
        Value::Array(items) => {
            for item in items {
                rewrite_ids(item, suffix);
            }
        }
        _ => {}
    }
}

fn scale_rows(rows: &mut Vec<Value>, count: usize, is_table: bool) {
    if count == 0 {
        rows.clear();
        return;
    }
    if rows.is_empty() {
        return;
    }
    if count == 1 {
        rows.truncate(1);
        return;
    }
    let template = rows.clone();
    let len = template.len();
    rows.clear();
    rows.reserve(count);
    for i in 0..count {
        let Some(base) = template.get(i % len) else { break };
        let mut cloned = base.clone();
        let suffix = format!("s{i}");
        if is_table {
            if let Some(row_obj) = cloned.as_object_mut() {
                let next_id = row_obj
                    .get("id")
                    .and_then(Value::as_str)
                    .map_or_else(|| format!("row-{suffix}"), |id| format!("{id}-{suffix}"));
                row_obj.insert("id".into(), Value::String(next_id));
            }
        } else {
            rewrite_ids(&mut cloned, &suffix);
        }
        rows.push(cloned);
    }
}

fn apply_scale(v: &mut Value, count: usize) {
    let Some(o) = v.as_object_mut() else { return };
    let kind = o.get("type").and_then(Value::as_str).unwrap_or_default().to_owned();
    if matches!(kind.as_str(), "list" | "table") {
        if let Some(Value::Array(rows)) = o.get_mut("rows") {
            scale_rows(rows, count, kind == "table");
        }
        return;
    }
    for key in ["blocks", "buttons", "cells", "peek"] {
        if let Some(Value::Array(items)) = o.get_mut(key) {
            for item in items {
                apply_scale(item, count);
            }
        }
    }
    if let Some(Value::Array(rounds)) = o.get_mut("rounds") {
        for round in rounds {
            if let Some(Value::Array(blocks)) = round.as_object_mut().and_then(|r| r.get_mut("blocks")) {
                for block in blocks {
                    apply_scale(block, count);
                }
            }
        }
    }
}
