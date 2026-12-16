use std::path::Path;

use blocks_core::tree::{Drawn, Step};
use blocks_core::Block;
use blocks_desk::{Desk, Run, Want};
use serde_json::{json, Value};

fn screen(kind: &str) -> Block {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join(format!("../../fixtures/blocks/{kind}.json"));
    let block: Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    serde_json::from_value(json!({"type": "screen", "id": "s", "title": "Terminal", "blocks": [block]})).unwrap()
}

fn script(id: &str) -> Vec<Step> {
    let paint = json!({"op": "paint", "id": id, "rows": [{"at": 2, "runs": [{"text": "Cargo.toml", "fg": 2}]}], "cursor": {"row": 3, "col": 0}});
    serde_json::from_value(json!([
        {"clock": {"ms": 300}},
        {"type": {"id": id, "text": "ls"}},
        {"key": {"id": id, "key": "enter"}},
        {"key": {"id": id, "key": "c", "ctrl": true}},
        {"key": {"id": id, "key": "up", "shift": true}},
        {"paste": {"id": id, "text": "echo one\necho two"}},
        {"key": {"id": id, "key": "esc", "via": "row"}},
        {"key": {"id": id, "key": "ctrl", "via": "row"}},
        {"type": {"id": id, "text": "d"}},
        {"frame": {"k": "s", "from": 1, "rev": 2, "ops": [paint]}},
        {"shot": {"name": "typed"}}
    ]))
    .unwrap()
}

fn play(kind: &str, id: &str, w: u16, h: u16) -> Run {
    let mut run = Desk::new(screen(kind)).size(w, h).run(&script(id));
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{kind} at {w}: {:#?}", run.faults);
    let term = &run.shots[0].tree.children[0];
    assert_eq!(
        (term.kind.as_str(), term.drawn),
        ("terminal", Drawn::Native),
        "{kind} at {w}"
    );
    run
}

#[test]
fn the_terminal_sends_its_fit_typed_text_keys_with_modifiers_and_a_paste_as_the_adr_shapes_them() {
    for (w, h) in [(390, 844), (1440, 900)] {
        let run = play("terminal", "term", w, h);
        for a in &run.report.sent {
            assert_eq!(
                (a.screen.as_str(), a.block.as_deref(), a.action.as_str()),
                ("s", Some("term"), "type")
            );
        }
        let events: Vec<Value> = run
            .report
            .sent
            .iter()
            .flat_map(|a| a.values["events"].as_array().unwrap().clone())
            .collect();
        let first = events[0].clone();
        assert_eq!(
            (first["on"].as_str(), first["rows"].as_u64()),
            (Some("resize"), Some(24)),
            "{events:?}"
        );
        let cols = first["cols"].as_u64().unwrap();
        assert!(if w > 1000 { cols > 60 } else { cols < 60 }, "{cols} columns at {w}");
        assert_eq!(
            events,
            [
                first.clone(),
                json!({"on": "focus"}),
                first,
                json!({"on": "text", "text": "ls"}),
                json!({"on": "key", "key": "enter"}),
                json!({"on": "key", "key": "c", "ctrl": true}),
                json!({"on": "key", "key": "up", "shift": true}),
                json!({"on": "paste", "text": "echo one\necho two"}),
                json!({"on": "text", "text": "d"}),
            ],
            "at {w}"
        );
        assert_eq!(run.report.dropped, ["key esc", "key ctrl"], "at {w}");
    }
}

#[test]
fn a_read_only_terminal_sends_nothing_typed_pressed_pasted_or_sized() {
    for (w, h) in [(390, 844), (1440, 900)] {
        let mut run = play("terminal-watch", "watch", w, h);
        assert!(run.report.sent.is_empty(), "at {w}: {:?}", run.report.sent);
        run.report.dropped.sort();
        let dropped = [
            "key c",
            "key ctrl",
            "key enter",
            "key esc",
            "key up",
            "paste watch",
            "type watch",
            "type watch",
        ];
        assert_eq!(run.report.dropped, dropped, "at {w}");
    }
}
