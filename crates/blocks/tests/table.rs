use blocks::gesture::{Rules, Word};
use blocks::site::{self, Head, Look, Site};
use blocks::{
    apply, diff, samples, theme, Block, Built, Cell, CellBadge, CellEdit, CellValue, Child, Column, ColumnFill,
    ColumnKind, DressedCell, FillScope, GridChange, GridGrab, GridReach, Op, Screen, Table, TablePart, TablePhone,
    TableRow, Tone, Total,
};

fn invoices() -> Table {
    let (_, b) = samples().into_iter().find(|(k, _)| *k == "table").unwrap();
    let Block::Table(t) = b else { unreachable!() };
    *t
}

fn screen(t: Table) -> Block {
    Block::Screen(Box::new(Screen::new().id("s").blocks(vec![Block::Table(Box::new(t))])))
}

fn page(t: Table, lang: &str) -> String {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let style = std::fs::read_to_string(root.join("fixtures/styles/still.json")).unwrap();
    let look = Look {
        schemes: theme::default().clone(),
        style: serde_json::from_str(&style).unwrap(),
    };
    let head = Head {
        title: "t",
        description: "d",
        canonical: "https://x.test/",
        image: None,
        icon: None,
        lang,
    };
    let s = Site {
        head,
        look: &look,
        css: &[],
        action: "/act",
        live: None,
    };
    let built = Built::new(serde_json::to_value(screen(t)).unwrap());
    site::page(&built, &s)
}

#[test]
fn diff_sends_a_changed_added_and_removed_row_as_row_ops_that_apply() {
    let old = invoices();
    let mut new = old.clone();
    new.rows.retain(|r| r.id != "INV-0136");
    new.rows[0].cells.insert("amount".into(), Cell::Number(1.into()));
    new.rows.insert(
        1,
        TableRow {
            id: "INV-0150".into(),
            cells: [("inv".to_string(), Cell::Text("INV-0150".into()))].into(),
            ..TableRow::default()
        },
    );
    let (a, b) = (screen(old), screen(new));
    let ops = diff(&a, &b);
    let kinds: Vec<&str> = ops
        .iter()
        .map(|o| match o {
            Op::Remove { id } | Op::Merge { id, .. } => id.as_str(),
            Op::Insert {
                block: Child::TableRow(r),
                into,
                before,
                ..
            } => {
                assert_eq!((into.as_str(), before.as_deref()), ("invoices", Some("INV-0138")));
                r.id.as_str()
            }
            other => panic!("not a row op: {other:?}"),
        })
        .collect();
    assert_eq!(kinds, ["INV-0136", "INV-0150", "INV-0133"]);
    let wire: Vec<Op> = serde_json::from_value(serde_json::to_value(&ops).unwrap()).unwrap();
    let mut s = a.clone();
    apply(&mut s, &wire).unwrap();
    assert_eq!(s, b);
}

#[test]
fn diff_replaces_the_table_when_its_columns_or_row_order_change() {
    let old = invoices();
    let mut moved = old.clone();
    moved.rows.reverse();
    let mut renamed = old.clone();
    renamed.columns[0].label = "No.".into();
    for new in [moved, renamed] {
        let ops = diff(&screen(old.clone()), &screen(new));
        assert!(
            matches!(ops.as_slice(), [Op::Replace { id, .. }] if id == "invoices"),
            "{ops:?}"
        );
    }
}

#[test]
fn a_client_with_no_table_view_gets_its_title_rows_and_first_sum() {
    let built = Built::of(&Screen::new().id("s").blocks(vec![Block::Table(Box::new(invoices()))]));
    let f = &built.value()["blocks"][0]["fallback"];
    assert_eq!(f["title"], "Invoices");
    assert_eq!(f["subtitle"], "5 rows · total amount ฿126,750.00");
    assert_eq!(built.check(&[]), vec![]);
}

#[test]
fn the_static_table_is_sorted_with_blanks_last_totalled_and_has_no_controls() {
    let html = page(invoices(), "en");
    let order: Vec<&str> = html
        .split("<tr class=\"tap\" data-id=\"")
        .skip(1)
        .map(|s| &s[..8])
        .collect();
    assert_eq!(order, ["INV-0133", "INV-0136", "INV-0138", "INV-0139", "INV-0143"]);
    assert!(html.contains("aria-sort=\"ascending\"><span>Due</span><i>↑</i>"));
    assert!(html.contains(">18 Oct 2569<"));
    assert!(html.contains("<span class=\"tag warn\">overdue</span>"));
    assert!(html.contains("<i style=\"width:53.3%\"></i></span>32<"));
    assert!(html.contains("data-l=\"Amount\">126,750.00</td></tr></tfoot>"));
    assert!(html.contains("<span>Amount</span><span class=\"tbu\">฿</span>"));
    for control in ["<input", "<select", "<button", "tbk"] {
        assert!(!html.contains(control), "{control}");
    }
    assert!(page(invoices(), "th").contains(">18 ต.ค. 2569<"));
}

