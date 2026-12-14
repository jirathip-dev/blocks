use std::collections::BTreeMap;

use blocks::guard::{self, Held, Ignore, Scope, Severity};
use blocks::Built;
use serde_json::{json, Value};

fn rules_of(screen: Value) -> Vec<String> {
    guard::lint(&Built::new(screen), &[])
        .into_iter()
        .map(|s| s.rule)
        .collect()
}

fn nav_link(i: usize, icon: Option<&str>) -> Value {
    let mut o = json!({
        "label": format!("Repo {i}"),
        "href": format!("#repo-{i}")
    });
    if let Some(ic) = icon {
        o["icon"] = json!(ic);
    }
    o
}

fn chip_opt(i: usize) -> Value {
    json!({
        "value": format!("r{i}"),
        "label": format!("Repo {i}")
    })
}

fn judged_with_ignore(screen: Value, rule: &str, at: &str) -> guard::Outcome {
    let found: Vec<_> = guard::lint(&Built::new(screen), &[])
        .into_iter()
        .filter_map(|s| guard::finding(s, "screens/s.json"))
        .collect();
    let ig: Ignore = serde_json::from_value(json!({
        "rule": rule,
        "at": at,
        "reason": "explicit waiver for test"
    }))
    .unwrap();
    let held = Held {
        ignores: BTreeMap::from([("s".into(), vec![ig])]),
        ..Held::default()
    };
    let scope = Scope {
        fixtures: BTreeMap::from([("s".into(), "screens/s.json".into())]),
        ..Scope::default()
    };
    guard::judge(&found, &held, &scope)
}

fn side_nav() -> Value {
    json!({
        "type": "nav",
        "id": "side",
        "label": "main",
        "groups": [{
            "links": [
                { "label": "Inbox", "href": "#inbox", "icon": "inbox", "current": true },
                { "label": "Settings", "href": "#settings", "icon": "gear" }
            ]
        }]
    })
}

#[test]
fn nav_missing_icon_flags_sidebar_links_without_icons() {
    let missing = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "side",
            "label": "main",
            "brand": { "label": "Desk", "href": "#home" },
            "groups": [{
                "links": [
                    { "label": "Inbox", "href": "#inbox" },
                    { "label": "Queue", "href": "#queue", "icon": "" },
                    { "label": "Chat", "href": "#chat", "icon": "   " }
                ]
            }],
            "footer": [{ "label": "Settings", "href": "#settings" }]
        }]
    });
    let seen = guard::lint(&Built::new(missing.clone()), &[]);
    let hits: Vec<_> = seen.iter().filter(|s| s.rule == "nav/missing-icon").collect();
    assert_eq!(hits.len(), 5);
    let finding = guard::finding(hits[0].clone(), "screens/s.json").unwrap();
    assert_eq!(finding.severity, Severity::Error);
    assert!(finding.fix.contains("inbox") && finding.fix.contains("initials"));

    let ignored = judged_with_ignore(missing, "nav/missing-icon", "screen#s/nav#side");
    assert!(ignored.pass);
    assert_eq!(ignored.ignored.len(), 5);

    let explicit_side = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "side",
            "label": "main",
            "variant": "side",
            "groups": [{ "links": [{ "label": "Inbox", "href": "#inbox" }] }]
        }]
    });
    assert_eq!(rules_of(explicit_side), vec!["nav/missing-icon"]);
}

