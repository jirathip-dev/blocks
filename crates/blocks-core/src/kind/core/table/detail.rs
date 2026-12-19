use std::collections::{BTreeMap, BTreeSet};

use serde_json::{Map, Value};

use super::{Cell, Column, ColumnKind, RowDetail, Table, TableRow, Total};
use crate::kind::{Block, Fields, Gesture};

impl RowDetail {
    /// Whether the detail draws open: `open`, else folded.
    pub fn is_open(&self) -> bool {
        self.open == Some(true)
    }

    /// What a tap on the detail's toggle sends with `fold`: the row, the column when a cell opens it, and the other state.
    pub fn flip(&self, row: &str) -> Map<String, Value> {
        let mut v = Map::from_iter([("row".into(), Value::String(row.into()))]);
        v.extend(self.column.clone().map(|c| ("column".into(), Value::String(c))));
        v.insert("open".into(), Value::Bool(!self.is_open()));
        v
    }
}

impl TableRow {
    /// The detail a cell in `column` opens, or the row's own with none.
    pub fn detail_of(&self, column: Option<&str>) -> Option<&RowDetail> {
        self.detail.iter().flatten().find(|d| d.column.as_deref() == column)
    }

    /// The details drawn open right under the row, in the order sent.
    pub fn opened(&self) -> impl Iterator<Item = &RowDetail> {
        self.detail.iter().flatten().filter(|d| d.is_open())
    }
}

fn list(v: Option<&Value>) -> impl Iterator<Item = &Value> {
    v.and_then(Value::as_array).into_iter().flatten()
}

impl Table {
    pub(crate) fn stray(o: &Fields) -> Option<String> {
        let text = |v: &Value, k: &str| v.get(k).and_then(Value::as_str).map(str::to_owned);
        let cols: BTreeSet<String> = list(o.get("columns")).filter_map(|c| text(c, "id")).collect();
        for r in list(o.get("rows")) {
            let id = text(r, "id").unwrap_or_default();
            if r.get("head").is_some_and(|h| !h.is_null()) && r.get("group") != Some(&Value::Bool(true)) {
                return Some(format!("row {id} has a head but is not a group row"));
            }
            let mut seen = BTreeSet::new();
            for d in list(r.get("detail")) {
                let col = text(d, "column");
                if r.get("group") == Some(&Value::Bool(true)) {
                    return Some(format!("group row {id} opens a detail"));
                }
                if let Some(c) = col.as_deref().filter(|c| !cols.contains(*c)) {
                    return Some(format!("row {id} opens a detail on no column {c}"));
                }
                if !seen.insert(col) {
                    return Some(format!("row {id} opens two details on one place"));
                }
            }
        }
        None
    }
}

fn col(id: &str, label: &str, kind: ColumnKind) -> Column {
    Column {
        id: id.into(),
        label: label.into(),
        kind,
        ..Column::default()
    }
}

fn baht(id: &str, label: &str) -> Column {
    Column {
        currency: Some("THB".into()),
        digits: Some(0),
        total: Some(Total::Sum),
        ..col(id, label, ColumnKind::Money)
    }
}

fn jobs(id: &str, rows: &[(&str, &str, u32, u32, u32)]) -> Block {
    let columns = vec![
        col("job", "Job", ColumnKind::Text),
        col("customer", "Customer", ColumnKind::Text),
        baht("amount", "Amount"),
        Column {
            unit: Some("%".into()),
            digits: Some(0),
            ..col("margin", "Est. margin", ColumnKind::Number)
        },
        Column {
            unit: Some("%".into()),
            digits: Some(1),
            edit: Some(true),
            ..col("rate", "Rate", ColumnKind::Number)
        },
        baht("commission", "Commission"),
    ];
    let row = |&(job, customer, amount, margin, tenths): &(&str, &str, u32, u32, u32)| TableRow {
        id: job.into(),
        cells: BTreeMap::from([
            ("job".to_string(), Cell::Text(job.into())),
            ("customer".into(), Cell::Text(customer.into())),
            ("amount".into(), Cell::Number(amount.into())),
            ("margin".into(), Cell::Number(margin.into())),
            ("rate".into(), Cell::Number(super::whole(f64::from(tenths) / 10.0).unwrap_or_else(|| 0.into()))),
            ("commission".into(), Cell::Number((amount * tenths / 1000).into())),
        ]),
        estimated: Some(vec!["margin".into()]),
        ..TableRow::default()
    };
    let edit = Gesture {
        action: "set-rate".into(),
        name: "cell".into(),
        enabled: None,
    };
    let table = Table::new(columns, rows.iter().map(row).collect::<Vec<_>>()).id(id).title("Jobs").edit(edit);
    Block::Table(Box::new(table))
}

fn person(id: &str, name: &str, sums: [u32; 3], detail: Vec<super::RowDetail>) -> TableRow {
    let [sold, invoiced, received] = sums;
    TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("person".to_string(), Cell::Text(name.into())),
            ("sold".into(), Cell::Number(sold.into())),
            ("invoiced".into(), Cell::Number(invoiced.into())),
            ("received".into(), Cell::Number(received.into())),
        ]),
        detail: Some(detail),
        ..TableRow::default()
    }
}

fn figure(column: &str, open: bool, blocks: Vec<Block>) -> RowDetail {
    RowDetail {
        column: Some(column.into()),
        open: open.then_some(true),
        blocks,
    }
}

pub(super) fn commission() -> Block {
    let somchai = [("J-1042", "Siam Paints", 960_000, 32, 25), ("J-1047", "Chao Phraya Foods", 600_000, 28, 20)];
    let nattaya = [("J-1051", "Lanna Hotels", 720_000, 30, 25)];
    let arthit = [("J-1060", "Isan Solar", 480_000, 22, 20)];
    let rows = vec![
        person(
            "somchai",
            "Somchai P.",
            [1_560_000, 1_200_000, 960_000],
            vec![
                figure("sold", false, vec![jobs("somchai-sold", &somchai)]),
                figure("invoiced", true, vec![jobs("somchai-invoiced", &somchai)]),
            ],
        ),
        person(
            "nattaya",
            "Nattaya K.",
            [720_000, 720_000, 360_000],
            vec![figure("invoiced", false, vec![jobs("nattaya-invoiced", &nattaya)])],
        ),
        person(
            "arthit",
            "Arthit W.",
            [480_000, 0, 0],
            vec![RowDetail {
                blocks: vec![jobs("arthit-jobs", &arthit)],
                ..RowDetail::default()
            }],
        ),
    ];
    let columns = vec![
        col("person", "Person", ColumnKind::Text),
        baht("sold", "Sold"),
        Column {
            highlight: Some(true),
            ..baht("invoiced", "Invoiced")
        },
        baht("received", "Received"),
    ];
    let table = Table::new(columns, rows).id("commission").title("Commission · November");
    Block::Table(Box::new(table))
}
