use blocks::guard;
use blocks::Built;
use serde_json::{json, Value};

fn rules(screen: Value) -> Vec<String> {
    guard::lint(&Built::new(screen), &[])
        .into_iter()
        .map(|s| s.rule)
        .collect()
}

fn screen(title: &str, blocks: &Value) -> Value {
    json!({ "type": "screen", "id": "s", "title": title, "blocks": blocks })
}

fn inset_section(blocks: &Value) -> Value {
    screen(
        "Workspace",
        &json!([{
            "type": "section",
            "id": "group",
            "header": "Active",
            "frame": "inset",
            "blocks": blocks
        }]),
    )
}

fn nesting_rules(v: Value) -> Vec<String> {
    rules(v)
        .into_iter()
        .filter(|r| r == "card/nested" || r == "lint/nesting")
        .collect()
}

fn deals_section(rows: &Value) -> Value {
    screen(
        "Deals",
        &json!([{
            "type": "section",
            "id": "sec",
            "header": "Pipeline",
            "blocks": [{ "type": "list", "id": "rows", "rows": rows }]
        }]),
    )
}

#[test]
fn card_nested_catches_card_in_card_and_stacked_single_row_cards_without_overlapping_lint_nesting() {
    let nested = screen(
        "Runs",
        &json!([{
            "type": "card",
            "id": "outer",
            "title": "Build",
            "blocks": [{ "type": "card", "id": "inner", "title": "Step", "subtitle": "passed" }]
        }]),
    );
    assert_eq!(rules(nested), vec!["card/nested"]);

    let stacked = screen(
        "Orders",
        &json!([
            { "type": "card", "id": "c1", "title": "Order #1", "subtitle": "Pending" },
            { "type": "card", "id": "c2", "title": "Order #2", "subtitle": "Shipped" },
            { "type": "card", "id": "c3", "title": "Order #3", "subtitle": "Delivered" }
        ]),
    );
    assert_eq!(rules(stacked), vec!["card/nested"]);

    let flat_list = screen(
        "Orders",
        &json!([{
            "type": "list",
            "id": "orders",
            "rows": [
                { "type": "row", "id": "r1", "title": "Order #1", "value": "Pending" },
                { "type": "row", "id": "r2", "title": "Order #2", "value": "Shipped" },
                { "type": "row", "id": "r3", "title": "Order #3", "value": "Delivered" }
            ]
        }]),
    );
    assert_eq!(rules(flat_list), Vec::<String>::new());
}

#[test]
fn card_nested_permits_card_directly_inside_inset_framed_section() {
    let inset = inset_section(&json!([
        { "type": "card", "id": "c1", "title": "Deploy", "subtitle": "Ready" },
        { "type": "card", "id": "c2", "title": "Rollback", "subtitle": "Standby" }
    ]));
    assert_eq!(nesting_rules(inset), Vec::<String>::new());

    let card_in_card_inside_inset = inset_section(&json!([{
        "type": "card",
        "id": "outer",
        "title": "Deploy",
        "blocks": [{ "type": "card", "id": "inner", "title": "Substep" }]
    }]));
    assert_eq!(nesting_rules(card_in_card_inside_inset), vec!["card/nested"]);
}

#[test]
fn chrome_over_pillified_flags_item_and_section_excess_without_overlapping_chips_too_many() {
    let bad_card = screen(
        "Deals",
        &json!([{
            "type": "card",
            "id": "c1",
            "title": "Renewal",
            "badge": { "text": "Open" },
            "badges": [
                { "text": "Priority" },
                { "text": "Enterprise" },
                { "text": "Annual" }
            ]
        }]),
    );
    assert_eq!(rules(bad_card), vec!["chrome/over-pillified"]);

    let bad_section = deals_section(&json!([
        { "type": "row", "id": "r1", "title": "Deal 1", "badges": [{ "text": "A" }, { "text": "B" }, { "text": "C" }] },
        { "type": "row", "id": "r2", "title": "Deal 2", "badges": [{ "text": "D" }, { "text": "E" }, { "text": "F" }] },
        { "type": "row", "id": "r3", "title": "Deal 3", "badge": { "text": "G" } }
    ]));
    assert_eq!(rules(bad_section), vec!["chrome/over-pillified"]);

    let clean = deals_section(&json!([
        { "type": "row", "id": "r1", "title": "Deal 1", "badge": { "text": "Open" }, "badges": [{ "text": "Annual" }] },
        { "type": "row", "id": "r2", "title": "Deal 2", "badge": { "text": "Won" } }
    ]));
    assert_eq!(rules(clean), Vec::<String>::new());

    let chips_only = screen(
        "Filter",
        &json!([{
            "type": "choice",
            "id": "tags",
            "name": "tag",
            "options": (0..11).map(|i| json!({ "value": format!("t{i}"), "label": format!("Tag {i}") })).collect::<Vec<_>>()
        }]),
    );
    assert_eq!(rules(chips_only), vec!["chips/too-many"]);
}

