use std::collections::BTreeMap;

use blocks::guard::fix::{
    fix_baseline_stale, fix_css, fix_screen, fix_theme_unpinned, fix_unused_ignore, suggest_baseline_stale,
    suggest_css_fixes, suggest_screen_fixes, suggest_theme_unpinned, suggest_unused_ignore,
};
use blocks::guard::{self, Baseline, Ignore, Known, Reason};
use blocks::{theme, Built};

const PRIMARY_TWICE: &str = include_str!("../../../fixtures/guard/bad/lint/primary-twice.json");
const NESTING: &str = include_str!("../../../fixtures/guard/bad/lint/nesting.json");
const CARD_NESTED: &str = include_str!("../../../fixtures/guard/bad/card/nested.json");
const OLD_KIND: &str = include_str!("../../../fixtures/guard/bad/lint/old-kind.json");

fn lint_rules(json: &str) -> Vec<String> {
    let screen: serde_json::Value = serde_json::from_str(json).unwrap();
    guard::lint(&Built::new(screen), &[])
        .into_iter()
        .map(|s| s.rule)
        .collect()
}

#[test]
fn fixes_primary_twice_siblings_and_beside_done_idempotently() {
    assert_eq!(lint_rules(PRIMARY_TWICE), ["lint/primary-twice"]);
    let fixed = fix_screen("screens/p.json", PRIMARY_TWICE, &[], &[]).unwrap();
    let after = fixed.after.as_deref().unwrap();
    assert_eq!(fixed.records.len(), 1);
    assert_eq!(fixed.records[0].rule, "lint/primary-twice");
    assert!(after.contains("\"id\": \"ship\""));
    assert!(after.contains("\"action\": \"ship\""));
    assert!(after.contains("\"id\": \"stage\""));
    assert!(after.contains("\"action\": \"stage\""));
    assert!(after.contains("\"style\": \"primary\""));
    assert!(after.contains("\"style\": \"plain\""));
    assert_eq!(lint_rules(after), Vec::<String>::new());
    assert!(fix_screen("screens/p.json", after, &[], &[]).is_none());

    let with_done = r#"{
  "type": "screen",
  "id": "s",
  "title": "Review",
  "done": {
    "type": "button",
    "id": "finish",
    "label": "Done",
    "action": "finish",
    "style": "primary"
  },
  "blocks": [
    {
      "type": "button",
      "id": "go",
      "label": "Go",
      "action": "go",
      "style": "primary"
    }
  ]
}
"#;
    assert_eq!(lint_rules(with_done), ["lint/primary-twice"]);
    let fixed_done = fix_screen("screens/d.json", with_done, &[], &[]).unwrap();
    let after_done = fixed_done.after.as_deref().unwrap();
    assert!(after_done.contains("\"action\": \"finish\""));
    assert!(after_done.contains("\"action\": \"go\""));
    assert_eq!(lint_rules(after_done), Vec::<String>::new());
    assert!(fix_screen("screens/d.json", after_done, &[], &[]).is_none());
}

