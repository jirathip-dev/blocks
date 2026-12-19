use std::cmp::Ordering;
use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};
use serde_json::Number;

use crate::expr::Expr;
use crate::kind::core::filter::{
    field_from_column, table_matches_clauses, validate_filter_clauses, FilterClause, FilterField, TableFilters,
};
use crate::kind::{
    Act, Block, EmptyState, Era, Fallback, Fit, Gesture, Label, Page, SectionFold, Shown, Tap, Tone,
};

listed! { 28: Table(Table) = "table" }

mod detail;
mod request;
mod rules;
mod sample;
pub use rules::{CellEdit, GridChange, GridGrab, GridReach};
pub(super) use sample::sample;

words!(ColumnKind {
    Text,
    Number,
    Money,
    Date,
    Tone,
    Bar,
    Spark,
    Check,
    Pick,
    Act
});
words!(Align { Start, End });
words!(Total { Sum, Avg, Count });
words!(PhonePart {
    Title,
    Tag,
    Value,
    Meta,
    Hide
});
words!(SortDir { Asc, Desc });
words!(ExportFormat { Csv, Xlsx });
words!(TablePart { Count, Columns, Density });
words!(TablePhone { Cards, Grid });
words!(TableDensity { Default, Compact, Comfortable });
words!(FillScope { Group, All });

/// How an editable column fills down: omitted or `true` within its group (else all rows below), "group", "all", or `false` to opt out.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum ColumnFill {
    Flag(bool),
    Scope(FillScope),
}

impl From<bool> for ColumnFill {
    fn from(b: bool) -> Self {
        Self::Flag(b)
    }
}

impl From<FillScope> for ColumnFill {
    fn from(s: FillScope) -> Self {
        Self::Scope(s)
    }
}

/// A plain table cell value: text (an ISO date's too), a number, a spark column's numbers, a toned label, a check column's tick, or an act column's button.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum CellValue {
    Text(String),
    Number(Number),
    Points(Vec<Number>),
    Label(Label),
    Bool(bool),
    Act(Box<Act>),
}

impl Default for CellValue {
    fn default() -> Self {
        Self::Text(String::new())
    }
}

wire! {
    /// A small badge drawn beside a table cell's value: its text, optional tone and optional tooltip/accessible description `hint`.
    pub struct CellBadge {
        text: String,
        tone: Option<Tone>,
        hint: Option<String>,
    }
}

wire! {
    /// A table cell carrying a value with a small badge drawn after it, a smaller muted `sub` line under it, or both.
    pub struct DressedCell {
        value: CellValue,
        badge: Option<CellBadge>,
        sub: Option<String>,
    }
}

/// A table cell: text (an ISO date's too), a number, a spark column's numbers, a toned label, a check column's tick, an act column's button, or `{ value, badge?, sub? }` carrying a small badge beside the value and a muted line under it; a missing cell is blank.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum Cell {
    Text(String),
    Number(Number),
    Points(Vec<Number>),
    Label(Label),
    Bool(bool),
    Act(Box<Act>),
    Dressed(Box<DressedCell>),
}

impl From<CellValue> for Cell {
    fn from(v: CellValue) -> Self {
        match v {
            CellValue::Text(s) => Self::Text(s),
            CellValue::Number(n) => Self::Number(n),
            CellValue::Points(ps) => Self::Points(ps),
            CellValue::Label(l) => Self::Label(l),
            CellValue::Bool(b) => Self::Bool(b),
            CellValue::Act(a) => Self::Act(a),
        }
    }
}

impl Cell {
    /// The small badge carried by this cell, if any.
    #[must_use]
    pub fn badge(&self) -> Option<&CellBadge> {
        match self {
            Self::Dressed(d) => d.badge.as_ref(),
            _ => None,
        }
    }

    /// The smaller muted line drawn under this cell's value, if any.
    #[must_use]
    pub fn sub(&self) -> Option<&str> {
        match self {
            Self::Dressed(d) => d.sub.as_deref(),
            _ => None,
        }
    }

    /// The cell's plain value, unwrapping a dressed cell.
    #[must_use]
    pub fn plain(&self) -> CellValue {
        match self {
            Self::Text(s) => CellValue::Text(s.clone()),
            Self::Number(n) => CellValue::Number(n.clone()),
            Self::Points(ps) => CellValue::Points(ps.clone()),
            Self::Label(l) => CellValue::Label(l.clone()),
            Self::Bool(b) => CellValue::Bool(*b),
            Self::Act(a) => CellValue::Act(a.clone()),
            Self::Dressed(d) => d.value.clone(),
        }
    }

