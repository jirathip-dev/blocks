use std::collections::BTreeMap;

use super::{
    Align, BulkAction, Cell, CellBadge, DressedCell, CellValue, Column, ColumnBand, ColumnKind, ExportFormat,
    FillScope, PhonePart, PickOption, SortDir, Table, TablePart, TableRow, TableSelect, TableSort, Total,
};
use crate::expr::{Expr, Lit};
use crate::kind::{Act, Block, Confirm, Era, Gesture, Label, Page, SectionFold, Tap, Tone};

fn invoice(id: &str, client: &str, status: Cell, due: Option<&str>, late: Option<u32>, amount: u32) -> TableRow {
    let mut cells = std::collections::BTreeMap::from([
        ("inv".to_string(), Cell::Text(id.into())),
        ("client".into(), Cell::Text(client.into())),
        ("status".into(), status),
        ("amount".into(), Cell::Number(amount.into())),
    ]);
    cells.extend(due.map(|d| ("due".into(), Cell::Text(d.into()))));
    cells.extend(late.map(|l| ("late".into(), Cell::Number(l.into()))));
    TableRow {
        id: id.into(),
        cells,
        tap: Some(Tap {
            open: Some(format!("/invoice/{id}")),
            ..Tap::default()
        }),
        ..TableRow::default()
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

fn columns() -> Vec<Column> {
    vec![
        Column {
            phone: Some(PhonePart::Meta),
            ..col("inv", "Invoice", ColumnKind::Text)
        },
        Column {
            width: Some(18),
            phone: Some(PhonePart::Title),
            ..col("client", "Client", ColumnKind::Text)
        },
        col("status", "Status", ColumnKind::Tone),
        Column {
            era: Some(Era::Be),
            ..col("due", "Due", ColumnKind::Date)
        },
        Column {
            unit: Some("days".into()),
            tone: Some(Tone::Warn),
            max: Some(60.into()),
            digits: Some(0),
            ..col("late", "Overdue", ColumnKind::Bar)
        },
        Column {
            currency: Some("THB".into()),
            total: Some(Total::Sum),
            ..col("amount", "Amount", ColumnKind::Money)
        },
    ]
}

fn markup() -> Vec<Column> {
    let col = |id: &str, label: &str, kind: ColumnKind, edit: bool| Column {
        id: id.into(),
        label: label.into(),
        kind,
        edit: edit.then_some(true),
        ..Column::default()
    };
    let money = |id: &str, label: &str, edit: bool| Column {
        currency: Some("THB".into()),
        total: (!edit).then_some(Total::Sum),
        ..col(id, label, ColumnKind::Money, edit)
    };
    vec![
        Column {
            width: Some(22),
            ..col("name", "Item", ColumnKind::Text, true)
        },
        Column {
            digits: Some(0),
            ..col("qty", "Qty", ColumnKind::Number, true)
        },
        Column {
            phone: Some(PhonePart::Meta),
            ..money("price", "Unit cost", true)
        },
        col("mult", "Mult", ColumnKind::Number, true),
        money("cost", "Cost", false),
        Column {
            unit: Some("%".into()),
            digits: Some(1),
            ..col("margin", "Margin", ColumnKind::Number, true)
        },
        money("sell", "Price", false),
        money("final", "Final", false),
    ]
}

fn item(id: &str, name: &str, n: [f64; 5]) -> TableRow {
    let [qty, price, mult, margin, fin] =
        n.map(|v| Cell::Number(serde_json::from_str(&v.to_string()).unwrap_or(0.into())));
    let cells = [
        ("qty", qty),
        ("price", price),
        ("mult", mult),
        ("margin", margin),
        ("final", fin),
    ];
    let mut cells: std::collections::BTreeMap<String, Cell> = cells.map(|(k, v)| (k.to_string(), v)).into();
    cells.insert("name".into(), Cell::Text(name.into()));
    TableRow {
        id: id.into(),
        cells,
        ..TableRow::default()
    }
}

fn grid() -> Block {
    let group = |id: &str, name: &str| TableRow {
        id: id.into(),
        cells: [("name".to_string(), Cell::Text(name.into()))].into(),
        group: Some(true),
        ..TableRow::default()
    };
    let own = |row: TableRow, open: bool, margin: u32, fin: u32| TableRow {
        cells: [
            ("margin".to_string(), Cell::Number(margin.into())),
            ("final".into(), Cell::Number(fin.into())),
        ]
        .into_iter()
        .chain(row.cells.clone())
        .collect(),
        fold: Some(SectionFold { open }),
        ..row
    };
    let get = |k: &str| Expr::Get(k.into());
    let cost = Expr::Mul(Box::new([Expr::Mul(Box::new([get("qty"), get("price")])), get("mult")]));
    let share = Expr::Div(Box::new([get("margin"), Expr::Lit(Lit::Num(100.into()))]));
    let keep = Expr::Sub(Box::new([Expr::Lit(Lit::Num(1.into())), share]));
    let sell = Expr::Div(Box::new([get("cost"), keep]));
    let rows = vec![
        own(group("g-pipe", "Pipework"), true, 20, 26_500),
        item("p1", "Steel pipe 2in, sch 40", [40.0, 410.0, 1.05, 18.0, 21_000.0]),
        TableRow {
            estimated: Some(vec!["price".into()]),
            ..item("p2", "Elbow 2in 90°", [24.0, 95.0, 1.05, 22.0, 3_100.0])
        },
        own(group("g-valve", "Valves"), false, 15, 36_000),
        item("v1", "Gate valve 3in", [4.0, 4_200.0, 1.1, 15.0, 21_800.0]),
        item("v2", "Ball valve 2in", [6.0, 1_650.0, 1.1, 15.0, 12_800.0]),
        group("g-lab", "Labour"),
        item("l1", "Fitter, day", [6.0, 2_400.0, 1.0, 25.0, 19_200.0]),
        TableRow {
            fixed: Some(true),
            ..item("l2", "Transport, by weight", [1.0, 5_600.0, 1.0, 0.0, 5_600.0])
        },
    ];
    let gesture = |action: &str, name: &str| Gesture {
        action: action.into(),
        name: name.into(),
        enabled: None,
    };
    let table = Table::new(markup(), rows)
        .id("grid")
        .title("Mark-up · K-12 tower")
        .calc(
            [("cost".to_string(), cost), ("sell".to_string(), sell)]
                .into_iter()
                .collect::<std::collections::BTreeMap<_, _>>(),
        )
        .edit(gesture("set-cell", "cell"))
        .reorder(gesture("order", "rows"));
    Block::Table(Box::new(table))
}

fn paged() -> Block {
    let hours = Column {
        total: Some(Total::Sum),
        ..col("hours", "Hours", ColumnKind::Number)
    };
    let columns = vec![
        col("req", "Request", ColumnKind::Text),
        col("who", "Employee", ColumnKind::Text),
        col("status", "Status", ColumnKind::Tone),
        hours,
    ];
    let row = |id: &str, who: &str, status: &str, tone: Tone, hours: u32| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("req".to_string(), Cell::Text(id.into())),
            ("who".into(), Cell::Text(who.into())),
            (
                "status".into(),
                Cell::Label(Label {
                    text: status.into(),
                    tone: Some(tone),
                    ..Label::default()
                }),
            ),
            ("hours".into(), Cell::Number(hours.into())),
        ]),
        ..TableRow::default()
    };
    let rows = vec![
        row("OT-2400", "Somchai P.", "pending", Tone::Warn, 2),
        row("OT-2399", "Nattaya K.", "pending", Tone::Warn, 3),
        row("OT-2398", "Arthit W.", "approved", Tone::Ok, 4),
        row("OT-2397", "Wanida T.", "rejected", Tone::Bad, 2),
    ];
    let more = Page {
        action: "ot-more".into(),
        cursor: "c:2397".into(),
    };
    let table = Table::new(columns, rows).id("ot").title("OT requests").next(more);
    Block::Table(Box::new(table))
}