#[test]
fn nav_missing_icon_allows_icons_images_children_and_bar_nav() {
    let good_side = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "side",
            "label": "main",
            "brand": { "label": "Desk", "href": "#home", "icon": "home" },
            "groups": [{
                "links": [
                    { "label": "Inbox", "href": "#inbox", "icon": "inbox", "current": true },
                    { "label": "Logo", "href": "#logo", "image": "https://example.com/a.png" },
                    {
                        "label": "Projects",
                        "icon": "folder",
                        "children": [{ "label": "Alpha", "href": "#alpha" }]
                    }
                ]
            }],
            "footer": [{ "label": "Settings", "href": "#settings", "icon": "gear" }]
        }]
    });
    assert_eq!(rules_of(good_side), Vec::<String>::new());

    let bar_nav = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "tabs",
            "label": "views",
            "variant": "bar",
            "groups": [{
                "links": [
                    { "label": "Open", "href": "#open", "current": true },
                    { "label": "Closed", "href": "#closed" }
                ]
            }]
        }]
    });
    assert_eq!(rules_of(bar_nav), Vec::<String>::new());
}

#[test]
fn nav_group_too_long_flags_over_12_direct_links() {
    let thirteen: Vec<Value> = (1..=13).map(|i| nav_link(i, Some("folder"))).collect();
    let bad = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "side",
            "label": "main",
            "groups": [{ "title": "Code", "links": thirteen }]
        }]
    });
    let seen = guard::lint(&Built::new(bad.clone()), &[]);
    assert_eq!(seen.len(), 1);
    assert_eq!(seen[0].rule, "nav/group-too-long");
    assert!(seen[0].detail.contains("Code") && seen[0].detail.contains("13"));
    let finding = guard::finding(seen[0].clone(), "screens/s.json").unwrap();
    assert_eq!(finding.severity, Severity::Error);
    assert!(finding.fix.contains("PickerField") && finding.fix.contains("index screen"));

    let ignored = judged_with_ignore(bad, "nav/group-too-long", "screen#s/nav#side");
    assert!(ignored.pass);
    assert_eq!(ignored.ignored.len(), 1);

    let bar_thirteen: Vec<Value> = (1..=13).map(|i| nav_link(i, None)).collect();
    let bad_bar = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "bar",
            "label": "main",
            "variant": "bar",
            "groups": [{ "links": bar_thirteen }]
        }]
    });
    assert_eq!(rules_of(bad_bar), vec!["nav/group-too-long"]);
}

#[test]
fn nav_group_too_long_allows_12_or_split_groups() {
    let twelve: Vec<Value> = (1..=12).map(|i| nav_link(i, Some("folder"))).collect();
    let at_limit = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "side",
            "label": "main",
            "groups": [{ "title": "Code", "links": twelve }]
        }]
    });
    assert_eq!(rules_of(at_limit), Vec::<String>::new());

    let ten_a: Vec<Value> = (1..=10).map(|i| nav_link(i, Some("folder"))).collect();
    let ten_b: Vec<Value> = (11..=20).map(|i| nav_link(i, Some("chat"))).collect();
    let split = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "blocks": [{
            "type": "nav",
            "id": "side",
            "label": "main",
            "groups": [
                { "title": "Code", "links": ten_a },
                { "title": "Rooms", "links": ten_b }
            ]
        }]
    });
    assert_eq!(rules_of(split), Vec::<String>::new());
}

#[test]
fn chips_too_many_flags_over_10_options_on_choice_and_legacy_chips() {
    let eleven: Vec<Value> = (1..=11).map(chip_opt).collect();
    let bad_choice = json!({
        "type": "screen",
        "id": "s",
        "title": "Queue",
        "blocks": [{
            "type": "choice",
            "id": "fleet",
            "name": "fleet",
            "action": "filter",
            "selected": "r1",
            "options": eleven
        }]
    });
    let seen = guard::lint(&Built::new(bad_choice.clone()), &[]);
    assert_eq!(seen.len(), 1);
    assert_eq!(seen[0].rule, "chips/too-many");
    assert_eq!(seen[0].at, "screen#s/choice#fleet");
    let finding = guard::finding(seen[0].clone(), "screens/s.json").unwrap();
    assert_eq!(finding.severity, Severity::Error);
    assert!(finding.fix.contains("PickerField"));

    let ignored = judged_with_ignore(bad_choice, "chips/too-many", "screen#s/choice#fleet");
    assert!(ignored.pass);
    assert_eq!(ignored.ignored.len(), 1);

    let legacy_bad = json!({
        "type": "screen",
        "id": "s",
        "title": "Queue",
        "blocks": [{
            "type": "chips",
            "id": "fleet",
            "name": "fleet",
            "action": "filter",
            "options": (1..=11).map(chip_opt).collect::<Vec<_>>()
        }]
    });
    let legacy_rules = rules_of(legacy_bad);
    assert!(legacy_rules.contains(&"chips/too-many".into()));
}

