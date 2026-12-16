use std::collections::BTreeSet;
use std::path::Path;

use blocks::behave::{lit, start, view, View};
use blocks::expr::{eval, Expr, Lit, State};
use blocks::Built;
use serde::Deserialize;
use serde_json::Value;

#[derive(Deserialize)]
struct Case {
    expr: Value,
    want: Lit,
    #[serde(default)]
    state: Option<State>,
}

#[derive(Deserialize)]
struct File {
    state: State,
    cases: Vec<Case>,
    #[serde(default)]
    screen: Option<Value>,
    #[serde(default)]
    view: Option<View>,
    #[serde(default)]
    lit: Vec<LitCase>,
}

#[derive(Deserialize)]
struct LitCase {
    field: Value,
    held: Value,
    want: Lit,
}

fn ops(v: &Value, out: &mut BTreeSet<String>) {
    match v {
        Value::Object(o) => {
            out.extend(o.keys().cloned());
            o.values().for_each(|x| ops(x, out));
        }
        Value::Array(a) => a.iter().for_each(|x| ops(x, out)),
        _ => {
            out.insert("lit".into());
        }
    }
}

#[test]
fn eval_gives_every_fixtures_behave_case_its_value() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/behave");
    let (mut bad, mut seen, mut n) = (vec![], BTreeSet::new(), 0);
    for e in std::fs::read_dir(&dir).unwrap() {
        let p = e.unwrap().path();
        let file: File = serde_json::from_str(&std::fs::read_to_string(&p).unwrap()).unwrap();
        if let (Some(screen), Some(want)) = (&file.screen, &file.view) {
            let got = view(&Built::new(screen.clone()), &file.state);
            if &got != want {
                bad.push(format!("{}: view gave {got:?}, not {want:?}", p.display()));
            }
        }
        for c in file.cases {
            n += 1;
            ops(&c.expr, &mut seen);
            let expr: Expr = serde_json::from_value(c.expr.clone()).unwrap();
            assert_eq!(
                serde_json::to_value(&expr).unwrap(),
                c.expr,
                "{} does not round-trip",
                c.expr
            );
            let got = eval(&expr, c.state.as_ref().unwrap_or(&file.state));
            if got != c.want {
                bad.push(format!("{}: {} gave {got:?}, not {:?}", p.display(), c.expr, c.want));
            }
        }
    }
    assert!(n >= 50, "only {n} cases");
    assert!(bad.is_empty(), "{}", bad.join("\n"));
    let every = [
        "get", "not", "all", "any", "eq", "lt", "len", "has", "is", "add", "sub", "mul", "div", "cat", "pick", "lit",
        "fold",
    ];
    let missing: Vec<&str> = every.into_iter().filter(|k| !seen.contains(*k)).collect();
    assert!(missing.is_empty(), "no case uses {missing:?}");
}

#[test]
fn lit_gives_every_fixtures_behave_fields_case_its_local_state() {
    let p = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/behave/fields.json");
    let file: File = serde_json::from_str(&std::fs::read_to_string(p).unwrap()).unwrap();
    assert!(file.lit.len() >= 8, "only {} cases", file.lit.len());
    for c in file.lit {
        assert_eq!(lit(&c.field, &c.held), c.want, "{} holding {}", c.field, c.held);
    }
}

#[test]
fn a_slider_with_no_value_starts_at_its_min_and_one_with_a_value_at_it() {
    let screen = serde_json::json!({ "type": "form", "id": "f", "fields": [
        { "type": "slider", "name": "crates", "min": 0, "max": 24 },
        { "type": "slider", "name": "size", "min": 80, "max": 130, "value": 110 },
    ] });
    let s = start(&Built::new(serde_json::from_value(screen).unwrap()));
    assert_eq!(s.get("crates"), Some(&Lit::Num(0.into())));
    assert_eq!(s.get("size"), Some(&Lit::Num(110.into())));
}

