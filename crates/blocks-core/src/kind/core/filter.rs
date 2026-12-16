use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};
use serde_json::{Number, Value};

use crate::expr::{Lit, State};
use crate::kind::core::table::{date, grouped, iso, sign, whole, Cell, CellValue, Column, ColumnKind, PickOption, Table, TableRow};
use crate::kind::{Block, Era, Fallback, Fields, Fit};

listed! { 48: Filter(Filter) = "filter" }

words!(FilterKind {
    Pick,
    Text,
    Number,
    Date,
    Bool
});

words!(FilterOp {
    Is,
    #[serde(rename = "is_not")]
    IsNot,
    Contains,
    Gt,
    Lt,
    Between
});

wire! {
    /// One filterable facet field: its id, label, type, optional choices, allowed operators, unit/currency/era formatting and placeholder.
    pub struct FilterField {
        id: String,
        label: String,
        kind: FilterKind,
        options: Option<Vec<PickOption>>,
        ops: Option<Vec<FilterOp>>,
        unit: Option<String>,
        currency: Option<String>,
        era: Option<Era>,
        placeholder: Option<String>,
    }
}

wire! {
    /// One active filter clause: the field id, operator, and one or more values.
    pub struct FilterClause {
        field: String,
        op: FilterOp,
        values: Vec<String>,
    }
}

wire! {
    /// Structured facet filter configuration on a table: optional server action, active clauses, extra fields and initial search query.
    pub struct TableFilters {
        action: Option<String>,
        active: Option<Vec<FilterClause>>,
        fields: Option<Vec<FilterField>>,
        query: Option<String>,
    }
}

kind! {
    /// A structured facet filter bar: active filter chips (`[Field] [op] [value ×]`), an `+ Add filter` two-step picker and `Clear all`; sends `action` with `values.query` and `values.filters`, or writes filter state under `name` for client `Expr`s.
    pub struct Filter {
        id: Option<String>,
        name: Option<String>,
        fields: Vec<FilterField>,
        active: Option<Vec<FilterClause>>,
        search: Option<bool>,
        query: Option<String>,
        placeholder: Option<String>,
        count: Option<String>,
        action: Option<String>,
    }
}

const PICK_OPS: &[FilterOp] = &[FilterOp::Is, FilterOp::IsNot];
const TEXT_OPS: &[FilterOp] = &[FilterOp::Is, FilterOp::IsNot, FilterOp::Contains];
const NUM_OPS: &[FilterOp] = &[FilterOp::Gt, FilterOp::Lt, FilterOp::Between, FilterOp::Is, FilterOp::IsNot];
const DATE_OPS: &[FilterOp] = &[FilterOp::Between, FilterOp::Gt, FilterOp::Lt, FilterOp::Is];
const BOOL_OPS: &[FilterOp] = &[FilterOp::Is];

impl FilterKind {
    /// The operators allowed for this field kind.
    #[must_use]
    pub fn allowed_ops(&self) -> &'static [FilterOp] {
        match self {
            Self::Pick => PICK_OPS,
            Self::Text => TEXT_OPS,
            Self::Number => NUM_OPS,
            Self::Date => DATE_OPS,
            Self::Bool => BOOL_OPS,
            Self::Other(_) => &[],
        }
    }
}

impl FilterOp {
    /// The wire representation of this operator.
    #[must_use]
    pub fn wire(&self) -> &str {
        match self {
            Self::Is => "is",
            Self::IsNot => "is_not",
            Self::Contains => "contains",
            Self::Gt => "gt",
            Self::Lt => "lt",
            Self::Between => "between",
            Self::Other(s) => s,
        }
    }

    /// The short human label drawn on a chip's operator segment.
    #[must_use]
    pub fn label(&self) -> &str {
        match self {
            Self::Is => "is",
            Self::IsNot => "is not",
            Self::Contains => "contains",
            Self::Gt => ">",
            Self::Lt => "<",
            Self::Between => "between",
            Self::Other(s) => s,
        }
    }
}

pub(crate) fn parse_filter_number(raw: &str) -> Option<f64> {
    let cleaned: String = raw.chars().filter(|c| *c != ',' && !c.is_whitespace()).collect();
    let body = cleaned.strip_prefix(['+', '-']).unwrap_or(&cleaned);
    let (int, frac) = body.split_once('.').unwrap_or((body, ""));
    let digits = |p: &str| p.chars().all(|c| c.is_ascii_digit());
    if (int.is_empty() && frac.is_empty()) || !digits(int) || !digits(frac) {
        return None;
    }
    cleaned.parse::<f64>().ok().filter(|v| v.is_finite())
}

