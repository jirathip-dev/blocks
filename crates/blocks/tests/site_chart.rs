use blocks::site;
use blocks::Built;

fn chart(v: serde_json::Value) -> String {
    site::fragment(&Built::new(v), "/act")
}

#[test]
fn a_chart_writes_its_format_months_era_and_axis_and_posts_a_tapped_month_with_no_js() {
    let combo = chart(serde_json::json!({
        "type": "chart", "id": "rev", "title": "Revenue", "chart": "combo", "x": ["2024-02", "2024-03"],
        "era": "be", "format": "money", "currency": "THB", "selected": "2024-03", "tap": {"action": "sales.month"},
        "series": [{"name": "Revenue", "values": [845_000, 12_345_678]}, {"name": "Target", "as": "line", "values": [1, 2]}]
    }));
    for want in [
        ">Mar 2567<",
        ">Feb 67<",
        "<b>฿12.3M</b>",
        "Feb 2567: Revenue ฿845K, Target ฿1",
        "aria-pressed=\"true\"",
        ">฿0</span>",
        "name=\"_action\" value=\"sales.month\"",
        "name=\"x\" value=\"2024-03\"",
        "class=\"chk chkl\"",
    ] {
        assert!(combo.contains(want), "{want} in {combo}");
    }
    let line = chart(serde_json::json!({
        "type": "chart", "title": "Margin", "chart": "line", "x": ["2023-10", "2023-11"], "lang": "th", "format": "percent",
        "series": [{"name": "FY", "values": [28.14, 33.5]}, {"name": "Last", "tone": "mute", "dash": true, "values": [30, 31]}]
    }));
    for want in [
        ">25%</span>",
        ">30%</span>",
        ">35%</span>",
        ">ต.ค. 2023<",
        "<b>33.5%</b>",
        "class=\"s dash\"",
        "var(--mute)",
        ">ตาราง<",
    ] {
        assert!(line.contains(want), "{want} in {line}");
    }
    assert!(!line.contains(">0%</span>"), "a line chart fits its axis to the data");
    let empty = chart(
        serde_json::json!({"type": "chart", "title": "Orders", "chart": "bar", "x": [], "series": [], "empty": "None yet"}),
    );
    assert!(empty.contains(">None yet<") && !empty.contains("chc"), "{empty}");
}

#[test]
fn a_donut_folds_all_but_its_four_biggest_slices_into_other_and_reads_a_picked_one() {
    let x = ["Payroll", "Stock", "Rent", "Ads", "Delivery", "Software", "Power"];
    let d = chart(serde_json::json!({
        "type": "chart", "title": "Spend", "chart": "donut", "x": x, "format": "money", "currency": "THB", "selected": "Stock",
        "series": [{"name": "Spend", "values": [3_820_000, 2_950_000, 1_200_000, 640_000, 410_000, 180_000, 150_000]}]
    }));
    for want in [
        ">Other (3)<",
        ">฿740K<",
        "class=\"chr sel\"",
        "<b>฿3M</b><span>Stock</span>",
        "Payroll: ฿3.8M, 41%",
    ] {
        assert!(d.contains(want), "{want} in {d}");
    }
    assert!(!d.contains(">Delivery<"), "a folded slice is in Other");
}

#[test]
fn a_money_chart_writes_its_currency_sign_or_code_and_scales_to_thousands_and_millions() {
    let money = |currency: &str| {
        chart(serde_json::json!({
            "type": "chart", "title": "Sales", "chart": "bar", "x": ["2024-01", "2024-02", "2024-03"],
            "format": "money", "currency": currency, "selected": "2024-01",
            "series": [{"name": "Sales", "values": [1_250_000, 845_000, 31]}]
        }))
    };
    let (usd, jpy) = (money("USD"), money("JPY"));
    for want in [
        "<b>$1.3M</b>",
        "Jan 2024: Sales $1.3M",
        "Feb 2024: Sales $845K",
        "Mar 2024: Sales $31",
    ] {
        assert!(usd.contains(want), "{want} in {usd}");
    }
    for want in ["<b>JPY 1.3M</b>", "Feb 2024: Sales JPY 845K", ">JPY 0</span>"] {
        assert!(jpy.contains(want), "{want} in {jpy}");
    }
    assert!(
        !usd.contains('฿') && !jpy.contains('฿'),
        "a currency other than THB draws no baht"
    );
}

#[test]
fn a_combo_chart_with_a_negative_line_extends_its_axis_below_zero_and_keeps_marks_inside_the_plot() {
    let raw = serde_json::json!({
        "type": "chart", "id": "cash", "title": "Monthly cash flow", "chart": "combo",
        "x": ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"],
        "format": "money", "currency": "THB", "selected": "2026-04",
        "series": [
            {"name": "Revenue", "values": [820_000, 740_000, 620_000, 680_000, 880_000, 940_000]},
            {"name": "Balance", "as": "line", "tone": "bad", "values": [250_000, 80_000, -180_000, -320_000, -140_000, 120_000]}
        ]
    });
    let named: blocks::Named = serde_json::from_value(raw.clone()).unwrap();
    let (lo, hi) = named.axis();
    assert!(lo <= -320_000.0, "axis lo {lo} must cover -320_000");
    assert!(hi >= 940_000.0, "axis hi {hi} must cover 940_000");
    let html = chart(raw);
    assert!(html.contains(">-฿"), "expected negative y tick in {html}");
    assert!(html.contains(">฿0</span>"), "expected zero y tick in {html}");
    let base_at = html.split("<line class=\"base\"").nth(1).expect("base line");
    let base_y: f64 = base_at
        .split("y1=\"")
        .nth(1)
        .and_then(|s| s.split('"').next())
        .expect("base y1")
        .parse()
        .expect("numeric base y1");
    assert!(
        base_y > 0.0 && base_y < 180.0,
        "zero line y={base_y} must sit inside plot"
    );
    let path = html
        .split("<path class=\"s\" d=\"M")
        .nth(1)
        .and_then(|s| s.split('"').next())
        .expect("line path");
    for pt in path.split('L') {
        let y: f64 = pt.split_whitespace().nth(1).expect("y").parse().expect("numeric y");
        assert!(
            (0.0..=180.0).contains(&y),
            "line point y={y} outside [0, 180] in {path}"
        );
    }
}