fn invoices() -> Vec<TableRow> {
    let label = |text: &str, tone: Tone| {
        Cell::Label(Label {
            text: text.into(),
            tone: Some(tone),
            ..Label::default()
        })
    };
    vec![
        invoice(
            "INV-0133",
            "Orchard Lane Clinic",
            label("overdue", Tone::Warn),
            Some("2026-10-18"),
            Some(32),
            48_750,
        ),
        invoice(
            "INV-0136",
            "Bluepeak Logistics",
            label("disputed", Tone::Bad),
            Some("2026-11-05"),
            Some(14),
            31_500,
        ),
        invoice(
            "INV-0138",
            "Saffron & Salt",
            label("sent", Tone::Done),
            Some("2026-11-19"),
            None,
            18_000,
        ),
        invoice(
            "INV-0139",
            "Tidewater Bakery",
            label("paid", Tone::Ok),
            Some("2026-11-26"),
            None,
            15_000,
        ),
        invoice(
            "INV-0143",
            "Moss Hill School",
            label("draft", Tone::Mute),
            None,
            None,
            13_500,
        ),
    ]
}

fn table() -> Block {
    let bulk = |action: &str, label: &str, bad: Option<bool>| BulkAction {
        action: action.into(),
        label: label.into(),
        bad,
    };
    let select = TableSelect {
        actions: vec![bulk("remind", "send reminder", None), bulk("void", "void", Some(true))],
    };
    let table = Table::new(columns(), invoices())
        .id("invoices")
        .title("Invoices")
        .sort(TableSort {
            by: "due".into(),
            dir: SortDir::Asc,
        })
        .empty("No invoices yet.")
        .select(select)
        .export(vec![ExportFormat::Csv, ExportFormat::Xlsx]);
    Block::Table(Box::new(table))
}