pub(crate) fn parse_filter_bool(raw: &str) -> Option<bool> {
    match raw.trim().to_ascii_lowercase().as_str() {
        "true" | "yes" | "1" => Some(true),
        "false" | "no" | "0" => Some(false),
        _ => None,
    }
}

impl FilterField {
    /// The operators offered for this field: `ops` filtered to kind-allowed ops, else `kind.allowed_ops()`.
    #[must_use]
    pub fn ops_for(&self) -> Vec<FilterOp> {
        let base = self.kind.allowed_ops();
        let Some(custom) = &self.ops else {
            return base.to_vec();
        };
        let out: Vec<FilterOp> = custom.iter().filter(|o| base.contains(o)).cloned().collect();
        if out.is_empty() {
            base.to_vec()
        } else {
            out
        }
    }

    /// The default operator when adding a clause on this field.
    #[must_use]
    pub fn default_op(&self) -> FilterOp {
        if let Some(first) = self.ops.as_ref().and_then(|o| o.first()) {
            if self.allows(first) {
                return first.clone();
            }
        }
        match self.kind {
            FilterKind::Pick | FilterKind::Bool | FilterKind::Other(_) => FilterOp::Is,
            FilterKind::Text => {
                if self.options.as_ref().is_some_and(|o| !o.is_empty()) {
                    FilterOp::Is
                } else {
                    FilterOp::Contains
                }
            }
            FilterKind::Number => FilterOp::Gt,
            FilterKind::Date => FilterOp::Between,
        }
    }

    /// Whether `op` is allowed for this field's kind and optional `ops` override.
    #[must_use]
    pub fn allows(&self, op: &FilterOp) -> bool {
        if !self.kind.allowed_ops().contains(op) {
            return false;
        }
        self.ops.as_ref().is_none_or(|allowed| allowed.contains(op))
    }

    /// The display label for an option value, or the raw value if no option matches.
    #[must_use]
    pub fn option_label<'a>(&'a self, value: &'a str) -> &'a str {
        self.options
            .iter()
            .flatten()
            .find(|o| o.value == value)
            .map_or(value, |o| o.label.as_str())
    }

    /// Formats one clause value for display in a chip or picker; `thai` writes Buddhist-Era months in Thai.
    #[must_use]
    pub fn format_value(&self, value: &str, thai: bool) -> String {
        match self.kind {
            FilterKind::Pick | FilterKind::Text | FilterKind::Other(_) => self.option_label(value).into(),
            FilterKind::Bool => match parse_filter_bool(value) {
                Some(true) => "yes".into(),
                Some(false) => "no".into(),
                None => value.into(),
            },
            FilterKind::Date => date(value, self.era == Some(Era::Be), thai),
            FilterKind::Number => {
                let Some(v) = parse_filter_number(value) else {
                    return value.into();
                };
                if let Some(code) = self.currency.as_deref() {
                    let fixed = v.fract().abs() > 1e-9;
                    return format!("{}{}", sign(code).unwrap_or(code), grouped(v, 2, fixed));
                }
                let formatted = grouped(v, 2, false);
                match self.unit.as_deref() {
                    Some(u) if !u.is_empty() => format!("{formatted} {u}"),
                    _ => formatted,
                }
            }
        }
    }
}

impl FilterClause {
    /// Formats the clause's values as `(short_label, full_title)`.
    #[must_use]
    pub fn format_values(&self, field: &FilterField, thai: bool) -> (String, String) {
        if self.op == FilterOp::Between {
            if let (Some(a), Some(b)) = (self.values.first(), self.values.get(1)) {
                let text = format!("{} – {}", field.format_value(a, thai), field.format_value(b, thai));
                return (text.clone(), text);
            }
        }
        let parts: Vec<String> = self.values.iter().map(|v| field.format_value(v, thai)).collect();
        let full = parts.join(", ");
        let short = match (parts.first(), parts.get(1), parts.len()) {
            (Some(a), Some(b), n) if n > 2 => format!("{a}, {b} +{}", n - 2),
            _ => full.clone(),
        };
        (short, full)
    }