#[test]
fn copy_ai_slop_catches_marketing_cliches_and_repeated_kickers_without_overlapping_placeholder() {
    let slop = screen(
        "Workspace",
        &json!([
            { "type": "text", "id": "t1", "markdown": "Welcome to your seamless workspace. Unlock insights and empower teams with everything you need. Get started today." }
        ]),
    );
    let seen = guard::lint(&Built::new(slop), &[]);
    assert!(seen.iter().all(|s| s.rule == "copy/ai-slop"));
    assert!(seen.len() >= 5, "{seen:?}");

    let kickers = screen(
        "Capabilities",
        &json!([
            { "type": "card", "id": "c1", "meta": "FEATURE", "title": "Search", "blocks": [{ "type": "text", "id": "x1", "markdown": "Indexed logs." }] },
            { "type": "card", "id": "c2", "meta": "FEATURE", "title": "Export", "blocks": [{ "type": "text", "id": "x2", "markdown": "CSV snapshots." }] }
        ]),
    );
    assert_eq!(rules(kickers), vec!["copy/ai-slop"]);

    let placeholder_only = screen(
        "Accounts",
        &json!([{ "type": "text", "id": "t1", "markdown": "John Doe at Acme uses Lorem ipsum." }]),
    );
    let ph_rules: Vec<String> = rules(placeholder_only);
    assert!(ph_rules.iter().all(|r| r == "lint/placeholder"), "{ph_rules:?}");

    let clean = screen(
        "Vault",
        &json!([
            { "type": "text", "id": "t1", "markdown": "Two signing keys rotate next Tuesday." },
            { "type": "button", "id": "b1", "label": "Unlock", "action": "unlock" }
        ]),
    );
    assert_eq!(rules(clean), Vec::<String>::new());
}

#[test]
fn layout_hero_slop_catches_kpi_walls_and_operational_hero_boilerplate() {
    let kpi_blocks = screen(
        "Metrics",
        &json!([{
            "type": "section",
            "id": "wall",
            "header": "All metrics",
            "blocks": (1..=7).map(|i| json!({
                "type": "stat",
                "id": format!("st{i}"),
                "label": format!("Metric {i}"),
                "value": i
            })).collect::<Vec<_>>()
        }]),
    );
    assert_eq!(rules(kpi_blocks), vec!["layout/hero-slop"]);

    let hero_ops = screen(
        "Fleet",
        &json!([
            { "type": "hero", "id": "h1", "title": "Fleet control", "subtitle": "Live status" },
            { "type": "stat", "id": "k1", "label": "Active", "value": 4 },
            { "type": "list", "id": "l1", "rows": [{ "type": "row", "id": "r1", "title": "Runner A" }] }
        ]),
    );
    assert_eq!(rules(hero_ops), vec!["layout/hero-slop"]);

    let eyebrow_hero_kpi = json!({
        "type": "screen",
        "id": "s",
        "title": "Fleet",
        "aside": "Overview",
        "blocks": [
            { "type": "hero", "id": "h1", "title": "Fleet control", "subtitle": "Live status" },
            { "type": "stat", "id": "k1", "label": "Active", "value": 4 }
        ]
    });
    assert_eq!(rules(eyebrow_hero_kpi), vec!["layout/hero-slop"]);

    let clean_ops = screen(
        "Fleet",
        &json!([
            { "type": "stat", "id": "k1", "items": [
                { "label": "Active", "value": 4 },
                { "label": "Queued", "value": 2 }
            ] },
            { "type": "list", "id": "l1", "rows": [{ "type": "row", "id": "r1", "title": "Runner A" }] }
        ]),
    );
    assert_eq!(rules(clean_ops), Vec::<String>::new());
}

#[test]
fn css_anti_slop_catches_side_tab_raw_blur_and_gray_on_color_with_clean_passes() {
    let bad = "\
.b-card { border-left: 4px solid var(--l); }
.panel { border-radius: var(--r2); border-inline-start: 3px solid var(--accent); }
.b-card { backdrop-filter: blur(12px); }
.b-card[data-tone=\"warn\"] { color: var(--mute); }
.b-card { background: var(--l); color: var(--mute); }
";
    let seen = guard::lint_css(bad, Some("app.css"));
    let anti: Vec<(u32, String)> = seen
        .iter()
        .map(|s| {
            assert_eq!(s.rule, "css/anti-slop", "{s:?}");
            (s.line.unwrap(), s.detail.clone())
        })
        .collect();
    assert_eq!(anti.len(), 5, "{anti:?}");
    assert!(anti[0].0 == 1 && anti[0].1.starts_with("side-tab:"));
    assert!(anti[1].0 == 2 && anti[1].1.starts_with("side-tab:"));
    assert!(anti[2].0 == 3 && anti[2].1.starts_with("backdrop-filter:"));
    assert!(anti[3].0 == 4 && anti[3].1.starts_with("gray-on-color:"));
    assert!(anti[4].0 == 5 && anti[4].1.starts_with("gray-on-color:"));

    let clean = "\
.b-card { border: 1px solid var(--edge); color: var(--fg); background: var(--card); }
.b-modal { backdrop-filter: var(--glass-blur); }
.b-card[data-tone=\"warn\"] { color: var(--fg); }
.b-card[data-tone=\"mute\"] { color: var(--mute); }
.b-card { background: var(--card); color: var(--mute); }
";
    assert_eq!(guard::lint_css(clean, Some("app.css")), vec![]);
}