fn screen() -> Built {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/behave/view.json");
    let file: File = serde_json::from_str(&std::fs::read_to_string(dir).unwrap()).unwrap();
    Built::new(file.screen.unwrap())
}

#[test]
fn start_takes_the_screen_state_each_field_value_and_the_first_chip() {
    let s = start(&screen());
    assert_eq!(s.get("more"), Some(&Lit::Bool(false)));
    assert_eq!(s.get("plan"), Some(&Lit::Str("free".into())));
    assert_eq!(s.get("email"), Some(&Lit::Null));
    assert_eq!(s.get("ada"), Some(&Lit::Str("8".into())));
    assert_eq!(s.get("bo"), Some(&Lit::Bool(false)));
    assert_eq!(s.get("pg"), Some(&Lit::Num(3.into())));
    assert_eq!(s.get("tour"), Some(&Lit::Str("a/2".into())));
    let v = view(&screen(), &s);
    assert_eq!(
        v.hidden.iter().filter(|h| h.starts_with('t')).collect::<Vec<_>>(),
        ["t1", "t3"]
    );
    assert_eq!(v.says.get("email").map(String::as_str), Some("Enter an email"));
}

#[test]
fn site_writes_hidden_disabled_required_type_maxlength_and_bound_values_from_the_start_state() {
    let html = blocks::site::fragment(&screen(), "/act");
    for want in [
        r#"data-id="plans" hidden="""#,
        r#"data-id="box" hidden="""#,
        r#"<label class="fd" hidden=""><span class="fl"><span class="fk">seats"#,
        r#"name="email" form="b-f3" type="email" autocomplete="off" required="""#,
        r#"name="name" form="b-f3" type="text" autocomplete="off" maxlength="20""#,
        r#"<button class="b-screen__actions" disabled="" type="submit" form="b-f1" data-action="save">"#,
        r#"<button class="b-screen__actions" type="submit" form="b-f2" data-action="help">"#,
        r#"<span class="rv b-row__value"><span data-get="plan">free</span></span>"#,
        r#"<b class="b-stat__value"><span data-get="places">3</span></b>"#,
    ] {
        assert!(html.contains(want), "no {want} in {html}");
    }
    assert!(
        !html.contains(r#"data-id="later" hidden="""#),
        "an unknown operation hid a block"
    );
}

#[test]
fn a_tick_row_holds_the_submit_only_with_an_error_while_ticked_and_its_amount_unchanged() {
    let row = |more: Value| -> blocks::TickField {
        let mut v = serde_json::json!({ "name": "bo", "on": true, "value": "7.5" });
        v.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
        serde_json::from_value(v).unwrap()
    };
    let error = row(serde_json::json!({ "error": "Unsure: read as 7.5" }));
    assert!(error.holds(&Value::from("7.5")));
    assert!(!error.holds(&Value::from("7")));
    assert!(!error.holds(&Value::Bool(false)));
    for note in [
        serde_json::json!({ "was": "8 h" }),
        serde_json::json!({ "doc": "from the sheet" }),
    ] {
        assert!(!row(note).holds(&Value::from("7.5")));
    }
}

#[test]
fn a_rows_buttons_enabled_expression_disables_its_action_in_the_view() {
    let screen = Built::new(serde_json::json!({
        "type": "screen",
        "id": "s",
        "state": { "ok": false },
        "blocks": [{
            "type": "row",
            "id": "r",
            "title": "Order",
            "buttons": [
                { "label": "Approve", "action": "approve", "enabled": { "get": "ok" } },
                { "label": "Cancel", "action": "cancel", "enabled": { "not": { "get": "ok" } } }
            ]
        }]
    }));
    let off = view(&screen, &start(&screen));
    assert!(
        off.acts.contains("approve") && !off.acts.contains("cancel"),
        "{:?}",
        off.acts
    );
    let mut on_state = start(&screen);
    on_state.insert("ok".into(), Lit::Bool(true));
    let on = view(&screen, &on_state);
    assert!(
        !on.acts.contains("approve") && on.acts.contains("cancel"),
        "{:?}",
        on.acts
    );
}

#[test]
fn a_stat_pick_seeds_screen_state_and_filters_blocks_below() {
    let screen = Built::new(serde_json::json!({
        "type": "screen",
        "id": "skills",
        "blocks": [
            {
                "type": "stat",
                "id": "counts",
                "items": [
                    { "id": "expired", "label": "Expired", "value": 3, "tone": "bad" },
                    { "id": "valid", "label": "Valid", "value": 18, "tone": "ok" }
                ],
                "pick": { "name": "cert" }
            },
            {
                "type": "stat",
                "id": "preset",
                "items": [
                    { "id": "expired", "label": "Expired", "value": 3, "tone": "bad" }
                ],
                "pick": { "name": "preset-cert", "default": "expired" }
            },
            {
                "type": "row",
                "id": "r-expired",
                "title": "Ada",
                "show": { "any": [{ "eq": [{ "get": "cert" }, null] }, { "eq": [{ "get": "cert" }, "expired"] }] }
            },
            {
                "type": "row",
                "id": "r-valid",
                "title": "Ben",
                "show": { "any": [{ "eq": [{ "get": "cert" }, null] }, { "eq": [{ "get": "cert" }, "valid"] }] }
            },
            {
                "type": "button",
                "id": "remind",
                "label": "Remind expired",
                "action": "remind",
                "enabled": { "eq": [{ "get": "cert" }, "expired"] }
            }
        ]
    }));
    let initial = start(&screen);
    assert_eq!(initial.get("cert"), Some(&Lit::Null));
    assert_eq!(initial.get("preset-cert"), Some(&Lit::Str("expired".into())));
    let all = view(&screen, &initial);
    assert!(all.hidden.is_empty(), "{:?}", all.hidden);
    assert!(all.disabled.contains("remind"));

    let mut picked = initial.clone();
    picked.insert("cert".into(), Lit::Str("expired".into()));
    let only_expired = view(&screen, &picked);
    assert!(only_expired.hidden.contains("r-valid"));
    assert!(!only_expired.hidden.contains("r-expired"));
    assert!(!only_expired.disabled.contains("remind"));
}

#[test]
fn grouped_form_fields_seed_state_evaluate_expressions_and_pass_check() {
    let crew: serde_json::Value =
        serde_json::from_str(include_str!("../../../fixtures/blocks/config-crew.json")).unwrap();
    let screen = Built::new(serde_json::json!({
        "type": "screen", "id": "site",
        "blocks": [
            crew,
            {
                "type": "button", "id": "go", "label": "Send", "action": "send",
                "enabled": { "get": "crew_ann" }
            }
        ]
    }));
    assert_eq!(screen.check(&[]), vec![]);
    let s = start(&screen);
    assert_eq!(s.get("crew_ann"), Some(&Lit::Bool(true)));
    assert_eq!(s.get("crew_chai"), Some(&Lit::Bool(false)));
    assert_eq!(s.get("crew_dao"), Some(&Lit::Bool(true)));
    let v = view(&screen, &s);
    assert!(!v.disabled.contains("go"));

    let mut off = s.clone();
    off.insert("crew_ann".into(), Lit::Bool(false));
    assert!(view(&screen, &off).disabled.contains("go"));

    let dup = Built::new(serde_json::json!({
        "type": "config", "id": "crew", "action": "toggle-crew",
        "groups": [
            { "label": "A", "fields": [{ "type": "toggle", "name": "dup", "label": "Ann" }] },
            { "label": "B", "fields": [{ "type": "toggle", "name": "dup", "label": "Bo" }] }
        ]
    }));
    assert_eq!(dup.check(&[]), vec![blocks::Fault::State { key: "dup".into() }]);
}
