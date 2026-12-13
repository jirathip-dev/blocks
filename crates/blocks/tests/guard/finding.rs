use crate::repo::{read, root};
use blocks::guard::{self, Severity};
use blocks::Built;

#[test]
fn a_finding_carries_its_rules_fix_and_names_the_block_by_its_ids() {
    let path = root().join("fixtures/guard/bad/lint/label-long.json");
    let seen = guard::lint(&read(&path), &[]);
    let found: Vec<_> = seen
        .into_iter()
        .map(|s| guard::finding(s, "fixtures/guard/bad/lint/label-long.json").unwrap())
        .collect();
    assert_eq!(found.len(), 1);
    let f = &found[0];
    assert_eq!(f.at, "screen#s/button#go");
    assert_eq!(f.severity, Severity::Error);
    assert_eq!(f.file, "fixtures/guard/bad/lint/label-long.json");
    assert_eq!(
        f.message,
        "a button, act or chip label, or a message's or tool's name, over 30 characters, a system message's divider label over 80, or a badge over 20: 38 characters"
    );
    assert_eq!(f.fix, guard::rule("lint/label-long").unwrap().fix);
    assert_eq!(f.doc.as_deref(), Some("skill/blocks/rules/quality.md"));
    let json = serde_json::to_value(f).unwrap();
    assert_eq!(json["severity"], "error");
    assert_eq!(json["fix"], f.fix.as_str());
    assert_eq!(json["doc"], "skill/blocks/rules/quality.md");
}

#[test]
fn a_block_with_no_id_is_named_by_its_place_among_its_kind() {
    let path = root().join("fixtures/guard/bad/lint/depth.json");
    let at: Vec<String> = guard::lint(&read(&path), &[]).into_iter().map(|s| s.at).collect();
    let deep = "screen#s/list~0/list~0/list~0/list~0/list~0/list~0/text~0";
    assert_eq!(at, [deep]);
    let level = root().join("fixtures/guard/bad/lint/level-blocks.json");
    let mut built = read(&level).value().clone();
    built["blocks"][12]["id"] = "last".into();
    let walk = guard::lint(&Built::new(built), &[]);
    assert_eq!(walk.len(), 1);
    assert_eq!(walk[0].at, "screen#s");
}

#[test]
fn a_seen_of_no_rule_makes_no_finding() {
    let seen: guard::Seen = serde_json::from_str(r#"{"rule": "render/nope", "at": "", "detail": ""}"#).unwrap();
    assert_eq!(guard::finding(seen, "x.json"), None);
    let probe: guard::Seen = serde_json::from_str(
        r#"{"rule": "css/fixed-width", "at": "", "detail": "480 px", "file": "app.css", "line": 7}"#,
    )
    .unwrap();
    let f = guard::finding(probe, "fixtures/screens/queue.json").unwrap();
    assert_eq!((f.file.as_str(), f.line), ("app.css", Some(7)));
    assert_eq!(f.fix, "Use `max-width`, or a width in `%`.");
}

#[test]
fn a_card_holding_a_config_with_folding_groups_passes_lint_and_a_blank_group_label_fails() {
    let crew: serde_json::Value =
        serde_json::from_str(include_str!("../../../../fixtures/blocks/config-crew.json")).unwrap();
    let good = Built::new(serde_json::json!({
        "type": "screen", "id": "crew-screen", "title": "Site",
        "blocks": [{ "type": "card", "id": "crew-card", "title": "Crew", "blocks": [crew] }]
    }));
    assert_eq!(guard::lint(&good, &[]), vec![]);

    let section_in_card = Built::new(serde_json::json!({
        "type": "screen", "id": "s", "title": "Site",
        "blocks": [{
            "type": "card", "id": "c", "title": "Crew",
            "blocks": [{
                "type": "section", "id": "sec", "header": "Team A",
                "fold": { "open": true },
                "blocks": [{ "type": "text", "markdown": "Ann" }]
            }]
        }]
    }));
    let nesting: Vec<String> = guard::lint(&section_in_card, &[]).into_iter().map(|s| s.rule).collect();
    assert_eq!(nesting, ["lint/nesting"]);

    let blank = Built::new(serde_json::json!({
        "type": "screen", "id": "s", "title": "Site",
        "blocks": [{
            "type": "config", "id": "crew", "action": "toggle-crew",
            "groups": [{
                "label": "   ",
                "fields": [{ "type": "toggle", "as": "check", "name": "ann", "label": "Ann" }]
            }]
        }]
    }));
    let rules: Vec<String> = guard::lint(&blank, &[]).into_iter().map(|s| s.rule).collect();
    assert_eq!(rules, ["lint/label-empty"]);
}

#[test]
fn every_rule_has_an_existing_skill_rules_doc_pointer() {
    for r in guard::RULES {
        let seen = guard::Seen {
            rule: r.id.into(),
            ..guard::Seen::default()
        };
        let doc = guard::finding(seen, "x.json").unwrap().doc.unwrap();
        assert!(doc.starts_with("skill/blocks/rules/"), "{}: {doc}", r.id);
        assert!(root().join(&doc).is_file(), "{}: missing {doc}", r.id);
    }
}