#[test]
fn averages_counts_digits_and_an_empty_table_draw_as_designed() {
    let col = |id: &str, total: Total| Column {
        id: id.into(),
        label: id.into(),
        kind: ColumnKind::Number,
        digits: Some(1),
        total: Some(total),
        ..Column::default()
    };
    let row = |id: &str, v: Option<f64>| TableRow {
        id: id.into(),
        cells: v
            .map(|v| ["a", "c"].map(|k| (k.to_string(), Cell::Number(serde_json::Number::from_f64(v).unwrap()))))
            .into_iter()
            .flatten()
            .collect(),
        ..TableRow::default()
    };
    let t = Table::new(
        vec![
            Column {
                kind: ColumnKind::Text,
                ..col("n", Total::Count)
            },
            col("a", Total::Avg),
            col("c", Total::Count),
        ],
        vec![row("x", Some(1234.56)), row("y", Some(2.0)), row("z", None)],
    )
    .id("t");
    let html = page(t.clone(), "en");
    assert!(html.contains(">1,234.6<"), "{html}");
    assert!(html.contains("<span class=\"agg\">avg</span> 618.3<"));
    assert!(html.contains("<span class=\"agg\">count</span> 2<"));
    let empty = page(Table { rows: vec![], ..t }.empty("Nothing yet."), "en");
    assert!(empty.contains("<tr><td colspan=\"3\"><p class=\"empty\">Nothing yet.</p></td></tr></tbody></table>"));
}