fn trend() -> Block {
    let columns = vec![
        col("account", "Account", ColumnKind::Text),
        Column {
            currency: Some("THB".into()),
            ..col("balance", "Balance", ColumnKind::Money)
        },
        Column {
            tone: Some(Tone::Ok),
            ..col("trend", "Last 6 months", ColumnKind::Spark)
        },
    ];
    let row = |id: &str, name: &str, balance: u32, trend: &[u32]| {
        let mut cells = BTreeMap::from([
            ("account".to_string(), Cell::Text(name.into())),
            ("balance".into(), Cell::Number(balance.into())),
        ]);
        let points = Cell::Points(trend.iter().map(|&v| v.into()).collect());
        cells.extend((!trend.is_empty()).then(|| ("trend".to_string(), points)));
        TableRow {
            id: id.into(),
            cells,
            ..TableRow::default()
        }
    };
    let rows = vec![
        row("cash", "Cash at bank", 412_300, &[280, 310, 295, 350, 390, 412]),
        row("ar", "Receivables", 126_750, &[160, 150, 171, 140, 131, 127]),
        row("stock", "Inventory", 88_000, &[88, 88, 88, 88, 88, 88]),
        row("loan", "Owner loan", 50_000, &[]),
    ];
    Block::Table(Box::new(Table::new(columns, rows).id("trend").title("Balances")))
}

fn needs() -> Block {
    let check = |id: &str, label: &str| Column {
        edit: Some(true),
        ..col(id, label, ColumnKind::Check)
    };
    let columns = vec![
        col("doc", "Document", ColumnKind::Text),
        check("rigger", "Rigger ×1"),
        check("welder", "Welder ×2"),
        check("lead", "Site lead ×1"),
    ];
    let row = |id: &str, name: &str, ticks: [Option<bool>; 3]| {
        let mut cells = BTreeMap::from([("doc".to_string(), Cell::Text(name.into()))]);
        let ids = ["rigger", "welder", "lead"].into_iter();
        cells.extend(ids.zip(ticks).filter_map(|(k, t)| Some((k.to_string(), Cell::Bool(t?)))));
        TableRow {
            id: id.into(),
            cells,
            ..TableRow::default()
        }
    };
    let rows = vec![
        row("id", "National ID", [Some(true), Some(true), Some(true)]),
        row("med", "Medical check", [Some(true), Some(false), Some(true)]),
        row("height", "Work at height card", [Some(true), Some(false), None]),
        row("weld", "Welding licence", [Some(false), Some(true), Some(false)]),
    ];
    let edit = Gesture {
        action: "set-need".into(),
        name: "cell".into(),
        enabled: None,
    };
    let table = Table::new(columns, rows).id("requirements").title("Requirements").edit(edit);
    Block::Table(Box::new(table))
}

