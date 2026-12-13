use std::collections::BTreeMap;

use blocks::guard;
use blocks::layout::Capability;
use blocks::{
    Act, Block, Built, Composer, ComposerLook, Field, Form, Import, ScanField, Screen, ScreenCall, SignatureField,
    UploadField,
};

fn built_cap_findings(built: &Built, declared: Option<&[Capability]>) -> Vec<(String, String)> {
    guard::lint_with(built, &[], None, &[], declared, &[])
        .into_iter()
        .filter(|s| s.rule == "guard/capability-undeclared")
        .map(|s| (s.at, s.detail))
        .collect()
}

fn cap_findings(screen: &Screen, declared: Option<&[Capability]>) -> Vec<(String, String)> {
    built_cap_findings(&Built::of(screen), declared)
}

#[test]
fn composer_attach_and_pill_menu_capability_rules() {
    let composer = Screen::new()
        .id("chat")
        .title("Chat")
        .blocks(vec![Block::Composer(Box::new(Composer::new("send").id("c")))]);
    assert_eq!(cap_findings(&composer, None), vec![]);
    let missing = cap_findings(&composer, Some(&[]));
    assert_eq!(missing.len(), 1);
    assert!(
        missing[0].1.contains("composer") && missing[0].1.contains("file"),
        "{missing:?}"
    );
    assert_eq!(cap_findings(&composer, Some(&[Capability::File])), vec![]);

    let pill_menu = Composer::new("send").id("c").look(ComposerLook::Pill).adds(Act {
        label: "More".into(),
        menu: Some(vec![Act {
            label: "Poll".into(),
            action: Some("poll".into()),
            ..Act::default()
        }]),
        ..Act::default()
    });
    let pill_screen = Screen::new()
        .id("chat")
        .title("Chat")
        .blocks(vec![Block::Composer(Box::new(pill_menu))]);
    assert_eq!(cap_findings(&pill_screen, Some(&[])), vec![]);
}

#[test]
fn composer_mic_requires_mic_only_on_pill_look() {
    let mic_composer = Composer::new("send")
        .id("c")
        .look(ComposerLook::Pill)
        .acts(BTreeMap::from([("mic".into(), "dictate".into())]))
        .adds(Act {
            label: "More".into(),
            menu: Some(vec![Act {
                label: "Poll".into(),
                action: Some("poll".into()),
                ..Act::default()
            }]),
            ..Act::default()
        });
    let mic_screen = Screen::new()
        .id("chat")
        .title("Chat")
        .blocks(vec![Block::Composer(Box::new(mic_composer))]);
    let mic_missing = cap_findings(&mic_screen, Some(&[]));
    assert_eq!(mic_missing.len(), 1);
    assert!(
        mic_missing[0].1.contains("composer") && mic_missing[0].1.contains("mic"),
        "{mic_missing:?}"
    );
    assert_eq!(cap_findings(&mic_screen, Some(&[Capability::Mic])), vec![]);

    let non_pill_mic = Composer::new("send").id("c").acts(BTreeMap::from([
        ("mic".into(), "dictate".into()),
        ("voice".into(), "talk".into()),
    ]));
    let non_pill_screen = Screen::new()
        .id("chat")
        .title("Chat")
        .blocks(vec![Block::Composer(Box::new(non_pill_mic))]);
    assert_eq!(cap_findings(&non_pill_screen, Some(&[Capability::File])), vec![]);
}

#[test]
fn upload_scan_signature_and_import_require_file_capability() {
    let upload_screen = Screen::new().id("up").title("Upload").blocks(vec![Block::Form(Box::new(
        Form::new(vec![
            Field::Upload(UploadField::new("doc").label("Document")),
            Field::Scan(ScanField::new("code").label("Code")),
            Field::Signature(SignatureField::new("sig").label("Signature")),
        ])
        .id("f")
        .action("save"),
    ))]);
    let field_missing = cap_findings(&upload_screen, Some(&[]));
    assert_eq!(field_missing.len(), 3, "{field_missing:?}");
    assert_eq!(cap_findings(&upload_screen, Some(&[Capability::File])), vec![]);

    let import_screen = Screen::new()
        .id("imp")
        .title("Import")
        .blocks(vec![Block::Import(Box::new(
            Import::new("Import CSV", vec![]).id("im").action("save"),
        ))]);
    let imp_missing = cap_findings(&import_screen, Some(&[]));
    assert_eq!(imp_missing.len(), 1);
    assert!(
        imp_missing[0].1.contains("import") && imp_missing[0].1.contains("file"),
        "{imp_missing:?}"
    );
    assert_eq!(cap_findings(&import_screen, Some(&[Capability::File])), vec![]);
}

#[test]
fn screen_call_and_row_peek_require_declared_capabilities() {
    let call_screen = Screen::new().id("live").title("Live").call(ScreenCall {
        title: "Team".into(),
        ..ScreenCall::default()
    });
    let call_missing = cap_findings(&call_screen, Some(&[]));
    assert_eq!(call_missing.len(), 1);
    assert!(call_missing[0].1.contains("mic"), "{call_missing:?}");
    assert_eq!(cap_findings(&call_screen, Some(&[Capability::Mic])), vec![]);

    let peek_screen = Built::new(serde_json::json!({
        "type": "screen",
        "id": "inbox",
        "title": "Inbox",
        "blocks": [{
            "type": "list",
            "id": "l",
            "rows": [{
                "type": "row",
                "id": "r1",
                "title": "Thread",
                "peek": [{ "type": "composer", "id": "reply", "action": "send" }]
            }]
        }]
    }));
    let peek_missing = built_cap_findings(&peek_screen, Some(&[]));
    assert_eq!(peek_missing.len(), 1, "{peek_missing:?}");
    assert!(
        peek_missing[0].0.ends_with("/composer#reply") && peek_missing[0].1.contains("file"),
        "{peek_missing:?}"
    );
    assert_eq!(built_cap_findings(&peek_screen, Some(&[Capability::File])), vec![]);
}