    /// Keeps `was`'s per-cell badge and sub line on `self` when replacing a cell's value.
    #[must_use]
    pub fn keeping_dress(self, was: Option<&Self>) -> Self {
        match was {
            Some(Self::Dressed(d)) => Self::Dressed(Box::new(DressedCell { value: self.plain(), ..(**d).clone() })),
            _ => self,
        }
    }
}

wire! {
    /// One choice of a pick column: the value a cell holds and sends, and the label it draws.
    pub struct PickOption {
        value: String,
        label: String,
    }
}

wire! {
    /// A table's column: its id, header, kind, a pick column's `options`, how it aligns, formats, totals, sizes, edits, fills down (`fill`) and shows on a phone, a `facet` value filter, a `pin` to an edge and a `highlight` tint over its header, cells and total.
    pub struct Column {
        id: String,
        label: String,
        kind: ColumnKind,
        align: Option<Align>,
        unit: Option<String>,
        digits: Option<u8>,
        currency: Option<String>,
        era: Option<Era>,
        max: Option<Number>,
        tone: Option<Tone>,
        total: Option<Total>,
        sort: Option<bool>,
        hide: Option<bool>,
        width: Option<u16>,
        phone: Option<PhonePart>,
        edit: Option<bool>,
        fill: Option<ColumnFill>,
        options: Option<Vec<PickOption>>,
        facet: Option<bool>,
        pin: Option<Align>,
        highlight: Option<bool>,
    }
}

wire! {
    /// A header band over the columns it names: neighbours in one band share one header cell above theirs.
    pub struct ColumnBand {
        label: String,
        columns: Vec<String>,
    }
}

wire! {
    /// What a table row opens in place right under itself: the `column` whose cell opens it (none: the row itself), whether it is `open` (folded when not), and its blocks; a tap sends `fold` with `{row, column, open}`.
    pub struct RowDetail {
        column: Option<String>,
        open: Option<bool>,
        blocks: Vec<Block>,
    }
}

wire! {
    /// A group row's heading drawn across every column in place of its cells: its label and an optional muted `meta` after it.
    pub struct GroupHead {
        label: String,
        meta: Option<String>,
    }
}

wire! {
    /// One row of a table: its id, its cells by column id, what a tap on it does, whether it stays put, heads a group (that may fold, and may span every column with a `head`), its tint, its estimated cells' column ids and the `detail` it opens in place.
    pub struct TableRow {
        id: String,
        cells: BTreeMap<String, Cell>,
        tap: Option<Tap>,
        fixed: Option<bool>,
        group: Option<bool>,
        head: Option<GroupHead>,
        fold: Option<SectionFold>,
        tone: Option<Tone>,
        estimated: Option<Vec<String>>,
        detail: Option<Vec<RowDetail>>,
    }
}

wire! {
    /// A table's starting order: one column, up or down.
    pub struct TableSort {
        by: String,
        dir: SortDir,
    }
}

wire! {
    /// An action on the ticked rows: it sends `{rows: [ids]}`.
    pub struct BulkAction {
        action: String,
        label: String,
        bad: Option<bool>,
    }
}

wire! {
    /// A table's row select: a tick box per row and its bulk actions.
    pub struct TableSelect {
        actions: Vec<BulkAction>,
    }
}

kind! {
    /// A data table: typed columns, rows by id, sort, filter, totals, row select and export, header bands, pinned columns and row density; a cell may carry `{ value, badge: { text, tone?, hint? } }` (any column kind, editable or not); `hide` drops the rows count, columns or density menu; `phone` `"grid"` keeps the sideways-scrolling grid with its first column fixed on a phone; `virtualize` draws only the rows in view (on by itself past 200 rows), sort, filter, totals and select still over every row.
    pub struct Table {
        id: Option<String>,
        title: Option<String>,
        columns: Vec<Column>,
        rows: Vec<TableRow>,
        sort: Option<TableSort>,
        filter: Option<bool>,
        filters: Option<TableFilters>,
        empty: Option<EmptyState>,
        select: Option<TableSelect>,
        export: Option<Vec<ExportFormat>>,
        edit: Option<Gesture>,
        reorder: Option<Gesture>,
        calc: Option<BTreeMap<String, Expr>>,
        bands: Option<Vec<ColumnBand>>,
        hide: Option<Vec<TablePart>>,
        phone: Option<TablePhone>,
        density: Option<TableDensity>,
        #[serde(rename = "more")]
        next: Option<Page>,
        virtualize: Option<bool>,
    }
}