fn lines() -> Block {
    let pick = |id: &str, label: &str, options: &[(&str, &str)]| Column {
        edit: Some(true),
        options: Some(
            options
                .iter()
                .map(|(value, label)| PickOption {
                    value: (*value).into(),
                    label: (*label).into(),
                })
                .collect(),
        ),
        ..col(id, label, ColumnKind::Pick)
    };
    let columns = vec![
        col("item", "Item", ColumnKind::Text),
        Column {
            edit: Some(true),
            digits: Some(0),
            ..col("qty", "Qty", ColumnKind::Number)
        },
        pick("unit", "Unit", &[("pc", "piece"), ("m", "metre"), ("day", "day")]),
        Column {
            edit: Some(true),
            ..col("rate", "Rate", ColumnKind::Number)
        },
        pick("ccy", "Currency", &[("THB", "Thai baht"), ("USD", "US dollar"), ("EUR", "Euro")]),
    ];
    let row = |id: &str, item: &str, qty: u32, unit: &str, rate: u32, ccy: &str| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("item".to_string(), Cell::Text(item.into())),
            ("qty".into(), Cell::Number(qty.into())),
            ("unit".into(), Cell::Text(unit.into())),
            ("rate".into(), Cell::Number(rate.into())),
            ("ccy".into(), Cell::Text(ccy.into())),
        ]),
        ..TableRow::default()
    };
    let rows = vec![
        row("pipe", "Steel pipe 2in", 40, "m", 410, "THB"),
        row("valve", "Gate valve 3in", 4, "pc", 120, "USD"),
        row("crane", "Crane hire", 2, "day", 900, "EUR"),
        row("fitter", "Fitter", 6, "day", 2_400, "THB"),
    ];
    let edit = Gesture {
        action: "set-line".into(),
        name: "cell".into(),
        enabled: None,
    };
    let table = Table::new(columns, rows).id("lines").title("Costing lines").edit(edit);
    Block::Table(Box::new(table))
}

const MONTH_IDS: [&str; 12] = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

fn budget() -> Block {
    let money = |id: &str, label: &str| Column {
        currency: Some("THB".into()),
        total: Some(Total::Sum),
        ..col(id, label, ColumnKind::Money)
    };
    let mut columns = vec![
        Column {
            pin: Some(Align::Start),
            ..col("line", "Line", ColumnKind::Text)
        },
        Column {
            facet: Some(true),
            ..col("dept", "Department", ColumnKind::Text)
        },
        Column {
            facet: Some(true),
            ..col("status", "Status", ColumnKind::Tone)
        },
    ];
    columns.extend(MONTH_IDS.iter().zip(super::MONTHS).map(|(id, label)| money(id, label)));
    columns.push(Column {
        pin: Some(Align::End),
        currency: Some("THB".into()),
        total: Some(Total::Sum),
        ..col("year", "Year", ColumnKind::Money)
    });
    let quarter = |label: &str, at: usize| ColumnBand {
        label: label.into(),
        columns: MONTH_IDS.iter().skip(at).take(3).map(|m| (*m).to_string()).collect(),
    };
    let rows = budget_rows();
    let bands = vec![quarter("Q1", 0), quarter("Q2", 3), quarter("Q3", 6), quarter("Q4", 9)];
    let table = Table::new(columns, rows).id("budget").title("Budget 2027").bands(bands);
    Block::Table(Box::new(table))
}

fn budget_rows() -> Vec<TableRow> {
    let label = |text: &str, tone: Tone| {
        Cell::Label(Label {
            text: text.into(),
            tone: Some(tone),
            ..Label::default()
        })
    };
    let row = |id: &str, line: &str, dept: &str, status: Cell, base: u32| {
        let mut cells = BTreeMap::from([
            ("line".to_string(), Cell::Text(line.into())),
            ("dept".into(), Cell::Text(dept.into())),
            ("status".into(), status),
            ("year".into(), Cell::Number((base * 12 + 66).into())),
        ]);
        cells.extend((0u32..).zip(MONTH_IDS).map(|(i, m)| (m.to_string(), Cell::Number((base + i).into()))));
        TableRow {
            id: id.into(),
            cells,
            ..TableRow::default()
        }
    };
    vec![
        row("rent", "Office rent", "Admin", label("on plan", Tone::Ok), 85_000),
        row("payroll", "Payroll", "People", label("on plan", Tone::Ok), 640_000),
        row("cloud", "Cloud hosting", "Engineering", label("over", Tone::Bad), 120_000),
        row("ads", "Search ads", "Marketing", label("under", Tone::Warn), 95_000),
        row("travel", "Travel", "Sales", label("over", Tone::Bad), 40_000),
        row("laptops", "Laptops", "Engineering", label("on plan", Tone::Ok), 60_000),
    ]
}

