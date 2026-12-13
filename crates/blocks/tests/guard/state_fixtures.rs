use std::collections::{BTreeMap, BTreeSet};

use blocks::guard::states::check_states;
use blocks::guard::{self, Baseline, Held, Scope};
use blocks::Built;

fn names(list: &[&str]) -> BTreeSet<String> {
    list.iter().map(|s| (*s).to_owned()).collect()
}

fn checked(pairs: &[(&str, &str)]) -> BTreeMap<String, String> {
    pairs.iter().map(|(k, v)| ((*k).to_owned(), (*v).to_owned())).collect()
}

#[test]
fn state_fixtures_reports_missing_variants_and_passes_when_covered() {
    let seen = check_states(&names(&["inbox"]), &checked(&[("inbox", "screens/inbox.json")]));
    let ats: Vec<&str> = seen.iter().map(|s| s.at.as_str()).collect();
    assert_eq!(ats, ["state/empty", "state/loading", "state/error", "state/long"]);
    assert!(seen.iter().all(|s| s.rule == "guard/state-fixtures"));

    let partial = check_states(
        &names(&["inbox", "inbox-empty", "inbox.loading"]),
        &checked(&[
            ("inbox", "screens/inbox.json"),
            ("inbox-empty", "screens/inbox-empty.json"),
        ]),
    );
    let partial_ats: Vec<&str> = partial.iter().map(|s| s.at.as_str()).collect();
    assert_eq!(partial_ats, ["state/error", "state/long"]);

    let full = check_states(
        &names(&["inbox", "inbox-empty", "inbox.loading", "inbox_error", "inbox-long"]),
        &checked(&[("inbox", "screens/inbox.json")]),
    );
    assert_eq!(full, vec![]);
}

#[test]
fn baseline_requires_non_empty_reason_at_v18_and_for_state_waivers_while_keeping_legacy_valid() {
    let legacy: Baseline =
        serde_json::from_str(r#"{ "guard": 13, "known": [{ "rule": "lint/title-long", "at": "screen#s" }] }"#).unwrap();
    assert_eq!(legacy.guard, 13);
    assert_eq!(legacy.known[0].reason, None);

    let err_v18 = serde_json::from_str::<Baseline>(
        r#"{ "guard": 18, "known": [{ "rule": "lint/title-long", "at": "screen#s" }] }"#,
    )
    .unwrap_err();
    assert!(err_v18.to_string().contains("reason"), "{err_v18}");

    let err_blank = serde_json::from_str::<Baseline>(
        r#"{ "guard": 13, "known": [{ "rule": "lint/title-long", "at": "screen#s", "reason": "   " }] }"#,
    )
    .unwrap_err();
    assert!(err_blank.to_string().contains("reason"), "{err_blank}");

    let err_state = serde_json::from_str::<Baseline>(
        r#"{ "guard": 13, "known": [{ "rule": "guard/state-fixtures", "at": "state/*" }] }"#,
    )
    .unwrap_err();
    assert!(err_state.to_string().contains("reason"), "{err_state}");

    let err_v18_rule =
        serde_json::from_str::<Baseline>(r#"{ "guard": 13, "known": [{ "rule": "css/no-restyle", "at": ".card" }] }"#)
            .unwrap_err();
    assert!(err_v18_rule.to_string().contains("reason"), "{err_v18_rule}");

    let err_inline = serde_json::from_str::<Baseline>(
        r#"{ "guard": 13, "known": [{ "rule": "guard/no-inline-waiver", "at": "screen#s", "reason": "nope" }] }"#,
    )
    .unwrap_err();
    assert!(err_inline.to_string().contains("not allowed"), "{err_inline}");

    let ok: Baseline = serde_json::from_str(
        r#"{ "guard": 18, "known": [{ "rule": "guard/state-fixtures", "at": "state/*", "reason": "static settings screen" }] }"#,
    )
    .unwrap();
    assert_eq!(
        String::from(ok.known[0].reason.clone().unwrap()),
        "static settings screen"
    );
}

#[test]
fn judge_waives_state_fixtures_with_reasoned_baseline_and_tighten_retains_or_prunes_it() {
    let baseline: Baseline = serde_json::from_str(
        r#"{ "guard": 18, "known": [{ "rule": "guard/state-fixtures", "at": "state/*", "reason": "purely static screen" }] }"#,
    )
    .unwrap();
    let seen = check_states(&names(&["about"]), &checked(&[("about", "screens/about.json")]));
    let findings: Vec<_> = seen
        .into_iter()
        .filter_map(|s| guard::finding(s, "screens/about.json"))
        .collect();
    let held = Held {
        baselines: BTreeMap::from([("about".to_owned(), baseline.clone())]),
        base: Some(BTreeMap::new()),
        ..Held::default()
    };
    let scope_on = Scope {
        fixtures: checked(&[("about", "screens/about.json")]),
        states: true,
        ..Scope::default()
    };
    let out = guard::judge(&findings, &held, &scope_on);
    assert!(out.pass, "{out:?}");
    assert_eq!(out.known.len(), 4);

    let tightened_active = guard::tighten(Some(&baseline), &out.known, &[], false, true);
    assert_eq!(tightened_active.known.len(), 1);
    assert_eq!(tightened_active.known[0].rule, "guard/state-fixtures");
    assert_eq!(tightened_active.known[0].at, "state/*");

    let tightened_resolved = guard::tighten(Some(&baseline), &[], &[], false, true);
    assert!(tightened_resolved.known.is_empty(), "{tightened_resolved:?}");

    let tightened_off = guard::tighten(Some(&baseline), &[], &[], false, false);
    assert_eq!(tightened_off.known.len(), 1);

    let scope_off = Scope {
        fixtures: checked(&[("about", "screens/about.json")]),
        states: false,
        ..Scope::default()
    };
    let out_off = guard::judge(&[], &held, &scope_off);
    assert!(out_off.pass, "{out_off:?}");
}

#[test]
fn inline_waivers_in_screen_json_are_rejected_without_flagging_app_payload_keys() {
    let screen = Built::new(serde_json::json!({
        "type": "screen",
        "id": "s",
        "title": "Queue",
        "blocks-ignore": ["lint/title-long"],
        "blocks": [
            {
                "type": "text",
                "id": "t",
                "markdown": "<!-- blocks-ignore lint/label-long --> Ready"
            }
        ]
    }));
    let seen = guard::lint(&screen, &[]);
    assert_eq!(seen.len(), 2, "{seen:?}");
    assert!(seen.iter().all(|s| s.rule == "guard/no-inline-waiver"));
    assert_eq!(seen[0].at, "screen#s");
    assert_eq!(seen[1].at, "screen#s/text#t");

    let domain = Built::new(serde_json::json!({
        "type": "screen",
        "id": "s",
        "title": "Billing",
        "state": { "waiver": true, "suppress": false },
        "blocks": [
            {
                "type": "island",
                "id": "fee",
                "view": "fee-panel",
                "height": 120,
                "props": { "waivers": ["late-fee"], "comment": "ignore old notice" },
                "blocks": [{ "type": "text", "markdown": "Fee waiver active." }]
            }
        ]
    }));
    let domain_seen: Vec<_> = guard::lint(&domain, &[])
        .into_iter()
        .filter(|s| s.rule == "guard/no-inline-waiver")
        .collect();
    assert_eq!(domain_seen, vec![]);
}
