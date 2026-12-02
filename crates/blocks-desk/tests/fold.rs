use std::path::Path;

use blocks::tree::Step;
use blocks::Block;
use blocks_desk::{Desk, Want};
use serde_json::json;

#[test]
fn a_tap_opens_a_folded_code_part_and_both_states_pass_the_check() {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/blocks/prose.json");
    let prose: Block = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let tap = json!([{"shot": {"name": "shut"}}, {"tap": {"id": "about"}}, {"shot": {"name": "open"}}]);
    let steps: Vec<Step> = serde_json::from_value(tap).unwrap();
    let mut run = Desk::new(prose).run(&steps);
    run.check(&Want::default());
    assert!(
        run.faults.is_empty() && run.report.dropped.is_empty(),
        "{:?}",
        run.faults
    );
    let tall: Vec<f64> = run.shots.iter().map(|s| s.tree.rect.unwrap()[3]).collect();
    assert!(
        (tall[0] - tall[1]).abs() > 1.0,
        "the tap left the code folded: {tall:?}"
    );
}