    /// Merges `next` into `active`: same `(field, op)` updates in place, a different op appends a new chip.
    #[must_use]
    pub fn upsert(active: &[Self], next: Self) -> Vec<Self> {
        let mut out = active.to_vec();
        if let Some(existing) = out.iter_mut().find(|c| c.field == next.field && c.op == next.op) {
            if matches!(next.op, FilterOp::Is | FilterOp::IsNot) {
                for v in next.values {
                    if !existing.values.contains(&v) {
                        existing.values.push(v);
                    }
                }
            } else {
                existing.values = next.values;
            }
        } else {
            out.push(next);
        }
        out
    }

    /// Populates legacy `facets` map from active `is` clauses for backward-compatible export payloads.
    #[must_use]
    pub fn legacy_facets(active: &[Self]) -> BTreeMap<String, Vec<String>> {
        let mut out: BTreeMap<String, Vec<String>> = BTreeMap::new();
        for c in active.iter().filter(|c| c.op == FilterOp::Is) {
            let entry = out.entry(c.field.clone()).or_default();
            for v in &c.values {
                if !entry.contains(v) {
                    entry.push(v.clone());
                }
            }
        }
        out
    }

    /// Cycles this clause's operator to the next compatible operator for `field` and its current values.
    #[must_use]
    pub fn next_compatible_op(&self, field: &FilterField) -> Option<Self> {
        let ops = field.ops_for();
        if ops.len() < 2 {
            return None;
        }
        let start = ops.iter().position(|o| o == &self.op).unwrap_or(0);
        for step in 1..ops.len() {
            let Some(candidate) = ops.get((start + step) % ops.len()) else {
                continue;
            };
            if candidate == &self.op || *candidate == FilterOp::Between {
                continue;
            }
            if self.op == FilterOp::Between {
                if let Some(first) = self.values.first() {
                    return Some(Self {
                        field: self.field.clone(),
                        op: candidate.clone(),
                        values: vec![first.clone()],
                    });
                }
                continue;
            }
            if matches!(candidate, FilterOp::Contains | FilterOp::Gt | FilterOp::Lt) && self.values.len() > 1 {
                continue;
            }
            return Some(Self {
                field: self.field.clone(),
                op: candidate.clone(),
                values: self.values.clone(),
            });
        }
        None
    }

    /// Validates this clause against `field`, returning an error message when invalid.
    #[must_use]
    pub fn validate(&self, field: &FilterField) -> Option<String> {
        if !field.allows(&self.op) {
            return Some(format!(
                "operator `{}` is not allowed for field `{}`",
                self.op.wire(),
                self.field
            ));
        }
        if let Some(why) = validate_clause_values(field, self) {
            return Some(why);
        }
        if self.op == FilterOp::Between {
            let (Some(a), Some(b)) = (self.values.first(), self.values.get(1)) else {
                return Some("enter both start and end values".into());
            };
            if field.kind == FilterKind::Number {
                if let (Some(lo), Some(hi)) = (parse_filter_number(a), parse_filter_number(b)) {
                    if lo > hi {
                        return Some("start must be <= end".into());
                    }
                }
            } else if field.kind == FilterKind::Date && a.trim() > b.trim() {
                return Some("start date must be <= end date".into());
            }
        }
        None
    }
}

pub(crate) fn validate_filter_clauses(fields: &[FilterField], active: &[FilterClause]) -> Option<String> {
    let mut ids = BTreeSet::new();
    for f in fields {
        if f.id.trim().is_empty() {
            return Some("a filter field needs an `id`".into());
        }
        if !ids.insert(f.id.as_str()) {
            return Some(format!("two filter fields with the id {}", f.id));
        }
    }
    for c in active {
        let Some(f) = fields.iter().find(|f| f.id == c.field) else {
            return Some(format!("filter clause names unknown field `{}`", c.field));
        };
        if !f.allows(&c.op) {
            return Some(format!(
                "operator `{}` is not allowed for field `{}`",
                c.op.wire(),
                c.field
            ));
        }
        if let Some(why) = validate_clause_values(f, c) {
            return Some(why);
        }
    }
    None
}

