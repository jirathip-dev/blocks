#![cfg(feature = "input")]

use blocks::input::Read;
use blocks::{
    CascaderField, CascaderOption, CustomPreset, DateField, DatePreset, DatePresetToken, Fields, FromField, Misfit,
    NumberField,
};
use serde_json::{json, Value};

fn one<T: FromField<K>, K: blocks::Sends>(sent: Value, field: &K) -> Result<T, Vec<(String, Misfit)>> {
    let values: Fields = serde_json::from_value(sent).unwrap();
    let mut r = Read::new(&values);
    r.take::<T, K>("x", field)
        .ok_or_else(|| r.invalid().iter().map(|(n, m)| (n.to_string(), m.clone())).collect())
}

fn no(m: Misfit) -> Result<f64, Vec<(String, Misfit)>> {
    Err(vec![("x".into(), m)])
}

#[test]
fn a_number_reads_a_json_number_or_its_text_and_refuses_one_outside_min_and_max_or_with_places_it_may_not_have() {
    let runs = NumberField::new("x").min(1).max(16).precision(0u8);
    assert_eq!(one::<u32, _>(json!({"x": 4}), &runs), Ok(4));
    assert_eq!(one::<f64, _>(json!({"x": "12"}), &runs), Ok(12.0));
    assert_eq!(one::<f64, _>(json!({"x": 17}), &runs), no(Misfit::Range));
    assert_eq!(one::<f64, _>(json!({"x": 0}), &runs), no(Misfit::Range));
    assert_eq!(one::<f64, _>(json!({"x": 2.5}), &runs), no(Misfit::Whole));
    assert_eq!(one::<f64, _>(json!({"x": "four"}), &runs), no(Misfit::Number));
    assert_eq!(one::<Option<f64>, _>(json!({"x": null}), &runs), Ok(None));
    assert_eq!(one::<f64, _>(json!({"x": ""}), &runs), no(Misfit::Required));
}

#[test]
fn a_number_steps_by_its_stride_clamps_into_its_bounds_and_shows_its_places() {
    let cost = NumberField::new("x")
        .min(0)
        .max(100)
        .step(serde_json::Number::from_f64(0.25).unwrap())
        .precision(2u8);
    assert_eq!(cost.stepped(12.5, 1.0), 12.75);
    assert_eq!(cost.stepped(12.5, -10.0), 10.0);
    assert_eq!(cost.clamp(250.0), 100.0);
    assert_eq!(cost.clamp(4.567), 4.57);
    assert_eq!(cost.shown(12.5), "12.50");
    assert!(!cost.can(100.0, true) && cost.can(100.0, false) && !cost.can(0.0, false));
    let free = NumberField::new("x");
    assert_eq!(
        (free.stride(), free.shown(7.5), free.clamp(-3.0)),
        (1.0, "7.5".to_string(), -3.0)
    );
    let still = NumberField::new("x").read_only(true);
    assert!(
        !still.can(1.0, true) && !still.can(1.0, false),
        "read_only moves neither way"
    );
}

fn tree() -> CascaderField {
    let leaf = |v: &str| CascaderOption::new(v, v.to_uppercase());
    CascaderField::new(
        "x",
        vec![
            CascaderOption::new("prod", "Prod").children(vec![
                CascaderOption::new("blocks", "Blocks").children(vec![leaf("main"), leaf("staging")]),
                CascaderOption::new("old", "Old")
                    .children(vec![leaf("main")])
                    .disabled(),
            ]),
            CascaderOption::new("lab", "Lab").children(vec![leaf("main")]),
        ],
    )
}

#[test]
fn a_cascader_reads_the_whole_path_it_sends_and_its_leaf_and_refuses_a_branch_a_greyed_out_step_or_no_path() {
    let t = tree();
    let path = || Ok(vec!["prod".to_string(), "blocks".into(), "staging".into()]);
    assert_eq!(
        one::<Vec<String>, _>(json!({"x": ["prod", "blocks", "staging"]}), &t),
        path()
    );
    assert_eq!(
        one::<Vec<String>, _>(json!({"x": "[\"prod\",\"blocks\",\"staging\"]"}), &t),
        path(),
        "a no-JS post sends the path as JSON text"
    );
    assert_eq!(one::<String, _>(json!({"x": ["lab", "main"]}), &t), Ok("main".into()));
    let choice = |sent: Value| one::<Vec<String>, _>(json!({ "x": sent }), &t);
    let no = Err(vec![("x".to_string(), Misfit::Choice)]);
    assert_eq!(
        choice(json!(["prod", "blocks"])),
        no,
        "a branch without change_on_select"
    );
    assert_eq!(choice(json!(["prod", "old", "main"])), no, "a greyed out step");
    assert_eq!(choice(json!(["main"])), no, "no path of the options");
    assert_eq!(choice(json!("prod")), Err(vec![("x".to_string(), Misfit::Shape)]));
    let branch = tree().change_on_select(true);
    assert_eq!(
        one::<Vec<String>, _>(json!({"x": ["prod", "blocks"]}), &branch),
        Ok(vec!["prod".into(), "blocks".into()])
    );
    assert_eq!(one::<Option<Vec<String>>, _>(json!({"x": []}), &t), Ok(None));
}

