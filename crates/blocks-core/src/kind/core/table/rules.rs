use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::expr::{eval, Lit};
use crate::gesture::{Dir, Nudge, Rules, Word};
use crate::kind::Shown;

use super::{Cell, CellValue, Column, ColumnFill, ColumnKind, FillScope, Table, TableRow};

/// What a cell edit gives: the row, the column and the cell's new value.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct CellEdit {
    pub row: String,
    pub column: String,
    pub value: Cell,
}

/// What a table's gesture grabs: one cell to type into, or a row by its handle.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum GridGrab {
    Cell { row: String, column: String },
    Row(String),
}

/// How far a grab reaches: the typed text for a cell, a number of rows for a row.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum GridReach {
    Text(String),
    Rows(i64),
}

/// What a table's gesture gives: one cell's new value, or every row id in the new order.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum GridChange {
    Cell(Box<CellEdit>),
    Order(Vec<String>),
}

const STEPS: [(&str, Dir, bool); 4] = [
    ("Move up", Dir::Up, false),
    ("Move down", Dir::Down, false),
    ("Move to top", Dir::Up, true),
    ("Move to bottom", Dir::Down, true),
];

fn lit(c: &Cell) -> Lit {
    match c.plain() {
        CellValue::Number(n) => Lit::Num(n),
        CellValue::Text(s) => Lit::Str(s),
        CellValue::Label(l) => match l.text {
            Shown::Text(s) => Lit::Str(s),
            Shown::Number(n) => Lit::Num(n),
            _ => Lit::Null,
        },
        CellValue::Points(_) | CellValue::Act(_) => Lit::Null,
        CellValue::Bool(b) => Lit::Bool(b),
    }
}

type Hidden = BTreeMap<String, Vec<String>>;

fn chunks(order: &[String], head: impl Fn(&str) -> bool) -> (Vec<String>, Vec<Vec<String>>) {
    let mut prefix = vec![];
    let mut out: Vec<Vec<String>> = vec![];
    for id in order {
        match out.last_mut() {
            _ if head(id) => out.push(vec![id.clone()]),
            Some(c) => c.push(id.clone()),
            None => prefix.push(id.clone()),
        }
    }
    (prefix, out)
}

impl Table {
    fn row(&self, id: &str) -> Option<&TableRow> {
        self.rows.iter().find(|r| r.id == id)
    }

    fn head(&self, id: &str) -> bool {
        self.row(id).is_some_and(TableRow::is_group)
    }

    fn folded(&self, from: &[String], grab: &str) -> (Vec<String>, Hidden) {
        let mut seen = vec![];
        let mut hid = Hidden::new();
        let mut under: Option<&String> = None;
        for id in from {
            if self.head(id) {
                under = self.row(id).filter(|r| r.is_shut()).map(|_| id);
                seen.push(id.clone());
            } else if let Some(g) = under.filter(|_| id != grab) {
                hid.entry(g.clone()).or_default().push(id.clone());
            } else {
                seen.push(id.clone());
            }
        }
        (seen, hid)
    }

    fn unfolded(seen: Vec<String>, hid: &Hidden) -> Vec<String> {
        let more = |id: &String| hid.get(id).cloned().unwrap_or_default();
        seen.into_iter().flat_map(|id| [vec![id.clone()], more(&id)].concat()).collect()
    }

    pub(crate) fn column(&self, id: &str) -> Option<&Column> {
        self.columns.iter().find(|c| c.id == id)
    }

    /// Whether a column's cells are set through `edit`: `edit`, not worked out by `calc`, and a kind a text, a tick or a pick can give.
    pub fn editable(&self, c: &Column) -> bool {
        let worked = self.calc.as_ref().is_some_and(|m| m.contains_key(&c.id));
        let typed = matches!(
            c.kind,
            ColumnKind::Text
                | ColumnKind::Number
                | ColumnKind::Money
                | ColumnKind::Date
                | ColumnKind::Check
                | ColumnKind::Pick
        );
        c.edit == Some(true) && !worked && typed
    }

    /// Whether a column fills down: editable and not opted out with `fill: false`.
    pub fn fillable(&self, c: &Column) -> bool {
        self.editable(c) && c.fill != Some(ColumnFill::Flag(false))
    }