fn validate_clause_values(f: &FilterField, c: &FilterClause) -> Option<String> {
    let non_empty = |v: &String| !v.trim().is_empty();
    let count_ok = match c.op {
        FilterOp::Is | FilterOp::IsNot => !c.values.is_empty() && c.values.iter().all(non_empty),
        FilterOp::Contains | FilterOp::Gt | FilterOp::Lt => c.values.len() == 1 && c.values.iter().all(non_empty),
        FilterOp::Between => c.values.len() == 2 && c.values.iter().all(non_empty),
        FilterOp::Other(_) => false,
    };
    if !count_ok {
        return Some(format!(
            "operator `{}` on `{}` has invalid values",
            c.op.wire(),
            c.field
        ));
    }
    match f.kind {
        FilterKind::Number if !c.values.iter().all(|v| parse_filter_number(v).is_some()) => {
            Some(format!("number filter `{}` has a non-numeric value", c.field))
        }
        FilterKind::Date if !c.values.iter().all(|v| iso(v.trim())) => {
            Some(format!("date filter `{}` requires ISO YYYY-MM-DD values", c.field))
        }
        FilterKind::Bool if !c.values.iter().all(|v| parse_filter_bool(v).is_some()) => {
            Some(format!("bool filter `{}` requires boolean values", c.field))
        }
        _ => None,
    }
}

pub(crate) fn cell_matches_clause(col: &Column, cell: Option<&Cell>, field: &FilterField, clause: &FilterClause) -> bool {
    let Some(cell) = cell else {
        return false;
    };
    match field.kind {
        FilterKind::Pick => match_pick(col, cell, clause),
        FilterKind::Text => match_text(col, cell, clause),
        FilterKind::Number => match_number(cell, clause),
        FilterKind::Date => match_date(cell, clause),
        FilterKind::Bool => match_bool(cell, clause),
        FilterKind::Other(_) => true,
    }
}

fn match_pick(col: &Column, cell: &Cell, clause: &FilterClause) -> bool {
    let raw = match cell.plain() {
        CellValue::Text(s) => s,
        CellValue::Label(_) => String::new(),
        _ => return false,
    };
    let shown = col.shown(cell, false);
    let hit = |v: &String| v.eq_ignore_ascii_case(&raw) || v.eq_ignore_ascii_case(&shown);
    match clause.op {
        FilterOp::Is => clause.values.iter().any(hit),
        FilterOp::IsNot => !clause.values.iter().any(hit),
        _ => false,
    }
}

fn match_text(col: &Column, cell: &Cell, clause: &FilterClause) -> bool {
    let shown = col.shown(cell, false).to_lowercase();
    match clause.op {
        FilterOp::Is => clause.values.iter().any(|v| v.to_lowercase() == shown),
        FilterOp::IsNot => !clause.values.iter().any(|v| v.to_lowercase() == shown),
        FilterOp::Contains => clause
            .values
            .first()
            .is_some_and(|v| shown.contains(&v.to_lowercase())),
        _ => false,
    }
}

fn match_number(cell: &Cell, clause: &FilterClause) -> bool {
    let CellValue::Number(n) = cell.plain() else {
        return false;
    };
    let Some(val) = n.as_f64() else {
        return false;
    };
    match clause.op {
        FilterOp::Gt => clause
            .values
            .first()
            .and_then(|v| parse_filter_number(v))
            .is_some_and(|bound| val > bound),
        FilterOp::Lt => clause
            .values
            .first()
            .and_then(|v| parse_filter_number(v))
            .is_some_and(|bound| val < bound),
        FilterOp::Between => {
            let a = clause.values.first().and_then(|v| parse_filter_number(v));
            let b = clause.values.get(1).and_then(|v| parse_filter_number(v));
            matches!((a, b), (Some(lo), Some(hi)) if val >= lo && val <= hi)
        }
        FilterOp::Is => clause
            .values
            .iter()
            .filter_map(|v| parse_filter_number(v))
            .any(|target| (val - target).abs() <= f64::EPSILON),
        FilterOp::IsNot => !clause
            .values
            .iter()
            .filter_map(|v| parse_filter_number(v))
            .any(|target| (val - target).abs() <= f64::EPSILON),
        _ => false,
    }
}

fn match_date(cell: &Cell, clause: &FilterClause) -> bool {
    let CellValue::Text(d) = cell.plain() else {
        return false;
    };
    let d = d.trim();
    if d.is_empty() {
        return false;
    }
    match clause.op {
        FilterOp::Between => {
            let a = clause.values.first().map(|s| s.trim());
            let b = clause.values.get(1).map(|s| s.trim());
            matches!((a, b), (Some(lo), Some(hi)) if d >= lo && d <= hi)
        }
        FilterOp::Gt => clause.values.first().is_some_and(|lo| d > lo.trim()),
        FilterOp::Lt => clause.values.first().is_some_and(|hi| d < hi.trim()),
        FilterOp::Is => clause.values.iter().any(|v| d == v.trim()),
        _ => false,
    }
}

