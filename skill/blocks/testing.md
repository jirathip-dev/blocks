# Testing a screen in Rust

List `blocks` under `[dev-dependencies]` with `features = ["testing"]`; the feature is off in normal and wasm builds and adds no dependency. `tree(&screen)` reads a screen as web's `tree.ts` does: `has(id)` then `kind`, `value`, `role` and `named`, and `gate(app_kinds)` fails listing every guard finding. `answer(&answer)` holds an app's answer to `ops` and `toast`. Each failure names the block's id and what it found.

```rust
use blocks::testing::{answer, tree};
use blocks::{Action, Answer, Block, Button, Fields, Op, Screen, Text, Toast};

fn home() -> Screen {
    let count = Text::new().id("count").markdown("0 saved");
    let save = Button::new("Save").id("save").action("save");
    let blocks = vec![Block::Text(Box::new(count)), Block::Button(Box::new(save))];
    Screen::new().id("home").title("Home").blocks(blocks)
}

fn saved() -> Op {
    let fields: Fields = [("markdown".to_string(), "1 saved".into())].into_iter().collect();
    Op::Merge {
        id: "count".into(),
        fields,
    }
}

fn act(action: &Action) -> Answer {
    let by = action.block.as_deref().unwrap_or_default();
    let toast = Toast::new(format!("Saved by {by}"));
    Answer {
        ops: vec![saved()],
        toast: Some(toast),
        ..Answer::default()
    }
}

#[test]
fn saving_bumps_the_count() {
    let screen = tree(&home());
    screen.gate(&[]);
    screen.has("count").kind("text").value("markdown", "0 saved");
    screen.has("save").kind("button").role("button").named("Save");

    let tap = Action {
        screen: "home".into(),
        block: Some("save".into()),
        action: "save".into(),
        ..Action::default()
    };
    answer(&act(&tap)).ops(&[saved()]).toast("Saved by save");
}
```