#[test]
fn a_cascader_lists_its_paths_says_one_with_its_separator_and_finds_them_by_every_typed_word() {
    let t = tree().path_separator(" › ");
    let paths: Vec<String> = t.paths().iter().map(|(v, _)| v.join("/")).collect();
    assert_eq!(paths, ["prod/blocks/main", "prod/blocks/staging", "lab/main"]);
    assert_eq!(
        t.said(&["prod".into(), "blocks".into(), "main".into()]),
        "Prod › Blocks › MAIN"
    );
    assert_eq!(t.said(&["nope".into()]), "");
    let found: Vec<String> = t.found("blocks MAIN").iter().map(|(_, l)| l.join("/")).collect();
    assert_eq!(found, ["Prod/Blocks/MAIN"]);
    assert!(t.searched(), "eight choices in all, greyed out ones too");
    assert!(!tree().search(false).searched());
    let small = CascaderField::new("x", vec![CascaderOption::new("a", "A")]);
    assert!(!small.searched() && small.search(true).searched());
    let branches: Vec<String> = tree()
        .change_on_select(true)
        .paths()
        .iter()
        .map(|(v, _)| v.join("/"))
        .collect();
    assert_eq!(
        branches,
        [
            "prod",
            "prod/blocks",
            "prod/blocks/main",
            "prod/blocks/staging",
            "lab",
            "lab/main"
        ]
    );
}

fn span(
    p: impl Into<DatePreset>,
    today: Option<&str>,
    min: Option<&str>,
    max: Option<&str>,
) -> Option<(String, String)> {
    p.into().resolve(today, min, max)
}

fn days(a: &str, b: &str) -> (String, String) {
    (a.into(), b.into())
}

#[test]
fn a_built_in_preset_counts_back_from_the_screens_today_and_an_apps_own_is_as_written() {
    let today = Some("2026-12-14");
    let cases = [
        (DatePresetToken::Today, Some(days("2026-12-14", "2026-12-14"))),
        (DatePresetToken::Yesterday, Some(days("2026-12-13", "2026-12-13"))),
        (DatePresetToken::Last7Days, Some(days("2026-12-08", "2026-12-14"))),
        (DatePresetToken::Last30Days, Some(days("2026-11-15", "2026-12-14"))),
        (DatePresetToken::ThisMonth, Some(days("2026-12-01", "2026-12-14"))),
        (DatePresetToken::LastMonth, Some(days("2026-11-01", "2026-11-30"))),
        (DatePresetToken::ThisQuarter, Some(days("2026-10-01", "2026-12-14"))),
    ];
    for (token, want) in cases {
        assert_eq!(span(token.clone(), today, None, None), want, "{token:?}");
    }
    assert_eq!(
        span(DatePresetToken::LastMonth, Some("2027-01-05"), None, None),
        Some(days("2026-12-01", "2026-12-31"))
    );
    assert_eq!(
        span(DatePresetToken::Today, None, None, None),
        None,
        "no today, nothing to count from"
    );
    assert_eq!(
        span(DatePresetToken::Other("next-week".into()), today, None, None),
        None
    );
    let q4 = CustomPreset {
        label: "Q4".into(),
        value: "2026-10-01/2026-12-31".into(),
    };
    assert_eq!(
        span(q4.clone(), None, None, None),
        Some(days("2026-10-01", "2026-12-31"))
    );
    assert_eq!(
        span(q4.clone(), None, Some("2026-11-01"), Some("2026-12-14")),
        Some(days("2026-11-01", "2026-12-14")),
        "held inside min and max"
    );
    assert_eq!(
        span(q4, None, Some("2027-01-01"), None),
        None,
        "wholly outside: greyed out"
    );
    let wire: Vec<DatePreset> =
        serde_json::from_value(json!(["last-7-days", {"label": "Q4", "value": "2026-10-01"}])).unwrap();
    assert_eq!(wire[0], DatePreset::Token(DatePresetToken::Last7Days));
    assert_eq!(
        wire[1].resolve(None, None, None),
        Some(days("2026-10-01", "2026-10-01"))
    );
}

#[test]
fn a_range_calendar_counts_months_lays_each_out_sunday_first_and_heads_it_in_the_screens_style() {
    assert_eq!(DateField::month("2026-12-14", 0).as_deref(), Some("2026-12-01"));
    assert_eq!(DateField::month("2026-12-14", 1).as_deref(), Some("2027-01-01"));
    assert_eq!(DateField::month("2026-01-31", -1).as_deref(), Some("2025-12-01"));
    let dec = DateField::grid("2026-12-01");
    assert_eq!(
        (dec.len(), dec[1].clone(), dec[2].as_deref()),
        (33, None, Some("2026-12-01")),
        "1 Dec 2026 is a Tuesday"
    );
    assert_eq!(dec.last().cloned().flatten().as_deref(), Some("2026-12-31"));
    assert_eq!(DateField::grid("2026-02-01").iter().flatten().count(), 28);
    assert_eq!(DateField::span("2026-12-08", "2026-12-14"), 7);
    let th: blocks::Locale = serde_json::from_value(json!({"lang": "th", "era": "be"})).unwrap();
    assert_eq!(DateField::heading("2026-12-01", &blocks::Locale::default()), "Dec 2026");
    assert_eq!(DateField::heading("2026-12-01", &th), "ธ.ค. 2569");
    assert_eq!(DatePreset::Token(DatePresetToken::Last7Days).label(&th), "7 วันที่ผ่านมา");
}