#[doc(hidden)]
pub const MONTHS: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
#[doc(hidden)]
pub const THAI: [&str; 12] = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
];

pub(crate) fn grouped(v: f64, digits: usize, fixed: bool) -> String {
    let s = format!("{:.*}", digits, v.abs());
    let (int, frac) = s.split_once('.').unwrap_or((&s, ""));
    let frac = if fixed { frac } else { frac.trim_end_matches('0') };
    let mut out = String::new();
    for (i, c) in int.chars().enumerate() {
        if i > 0 && (int.len().saturating_sub(i)) % 3 == 0 {
            out.push(',');
        }
        out.push(c);
    }
    if !frac.is_empty() {
        out.push('.');
        out.push_str(frac);
    }
    if v < 0.0 && out.chars().any(|c| ('1'..='9').contains(&c)) {
        out.insert(0, '-');
    }
    out
}

pub(crate) fn date(iso: &str, be: bool, thai: bool) -> String {
    let mut p = iso.splitn(3, '-').map(|x| x.parse::<u32>().ok());
    let (Some(Some(y)), Some(Some(m)), Some(Some(d))) = (p.next(), p.next(), p.next()) else {
        return iso.into();
    };
    let names = if be && thai { &THAI } else { &MONTHS };
    let month = m.checked_sub(1).and_then(|i| names.get(usize::try_from(i).ok()?));
    let year = if be { y.saturating_add(543) } else { y };
    month.map_or_else(|| iso.into(), |n| format!("{d} {n} {year}"))
}

fn num(c: &Cell) -> Option<f64> {
    match c.plain() {
        CellValue::Number(n) => n.as_f64(),
        _ => None,
    }
}

#[doc(hidden)]
pub fn sign(code: &str) -> Option<&'static str> {
    [("THB", "฿"), ("USD", "$"), ("EUR", "€")]
        .into_iter()
        .find_map(|(c, s)| (c == code).then_some(s))
}

impl Column {
    fn numeric(&self) -> bool {
        matches!(self.kind, ColumnKind::Number | ColumnKind::Money | ColumnKind::Bar)
    }

    /// Whether the cells sit at the end: `align`, else end for number, money and bar.
    pub fn end(&self) -> bool {
        self.align.as_ref().map_or_else(|| self.numeric(), |a| *a == Align::End)
    }

    /// What the header shows after the label: a money column's sign (`THB` is ฿), else `unit`.
    pub fn unit(&self) -> Option<String> {
        if self.kind != ColumnKind::Money {
            return self.unit.clone();
        }
        let code = self.currency.as_deref()?;
        Some(sign(code).unwrap_or(code).into())
    }

    /// A number as the column draws it: en-US grouping to `digits` (2) decimals, every one of them for money, at most that many else.
    pub fn number(&self, v: f64) -> String {
        grouped(v, self.digits.map_or(2, usize::from), self.kind == ColumnKind::Money)
    }

    /// A cell as drawn text; `thai` writes a Buddhist-Era date's month in Thai.
    pub fn shown(&self, c: &Cell, thai: bool) -> String {
        match c.plain() {
            CellValue::Label(l) => match &l.text {
                Shown::Text(s) => s.clone(),
                Shown::Number(n) => n.to_string(),
                Shown::Time(t) => t
                    .label
                    .as_deref()
                    .unwrap_or_default()
                    .replace("{}", "")
                    .replace("{rel}", "")
                    .trim()
                    .into(),
                Shown::Get(_) => String::new(),
            },
            CellValue::Number(n) => self.number(n.as_f64().unwrap_or_default()),
            CellValue::Text(s) if self.kind == ColumnKind::Date => date(&s, self.era == Some(Era::Be), thai),
            CellValue::Text(s) if self.kind == ColumnKind::Pick => self.option(&s).map_or(s, |o| o.label.clone()),
            CellValue::Text(s) => s,
            CellValue::Points(ps) => {
                let each = ps.iter().map(|n| self.number(n.as_f64().unwrap_or_default()));
                each.collect::<Vec<_>>().join(", ")
            }
            CellValue::Bool(b) => (if b { "yes" } else { "no" }).into(),
            CellValue::Act(a) => a.label,
        }
    }