#[test]
fn fixes_nesting_fixture_and_lifts_plain_nested_card() {
    assert_eq!(lint_rules(NESTING), ["lint/nesting", "lint/nesting"]);
    let fixed = fix_screen("screens/n.json", NESTING, &[], &[]).unwrap();
    let after = fixed.after.as_deref().unwrap();
    assert_eq!(lint_rules(after), Vec::<String>::new());
    assert!(after.contains("\"id\": \"step\""));
    assert!(after.contains("Passed"));
    assert!(after.contains("\"id\": \"note\""));
    assert!(after.contains("Runs from the last day."));
    assert!(fix_screen("screens/n.json", after, &[], &[]).is_none());

    assert_eq!(lint_rules(CARD_NESTED), ["card/nested"]);
    let fixed_cn = fix_screen("screens/cn.json", CARD_NESTED, &[], &[]).unwrap();
    let after_cn = fixed_cn.after.as_deref().unwrap();
    assert_eq!(fixed_cn.records[0].rule, "card/nested");
    assert!(after_cn.contains("\"id\": \"step\""));
    assert!(after_cn.contains("\"subtitle\": \"passed\""));
    assert_eq!(lint_rules(after_cn), Vec::<String>::new());
    assert!(fix_screen("screens/cn.json", after_cn, &[], &[]).is_none());

    let nested = r#"{
  "type": "screen",
  "id": "s",
  "title": "Deploy",
  "blocks": [
    {
      "type": "card",
      "id": "outer",
      "title": "Release",
      "blocks": [
        {
          "type": "card",
          "id": "inner",
          "title": "Approval",
          "blocks": [
            { "type": "button", "id": "ok", "label": "Approve", "action": "approve" }
          ]
        }
      ]
    }
  ]
}
"#;
    assert_eq!(lint_rules(nested), ["card/nested"]);
    let lifted = fix_screen("screens/l.json", nested, &[], &[]).unwrap();
    let after_lifted = lifted.after.as_deref().unwrap();
    assert_eq!(lifted.records[0].rule, "card/nested");
    assert!(after_lifted.contains("\"action\": \"approve\""));
    assert!(after_lifted.contains("\"type\": \"section\""));
    assert_eq!(lint_rules(after_lifted), Vec::<String>::new());
    assert!(fix_screen("screens/l.json", after_lifted, &[], &[]).is_none());
}

#[test]
fn nesting_skips_referenced_wrappers_and_semantic_containers() {
    let referenced_wrapper = r#"{
  "type": "screen",
  "id": "s",
  "title": "Gate",
  "blocks": [
    {
      "type": "section",
      "id": "gate",
      "blocks": [
        { "type": "text", "id": "note", "markdown": "Hidden until ready.", "show": "gate" }
      ]
    }
  ]
}
"#;
    assert_eq!(lint_rules(referenced_wrapper), ["lint/nesting"]);
    assert!(fix_screen("screens/ref.json", referenced_wrapper, &[], &[]).is_none());

    let gated_outer = r#"{
  "type": "screen",
  "id": "s",
  "title": "Deploy",
  "blocks": [
    {
      "type": "card",
      "id": "outer",
      "title": "Admin",
      "show": "is_admin",
      "blocks": [
        {
          "type": "card",
          "id": "inner",
          "title": "Danger",
          "blocks": [
            { "type": "button", "id": "del", "label": "Delete", "action": "delete" }
          ]
        }
      ]
    }
  ]
}
"#;
    assert_eq!(lint_rules(gated_outer), ["card/nested"]);
    assert!(fix_screen("screens/gate.json", gated_outer, &[], &[]).is_none());
}

#[test]
fn bare_outer_wrapper_respects_waived_nested_descendants() {
    let wrapped = r#"{
  "type": "screen",
  "id": "s",
  "title": "Group",
  "blocks": [
    {
      "type": "section",
      "id": "outer",
      "blocks": [
        { "type": "card", "id": "a", "title": "Alpha", "blocks": [{ "type": "text", "id": "t1", "markdown": "A" }] },
        { "type": "card", "id": "b", "title": "Beta", "blocks": [{ "type": "text", "id": "t2", "markdown": "B" }] }
      ]
    }
  ]
}
"#;
    let waived = [
        ("lint/nesting".to_owned(), "screen#s/section#outer/card#a".to_owned()),
        ("lint/nesting".to_owned(), "screen#s/section#outer/card#b".to_owned()),
    ];
    assert!(fix_screen("screens/w.json", wrapped, &[], &waived).is_none());
    let unwaived = fix_screen("screens/w.json", wrapped, &[], &[]).unwrap();
    assert_eq!(lint_rules(unwaived.after.as_deref().unwrap()), Vec::<String>::new());
}