#[test]
fn a_spark_cell_draws_its_numbers_as_a_named_line_from_first_to_last_and_low_to_high() {
    let (_, b) = samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Table(t) if t.id.as_deref() == Some("trend")))
        .unwrap();
    let Block::Table(t) = b else { unreachable!() };
    let one = TableRow {
        id: "one".into(),
        cells: [("trend".to_string(), Cell::Points(vec![9.into()]))].into(),
        ..TableRow::default()
    };
    let lone = page(Table::new(t.columns.clone(), vec![one]).id("one"), "en");
    assert!(
        lone.contains(r#"aria-label="9"><polyline points="50.0,12.0"/>"#),
        "{lone}"
    );
    let html = page(*t, "en");
    assert!(
        html.contains(r#"<svg class="tbsp ok" viewBox="0 0 100 24" preserveAspectRatio="none" role="img" aria-label="280, 310, 295, 350, 390, 412"><polyline points="0.0,24.0 20.0,18.5 40.0,21.3 60.0,11.3 80.0,4.0 100.0,0.0"/></svg>"#),
        "{html}"
    );
    assert!(html.contains(r#"<polyline points="0.0,12.0 20.0,12.0 40.0,12.0 60.0,12.0 80.0,12.0 100.0,12.0"/>"#));
    assert!(html.contains(r#"<td class="start k-spark p-meta nil" data-l="Last 6 months"></td>"#));
}

#[test]
fn a_check_cell_is_a_bool_on_the_wire_drawn_as_a_named_tick_box_the_static_page_cannot_change() {
    let (_, b) = samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Table(t) if t.id.as_deref() == Some("requirements")))
        .unwrap();
    let Block::Table(t) = b else { unreachable!() };
    let json = serde_json::to_value(&*t).unwrap();
    assert_eq!(json["rows"][1]["cells"]["welder"], serde_json::json!(false));
    assert_eq!(json["columns"][1]["kind"], "check");
    let back: Table = serde_json::from_value(json).unwrap();
    assert_eq!(back.rows[1].cells["welder"], Cell::Bool(false));
    let welder = &t.columns[2];
    assert_eq!(welder.parse(" true "), Some(Cell::Bool(true)));
    assert_eq!(welder.parse("yes"), None);
    assert!(t.editable(welder));
    let html = page(*t, "en");
    assert!(
        html.contains(r#"<td class="start k-check p-meta" data-l="Welder ×2"><input class="tbck" type="checkbox" aria-label="Welder ×2, Medical check" disabled=""></td>"#),
        "{html}"
    );
    assert!(html.contains(r#"aria-label="Rigger ×1, Medical check" disabled="" checked=""></td>"#));
    assert!(html.contains(r#"<td class="start k-check p-meta nil" data-l="Site lead ×1"></td>"#));
}

#[test]
fn a_pick_cell_holds_its_value_draws_its_label_takes_only_its_values_and_a_calc_reads_the_value() {
    let (_, b) = samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Table(t) if t.id.as_deref() == Some("lines")))
        .unwrap();
    let Block::Table(mut t) = b else { unreachable!() };
    let json = serde_json::to_value(&*t).unwrap();
    assert_eq!(json["columns"][2]["kind"], "pick");
    assert_eq!(
        json["columns"][2]["options"][1],
        serde_json::json!({"value": "m", "label": "metre"})
    );
    assert_eq!(json["rows"][0]["cells"]["unit"], "m");
    let unit = t.columns[2].clone();
    assert_eq!(unit.shown(&Cell::Text("m".into()), false), "metre");
    assert_eq!(unit.parse(" day "), Some(Cell::Text("day".into())));
    assert_eq!(unit.parse("metre"), None);
    assert_eq!(unit.parse("kg"), None);
    assert!(t.editable(&unit));
    let cols: Vec<&Column> = t.columns.iter().collect();
    assert_eq!(Table::roles(&cols)[2], blocks::PhonePart::Tag);
    let mut old = json["columns"][2].clone();
    old["kind"] = "a-kind-from-later".into();
    let old: Column = serde_json::from_value(old).unwrap();
    assert_eq!(old.shown(&Cell::Text("m".into()), false), "m");
    let html = page((*t).clone(), "en");
    assert!(
        html.contains(r#"<td class="start k-pick p-tag" data-l="Unit">metre</td>"#),
        "{html}"
    );
    assert!(html.contains(r#"<td class="start k-pick p-meta" data-l="Currency">US dollar</td>"#));
    t.columns.push(Column {
        id: "code".into(),
        label: "Code".into(),
        ..Column::default()
    });
    let code = serde_json::json!({"cat": [{"get": "qty"}, " ", {"get": "unit"}]});
    t.calc = Some([("code".to_string(), serde_json::from_value(code).unwrap())].into());
    assert_eq!(t.worked(&t.rows[3]).cells["code"], Cell::Text("6 day".into()));
    t.rows[3].cells.insert("unit".into(), Cell::Text("m".into()));
    assert_eq!(t.worked(&t.rows[3]).cells["code"], Cell::Text("6 m".into()));
}

fn sample(id: &str) -> Table {
    let tables = samples().into_iter().filter_map(|(_, b)| match b {
        Block::Table(t) => Some(*t),
        _ => None,
    });
    tables.into_iter().find(|t| t.id.as_deref() == Some(id)).unwrap()
}

#[test]
fn a_group_row_draws_its_own_cells_over_its_subtotal_and_a_folded_group_only_its_header() {
    let grid = sample("grid");
    let html = page(grid.clone(), "en");
    let pipe = html
        .split("data-id=\"g-pipe\"")
        .nth(1)
        .unwrap()
        .split("</tr>")
        .next()
        .unwrap();
    assert!(
        pipe.contains("aria-label=\"Collapse Pipework\" aria-expanded=\"true\""),
        "{pipe}"
    );
    assert!(pipe.contains(">▾<"));
    assert!(pipe.contains(">26,500.00</td>"), "{pipe}");
    assert!(!pipe.contains(">24,100.00<"), "{pipe}");
    let valve = html
        .split("data-id=\"g-valve\"")
        .nth(1)
        .unwrap()
        .split("</tr>")
        .next()
        .unwrap();
    assert!(
        valve.contains("aria-label=\"Expand Valves\" aria-expanded=\"false\""),
        "{valve}"
    );
    assert!(valve.contains("<span class=\"tbgn\">2</span>"));
    assert!(!html.contains("data-id=\"v1\""));
    assert!(html.contains("data-id=\"p1\"") && html.contains("data-id=\"l1\""));
    let lab = html
        .split("data-id=\"g-lab\"")
        .nth(1)
        .unwrap()
        .split("</tr>")
        .next()
        .unwrap();
    assert!(!lab.contains("<button"), "{lab}");
    let cell = |row: &str| GridGrab::Cell {
        row: row.into(),
        column: "margin".into(),
    };
    assert_eq!(grid.word(&cell("g-pipe")), Some(Word::Edit));
    assert_eq!(grid.word(&cell("l2")), None);
    let sent = grid.candidate(&cell("g-pipe"), &GridReach::Text("25".into()));
    assert_eq!(
        sent,
        Some(GridChange::Cell(Box::new(CellEdit {
            row: "g-pipe".into(),
            column: "margin".into(),
            value: Cell::Number(25.into()),
        })))
    );
}

#[test]
fn a_toned_row_an_estimated_cell_and_a_hidden_count_draw_as_designed() {
    let costs = sample("costs");
    let html = page(costs.clone(), "en");
    assert!(html.contains("<tr class=\"tn tn-warn\" data-id=\"c200\">"), "{html}");
    assert!(html.contains("<tr data-id=\"c100\">"));
    let est = html
        .split("data-id=\"c300\"")
        .nth(1)
        .unwrap()
        .split("</tr>")
        .next()
        .unwrap();
    assert!(est.contains("class=\"end k-money p-value est\""), "{est}");
    assert_eq!(est.matches(" est\"").count(), 1);
    assert!(!html.contains("class=\"tbn\""));
    assert!(page(invoices(), "en").contains("<span class=\"tbn\">5 rows</span>"));
    assert!(!costs.shows(&TablePart::Count) && !costs.shows(&TablePart::Columns));
    assert!(invoices().shows(&TablePart::Columns));
    let grid = sample("grid");
    let p2 = html_row(&page(grid, "en"), "p2");
    assert_eq!(p2.matches(" est\"").count(), 1, "{p2}");
}

#[test]
fn phone_grid_emits_data_phone_and_renders_toned_cells_while_default_omits_it() {
    let matrix = sample("matrix");
    assert_eq!(matrix.phone, Some(TablePhone::Grid));
    let json = serde_json::to_value(&matrix).unwrap();
    assert_eq!(json["phone"], "grid");
    let back: Table = serde_json::from_value(json).unwrap();
    assert_eq!(back.phone, Some(TablePhone::Grid));
    let html = page(matrix.clone(), "en");
    assert!(
        html.contains(r#"data-block="table" data-id="matrix" data-phone="grid""#),
        "{html}"
    );
    assert!(html.contains(r#"<span class="tag warn">~26.65</span>"#), "{html}");
    for other in [None, Some(TablePhone::Cards)] {
        let plain = page(
            Table {
                phone: other,
                ..matrix.clone()
            },
            "en",
        );
        assert!(!plain.contains("data-phone="), "{plain}");
    }
}

fn html_row(html: &str, id: &str) -> String {
    let at = format!("data-id=\"{id}\"");
    html.split(at.as_str())
        .nth(1)
        .unwrap()
        .split("</tr>")
        .next()
        .unwrap()
        .into()
}

#[test]
fn table_density_and_hide_density_round_trip_and_emit_static_data_density() {
    let dense = sample("dense");
    assert_eq!(dense.density, Some(blocks::TableDensity::Compact));
    assert_eq!(dense.row_density(), blocks::TableDensity::Compact);
    assert!(dense.shows(&TablePart::Density));
    let json = serde_json::to_value(&dense).unwrap();
    assert_eq!(json["density"], "compact");
    let back: Table = serde_json::from_value(json).unwrap();
    assert_eq!(back.density, Some(blocks::TableDensity::Compact));
    let html = page(dense.clone(), "en");
    assert!(
        html.contains(r#"data-block="table" data-id="dense" data-density="compact""#),
        "{html}"
    );
    assert!(!html.contains("<button"), "{html}");
    let comfy = page(
        Table {
            density: Some(blocks::TableDensity::Comfortable),
            ..dense.clone()
        },
        "en",
    );
    assert!(comfy.contains(r#"data-density="comfortable""#), "{comfy}");
    for plain_density in [None, Some(blocks::TableDensity::Default)] {
        let plain = page(
            Table {
                density: plain_density,
                ..dense.clone()
            },
            "en",
        );
        assert!(!plain.contains("data-density="), "{plain}");
    }
    let hidden = Table {
        hide: Some(vec![TablePart::Density]),
        ..dense
    };
    assert!(!hidden.shows(&TablePart::Density));
    let legacy: blocks::ColumnLayout = serde_json::from_str(r#"{"hidden":["a"],"order":["b"]}"#).unwrap();
    assert_eq!(legacy.density, None);
    assert!(legacy.widths.is_empty());
    let full = blocks::ColumnLayout {
        hidden: vec!["a".into()],
        order: vec!["b".into()],
        density: Some(blocks::TableDensity::Compact),
        widths: [("inv".into(), 180)].into(),
    };
    let round: blocks::ColumnLayout = serde_json::from_value(serde_json::to_value(&full).unwrap()).unwrap();
    assert_eq!(round, full);
}

#[test]
fn static_html_marks_only_innermost_pinned_columns_with_edge_classes_across_head_body_and_foot() {
    let mut budget = sample("budget");
    budget.columns[1].pin = Some(blocks::Align::Start);
    let cols: Vec<&Column> = budget.columns.iter().collect();
    assert_eq!(Table::pin_edges(&cols), (Some("dept"), Some("year")));
    let html = page(budget, "en");
    assert!(
        html.contains(r#"<th class="start k-text p-meta pin-s" scope="col"><span>Line</span>"#),
        "{html}"
    );
    assert!(
        html.contains(r#"<th class="start k-text p-meta pin-s pin-s-edge" scope="col"><span>Department</span>"#),
        "{html}"
    );
    assert!(
        html.contains(r#"<th class="end k-money p-meta pin-e pin-e-edge" scope="col"><span>Year</span>"#),
        "{html}"
    );
    let rent = html_row(&html, "rent");
    assert!(rent.contains(r#"class="start k-text p-title pin-s""#), "{rent}");
    assert!(
        rent.contains(r#"class="start k-text p-meta pin-s pin-s-edge""#),
        "{rent}"
    );
    assert!(
        rent.contains(r#"class="end k-money p-value pin-e pin-e-edge""#),
        "{rent}"
    );
    let tfoot = html.split("<tfoot>").nth(1).unwrap().split("</tfoot>").next().unwrap();
    assert!(
        tfoot.contains(r#"<th class="p-title pin-s" scope="row">Total</th>"#),
        "{tfoot}"
    );
    assert!(
        tfoot.contains(r#"class="start k-text p-meta pin-s pin-s-edge nil""#),
        "{tfoot}"
    );
    assert!(
        tfoot.contains(r#"class="end k-money p-value pin-e pin-e-edge""#),
        "{tfoot}"
    );
}

#[test]
fn a_cell_badge_survives_wire_round_trip() {
    let t = sample("badges");
    let json = serde_json::to_value(&t).unwrap();
    assert_eq!(
        json["rows"][0]["cells"]["rate"],
        serde_json::json!({
            "value": 2400,
            "badge": {
                "text": "AUTO",
                "tone": "info",
                "hint": "Filled from position-rate catalogue"
            }
        })
    );
    assert_eq!(
        json["rows"][1]["cells"]["role"],
        serde_json::json!({
            "value": "Lead welder",
            "badge": {
                "text": "MANUAL",
                "tone": "warn",
                "hint": "Role set manually"
            }
        })
    );
    let back: Table = serde_json::from_value(json).unwrap();
    assert_eq!(back, t);
}

#[test]
fn a_cell_badge_survives_calc_and_editing() {
    let t = sample("badges");
    assert_eq!(t.worked(&t.rows[0]).cells["total"], Cell::Number(12000.into()));
    let mut badged_calc = t.rows[0].clone();
    let calc_badge = CellBadge {
        text: "AUTO".into(),
        tone: Some(Tone::Info),
        hint: Some("Calculated".into()),
    };
    badged_calc.cells.insert(
        "total".into(),
        Cell::Dressed(Box::new(DressedCell {
            value: CellValue::Number(0.into()),
            badge: Some(calc_badge.clone()),
            sub: Some("from the rate".into()),
        })),
    );
    assert_eq!(
        t.worked(&badged_calc).cells["total"],
        Cell::Dressed(Box::new(DressedCell {
            value: CellValue::Number(12000.into()),
            badge: Some(calc_badge),
            sub: Some("from the rate".into()),
        }))
    );
    assert_eq!(
        t.start(&GridGrab::Cell {
            row: "w1".into(),
            column: "rate".into(),
        }),
        Some(GridChange::Cell(Box::new(CellEdit {
            row: "w1".into(),
            column: "rate".into(),
            value: Cell::Number(2400.into()),
        })))
    );
}

#[test]
fn a_cell_badge_draws_with_hint_and_totals_in_static_html() {
    let html = page(sample("badges"), "en");
    let w1 = html_row(&html, "w1");
    assert!(
        w1.contains(r#"<span class="tbv"><span class="tbtx">2,400.00</span><span class="tag info tbdg" title="Filled from position-rate catalogue" aria-description="Filled from position-rate catalogue">AUTO</span></span>"#),
        "{w1}"
    );
    let w2 = html_row(&html, "w2");
    assert!(
        w2.contains(r#"<span class="tbv"><span class="tbtx">Nattaya K.</span><span class="tag warn tbdg" title="Added by hand" aria-description="Added by hand">MANUAL</span></span>"#),
        "{w2}"
    );
    assert!(
        w2.contains(r#"<span class="tbv"><span class="tbtx">Lead welder</span><span class="tag warn tbdg" title="Role set manually" aria-description="Role set manually">MANUAL</span></span>"#),
        "{w2}"
    );
    let w3 = html_row(&html, "w3");
    assert!(
        w3.contains(r#"<span class="tbv"><span class="tbtx">2,100.00</span><span class="tag mute tbdg" title="Frozen for this cycle" aria-description="Frozen for this cycle">LOCKED</span></span>"#),
        "{w3}"
    );
    assert!(html.contains(r#"data-l="Daily rate">8,850.00</td>"#), "{html}");
    assert!(html.contains(r#"data-l="Total">41,350.00</td>"#), "{html}");
}

#[test]
fn column_fill_wire_roundtrip_and_scopes() {
    for (raw, want) in [
        (serde_json::json!(false), ColumnFill::Flag(false)),
        (serde_json::json!(true), ColumnFill::Flag(true)),
        (serde_json::json!("group"), ColumnFill::Scope(FillScope::Group)),
        (serde_json::json!("all"), ColumnFill::Scope(FillScope::All)),
    ] {
        let parsed: ColumnFill = serde_json::from_value(raw.clone()).unwrap();
        assert_eq!(parsed, want);
        assert_eq!(serde_json::to_value(&parsed).unwrap(), raw);
    }
    let rates = sample("rates");
    assert_eq!(
        Built::of(
            &Screen::new()
                .id("s")
                .blocks(vec![Block::Table(Box::new(rates.clone()))])
        )
        .check(&[]),
        vec![]
    );
    assert!(!rates.fillable(&rates.columns[0]));
    assert!(rates.fillable(&rates.columns[1]));
    let scopes: Vec<_> = rates.columns.iter().map(|c| rates.fill_scope(c)).collect();
    assert_eq!(scopes, [None, Some("group"), Some("group"), Some("all")]);
}

#[test]
fn column_fill_targets_respect_group_boundary_fold_and_opt_out() {
    let mut rates = sample("rates");
    let cases: &[(&str, &str, &[&str])] = &[
        ("w1", "worker", &[]),
        ("w1", "rate", &["w2", "w3"]),
        ("w4", "rate", &["w5"]),
        ("w1", "allowance", &["w2", "w3"]),
        ("w1", "fuel", &["w2", "w3", "w4", "w5"]),
        ("g-con", "rate", &[]),
        ("w6", "rate", &[]),
    ];
    for &(row, col, want) in cases {
        assert_eq!(rates.fill_targets(&rates.rows, row, col), want);
    }
    rates.rows[4].fold = Some(blocks::SectionFold { open: false });
    assert_eq!(rates.fill_targets(&rates.rows, "w1", "fuel"), ["w2", "w3"]);
    let ungrouped: Vec<TableRow> = rates.rows.iter().filter(|r| !r.is_group()).cloned().collect();
    assert_eq!(rates.fill_targets(&ungrouped, "w1", "rate"), ["w2", "w3", "w4", "w5"]);
}

#[test]
fn column_fill_status_and_site_html_attributes() {
    let rates = sample("rates");
    assert_eq!(
        Table::fill_status(&rates.columns[1], &Cell::Number(1_000.into()), 4, false),
        "1,000 → 4 rows · release to fill · Escape cancels"
    );
    assert_eq!(
        Table::fill_status(&rates.columns[1], &Cell::Number(1_000.into()), 1, false),
        "1,000 → 1 row · release to fill · Escape cancels"
    );
    let html = page(rates, "en");
    for snippet in [
        r#"scope="col" data-fill="group"><span>Daily rate</span>"#,
        r#"scope="col" data-fill="group"><span>Allowance</span>"#,
        r#"scope="col" data-fill="all"><span>Fuel</span>"#,
        r#"scope="col" style="--w:18ch"><span>Worker</span>"#,
    ] {
        assert!(html.contains(snippet), "{snippet} missing from {html}");
    }
}

#[test]
fn an_act_column_roundtrips_and_checks_clean() {
    let deliveries = sample("deliveries");
    let json = serde_json::to_value(&deliveries).unwrap();
    assert_eq!(json["columns"][4]["kind"], "act");
    assert_eq!(json["rows"][0]["cells"]["next"]["label"], "Add invoice");
    assert_eq!(json["rows"][0]["cells"]["next"]["action"], "add-invoice");
    assert_eq!(json["rows"][0]["cells"]["next"]["values"]["po"], "PO-4102");
    assert!(json["rows"][4]["cells"].get("next").is_none());
    let back: Table = serde_json::from_value(json).unwrap();
    assert_eq!(back, deliveries);

    let built = Built::of(
        &Screen::new()
            .id("s")
            .blocks(vec![Block::Table(Box::new(deliveries.clone()))]),
    );
    assert_eq!(built.check(&[]), vec![]);
}

#[test]
fn an_act_column_shows_its_label_claims_phone_value_and_reads_as_its_label_in_calc() {
    let deliveries = sample("deliveries");
    let next_col = &deliveries.columns[4];
    assert_eq!(next_col.shown(&deliveries.rows[0].cells["next"], false), "Add invoice");
    assert!(!deliveries.editable(next_col));

    let cols: Vec<&Column> = deliveries.columns.iter().collect();
    assert_eq!(Table::roles(&cols)[4], blocks::PhonePart::Value);

    let default_cols = [
        Column {
            id: "name".into(),
            label: "Name".into(),
            kind: ColumnKind::Text,
            ..Column::default()
        },
        Column {
            id: "amount".into(),
            label: "Amount".into(),
            kind: ColumnKind::Money,
            ..Column::default()
        },
        Column {
            id: "next".into(),
            label: "Next".into(),
            kind: ColumnKind::Act,
            ..Column::default()
        },
    ];
    let refs: Vec<&Column> = default_cols.iter().collect();
    assert_eq!(
        Table::roles(&refs),
        [
            blocks::PhonePart::Title,
            blocks::PhonePart::Meta,
            blocks::PhonePart::Value
        ]
    );

    let mut with_calc = deliveries.clone();
    with_calc.columns.push(Column {
        id: "echo".into(),
        label: "Echo".into(),
        ..Column::default()
    });
    let expr = serde_json::json!({"cat": [{"get": "po"}, " ", {"get": "next"}]});
    with_calc.calc = Some([("echo".to_string(), serde_json::from_value(expr).unwrap())].into());
    assert_eq!(
        with_calc.worked(&with_calc.rows[0]).cells["echo"],
        Cell::Text("PO-4102 ".into())
    );
}

#[test]
fn an_act_column_extracts_its_row_actions() {
    let deliveries = sample("deliveries");
    let built = Built::of(&Screen::new().id("s").blocks(vec![Block::Table(Box::new(deliveries))]));
    let inv = blocks::guard::contract::extract("deliveries", &built);
    let actions: Vec<(Option<&str>, &str, bool, bool)> = inv
        .actions
        .iter()
        .map(|a| (a.id.as_deref(), a.label.as_str(), a.confirm, a.destructive))
        .collect();
    for want in [
        (Some("add-invoice"), "Add invoice", false, false),
        (Some("reschedule"), "New promised date", false, false),
        (Some("dispatch"), "Dispatch to site", true, false),
        (Some("close-po"), "Close PO", true, true),
    ] {
        assert!(actions.contains(&want), "missing {want:?} in {actions:?}");
    }
}

#[test]
fn an_act_column_draws_row_buttons() {
    let deliveries = sample("deliveries");
    let html = page(deliveries, "en");
    let po4102 = html_row(&html, "PO-4102");
    assert!(
        po4102.contains(r#"<td class="start k-act p-value" data-l="Next"><button class="tba ok" type="submit" form="b-f1" data-action="add-invoice"><span class="as-button-label">Add invoice</span></button></td>"#),
        "{po4102}"
    );
    let po4105 = html_row(&html, "PO-4105");
    assert!(
        po4105.contains(r#"<button class="tba warn" type="submit" form="b-f2" data-action="reschedule"><span class="as-button-label">New promised date</span></button>"#),
        "{po4105}"
    );
    let po4109 = html_row(&html, "PO-4109");
    assert!(
        po4109.contains(r#"<button class="tba" type="submit" form="b-f3" data-action="dispatch"><span class="as-button-label">Dispatch to site</span></button>"#),
        "{po4109}"
    );
    let po4114 = html_row(&html, "PO-4114");
    assert!(
        po4114.contains(r#"<button class="tba bad" type="submit" form="b-f4" data-action="close-po"><span class="as-button-label">Close PO</span></button>"#),
        "{po4114}"
    );
    let po4118 = html_row(&html, "PO-4118");
    assert!(
        po4118.contains(r#"<td class="start k-act p-value nil" data-l="Next"></td>"#),
        "{po4118}"
    );
    assert!(!po4118.contains("<button"), "{po4118}");
    assert!(
        html.contains(r#"<form id="b-f1" method="post" action="/act" hidden><input type="hidden" name="_screen" value="s"><input type="hidden" name="_block" value="deliveries"><input type="hidden" name="_action" value="add-invoice"><input type="hidden" name="po" value="PO-4102"></form>"#),
        "{html}"
    );
}

#[test]
fn a_money_column_draws_its_digits_in_cells_and_totals() {
    let baht = |digits: Option<u8>| Column {
        id: "m".into(),
        label: "Sold".into(),
        kind: ColumnKind::Money,
        currency: Some("THB".into()),
        digits,
        total: Some(Total::Sum),
        ..Column::default()
    };
    let row = |id: &str, v: i64| TableRow {
        id: id.into(),
        cells: [("m".to_string(), Cell::Number(v.into()))].into(),
        ..TableRow::default()
    };
    assert_eq!(baht(Some(0)).number(1_560_000.0), "1,560,000");
    assert_eq!(baht(Some(1)).number(1.0), "1.0");
    assert_eq!(baht(None).number(1_560_000.0), "1,560,000.00");
    let name = Column {
        id: "n".into(),
        label: "Name".into(),
        kind: ColumnKind::Text,
        ..Column::default()
    };
    let t = Table::new(vec![name, baht(Some(0))], vec![row("a", 1_560_000), row("b", 40_000)]).id("t");
    let html = page(t, "en");
    assert!(html.contains(">1,560,000<"), "{html}");
    assert!(html.contains(">1,600,000<"), "{html}");
    assert!(!html.contains("1,560,000.00"), "{html}");
}

fn commission() -> Table {
    let (_, b) = samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Table(t) if t.id.as_deref() == Some("commission")))
        .unwrap();
    let Block::Table(t) = b else { unreachable!() };
    *t
}

#[test]
fn a_highlighted_column_tints_its_header_cells_and_total_and_a_figure_opens_its_jobs_under_its_row() {
    let html = page(commission(), "en");
    assert_eq!(html.matches("k-money p-meta hl").count(), 1 + 3 + 1, "{html}");
    assert!(
        html.contains("<td class=\"end k-money p-meta hl\" data-l=\"Invoiced\">1,920,000</td>"),
        "{html}"
    );
    let somchai = html_row(&html, "somchai");
    assert!(
        somchai.contains("class=\"end k-money p-meta hl\" data-l=\"Invoiced\"><button class=\"tbxp\""),
        "{somchai}"
    );
    assert!(
        somchai.contains("aria-label=\"Open Sold of Somchai P.\" aria-expanded=\"false\""),
        "{somchai}"
    );
    assert!(
        somchai.contains("aria-label=\"Close Invoiced of Somchai P.\" aria-expanded=\"true\""),
        "{somchai}"
    );
    assert!(somchai.contains(">1,560,000<"), "{somchai}");
    let open = html
        .split("<tr class=\"tbdt\" data-id=\"somchai/invoiced\">")
        .nth(1)
        .unwrap();
    let open = open.split("data-id=\"nattaya\"").next().unwrap();
    assert!(open.contains("data-id=\"somchai-invoiced\""), "{open}");
    assert!(open.contains(">J-1042<") && open.contains(">24,000<"), "{open}");
    assert!(
        !html.contains("data-id=\"somchai-sold\""),
        "a folded figure draws no jobs"
    );
    assert!(!html.contains("data-id=\"arthit-jobs\""), "a folded row draws no jobs");
    assert!(
        html_row(&html, "arthit").contains("aria-label=\"Open Arthit W.\""),
        "{html}"
    );
}

#[test]
fn a_detail_must_open_on_a_column_once_and_its_blocks_are_checked() {
    let faults = |t: Table| Built::new(serde_json::to_value(screen(t)).unwrap()).check(&[]);
    assert_eq!(faults(commission()), vec![]);
    let mut t = commission();
    t.rows[0].detail.as_mut().unwrap()[0].column = Some("nope".into());
    let f = faults(t);
    assert!(
        format!("{f:?}").contains("row somchai opens a detail on no column nope"),
        "{f:?}"
    );
    let mut t = commission();
    let d = t.rows[0].detail.as_ref().unwrap()[1].clone();
    t.rows[0].detail.as_mut().unwrap().push(d);
    assert!(format!("{:?}", faults(t)).contains("row somchai opens two details on one place"));
    let mut t = commission();
    let jobs = t.rows[0].detail.as_ref().unwrap()[0].blocks.clone();
    t.rows[1].detail.as_mut().unwrap()[0].blocks = jobs;
    assert!(format!("{:?}", faults(t)).contains("Twice { id: \"somchai-sold\""));
}

fn request() -> Table {
    let (_, b) = samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Table(t) if t.id.as_deref() == Some("request")))
        .unwrap();
    let Block::Table(t) = b else { unreachable!() };
    *t
}

#[test]
fn a_group_head_spans_every_column_and_a_cell_draws_its_sub_line_under_its_value() {
    let html = page(request(), "en");
    let g2 = html_row(&html, "g2");
    assert!(
        g2.contains("<td class=\"start p-title tbgh\" colspan=\"3\"><span class=\"tbgl\">2. Gas detector</span><span class=\"tbgm\">L100306</span><span class=\"tbgn\">1</span></td>"),
        "{g2}"
    );
    assert_eq!(g2.matches("<td").count(), 1, "{g2}");
    let l1 = html_row(&html, "l1");
    assert!(
        l1.contains(">Compressor hire<span class=\"tbsub\">Site B, night shift</span></td>"),
        "{l1}"
    );
    assert!(
        l1.contains(">1u × 1mo = 1 unit-month<span class=\"tbsub\">Already on other PRs: 0</span></td>"),
        "{l1}"
    );
    assert!(html_row(&html, "l2").contains(">Hose kit</td>"), "{html}");
    assert_eq!(request().name(&request().rows[3]), "2. Gas detector");
}

#[test]
fn a_head_on_an_item_row_is_a_fault() {
    let faults = |t: Table| Built::new(serde_json::to_value(screen(t)).unwrap()).check(&[]);
    assert_eq!(faults(request()), vec![]);
    let mut t = request();
    t.rows[3].group = None;
    let f = faults(t);
    assert!(
        format!("{f:?}").contains("row g2 has a head but is not a group row"),
        "{f:?}"
    );
}