    /// The column's total over `rows`: its word (`avg`, `count`, or none for a sum) and value.
    pub fn total(&self, rows: &[&TableRow]) -> Option<(&'static str, String)> {
        let cells: Vec<&Cell> = rows.iter().filter_map(|r| r.cells.get(&self.id)).collect();
        let vs: Vec<f64> = cells.iter().filter_map(|c| num(c)).collect();
        let sum: f64 = vs.iter().sum();
        match self.total.as_ref()? {
            Total::Count => Some(("count", cells.len().to_string())),
            _ if vs.is_empty() => Some(("", "—".into())),
            Total::Avg => Some((
                "avg",
                grouped(sum / u32::try_from(vs.len()).map_or(f64::MAX, f64::from), 1, false),
            )),
            _ => Some(("", self.number(sum))),
        }
    }

    fn order(&self, a: &Cell, b: &Cell) -> Ordering {
        match (num(a), num(b)) {
            (Some(x), Some(y)) if self.numeric() => x.total_cmp(&y),
            _ => {
                let key = |c: &Cell| match c.plain() {
                    CellValue::Text(s) if self.kind == ColumnKind::Date => s,
                    _ => self.shown(c, false).to_lowercase(),
                };
                key(a).cmp(&key(b))
            }
        }
    }

    /// The option of a pick column whose value is `value`.
    pub fn option(&self, value: &str) -> Option<&PickOption> {
        self.options.iter().flatten().find(|o| o.value == value)
    }

    /// The cell a typed text gives: a number (commas allowed), an ISO date, text, a check's `true`/`false` or a pick's option value; none when the column can't take it.
    pub fn parse(&self, text: &str) -> Option<Cell> {
        match self.kind {
            ColumnKind::Number | ColumnKind::Money => {
                let t: String = text.chars().filter(|c| *c != ',' && !c.is_whitespace()).collect();
                let body = t.strip_prefix(['+', '-']).unwrap_or(&t);
                let (int, frac) = body.split_once('.').unwrap_or((body, ""));
                let digits = |p: &str| p.chars().all(|c| c.is_ascii_digit());
                let ok = !(int.is_empty() && frac.is_empty()) && digits(int) && digits(frac);
                ok.then(|| t.parse::<f64>().ok().and_then(whole).map(Cell::Number))?
            }
            ColumnKind::Date => iso(text.trim()).then(|| Cell::Text(text.trim().into())),
            ColumnKind::Text => Some(Cell::Text(text.into())),
            ColumnKind::Check => match text.trim() {
                "true" => Some(Cell::Bool(true)),
                "false" => Some(Cell::Bool(false)),
                _ => None,
            },
            ColumnKind::Pick => self.option(text.trim()).map(|o| Cell::Text(o.value.clone())),
            _ => None,
        }
    }
}

impl Table {
    /// The rows worked out by `calc`, in `sort` order: stable, items sorted within their group, blank cells last both ways.
    pub fn sorted(&self) -> Vec<TableRow> {
        let rows: Vec<TableRow> = self.rows.iter().map(|r| self.worked(r)).collect();
        let Some(s) = &self.sort else { return rows };
        let Some(c) = self.columns.iter().find(|c| c.id == s.by) else {
            return rows;
        };
        let by = |a: &TableRow, b: &TableRow| match (a.cells.get(&c.id), b.cells.get(&c.id)) {
            (Some(x), Some(y)) if s.dir == SortDir::Desc => c.order(y, x),
            (Some(x), Some(y)) => c.order(x, y),
            (x, y) => x.is_none().cmp(&y.is_none()),
        };
        let mut out = vec![];
        let mut run: Vec<TableRow> = vec![];
        for r in rows {
            if r.is_group() {
                run.sort_by(by);
                out.append(&mut run);
                out.push(r);
            } else {
                run.push(r);
            }
        }
        run.sort_by(by);
        out.append(&mut run);
        out
    }