fn match_bool(cell: &Cell, clause: &FilterClause) -> bool {
    let CellValue::Bool(b) = cell.plain() else {
        return false;
    };
    if clause.op != FilterOp::Is {
        return false;
    }
    clause
        .values
        .iter()
        .filter_map(|v| parse_filter_bool(v))
        .any(|target| b == target)
}

pub(crate) fn field_from_column(table: &Table, col: &Column) -> Option<FilterField> {
    let kind = match col.kind {
        ColumnKind::Tone | ColumnKind::Pick => FilterKind::Pick,
        ColumnKind::Text => FilterKind::Text,
        ColumnKind::Number | ColumnKind::Money | ColumnKind::Bar => FilterKind::Number,
        ColumnKind::Date => FilterKind::Date,
        ColumnKind::Check => FilterKind::Bool,
        ColumnKind::Spark | ColumnKind::Act | ColumnKind::Other(_) => return None,
    };
    let options = match col.kind {
        ColumnKind::Pick => col.options.clone(),
        ColumnKind::Tone | ColumnKind::Text => {
            let vals = table.facets(col);
            (!vals.is_empty()).then(|| {
                vals.into_iter()
                    .map(|v| PickOption {
                        value: v.clone(),
                        label: v,
                    })
                    .collect()
            })
        }
        _ => None,
    };
    Some(FilterField {
        id: col.id.clone(),
        label: col.label.clone(),
        kind,
        options,
        ops: None,
        unit: col.unit.clone(),
        currency: col.currency.clone(),
        era: col.era.clone(),
        placeholder: None,
    })
}

pub(crate) fn table_matches_clauses(table: &Table, row: &TableRow, fields: &[FilterField], active: &[FilterClause]) -> bool {
    active.iter().all(|clause| {
        let Some(col) = table.column(&clause.field) else {
            return true;
        };
        let Some(field) = fields.iter().find(|f| f.id == clause.field) else {
            return true;
        };
        cell_matches_clause(col, row.cells.get(&col.id), field, clause)
    })
}

impl Filter {
    /// State keys declared by a named `filter` block for client-side `Expr`s.
    #[must_use]
    pub fn state_keys(o: &Fields) -> Vec<String> {
        let Some(name) = o.get("name").and_then(Value::as_str).filter(|n| !n.is_empty()) else {
            return vec![];
        };
        let mut keys = vec![name.to_string(), format!("{name}.query")];
        if let Some(fields) = o.get("fields").and_then(Value::as_array) {
            for f in fields {
                if let Some(id) = f.get("id").and_then(Value::as_str).filter(|id| !id.is_empty()) {
                    keys.push(format!("{name}.{id}"));
                    keys.push(format!("{name}.{id}.op"));
                }
            }
        }
        keys
    }

    /// Seeds initial local `State` entries for a named `filter` block.
    pub fn seed_state(o: &Fields, s: &mut State) {
        let Some(name) = o.get("name").and_then(Value::as_str).filter(|n| !n.is_empty()) else {
            return;
        };
        let active: Vec<FilterClause> = o
            .get("active")
            .and_then(|v| serde_json::from_value(v.clone()).ok())
            .unwrap_or_default();
        let query = o.get("query").and_then(Value::as_str).unwrap_or_default();
        let fields: Vec<FilterField> = o
            .get("fields")
            .and_then(|v| serde_json::from_value(v.clone()).ok())
            .unwrap_or_default();
        Self::write_state(name, &fields, &active, query, s);
    }

    /// Writes `name`'s filter state (`count`, `query`, and per-field values and operators) into `s`.
    pub fn write_state(name: &str, fields: &[FilterField], active: &[FilterClause], query: &str, s: &mut State) {
        let count = if active.is_empty() {
            Lit::Null
        } else {
            Lit::Num(Number::from(active.len()))
        };
        s.insert(name.into(), count);
        s.insert(
            format!("{name}.query"),
            if query.is_empty() {
                Lit::Null
            } else {
                Lit::Str(query.into())
            },
        );
        for f in fields {
            let clause = active.iter().find(|c| c.field == f.id);
            let op_lit = clause.map_or(Lit::Null, |c| Lit::Str(c.op.wire().into()));
            let val_lit = clause.map_or(Lit::Null, |c| clause_state_lit(f, c));
            s.insert(format!("{name}.{}", f.id), val_lit);
            s.insert(format!("{name}.{}.op", f.id), op_lit);
        }
    }

