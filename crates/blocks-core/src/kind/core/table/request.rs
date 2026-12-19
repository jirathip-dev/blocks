use std::collections::BTreeMap;

use super::{Cell, CellValue, Column, ColumnKind, DressedCell, GroupHead, PhonePart, Table, TableRow, Total};
use crate::kind::Block;

fn col(id: &str, label: &str, kind: ColumnKind) -> Column {
    Column {
        id: id.into(),
        label: label.into(),
        kind,
        ..Column::default()
    }
}

fn under(value: &str, sub: &str) -> Cell {
    Cell::Dressed(Box::new(DressedCell {
        value: CellValue::Text(value.into()),
        badge: None,
        sub: Some(sub.into()),
    }))
}

fn group(id: &str, label: &str, code: &str) -> TableRow {
    TableRow {
        id: id.into(),
        group: Some(true),
        head: Some(GroupHead {
            label: label.into(),
            meta: Some(code.into()),
        }),
        ..TableRow::default()
    }
}

fn line(id: &str, name: Cell, costed: &str, other: u32, amount: u32) -> TableRow {
    TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("line".to_string(), name),
            ("costed".into(), under(costed, &format!("Already on other PRs: {other}"))),
            ("amount".into(), Cell::Number(amount.into())),
        ]),
        ..TableRow::default()
    }
}

pub(super) fn request() -> Block {
    let columns = vec![
        col("line", "Line", ColumnKind::Text),
        Column {
            phone: Some(PhonePart::Meta),
            ..col("costed", "Costed", ColumnKind::Text)
        },
        Column {
            currency: Some("THB".into()),
            total: Some(Total::Sum),
            ..col("amount", "Amount", ColumnKind::Money)
        },
    ];
    let rows = vec![
        group("g1", "1. Air compressor", "L100305"),
        line("l1", under("Compressor hire", "Site B, night shift"), "1u × 1mo = 1 unit-month", 0, 18_000),
        line("l2", Cell::Text("Hose kit".into()), "2u × 1mo = 2 unit-months", 1, 2_400),
        group("g2", "2. Gas detector", "L100306"),
        line("l3", under("Four-gas detector", "Calibrated before handover"), "1u × 1mo = 1 unit-month", 0, 3_500),
    ];
    let table = Table::new(columns, rows).id("request").title("Request lines");
    Block::Table(Box::new(table))
}