    /// A group row's subtotal for a column with a `total`: over its items in `rows`, up to the next group row.
    pub fn subtotal(c: &Column, rows: &[TableRow], at: usize) -> Option<(&'static str, String)> {
        let items: Vec<&TableRow> = rows.iter().skip(at + 1).take_while(|r| !r.is_group()).collect();
        c.total(&items)
    }

    /// A bar column's full length: its `max`, else the largest value in all rows (at least 1).
    pub fn bar_max(&self, c: &Column) -> f64 {
        let top = self.rows.iter().filter_map(|r| num(r.cells.get(&c.id)?));
        c.max
            .as_ref()
            .and_then(Number::as_f64)
            .unwrap_or_else(|| top.fold(1.0, f64::max))
    }

    /// Each column's part of a phone row: its `phone`, else a first text title, tone (else pick) tag, act (else totalled number) value.
    pub fn roles(cols: &[&Column]) -> Vec<PhonePart> {
        let mut r: Vec<Option<PhonePart>> = cols.iter().map(|c| c.phone.clone()).collect();
        let has = |r: &[Option<PhonePart>], p: &PhonePart| r.iter().any(|x| x.as_ref() == Some(p));
        let parts = [
            (ColumnKind::Text, PhonePart::Title),
            (ColumnKind::Tone, PhonePart::Tag),
            (ColumnKind::Pick, PhonePart::Tag),
            (ColumnKind::Act, PhonePart::Value),
        ];
        for (kind, part) in parts {
            let free = cols.iter().zip(&r).position(|(c, x)| x.is_none() && c.kind == kind);
            if let (false, Some(i)) = (has(&r, &part), free) {
                r.get_mut(i).into_iter().for_each(|x| *x = Some(part.clone()));
            }
        }
        let nums: Vec<usize> = (0..cols.len())
            .filter(|&i| {
                let c = cols.get(i);
                r.get(i).is_some_and(Option::is_none)
                    && c.is_some_and(|c| matches!(c.kind, ColumnKind::Number | ColumnKind::Money))
            })
            .collect();
        let totalled = nums
            .iter()
            .rev()
            .find(|&&i| cols.get(i).is_some_and(|c| c.total.is_some()));
        if let (false, Some(&i)) = (has(&r, &PhonePart::Value), totalled.or(nums.last())) {
            r.get_mut(i).into_iter().for_each(|x| *x = Some(PhonePart::Value));
        }
        r.into_iter().map(|x| x.unwrap_or(PhonePart::Meta)).collect()
    }

    /// What a client with no table view draws: the title, the first summed column's total, and the item row count.
    pub fn fallback(&self) -> Fallback {
        let worked: Vec<TableRow> = self
            .rows
            .iter()
            .filter(|r| !r.is_group())
            .map(|r| self.worked(r))
            .collect();
        let n = worked.len();
        let rows: Vec<&TableRow> = worked.iter().collect();
        let sum = self.columns.iter().find(|c| c.total == Some(Total::Sum));
        let total = sum.and_then(|c| {
            let (_, v) = c.total(&rows)?;
            Some(format!(
                "total {} {}{v}",
                c.label.to_lowercase(),
                c.unit().unwrap_or_default()
            ))
        });
        let count = format!("{n} row{}", if n == 1 { "" } else { "s" });
        Fallback {
            title: self.title.clone().unwrap_or_else(|| "Table".into()),
            subtitle: Some(total.map_or_else(|| count.clone(), |t| format!("{count} · {t}"))),
            tap: None,
        }
    }
}

/// A table's column layout a view keeps in its store: hidden columns, column order, row density and custom column widths.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct ColumnLayout {
    #[serde(default)]
    pub hidden: Vec<String>,
    #[serde(default)]
    pub order: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub density: Option<TableDensity>,
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub widths: BTreeMap<String, u16>,
}

/// The values a facet filter keeps, by column id; a column with none set keeps every row.
pub type Facets = BTreeMap<String, BTreeSet<String>>;

fn edge(c: &Column) -> u8 {
    match c.pin {
        Some(Align::Start) => 0,
        Some(Align::End) => 2,
        _ => 1,
    }
}