    /// The fill scope of a fillable column (`"group"` or `"all"`), or `None` when fill-down is off.
    pub fn fill_scope(&self, c: &Column) -> Option<&'static str> {
        self.fillable(c).then_some(if c.fill == Some(ColumnFill::Scope(FillScope::All)) {
            "all"
        } else {
            "group"
        })
    }

    /// Row ids below `row` that filling down `column` writes to, stopping at the next group row unless `fill` is `"all"`.
    pub fn fill_targets(&self, rows: &[TableRow], row: &str, column: &str) -> Vec<String> {
        let Some(col) = self.column(column).filter(|c| self.fillable(c)) else {
            return vec![];
        };
        let Some(at) = rows.iter().position(|r| r.id == row) else {
            return vec![];
        };
        let Some(src) = rows.get(at) else {
            return vec![];
        };
        if src.is_group() || src.fixed == Some(true) || !src.cells.contains_key(column) {
            return vec![];
        }
        let all = col.fill == Some(ColumnFill::Scope(FillScope::All));
        let mut out = vec![];
        let mut shut = false;
        for r in rows.iter().skip(at + 1) {
            if r.is_group() {
                if !all {
                    break;
                }
                shut = r.is_shut();
                continue;
            }
            if shut || r.fixed == Some(true) {
                continue;
            }
            out.push(r.id.clone());
        }
        out
    }

    /// The status line shown while dragging a fill handle over `count` target rows.
    pub fn fill_status(c: &Column, v: &Cell, count: usize, thai: bool) -> String {
        let shown = c.shown(v, thai);
        let noun = if count == 1 { "row" } else { "rows" };
        format!("{shown} → {count} {noun} · release to fill · Escape cancels")
    }

    /// A row's name: a group row's head label, else its first column's cell as drawn, else its id.
    pub fn name(&self, r: &TableRow) -> String {
        if let Some(h) = r.head.as_ref().filter(|h| !h.label.is_empty()) {
            return h.label.clone();
        }
        let first = self.columns.first();
        let shown = first.and_then(|c| Some(c.shown(r.cells.get(&c.id)?, false)));
        shown.filter(|s| !s.is_empty()).unwrap_or_else(|| r.id.clone())
    }

    /// A row with each `calc` column worked out by `expr`, in column order; a group row as it is.
    pub fn worked(&self, r: &TableRow) -> TableRow {
        let mut out = r.clone();
        let Some(calc) = self.calc.as_ref().filter(|_| !r.is_group()) else {
            return out;
        };
        for c in &self.columns {
            let Some(e) = calc.get(&c.id) else { continue };
            let was = out.cells.get(&c.id).cloned();
            let state = out.cells.iter().map(|(k, v)| (k.clone(), lit(v))).collect();
            match eval(e, &state) {
                Lit::Num(n) => out.cells.insert(c.id.clone(), Cell::Number(n).keeping_dress(was.as_ref())),
                Lit::Str(s) => out.cells.insert(c.id.clone(), Cell::Text(s).keeping_dress(was.as_ref())),
                _ => out.cells.remove(&c.id),
            };
        }
        out
    }

    fn order(&self) -> Vec<String> {
        self.rows.iter().map(|r| r.id.clone()).collect()
    }

    fn item_to(&self, from: &[String], grab: &str, to: usize) -> Option<Vec<String>> {
        let mut rest: Vec<String> = from.iter().filter(|i| *i != grab).cloned().collect();
        let to = to.min(rest.len());
        let first = rest.iter().position(|i| self.head(i));
        if first.is_some_and(|g| to <= g) {
            return None;
        }
        rest.insert(to, grab.into());
        Some(rest)
    }

    fn group_to(&self, from: &[String], grab: &str, to: usize) -> Option<Vec<String>> {
        let (mut out, mut all) = chunks(from, |i| self.head(i));
        let at = all.iter().position(|c| c.first().is_some_and(|i| i == grab))?;
        let it = all.remove(at);
        all.insert(to.min(all.len()), it);
        out.extend(all.into_iter().flatten());
        Some(out)
    }

    fn rows_to(&self, from: &[String], grab: &str, rows: i64) -> Option<Vec<String>> {
        let at = i64::try_from(from.iter().position(|i| i == grab)?).ok()?;
        let t = at.saturating_add(rows).max(0);
        if !self.head(grab) {
            return self.item_to(from, grab, usize::try_from(t).ok()?);
        }
        let (prefix, all) = chunks(from, |i| self.head(i));
        let mut start = i64::try_from(prefix.len()).ok()?;
        let mut best = (i64::MAX, 0);
        for (j, c) in all.iter().filter(|c| c.first().is_none_or(|i| i != grab)).enumerate() {
            best = best.min(((start - t).abs(), j));
            start += i64::try_from(c.len()).ok()?;
        }
        let last = all.len().saturating_sub(1);
        best = best.min(((start - t).abs(), last));
        self.group_to(from, grab, best.1)
    }

    fn nudged(&self, from: &[String], grab: &str, by: Nudge) -> Option<Vec<String>> {
        let (up, big) = match by.dir {
            Dir::Up => (true, by.big),
            Dir::Down => (false, by.big),
            Dir::Left | Dir::Right => return None,
        };
        let out = if self.head(grab) {
            let (_, all) = chunks(from, |i| self.head(i));
            let at = all.iter().position(|c| c.first().is_some_and(|i| i == grab))?;
            let to = match (up, big) {
                (true, true) => 0,
                (true, false) => at.checked_sub(1)?,
                (false, true) => all.len().saturating_sub(1),
                (false, false) => at + 1,
            };
            self.group_to(from, grab, to)?
        } else {
            let at = from.iter().position(|i| i == grab)?;
            let to = match (up, big) {
                (true, true) => from.iter().position(|i| self.head(i)).map_or(0, |g| g + 1),
                (true, false) => at.checked_sub(1)?,
                (false, true) => from.len(),
                (false, false) => at + 1,
            };
            self.item_to(from, grab, to)?
        };
        (out != from).then_some(out)
    }

    fn place(&self, grab: &str, order: &[String]) -> String {
        let name = self.row(grab).map_or_else(|| grab.to_string(), |r| self.name(r));
        let at = order.iter().position(|i| i == grab).unwrap_or_default();
        let (_, all) = chunks(order, |i| self.head(i));
        if self.head(grab) {
            let k = all.iter().position(|c| c.first().is_some_and(|i| i == grab));
            return format!("{name}, {} of {}", k.map_or(0, |k| k + 1), all.len());
        }
        let mine = all.iter().find(|c| c.iter().any(|i| i == grab));
        let head = mine.and_then(|c| c.first()).and_then(|g| self.row(g));
        match (mine, head) {
            (Some(c), Some(g)) => {
                let i = c.iter().position(|i| i == grab).unwrap_or_default();
                format!("{name}, {i} of {} in {}", c.len().saturating_sub(1), self.name(g))
            }
            _ => format!("{name}, {} of {}", at + 1, order.len()),
        }
    }
}

