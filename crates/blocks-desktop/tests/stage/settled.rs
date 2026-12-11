use crate::support::run::{fixture, run, sent};

#[test]
fn a_settled_block_draws_its_one_line_and_its_reopen_brings_back_the_full_block_sending_nothing() {
    for (file, line, reopen, inside) in [
        ("run-ran.json", "ran, exit 0", "show output", "approve"),
        ("secret-linear.json", "Linear connected", "manage", "send"),
        ("choice-picked.json", "You picked #1268", "change", "#1270"),
        ("tool-edited.json", "edited src/run.rs", "show diff", "src/run.rs"),
    ] {
        let mut r = run(fixture(file));
        assert!(r.has(line) && r.has("✓"), "{file}: no line");
        assert!(!r.has(inside), "{file}: full block drawn while settled");
        let did = r.press(reopen);
        assert!(sent(&did).is_empty(), "{file}: reopen sent {did:?}");
        assert!(r.has(line) && r.has(inside), "{file}: reopen drew no full block");
        r.press(reopen);
        assert!(!r.has(inside), "{file}: reopen again kept the full block");
    }
}

#[test]
fn a_block_without_settled_draws_in_full() {
    let r = run(fixture("run.json"));
    assert!(r.has("approve") && !r.has("✓"));
}