impl Table {
    /// The innermost pinned column id on the start and end edges among `cols`.
    pub fn pin_edges<'a>(cols: &[&'a Column]) -> (Option<&'a str>, Option<&'a str>) {
        let start = cols
            .iter()
            .rev()
            .find(|c| c.pin == Some(Align::Start))
            .map(|c| c.id.as_str());
        let end = cols
            .iter()
            .find(|c| c.pin == Some(Align::End))
            .map(|c| c.id.as_str());
        (start, end)
    }

    /// The table's configured row density, defaulting to `TableDensity::Default`.
    pub fn row_density(&self) -> TableDensity {
        self.density.clone().unwrap_or_default()
    }

    /// Every column in `l`'s order: the first column first, then those `order` names, then the rest as sent.
    pub fn arranged(&self, l: &ColumnLayout) -> Vec<&Column> {
        let rank = |c: &Column| l.order.iter().position(|i| *i == c.id).unwrap_or(usize::MAX);
        let mut all: Vec<(usize, &Column)> = self.columns.iter().enumerate().collect();
        all.sort_by_key(|(i, c)| (*i != 0, rank(c)));
        all.into_iter().map(|(_, c)| c).collect()
    }

    /// The columns a view draws: the first always and the rest unless hidden, in `l`'s order, start pins first and end pins last.
    pub fn laid(&self, l: &ColumnLayout) -> Vec<&Column> {
        let first = self.columns.first().map(|c| c.id.as_str());
        let mut cols: Vec<&Column> = self.arranged(l);
        cols.retain(|c| Some(c.id.as_str()) == first || !l.hidden.contains(&c.id));
        cols.sort_by_key(|c| edge(c));
        cols
    }

    /// `l` with column `id` moved `by` places in the arranged order; the first column stays first.
    pub fn moved(&self, l: &ColumnLayout, id: &str, by: isize) -> ColumnLayout {
        let mut ids: Vec<String> = self.arranged(l).iter().map(|c| c.id.clone()).collect();
        let at = ids.iter().position(|i| i == id);
        let to = at.and_then(|a| a.checked_add_signed(by)).filter(|t| *t > 0 && *t < ids.len());
        if let (Some(a), Some(t), true) = (at, to, at != Some(0)) {
            let it = ids.remove(a);
            ids.insert(t, it);
        }
        ColumnLayout { order: ids, ..l.clone() }
    }

    /// The header bands over `cols`: each run of neighbours in one band is its label and span, a column in none spans one with no label; none without bands.
    pub fn banded(bands: &[ColumnBand], cols: &[&Column]) -> Vec<(Option<String>, usize)> {
        if bands.is_empty() {
            return vec![];
        }
        let of = |c: &Column| bands.iter().find(|b| b.columns.contains(&c.id)).map(|b| b.label.clone());
        let mut out: Vec<(Option<String>, usize)> = vec![];
        for c in cols {
            let band = of(c);
            match out.last_mut() {
                Some((last, n)) if band.is_some() && *last == band => *n += 1,
                _ => out.push((band, 1)),
            }
        }
        out
    }

    /// A facet column's values: each item row's cell as drawn, once, in the column's sort order.
    pub fn facets(&self, c: &Column) -> Vec<String> {
        let mut cells: Vec<&Cell> = self.rows.iter().filter(|r| !r.is_group()).filter_map(|r| r.cells.get(&c.id)).collect();
        cells.sort_by(|a, b| c.order(a, b));
        let mut out: Vec<String> = vec![];
        for s in cells.into_iter().map(|v| c.shown(v, false)) {
            if !out.contains(&s) {
                out.push(s);
            }
        }
        out
    }

    /// Whether a row holds, in each column `chosen` sets values for, one of them as drawn.
    pub fn faceted(&self, r: &TableRow, chosen: &Facets) -> bool {
        chosen.iter().filter(|(_, vs)| !vs.is_empty()).all(|(id, vs)| {
            let c = self.column(id);
            let v = c.and_then(|c| Some(c.shown(r.cells.get(&c.id)?, false)));
            c.is_none() || v.is_some_and(|v| vs.contains(&v))
        })
    }

    /// Structured filter fields derived from `Column.facet == Some(true)` plus optional `Table.filters.fields`.
    #[must_use]
    pub fn filter_fields(&self) -> Vec<FilterField> {
        let extra = self
            .filters
            .as_ref()
            .and_then(|f| f.fields.as_deref())
            .unwrap_or(&[]);
        let mut out: Vec<FilterField> = self
            .columns
            .iter()
            .filter(|c| c.facet == Some(true))
            .filter_map(|c| {
                extra
                    .iter()
                    .find(|f| f.id == c.id)
                    .cloned()
                    .or_else(|| field_from_column(self, c))
            })
            .collect();
        for f in extra {
            if !out.iter().any(|existing| existing.id == f.id) {
                out.push(f.clone());
            }
        }
        out
    }

    /// Whether a row matches every active structured filter clause.
    #[must_use]
    pub fn matches_clauses(&self, r: &TableRow, active: &[FilterClause]) -> bool {
        if active.is_empty() {
            return true;
        }
        let fields = self.filter_fields();
        table_matches_clauses(self, r, &fields, active)
    }

    /// Whether a row matches both the free-text search `query` and all `active` structured filter clauses.
    #[must_use]
    pub fn matches(&self, r: &TableRow, active: &[FilterClause], query: &str, thai: bool) -> bool {
        if !self.matches_clauses(r, active) {
            return false;
        }
        let words: Vec<String> = query.split_whitespace().map(str::to_lowercase).collect();
        if words.is_empty() {
            return true;
        }
        let line: String = self
            .columns
            .iter()
            .filter_map(|c| r.cells.get(&c.id).map(|v| c.shown(v, thai).to_lowercase()))
            .collect::<Vec<_>>()
            .join(" ");
        words.iter().all(|w| line.contains(w.as_str()))
    }

    /// Live matching row counts for each option of `field`, applying all other active clauses and `query`.
    #[must_use]
    pub fn facet_counts(
        &self,
        field: &FilterField,
        active: &[FilterClause],
        query: &str,
        thai: bool,
    ) -> BTreeMap<String, usize> {
        let mut counts = BTreeMap::new();
        let Some(col) = self.column(&field.id) else {
            return counts;
        };
        let others: Vec<FilterClause> = active.iter().filter(|c| c.field != field.id).cloned().collect();
        for r in self.rows.iter().filter(|r| !r.is_group()) {
            let worked = self.worked(r);
            if !self.matches(&worked, &others, query, thai) {
                continue;
            }
            let Some(cell) = worked.cells.get(&col.id) else {
                continue;
            };
            let key = match (&col.kind, cell.plain()) {
                (ColumnKind::Pick, CellValue::Text(s)) => s,
                _ => col.shown(cell, false),
            };
            *counts.entry(key).or_insert(0) += 1;
        }
        counts
    }
}