#[test]
fn fixes_old_kind_aliases_including_sidebar_and_steps_bars() {
    assert_eq!(lint_rules(OLD_KIND).len(), 6);
    let fixed = fix_screen("screens/old.json", OLD_KIND, &[], &[]).unwrap();
    let after = fixed.after.as_deref().unwrap();
    assert_eq!(lint_rules(after), Vec::<String>::new());
    assert!(after.contains("\"type\": \"text\""));
    assert!(after.contains("\"type\": \"chart\""));
    assert!(after.contains("\"chart\": \"plot\""));
    assert!(after.contains("\"chart\": \"box\""));
    assert!(after.contains("\"chart\": \"heat\""));
    assert!(after.contains("\"type\": \"choice\""));
    assert!(after.contains("\"action\": \"filter\""));
    assert!(after.contains("\"label\": \"CPU\""));
    assert!(fix_screen("screens/old.json", after, &[], &[]).is_none());

    let sidebar = r##"{
  "type": "screen",
  "id": "s",
  "title": "Workspace",
  "blocks": [
    {
      "type": "sidebar",
      "id": "side",
      "label": "main",
      "groups": [
        { "links": [{ "label": "Home", "href": "#home", "icon": "◆" }] }
      ]
    }
  ]
}
"##;
    assert_eq!(lint_rules(sidebar), ["lint/old-kind"]);
    let fixed_side = fix_screen("screens/side.json", sidebar, &[], &[]).unwrap();
    let after_side = fixed_side.after.as_deref().unwrap();
    assert!(after_side.contains("\"type\": \"nav\""));
    assert!(after_side.contains("\"href\": \"#home\""));
    assert_eq!(lint_rules(after_side), Vec::<String>::new());
    assert!(fix_screen("screens/side.json", after_side, &[], &[]).is_none());
}

#[test]
fn fixes_css_hex_colors_in_css_and_html_and_skips_unsafe_targets() {
    let schemes = theme::default();
    let css = ":root { --brand: #1c1c1c; }\n.panel {\n  background: #f6f6f6;\n  color: #1c1c1c;\n  border: 1px solid #d0d0d0;\n  border-bottom: 1px solid #e5e5e3;\n  background-color: #f7f7f6;\n  /* #1c1c1c */\n  content: \"#1c1c1c\";\n  clip-path: url(#1c1c1c);\n  outline-color: #ff00aa;\n}\n";
    let fixed = fix_css("web/app.css", css, schemes).unwrap();
    let after = fixed.after.as_deref().unwrap();
    assert!(after.contains("--brand: #1c1c1c;"));
    assert!(after.contains("background: var(--bg);"));
    assert!(after.contains("color: var(--fg);"));
    assert!(after.contains("border: 1px solid var(--edge);"));
    assert!(after.contains("border-bottom: 1px solid var(--line);"));
    assert!(after.contains("background-color: var(--bg);"));
    assert!(after.contains("/* #1c1c1c */"));
    assert!(after.contains("content: \"#1c1c1c\";"));
    assert!(after.contains("clip-path: url(#1c1c1c);"));
    assert!(after.contains("outline-color: #ff00aa;"));
    assert!(fix_css("web/app.css", after, schemes).is_none());

    let clean_css = ".shell { background: #f7f7f6; color: #1c1c1c; }\n";
    assert_eq!(guard::css::check_asset("web/shell.css", clean_css).len(), 2);
    let fixed_clean = fix_css("web/shell.css", clean_css, schemes).unwrap();
    let after_clean = fixed_clean.after.as_deref().unwrap();
    assert_eq!(
        guard::css::check_asset("web/shell.css", after_clean),
        Vec::<guard::Seen>::new()
    );

    let html = "<!doctype html><style>.hero { color: #1c1c1c; background: #ffffff; }</style><p>#1c1c1c</p>\n";
    assert_eq!(guard::css::check_asset("web/index.html", html).len(), 2);
    let fixed_html = fix_css("web/index.html", html, schemes).unwrap();
    let after_html = fixed_html.after.as_deref().unwrap();
    assert!(after_html.contains("color: var(--fg);"));
    assert!(after_html.contains("background: var(--card);"));
    assert!(after_html.contains("<p>#1c1c1c</p>"));
    assert_eq!(
        guard::css::check_asset("web/index.html", after_html),
        Vec::<guard::Seen>::new()
    );
    assert!(fix_css("web/index.html", after_html, schemes).is_none());
}