fn costs() -> Block {
    let money = |id: &str, label: &str| Column {
        currency: Some("THB".into()),
        total: Some(Total::Sum),
        ..col(id, label, ColumnKind::Money)
    };
    let columns = vec![
        col("code", "Cost code", ColumnKind::Text),
        money("budget", "Budget"),
        money("actual", "Actual"),
    ];
    let row = |id: &str, name: &str, budget: u32, actual: u32| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("code".to_string(), Cell::Text(name.into())),
            ("budget".into(), Cell::Number(budget.into())),
            ("actual".into(), Cell::Number(actual.into())),
        ]),
        ..TableRow::default()
    };
    let rows = vec![
        row("c100", "100 · Site prep", 120_000, 98_500),
        TableRow {
            tone: Some(Tone::Warn),
            ..row("c200", "200 · Structure", 860_000, 912_400)
        },
        TableRow {
            estimated: Some(vec!["actual".into()]),
            ..row("c300", "300 · MEP", 540_000, 402_000)
        },
        row("c400", "400 · Finishes", 310_000, 120_500),
    ];
    let table = Table::new(columns, rows)
        .id("costs")
        .title("Cost by code")
        .hide(vec![TablePart::Count, TablePart::Columns]);
    Block::Table(Box::new(table))
}

fn matrix() -> Block {
    let metric = |id: &str, label: &str| Column {
        unit: Some("°C".into()),
        digits: Some(2),
        ..col(id, label, ColumnKind::Number)
    };
    let columns = vec![
        Column {
            align: Some(Align::Start),
            unit: Some("°C".into()),
            digits: Some(1),
            ..col("wb", "Wet bulb", ColumnKind::Number)
        },
        metric("f90", "Design 90% flow"),
        metric("f100", "Design 100% flow"),
        metric("f110", "Design 110% flow"),
    ];
    let n = |v: f64| Cell::Number(serde_json::from_str(&v.to_string()).unwrap_or(0.into()));
    let warn = |text: &str| {
        Cell::Label(Label {
            text: text.into(),
            tone: Some(Tone::Warn),
            ..Label::default()
        })
    };
    let row = |id: &str, wb: f64, f90: Cell, f100: Cell, f110: Cell| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("wb".to_string(), n(wb)),
            ("f90".into(), f90),
            ("f100".into(), f100),
            ("f110".into(), f110),
        ]),
        ..TableRow::default()
    };
    let rows = vec![
        row("wb24", 24.0, n(26.8), n(27.6), n(28.35)),
        row("wb26", 26.0, warn("~26.65"), n(29.1), n(29.85)),
        row("wb28", 28.0, n(30.4), n(31.05), n(31.7)),
        row("wb30", 30.0, n(32.15), n(32.75), n(33.3)),
    ];
    let table = Table::new(columns, rows)
        .id("matrix")
        .title("Cold-water curve")
        .filter(false)
        .hide(vec![TablePart::Count, TablePart::Columns])
        .phone(super::TablePhone::Grid);
    Block::Table(Box::new(table))
}