#[test]
fn chips_too_many_allows_10_non_chip_and_tiled_choices() {
    let ten = json!({
        "type": "screen",
        "id": "s",
        "title": "Queue",
        "blocks": [{
            "type": "choice",
            "id": "fleet",
            "name": "fleet",
            "action": "filter",
            "selected": "r1",
            "options": (1..=10).map(chip_opt).collect::<Vec<_>>()
        }]
    });
    assert_eq!(rules_of(ten), Vec::<String>::new());

    let non_chip_choice = json!({
        "type": "screen",
        "id": "s",
        "title": "Poll",
        "blocks": [{
            "type": "choice",
            "id": "pick",
            "action": "answer",
            "options": (1..=11).map(chip_opt).collect::<Vec<_>>()
        }]
    });
    assert_eq!(rules_of(non_chip_choice), Vec::<String>::new());

    let tiled_choice = json!({
        "type": "screen",
        "id": "s",
        "title": "Icons",
        "blocks": [{
            "type": "choice",
            "id": "icon",
            "name": "icon",
            "action": "set-icon",
            "options": (1..=11)
                .map(|i| json!({
                    "value": format!("i{i}"),
                    "label": format!("Icon {i}"),
                    "src": format!("/media/i{i}.png")
                }))
                .collect::<Vec<_>>()
        }]
    });
    assert_eq!(rules_of(tiled_choice), Vec::<String>::new());
}

#[test]
fn shell_side_chrome_flags_content_beside_sidebar_nav() {
    let nav = side_nav();
    let bad_blocks = [
        json!({ "type": "section", "id": "snap", "header": "Snapshot", "blocks": [{ "type": "text", "markdown": "ok" }] }),
        json!({ "type": "list", "id": "l", "rows": [{ "type": "row", "id": "r1", "title": "One" }] }),
        json!({ "type": "card", "id": "c", "title": "Summary" }),
        json!({ "type": "stat", "id": "st", "label": "Open", "value": 3 }),
        json!({ "type": "table", "id": "tb", "columns": [{ "id": "a", "label": "A", "kind": "text" }], "rows": [{ "id": "r1", "cells": { "a": "1" } }] }),
        json!({ "type": "form", "id": "f", "fields": [{ "type": "text", "name": "x", "label": "X" }], "submit": { "action": "save", "label": "Save" } }),
        json!({ "type": "text", "id": "t", "markdown": "Duplicate content." }),
    ];

    for blk in bad_blocks {
        let id = blk["id"].as_str().unwrap().to_string();
        let kind = blk["type"].as_str().unwrap().to_string();
        let screen = json!({
            "type": "screen",
            "id": "s",
            "title": "Desk",
            "blocks": [nav.clone(), blk]
        });
        let seen = guard::lint(&Built::new(screen.clone()), &[]);
        assert_eq!(seen.len(), 1, "{kind}");
        assert_eq!(seen[0].rule, "shell/side-chrome", "{kind}");
        assert_eq!(seen[0].at, format!("screen#s/{kind}#{id}"), "{kind}");
        let finding = guard::finding(seen[0].clone(), "screens/s.json").unwrap();
        assert_eq!(finding.severity, Severity::Error);
        assert!(finding.fix.contains("Nav"));

        let ignored = judged_with_ignore(screen, "shell/side-chrome", "screen#s/*");
        assert!(ignored.pass);
        assert_eq!(ignored.ignored.len(), 1);
    }
}