#[test]
fn fixes_theme_unpinned_and_baseline_stale() {
    let cfg = "{\n  \"screens\": [\"screens\"],\n  \"handlers\": [\"*\"]\n}\n";
    let pinned = fix_theme_unpinned(".blocks/guard.json", cfg).unwrap();
    let after_cfg = pinned.after.as_deref().unwrap();
    assert!(after_cfg.contains("\"theme\": \"default\""));
    assert!(after_cfg.find("\"screens\"").unwrap() < after_cfg.find("\"handlers\"").unwrap());
    assert!(fix_theme_unpinned(".blocks/guard.json", after_cfg).is_none());

    let inline_cfg = r#"{ "screens": ["screens"], "handlers": ["*"] }"#;
    let pinned_inline = fix_theme_unpinned(".blocks/guard.json", inline_cfg).unwrap();
    let after_inline = pinned_inline.after.as_deref().unwrap();
    assert!(after_inline.contains("\"theme\": \"default\""));
    assert!(fix_theme_unpinned(".blocks/guard.json", after_inline).is_none());

    let base = Baseline {
        guard: guard::VERSION,
        known: vec![
            Known {
                rule: "lint/title-long".into(),
                at: "screen#s".into(),
                reason: None,
            },
            Known {
                rule: "lint/primary-twice".into(),
                at: "button#b".into(),
                reason: None,
            },
        ],
        hatches: BTreeMap::new(),
    };
    let base_raw = serde_json::to_string_pretty(&base).unwrap() + "\n";
    let partial = fix_baseline_stale(
        ".blocks/baseline/s.json",
        &base_raw,
        &base,
        &[("lint/title-long".into(), "screen#s".into())],
    )
    .unwrap();
    let partial_after = partial.after.as_deref().unwrap();
    assert!(!partial_after.contains("lint/title-long"));
    assert!(partial_after.contains("lint/primary-twice"));

    let full = fix_baseline_stale(
        ".blocks/baseline/s.json",
        &base_raw,
        &base,
        &[
            ("lint/title-long".into(), "screen#s".into()),
            ("lint/primary-twice".into(), "button#b".into()),
        ],
    )
    .unwrap();
    assert!(full.after.is_none());
    assert!(full.diff.contains("+++ /dev/null"));
}

#[test]
fn fixes_unused_ignore_partially_and_removes_when_empty() {
    let ignores = [
        Ignore {
            rule: "lint/title-long".into(),
            at: "screen#s".into(),
            reason: Reason::try_from("long title".to_owned()).unwrap(),
        },
        Ignore {
            rule: "lint/primary-twice".into(),
            at: "button#b".into(),
            reason: Reason::try_from("two actions".to_owned()).unwrap(),
        },
    ];
    let ig_raw = serde_json::to_string_pretty(&ignores).unwrap() + "\n";
    let partial_ig = fix_unused_ignore(
        ".blocks/ignore/s.json",
        &ig_raw,
        &ignores,
        &[("lint/title-long".into(), "screen#s".into())],
    )
    .unwrap();
    assert!(partial_ig.after.as_deref().unwrap().contains("lint/primary-twice"));
    let full_ig = fix_unused_ignore(
        ".blocks/ignore/s.json",
        &ig_raw,
        &ignores,
        &[
            ("lint/title-long".into(), "screen#s".into()),
            ("lint/primary-twice".into(), "button#b".into()),
        ],
    )
    .unwrap();
    assert!(full_ig.after.is_none());
    assert!(full_ig.diff.contains("+++ /dev/null"));
}