fn facet_bar() -> Block {
    let facet = |c: Column| Column { facet: Some(true), ..c };
    let columns = vec![
        Column { phone: Some(PhonePart::Meta), ..col("inv", "Invoice", ColumnKind::Text) },
        Column { width: Some(18), phone: Some(PhonePart::Title), ..col("client", "Client", ColumnKind::Text) },
        facet(col("dept", "Department", ColumnKind::Text)),
        facet(col("status", "Status", ColumnKind::Tone)),
        facet(Column { era: Some(Era::Be), ..col("due", "Due", ColumnKind::Date) }),
        facet(Column { currency: Some("THB".into()), total: Some(Total::Sum), ..col("amount", "Amount", ColumnKind::Money) }),
    ];
    let tag = |text: &str, tone: Tone| Cell::Label(Label { text: text.into(), tone: Some(tone), ..Label::default() });
    let row = |id: &str, client: &str, dept: &str, status: Cell, due: &str, amount: u32| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("inv".to_string(), Cell::Text(id.into())),
            ("client".into(), Cell::Text(client.into())),
            ("dept".into(), Cell::Text(dept.into())),
            ("status".into(), status),
            ("due".into(), Cell::Text(due.into())),
            ("amount".into(), Cell::Number(amount.into())),
        ]),
        ..TableRow::default()
    };
    let rows = vec![
        row("INV-201", "Orchard Supply", "Ops", tag("overdue", Tone::Warn), "2026-10-18", 48_750),
        row("INV-202", "Bluepeak Freight", "Ops", tag("disputed", Tone::Bad), "2026-11-04", 36_400),
        row("INV-203", "Siam Coldchain", "Sales", tag("overdue", Tone::Warn), "2026-11-22", 36_250),
        row("INV-204", "Tidewater Bakery", "Sales", tag("paid", Tone::Ok), "2026-10-10", 29_500),
        row("INV-205", "Northline Tools", "Ops", tag("overdue", Tone::Warn), "2026-10-15", 12_800),
        row("INV-206", "Klong Freight", "Admin", tag("overdue", Tone::Warn), "2026-12-12", 54_000),
    ];
    let clause = |field: &str, op: crate::kind::FilterOp, values: &[&str]| crate::kind::FilterClause {
        field: field.into(),
        op,
        values: values.iter().map(|s| (*s).into()).collect(),
    };
    let filters = crate::kind::TableFilters {
        active: Some(vec![
            clause("status", crate::kind::FilterOp::Is, &["overdue", "disputed"]),
            clause("amount", crate::kind::FilterOp::Gt, &["20000"]),
            clause("due", crate::kind::FilterOp::Between, &["2026-10-01", "2026-11-30"]),
        ]),
        ..crate::kind::TableFilters::default()
    };
    let table = Table::new(columns, rows)
        .id("facet-bar")
        .title("Invoices")
        .filter(true)
        .filters(filters);
    Block::Table(Box::new(table))
}

fn dense() -> Block {
    let columns = vec![
        Column {
            pin: Some(Align::Start),
            width: Some(18),
            ..col("svc", "Service", ColumnKind::Text)
        },
        col("region", "Region", ColumnKind::Text),
        col("status", "Status", ColumnKind::Tone),
        Column {
            currency: Some("USD".into()),
            total: Some(Total::Sum),
            ..col("spend", "Daily spend", ColumnKind::Money)
        },
    ];
    let row = |id: &str, svc: &str, region: &str, status: &str, tone: Tone, spend: u32| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("svc".to_string(), Cell::Text(svc.into())),
            ("region".into(), Cell::Text(region.into())),
            (
                "status".into(),
                Cell::Label(Label {
                    text: status.into(),
                    tone: Some(tone),
                    ..Label::default()
                }),
            ),
            ("spend".into(), Cell::Number(spend.into())),
        ]),
        ..TableRow::default()
    };
    let rows = vec![
        row("api", "API gateway", "ap-southeast-1", "healthy", Tone::Ok, 420),
        row("auth", "Auth service", "ap-southeast-1", "healthy", Tone::Ok, 185),
        row("jobs", "Queue worker", "eu-central-1", "degraded", Tone::Warn, 610),
        row("ingest", "Log ingest", "us-east-1", "healthy", Tone::Ok, 340),
    ];
    let table = Table::new(columns, rows)
        .id("dense")
        .title("Service fleet")
        .density(super::TableDensity::Compact);
    Block::Table(Box::new(table))
}

fn badge_cell(value: CellValue, text: &str, tone: Tone, hint: &str) -> Cell {
    Cell::Dressed(Box::new(DressedCell {
        value,
        badge: Some(CellBadge {
            text: text.into(),
            tone: Some(tone),
            hint: Some(hint.into()),
        }),
        sub: None,
    }))
}

fn badge_columns() -> Vec<Column> {
    vec![
        Column {
            width: Some(22),
            edit: Some(true),
            ..col("worker", "Worker", ColumnKind::Text)
        },
        col("role", "Role", ColumnKind::Text),
        Column {
            currency: Some("THB".into()),
            edit: Some(true),
            phone: Some(PhonePart::Value),
            total: Some(Total::Sum),
            ..col("rate", "Daily rate", ColumnKind::Money)
        },
        Column {
            digits: Some(0),
            edit: Some(true),
            ..col("days", "Days", ColumnKind::Number)
        },
        Column {
            currency: Some("THB".into()),
            total: Some(Total::Sum),
            ..col("total", "Total", ColumnKind::Money)
        },
    ]
}

