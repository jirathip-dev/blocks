use blocks::site;
use blocks::Built;
use serde_json::json;

fn html(v: serde_json::Value) -> String {
    site::fragment(&Built::new(v), "/act")
}

#[test]
fn a_settled_run_writes_one_line_and_keeps_the_full_block_behind_its_reopen() {
    let out = html(json!({
        "type": "run", "id": "ran", "action": "approve", "command": "cargo test", "sha": "4f2a9c1",
        "settled": {"text": "ran, exit 0", "tone": "ok", "reopen": "show output"}
    }));
    for want in [
        "role=\"group\" aria-label=\"cargo test\"><details class=\"stx\"><summary class=\"stl\">",
        "<i class=\"stm\" aria-hidden=\"true\" data-tone=\"ok\">✓</i><span class=\"stt\">ran, exit 0</span><span class=\"sto\">show output</span></summary><div class=\"stb\"><pre class=\"cmd\">cargo test</pre>",
        "</div></div></details></div>",
    ] {
        assert!(out.contains(want), "{want} in {out}");
    }
}

#[test]
fn a_settled_line_with_no_reopen_drops_the_body() {
    for b in [
        json!({"type": "secret", "id": "k", "name": "key", "action": "save", "settled": {"text": "Linear connected"}}),
        json!({"type": "choice", "id": "c", "action": "pick", "options": [{"value": "a", "label": "A"}], "settled": {"text": "You picked A"}}),
        json!({"type": "tool", "id": "t", "name": "Edit", "state": "failed", "body": "boom", "settled": {"text": "edit failed", "tone": "bad"}}),
    ] {
        let out = html(b);
        assert!(out.contains("<div class=\"stl\"><i class=\"stm\""), "{out}");
        for gone in ["<details", "<button", "<input", "boom", "<form"] {
            assert!(!out.contains(gone), "{gone} in {out}");
        }
    }
    let failed = html(
        json!({"type": "tool", "id": "t", "name": "Edit", "state": "failed", "settled": {"text": "x", "tone": "bad"}}),
    );
    assert!(failed.contains("data-tone=\"bad\">✕</i>"), "{failed}");
}

#[test]
fn an_unsettled_block_is_drawn_as_before() {
    let out = html(json!({"type": "run", "id": "run", "action": "approve", "command": "cargo test", "sha": "1"}));
    assert!(!out.contains("stl"), "{out}");
    assert!(out.contains(">approve</span></button>"), "{out}");
}