#[test]
fn suggest_screen_css_and_config_patches_include_diffs() {
    let screen_patches = suggest_screen_fixes("screens/p.json", PRIMARY_TWICE, &[]);
    assert_eq!(screen_patches.len(), 1);
    assert_eq!(screen_patches[0].0, "lint/primary-twice");
    assert_eq!(screen_patches[0].1, "screen#s/card#c");
    assert!(screen_patches[0]
        .2
        .diff
        .as_deref()
        .unwrap()
        .contains("+++ b/screens/p.json"));
    assert!(screen_patches[0].2.pointer.as_deref().unwrap().ends_with("/style"));

    let schemes = theme::default();
    let css_patches = suggest_css_fixes("web/app.css", ".x { color: #1c1c1c; }\n", schemes);
    assert_eq!(css_patches.len(), 1);
    assert_eq!(css_patches[0].0, "color");
    assert_eq!(css_patches[0].2, "#1c1c1c");
    assert_eq!(css_patches[0].3.after, "var(--fg)");
    assert!(css_patches[0].3.diff.as_deref().unwrap().contains("var(--fg)"));

    let cfg_patch = suggest_theme_unpinned(".blocks/guard.json", r#"{ "screens": ["screens"] }"#).unwrap();
    assert_eq!(cfg_patch.pointer.as_deref(), Some("/theme"));
    assert!(cfg_patch.diff.as_deref().unwrap().contains("\"theme\": \"default\""));
}

#[test]
fn suggest_baseline_and_ignore_patches_include_deletion_diffs() {
    let base = Baseline {
        guard: guard::VERSION,
        known: vec![Known {
            rule: "lint/title-long".into(),
            at: "screen#s".into(),
            reason: None,
        }],
        hatches: BTreeMap::new(),
    };
    let raw_base = serde_json::to_string_pretty(&base).unwrap() + "\n";
    let bp = suggest_baseline_stale(
        ".blocks/baseline/s.json",
        &raw_base,
        &base,
        "lint/title-long",
        "screen#s",
    )
    .unwrap();
    assert!(bp.diff.as_deref().unwrap().contains("+++ /dev/null"));

    let ignores = [Ignore {
        rule: "lint/title-long".into(),
        at: "screen#s".into(),
        reason: Reason::try_from("kept".to_owned()).unwrap(),
    }];
    let raw_ig = serde_json::to_string_pretty(&ignores).unwrap() + "\n";
    let ip = suggest_unused_ignore(
        ".blocks/ignore/s.json",
        &raw_ig,
        &ignores,
        "lint/title-long",
        "screen#s",
    )
    .unwrap();
    assert!(ip.diff.as_deref().unwrap().contains("+++ /dev/null"));
}

#[test]
fn css_fix_ignores_comments_custom_props_and_commented_at_rules() {
    let schemes = theme::default();
    let css = ":root {\n  /* bg token */\n  --bg: #f7f7f6;\n  --fg /* colon: #1c1c1c */ : #1c1c1c;\n}\n/* font face */\n@font-face {\n  color: #1c1c1c;\n}\n.panel {\n  /* TODO: replace #1c1c1c */\n  color: #1c1c1c;\n}\n";
    let fixed = fix_css("web/app.css", css, schemes).unwrap();
    assert_eq!(fixed.records.len(), 1);
    let after = fixed.after.as_deref().unwrap();
    assert!(after.contains("--bg: #f7f7f6;"), "{after}");
    assert!(after.contains("--fg /* colon: #1c1c1c */ : #1c1c1c;"), "{after}");
    assert!(after.contains("@font-face {\n  color: #1c1c1c;\n}"), "{after}");
    assert!(after.contains("/* TODO: replace #1c1c1c */"), "{after}");
    assert!(after.contains("\n  color: var(--fg);"), "{after}");
    assert_eq!(guard::css::check_asset("web/app.css", after), Vec::<guard::Seen>::new());
    assert!(fix_css("web/app.css", after, schemes).is_none());

    let multiline = ".panel {\n  background:\n    #f7f7f6;\n}\n";
    let patches = suggest_css_fixes("web/m.css", multiline, schemes);
    assert_eq!(patches.len(), 1);
    assert_eq!(patches[0].1, 2);
    assert_eq!(patches[0].3.line, Some(3));
}

#[test]
fn steps_bars_preserves_show_and_tracks_detail_children_are_fixed() {
    let gated_steps = r#"{
  "type": "screen",
  "id": "s",
  "title": "Progress",
  "blocks": [
    {
      "type": "steps",
      "id": "prog",
      "title": "Quotas",
      "show": "has_quotas",
      "bars": [{ "label": "CPU", "value": 42 }]
    }
  ]
}
"#;
    assert_eq!(lint_rules(gated_steps), ["lint/old-kind"]);
    let fixed_steps = fix_screen("screens/st.json", gated_steps, &[], &[]).unwrap();
    let after_steps = fixed_steps.after.as_deref().unwrap();
    assert!(after_steps.contains("\"show\": \"has_quotas\""), "{after_steps}");
    assert_eq!(lint_rules(after_steps), Vec::<String>::new());

    let with_track_detail = r#"{
  "type": "screen",
  "id": "s",
  "title": "Schedule",
  "blocks": [
    {
      "type": "timeline",
      "id": "tl",
      "title": "Plan",
      "from": "2026-01-01",
      "to": "2026-01-10",
      "tracks": [
        {
          "id": "t1",
          "title": "Build",
          "bars": [{ "id": "b1", "start": "2026-01-01", "end": "2026-01-05", "label": "Run" }],
          "detail": [{ "type": "prose", "id": "p", "markdown": "Done." }]
        }
      ]
    }
  ]
}
"#;
    assert_eq!(lint_rules(with_track_detail), ["lint/old-kind"]);
    let fixed_tl = fix_screen("screens/tl.json", with_track_detail, &[], &[]).unwrap();
    let after_tl = fixed_tl.after.as_deref().unwrap();
    assert!(after_tl.contains("\"type\": \"text\""), "{after_tl}");
    assert_eq!(lint_rules(after_tl), Vec::<String>::new());
}