fn badge_rows() -> Vec<TableRow> {
    let row = |id: &str, worker: Cell, role: Cell, rate: Cell, days: u32, fixed: bool| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("worker".to_string(), worker),
            ("role".into(), role),
            ("rate".into(), rate),
            ("days".into(), Cell::Number(days.into())),
        ]),
        fixed: fixed.then_some(true),
        ..TableRow::default()
    };
    let auto = |n: u32| {
        badge_cell(
            CellValue::Number(n.into()),
            "AUTO",
            Tone::Info,
            "Filled from position-rate catalogue",
        )
    };
    vec![
        row("w1", Cell::Text("Somchai P.".into()), Cell::Text("Fitter".into()), auto(2_400), 5, false),
        row(
            "w2",
            badge_cell(CellValue::Text("Nattaya K.".into()), "MANUAL", Tone::Warn, "Added by hand"),
            badge_cell(CellValue::Text("Lead welder".into()), "MANUAL", Tone::Warn, "Role set manually"),
            Cell::Number(2_900.into()),
            4,
            false,
        ),
        row(
            "w3",
            Cell::Text("Arthit W.".into()),
            Cell::Text("Rigger".into()),
            badge_cell(CellValue::Number(2_100.into()), "LOCKED", Tone::Mute, "Frozen for this cycle"),
            5,
            true,
        ),
        row("w4", Cell::Text("Wanida T.".into()), Cell::Text("Helper".into()), auto(1_450), 5, false),
    ]
}

fn badges() -> Block {
    let total = Expr::Mul(Box::new([Expr::Get("rate".into()), Expr::Get("days".into())]));
    let edit = Gesture {
        action: "set-cell".into(),
        name: "cell".into(),
        enabled: None,
    };
    let table = Table::new(badge_columns(), badge_rows())
        .id("badges")
        .title("Workers & rates")
        .calc(BTreeMap::from([("total".to_string(), total)]))
        .edit(edit);
    Block::Table(Box::new(table))
}

fn rates() -> Block {
    let rate = |id: &str, label: &str, fill: Option<super::ColumnFill>| Column {
        unit: Some("฿".into()),
        digits: Some(0),
        edit: Some(true),
        fill,
        ..col(id, label, ColumnKind::Number)
    };
    let columns = vec![
        Column {
            width: Some(18),
            phone: Some(PhonePart::Title),
            edit: Some(true),
            fill: Some(false.into()),
            ..col("worker", "Worker", ColumnKind::Text)
        },
        rate("rate", "Daily rate", None),
        rate("allowance", "Allowance", Some(FillScope::Group.into())),
        rate("fuel", "Fuel", Some(FillScope::All.into())),
    ];
    let group = |id: &str, name: &str| TableRow {
        id: id.into(),
        cells: [("worker".to_string(), Cell::Text(name.into()))].into(),
        group: Some(true),
        ..TableRow::default()
    };
    let worker = |id: &str, name: &str, daily: u32, allow: u32, fuel: u32| TableRow {
        id: id.into(),
        cells: BTreeMap::from([
            ("worker".to_string(), Cell::Text(name.into())),
            ("rate".into(), Cell::Number(daily.into())),
            ("allowance".into(), Cell::Number(allow.into())),
            ("fuel".into(), Cell::Number(fuel.into())),
        ]),
        ..TableRow::default()
    };
    let rows = vec![
        group("g-con", "Contractors"),
        worker("w1", "Somchai P.", 1_000, 200, 180),
        worker("w2", "Nattaya K.", 850, 150, 150),
        worker("w3", "Arthit W.", 850, 150, 100),
        group("g-emp", "Employees"),
        worker("w4", "Wanida T.", 650, 100, 100),
        worker("w5", "Kittipong S.", 650, 100, 100),
        TableRow {
            fixed: Some(true),
            ..worker("w6", "Pranee L.", 650, 100, 100)
        },
    ];
    let table = Table::new(columns, rows)
        .id("rates")
        .title("Workers & rates")
        .edit(Gesture {
            action: "set-rate".into(),
            name: "cell".into(),
            enabled: None,
        });
    Block::Table(Box::new(table))
}