impl Rules for Table {
    type Grab = GridGrab;
    type Reach = GridReach;
    type Change = GridChange;

    fn word(&self, grab: &GridGrab) -> Option<Word> {
        let free = |id: &str| self.row(id).filter(|r| r.fixed != Some(true));
        match grab {
            GridGrab::Cell { row, column } => {
                let cell = free(row).and(self.column(column));
                (self.edit.is_some() && cell.is_some_and(|c| self.editable(c))).then_some(Word::Edit)
            }
            GridGrab::Row(id) => (self.reorder.is_some() && free(id).is_some()).then_some(Word::Reorder),
        }
    }

    fn start(&self, grab: &GridGrab) -> Option<GridChange> {
        self.word(grab)?;
        Some(match grab {
            GridGrab::Cell { row, column } => GridChange::Cell(Box::new(CellEdit {
                row: row.clone(),
                column: column.clone(),
                value: self
                    .row(row)?
                    .cells
                    .get(column)
                    .map_or_else(|| Cell::Text(String::new()), |c| Cell::from(c.plain())),
            })),
            GridGrab::Row(_) => GridChange::Order(self.order()),
        })
    }

    fn candidate(&self, grab: &GridGrab, reach: &GridReach) -> Option<GridChange> {
        match (self.start(grab)?, reach) {
            (GridChange::Cell(e), GridReach::Text(t)) => Some(GridChange::Cell(Box::new(CellEdit {
                value: self.column(&e.column)?.parse(t)?,
                ..*e
            }))),
            (GridChange::Order(o), GridReach::Rows(n)) => {
                let GridGrab::Row(id) = grab else { return None };
                let (seen, hid) = self.folded(&o, id);
                let out = self.rows_to(&seen, id, *n)?;
                Some(GridChange::Order(Self::unfolded(out, &hid)))
            }
            _ => None,
        }
    }

    fn nudge(&self, grab: &GridGrab, from: &GridChange, by: Nudge) -> Option<GridChange> {
        self.word(grab)?;
        match (grab, from) {
            (GridGrab::Row(id), GridChange::Order(o)) => {
                let (seen, hid) = self.folded(o, id);
                let out = self.nudged(&seen, id, by)?;
                Some(GridChange::Order(Self::unfolded(out, &hid)))
            }
            _ => None,
        }
    }

    fn steps(&self, grab: &GridGrab) -> Vec<(String, Nudge)> {
        let Some(start) = self.start(grab) else { return vec![] };
        let all = STEPS
            .iter()
            .map(|(name, dir, big)| ((*name).to_string(), Nudge { dir: *dir, big: *big }));
        all.filter(|(_, n)| self.nudge(grab, &start, *n).is_some()).collect()
    }

    fn says(&self, grab: &GridGrab, change: &GridChange) -> String {
        match (grab, change) {
            (GridGrab::Row(id), GridChange::Order(o)) => self.place(id, o),
            (_, GridChange::Cell(e)) => {
                let row = self.row(&e.row).map_or_else(|| e.row.clone(), |r| self.name(r));
                let col = self.column(&e.column);
                let shown = col.map(|c| c.shown(&e.value, false)).unwrap_or_default();
                format!(
                    "{}, {row}, {shown}",
                    col.map_or(e.column.as_str(), |c| c.label.as_str())
                )
            }
            (GridGrab::Cell { .. }, GridChange::Order(_)) => String::new(),
        }
    }
}