#[test]
fn inset_frame_section_cards_are_untouched_while_sibling_findings_are_fixed() {
    let screen = r#"{
  "type": "screen",
  "id": "s",
  "title": "Overview",
  "blocks": [
    {
      "type": "section",
      "id": "inset",
      "header": "Highlights",
      "frame": "inset",
      "blocks": [
        { "type": "card", "id": "summary", "title": "Status", "subtitle": "Healthy" },
        {
          "type": "card",
          "id": "details",
          "title": "Metrics",
          "blocks": [{ "type": "text", "id": "t1", "markdown": "All checks green." }]
        }
      ]
    },
    {
      "type": "card",
      "id": "actions",
      "title": "Release",
      "buttons": [
        { "type": "button", "id": "ship", "label": "Ship", "action": "ship", "style": "primary" },
        { "type": "button", "id": "stage", "label": "Stage", "action": "stage", "style": "primary" }
      ]
    }
  ]
}
"#;
    assert_eq!(lint_rules(screen), ["lint/primary-twice"]);
    let patches = suggest_screen_fixes("screens/inset.json", screen, &[]);
    assert_eq!(patches.len(), 1);
    assert_eq!(patches[0].0, "lint/primary-twice");
    assert_eq!(patches[0].1, "screen#s/card#actions");

    let fixed = fix_screen("screens/inset.json", screen, &[], &[]).unwrap();
    assert_eq!(fixed.records.len(), 1);
    assert_eq!(fixed.records[0].rule, "lint/primary-twice");
    let after = fixed.after.as_deref().unwrap();
    let parsed: serde_json::Value = serde_json::from_str(after).unwrap();
    let blocks = parsed["blocks"].as_array().unwrap();
    assert_eq!(blocks.len(), 2);
    assert_eq!(blocks[0]["frame"], "inset");
    assert_eq!(blocks[0]["blocks"][0]["type"], "card");
    assert_eq!(blocks[0]["blocks"][0]["id"], "summary");
    assert_eq!(blocks[0]["blocks"][1]["type"], "card");
    assert_eq!(blocks[0]["blocks"][1]["id"], "details");
    assert_eq!(lint_rules(after), Vec::<String>::new());
    assert!(fix_screen("screens/inset.json", after, &[], &[]).is_none());
}

#[test]
fn inset_frame_nested_section_is_not_lifted() {
    let framed_nested_section = r#"{
  "type": "screen",
  "id": "s",
  "title": "Framed",
  "blocks": [
    {
      "type": "section",
      "id": "inset",
      "header": "Outer",
      "frame": "inset",
      "blocks": [
        {
          "type": "section",
          "id": "inner",
          "header": "Inner",
          "blocks": [{ "type": "text", "id": "t1", "markdown": "Body." }]
        },
        { "type": "text", "id": "t2", "markdown": "Sibling." }
      ]
    }
  ]
}
"#;
    assert_eq!(lint_rules(framed_nested_section), ["lint/nesting"]);
    assert!(fix_screen("screens/framed.json", framed_nested_section, &[], &[]).is_none());
}