    /// Returns `name`'s filter state entries as JSON values for renderers that write state through actions.
    #[must_use]
    pub fn state_values(
        name: &str,
        fields: &[FilterField],
        active: &[FilterClause],
        query: &str,
    ) -> BTreeMap<String, Value> {
        let mut s = State::new();
        Self::write_state(name, fields, active, query, &mut s);
        s.into_iter()
            .map(|(k, v)| (k, serde_json::to_value(v).unwrap_or_default()))
            .collect()
    }

    fn unfit(&self) -> Option<String> {
        let no_action = self.action.as_deref().is_none_or(str::is_empty);
        let no_name = self.name.as_deref().is_none_or(str::is_empty);
        if no_action && no_name {
            return Some("a filter needs `action` or `name`".into());
        }
        validate_filter_clauses(&self.fields, self.active.as_deref().unwrap_or(&[]))
    }

    /// What a client with no filter view draws: a plain summary of active clauses.
    #[must_use]
    pub fn fallback(&self) -> Fallback {
        let active = self.active.as_deref().unwrap_or(&[]);
        let summary: Vec<String> = active
            .iter()
            .filter_map(|c| {
                let f = self.fields.iter().find(|f| f.id == c.field)?;
                let (short, _) = c.format_values(f, false);
                Some(format!("{} {} {}", f.label, c.op.label(), short))
            })
            .collect();
        let subtitle = if summary.is_empty() {
            self.count.clone()
        } else {
            Some(summary.join(" · "))
        };
        Fallback {
            title: "Filters".into(),
            subtitle,
            tap: None,
        }
    }
}

fn clause_state_lit(field: &FilterField, clause: &FilterClause) -> Lit {
    match field.kind {
        FilterKind::Bool => clause
            .values
            .first()
            .and_then(|v| parse_filter_bool(v))
            .map_or(Lit::Null, Lit::Bool),
        FilterKind::Number if clause.values.len() == 1 => clause
            .values
            .first()
            .and_then(|v| parse_filter_number(v))
            .and_then(whole)
            .map_or_else(|| Lit::Str(clause.values.join(",")), Lit::Num),
        _ => Lit::Str(clause.values.join(",")),
    }
}

impl Fit for Filter {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}

fn sample_fields() -> Vec<FilterField> {
    let opt = |v: &str, l: &str| PickOption {
        value: v.into(),
        label: l.into(),
    };
    vec![
        FilterField {
            id: "severity".into(),
            label: "Severity".into(),
            kind: FilterKind::Pick,
            options: Some(vec![opt("P1", "P1"), opt("P2", "P2"), opt("P3", "P3")]),
            ..FilterField::default()
        },
        FilterField {
            id: "service".into(),
            label: "Service".into(),
            kind: FilterKind::Pick,
            options: Some(vec![
                opt("api", "api"),
                opt("billing", "billing"),
                opt("sandbox", "sandbox"),
            ]),
            ..FilterField::default()
        },
        FilterField {
            id: "owner".into(),
            label: "Owner".into(),
            kind: FilterKind::Text,
            placeholder: Some("Owner handle".into()),
            ..FilterField::default()
        },
        FilterField {
            id: "opened".into(),
            label: "Opened".into(),
            kind: FilterKind::Date,
            ..FilterField::default()
        },
        FilterField {
            id: "paged".into(),
            label: "Paged".into(),
            kind: FilterKind::Bool,
            ..FilterField::default()
        },
    ]
}

pub(super) fn sample() -> Vec<Block> {
    let active = vec![
        FilterClause {
            field: "severity".into(),
            op: FilterOp::Is,
            values: vec!["P1".into(), "P2".into()],
        },
        FilterClause {
            field: "service".into(),
            op: FilterOp::IsNot,
            values: vec!["sandbox".into()],
        },
        FilterClause {
            field: "owner".into(),
            op: FilterOp::Contains,
            values: vec!["mira".into()],
        },
    ];
    vec![Block::Filter(Box::new(
        Filter::new(sample_fields())
            .id("incidents-filter")
            .action("filter-incidents")
            .search(true)
            .placeholder("Search incidents…")
            .count("4 of 27")
            .active(active),
    ))]
}