pub(crate) fn whole(f: f64) -> Option<Number> {
    format!("{f}")
        .parse::<i64>()
        .map_or_else(|_| Number::from_f64(f), |i| Some(i.into()))
}

pub(crate) fn iso(s: &str) -> bool {
    let p: Vec<&str> = s.split('-').collect();
    let digits = |x: &&str, n: usize| x.len() == n && x.chars().all(|c| c.is_ascii_digit());
    matches!(p.as_slice(), [y, m, d] if digits(y, 4) && digits(m, 2) && digits(d, 2))
}

impl TableRow {
    /// Whether the row heads a group: the item rows after it, up to the next group row, are its items.
    pub fn is_group(&self) -> bool {
        self.group == Some(true)
    }

    /// Whether the row is a group row folded shut: only it is drawn, not its items.
    pub fn is_shut(&self) -> bool {
        self.is_group() && self.fold.as_ref().is_some_and(|f| !f.open)
    }

    /// Whether the cell in a column is marked an estimate.
    pub fn is_estimated(&self, column: &str) -> bool {
        self.estimated.iter().flatten().any(|c| c == column)
    }
}

impl Table {
    /// Whether the table draws `part` of its bar: not in `hide`.
    pub fn shows(&self, part: &TablePart) -> bool {
        !self.hide.iter().flatten().any(|p| p == part)
    }

    fn unfit(&self) -> Option<String> {
        let f = self.filters.as_ref()?;
        if let Some(extra) = &f.fields {
            let mut ids = BTreeSet::new();
            for field in extra {
                if !ids.insert(field.id.as_str()) {
                    return Some(format!("two filter fields with the id {}", field.id));
                }
            }
        }
        validate_filter_clauses(&self.filter_fields(), f.active.as_deref().unwrap_or(&[]))
    }
}

impl Fit for Table {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}