fn delivery_columns() -> Vec<Column> {
    vec![
        Column {
            phone: Some(PhonePart::Meta),
            ..col("po", "PO", ColumnKind::Text)
        },
        Column {
            width: Some(20),
            phone: Some(PhonePart::Title),
            ..col("supplier", "Supplier", ColumnKind::Text)
        },
        col("status", "Status", ColumnKind::Tone),
        col("promised", "Promised", ColumnKind::Date),
        Column {
            sort: Some(false),
            phone: Some(PhonePart::Value),
            ..col("next", "Next", ColumnKind::Act)
        },
    ]
}

fn delivery_step(label: &str, action: &str, id: &str, tone: Option<Tone>, confirm: Option<Confirm>) -> Cell {
    Cell::Act(Box::new(Act {
        label: label.into(),
        action: Some(action.into()),
        values: Some(serde_json::Map::from_iter([(
            "po".into(),
            serde_json::Value::String(id.into()),
        )])),
        tone,
        confirm,
        ..Act::default()
    }))
}

fn delivery_row(id: &str, supplier: &str, status: (&str, Tone), promised: &str, next: Option<Cell>) -> TableRow {
    let mut cells = BTreeMap::from([
        ("po".to_string(), Cell::Text(id.into())),
        ("supplier".into(), Cell::Text(supplier.into())),
        (
            "status".into(),
            Cell::Label(Label {
                text: status.0.into(),
                tone: Some(status.1),
                ..Label::default()
            }),
        ),
        ("promised".into(), Cell::Text(promised.into())),
    ]);
    if let Some(a) = next {
        cells.insert("next".into(), a);
    }
    TableRow {
        id: id.into(),
        cells,
        tap: Some(Tap {
            open: Some(format!("/po/{id}")),
            ..Tap::default()
        }),
        ..TableRow::default()
    }
}

fn open_delivery_rows() -> Vec<TableRow> {
    vec![
        delivery_row(
            "PO-4102",
            "Siam Steel Co.",
            ("Received", Tone::Info),
            "2026-04-12",
            Some(delivery_step("Add invoice", "add-invoice", "PO-4102", Some(Tone::Ok), None)),
        ),
        delivery_row(
            "PO-4105",
            "BKK Fasteners",
            ("Overdue", Tone::Bad),
            "2026-04-08",
            Some(delivery_step(
                "New promised date",
                "reschedule",
                "PO-4105",
                Some(Tone::Warn),
                None,
            )),
        ),
    ]
}

fn closing_delivery_rows() -> Vec<TableRow> {
    vec![
        delivery_row(
            "PO-4109",
            "Delta Valves",
            ("At warehouse", Tone::Accent),
            "2026-04-14",
            Some(delivery_step(
                "Dispatch to site",
                "dispatch",
                "PO-4109",
                None,
                Some(Confirm {
                    title: "Dispatch PO-4109 to site?".into(),
                    message: Some("Marks all 12 items as dispatched.".into()),
                    ok: Some("Dispatch".into()),
                    destructive: None,
                }),
            )),
        ),
        delivery_row(
            "PO-4114",
            "Klong Electrical",
            ("Cancelled", Tone::Bad),
            "2026-04-10",
            Some(delivery_step(
                "Close PO",
                "close-po",
                "PO-4114",
                Some(Tone::Bad),
                Some(Confirm {
                    title: "Close PO-4114?".into(),
                    message: None,
                    ok: Some("Close".into()),
                    destructive: Some(true),
                }),
            )),
        ),
        delivery_row("PO-4118", "Pacific Timber", ("Closed", Tone::Done), "2026-04-01", None),
    ]
}

fn deliveries() -> Block {
    let table = Table::new(delivery_columns(), [open_delivery_rows(), closing_delivery_rows()].concat()).id("deliveries").title("Deliveries");
    Block::Table(Box::new(table))
}

pub(in crate::kind::core) fn sample() -> Vec<Block> {
    vec![
        table(),
        grid(),
        paged(),
        trend(),
        needs(),
        lines(),
        costs(),
        budget(),
        matrix(),
        facet_bar(),
        dense(),
        badges(),
        rates(),
        deliveries(),
        super::detail::commission(),
        super::request::request(),
    ]
}