#[test]
fn shell_side_chrome_allows_nav_search_and_bar_nav() {
    let nav_with_search = json!({
        "type": "screen",
        "id": "s",
        "title": "Desk",
        "search": { "action": "find", "placeholder": "Jump to..." },
        "blocks": [
            side_nav(),
            {
                "type": "form",
                "id": "nav-search",
                "action": "find",
                "fields": [{ "type": "search", "name": "q", "label": "Search" }]
            }
        ]
    });
    assert_eq!(rules_of(nav_with_search), Vec::<String>::new());

    let bar_with_content = json!({
        "type": "screen",
        "id": "s",
        "title": "Orders",
        "blocks": [
            {
                "type": "nav",
                "id": "tabs",
                "label": "views",
                "variant": "bar",
                "groups": [{ "links": [{ "label": "Open", "href": "#open", "current": true }] }]
            },
            {
                "type": "section",
                "id": "orders",
                "header": "Orders",
                "blocks": [{ "type": "text", "markdown": "Three open orders." }]
            }
        ]
    });
    assert_eq!(rules_of(bar_with_content), Vec::<String>::new());
}

#[test]
fn follow_up_prompts_warn_past_5_and_cards_or_follow_ups_never_count_as_a_chip_wall() {
    let screen = |extra: Value, n: usize| {
        let mut b = json!({"type": "choice", "id": "next", "action": "ask", "options": (1..=n).map(chip_opt).collect::<Vec<_>>()});
        if let (Some(b), Some(e)) = (b.as_object_mut(), extra.as_object()) {
            b.extend(e.clone());
        }
        json!({"type": "screen", "id": "s", "title": "Chat", "blocks": [b]})
    };
    let follow = json!({"style": "follow_up"});
    let seen = guard::lint(&Built::new(screen(follow.clone(), 6)), &[]);
    assert_eq!(
        seen.iter().map(|s| s.rule.as_str()).collect::<Vec<_>>(),
        ["chips/follow-up-many"]
    );
    assert_eq!(
        (seen[0].at.as_str(), seen[0].detail.as_str()),
        ("screen#s/choice#next", "6 prompts")
    );
    let finding = guard::finding(seen[0].clone(), "screens/s.json").unwrap();
    assert_eq!(finding.severity, Severity::Warn);
    assert_eq!(rules_of(screen(follow, 5)), Vec::<String>::new());
    assert_eq!(
        rules_of(screen(json!({"name": "repo", "layout": "cards"}), 11)),
        Vec::<String>::new()
    );
    assert_eq!(
        rules_of(screen(json!({"name": "repo"}), 11)),
        vec!["chips/too-many".to_string()]
    );
}

#[test]
fn a_card_or_prompt_label_over_30_a_card_badge_over_20_and_an_unknown_option_icon_are_flagged() {
    let long = "Refactor the whole parser module now";
    let b = json!({"type": "choice", "id": "plan", "action": "plan", "layout": "cards", "options": [
        {"value": "a", "label": long},
        {"value": "b", "label": "Patch", "badge": {"text": "Fastest by a long long way"}},
        {"value": "c", "label": "Revert", "icon": "rocket"}
    ]});
    let rules = rules_of(json!({"type": "screen", "id": "s", "title": "Plan", "blocks": [b]}));
    assert_eq!(rules.iter().filter(|r| *r == "lint/label-long").count(), 2, "{rules:?}");
    assert!(rules.contains(&"lint/icon-unknown".to_string()), "{rules:?}");
    let answers = json!({"type": "choice", "id": "q", "action": "answer", "options": [{"value": "a", "label": long}]});
    assert_eq!(
        rules_of(json!({"type": "screen", "id": "s", "title": "Plan", "blocks": [answers]})),
        Vec::<String>::new()
    );
}