#[test]
fn primary_twice_beside_done_with_two_root_primaries_suggests_root_and_fixes_all() {
    let screen = r#"{
  "type": "screen",
  "id": "s",
  "title": "Review",
  "done": {
    "type": "button",
    "id": "finish",
    "label": "Done",
    "action": "finish",
    "style": "primary"
  },
  "blocks": [
    { "type": "button", "id": "a", "label": "Alpha", "action": "alpha", "style": "primary" },
    { "type": "button", "id": "b", "label": "Beta", "action": "beta", "style": "primary" }
  ]
}
"#;
    assert_eq!(
        lint_rules(screen),
        ["lint/primary-twice", "lint/primary-twice", "lint/primary-twice"]
    );
    let patches = suggest_screen_fixes("screens/done2.json", screen, &[]);
    let ats: Vec<&str> = patches.iter().map(|(_, at, _)| at.as_str()).collect();
    assert!(ats.contains(&"screen#s"), "{ats:?}");
    assert!(ats.contains(&"screen#s/button#a"), "{ats:?}");
    assert!(ats.contains(&"screen#s/button#b"), "{ats:?}");

    let fixed = fix_screen("screens/done2.json", screen, &[], &[]).unwrap();
    let after = fixed.after.as_deref().unwrap();
    assert_eq!(lint_rules(after), Vec::<String>::new());
    assert!(fix_screen("screens/done2.json", after, &[], &[]).is_none());
}

#[test]
fn baseline_pruning_preserves_active_duplicates() {
    let active_reason = Reason::try_from("active".to_owned()).unwrap();
    let dup_reason = Reason::try_from("duplicate".to_owned()).unwrap();
    let base = Baseline {
        guard: guard::VERSION,
        known: vec![
            Known {
                rule: "lint/title-long".into(),
                at: "screen#s".into(),
                reason: Some(active_reason.clone()),
            },
            Known {
                rule: "lint/title-long".into(),
                at: "screen#s".into(),
                reason: Some(dup_reason.clone()),
            },
        ],
        hatches: BTreeMap::new(),
    };
    let raw_base = serde_json::to_string_pretty(&base).unwrap() + "\n";
    let one_pruned = fix_baseline_stale(
        ".blocks/baseline/s.json",
        &raw_base,
        &base,
        &[("lint/title-long".into(), "screen#s".into())],
    )
    .unwrap();
    assert_eq!(one_pruned.records.len(), 1);
    let after_one: Baseline = serde_json::from_str(one_pruned.after.as_deref().unwrap()).unwrap();
    assert_eq!(after_one.known.len(), 1);
    assert_eq!(after_one.known[0].reason, Some(active_reason.clone()));

    let both_pruned = fix_baseline_stale(
        ".blocks/baseline/s.json",
        &raw_base,
        &base,
        &[
            ("lint/title-long".into(), "screen#s".into()),
            ("lint/title-long".into(), "screen#s".into()),
        ],
    )
    .unwrap();
    assert_eq!(both_pruned.records.len(), 2);
    assert!(both_pruned.after.is_none());
}

#[test]
fn ignore_pruning_preserves_active_duplicates() {
    let active_reason = Reason::try_from("active".to_owned()).unwrap();
    let dup_reason = Reason::try_from("duplicate".to_owned()).unwrap();
    let ignores = [
        Ignore {
            rule: "lint/title-long".into(),
            at: "screen#s".into(),
            reason: active_reason.clone(),
        },
        Ignore {
            rule: "lint/title-long".into(),
            at: "screen#s".into(),
            reason: dup_reason,
        },
    ];
    let raw_ig = serde_json::to_string_pretty(&ignores).unwrap() + "\n";
    let one_ig = fix_unused_ignore(
        ".blocks/ignore/s.json",
        &raw_ig,
        &ignores,
        &[("lint/title-long".into(), "screen#s".into())],
    )
    .unwrap();
    assert_eq!(one_ig.records.len(), 1);
    let after_ig: Vec<Ignore> = serde_json::from_str(one_ig.after.as_deref().unwrap()).unwrap();
    assert_eq!(after_ig.len(), 1);
    assert_eq!(after_ig[0].reason, active_reason);
}
