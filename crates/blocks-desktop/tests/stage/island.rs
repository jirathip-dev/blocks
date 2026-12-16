use std::cell::Cell;
use std::rc::Rc;

use crate::support::{labels, pass_with};
use blocks_core::Block;
use blocks_core::Fields;
use blocks_desktop::{Extensions, Island, Kit, Out, Stage};

struct Count;

impl Island for Count {
    fn show(&mut self, ui: &mut egui::Ui, props: &Fields, _: &mut Out<'_>) {
        ui.label(props["n"].to_string());
    }
}

#[test]
fn an_island_is_made_once_per_block_kept_through_passes_and_ops_and_dropped_when_its_block_goes() {
    let made = Rc::new(Cell::new(0));
    let count = Rc::clone(&made);
    let ext = Extensions::new()
        .island("x-count", move || {
            count.set(count.get() + 1);
            Box::new(Count)
        })
        .unwrap();
    let kit = Kit::default().extensions(ext);
    let with = |n: u32| -> Block {
        serde_json::from_value(serde_json::json!({"type": "screen", "id": "s", "blocks": [
            {"type": "island", "id": "c", "name": "x-count", "fallback": {"title": "Count"}, "props": {"n": n}}
        ]}))
        .unwrap()
    };
    let without: Block =
        serde_json::from_value(serde_json::json!({"type": "screen", "id": "s", "blocks": []})).unwrap();
    let mut stage = Stage::default();
    for screen in [with(1), with(2), with(3)] {
        stage.set(Some(&screen));
        pass_with(&mut stage, &kit, 0.0);
        pass_with(&mut stage, &kit, 0.0);
    }
    assert_eq!(made.get(), 1);
    let shown = labels(&pass_with(&mut stage, &kit, 0.0));
    assert!(shown.iter().any(|l| l == "3"), "{shown:?}");
    stage.set(Some(&without));
    stage.set(Some(&with(4)));
    pass_with(&mut stage, &kit, 0.0);
    assert_eq!(made.get(), 2);
}
