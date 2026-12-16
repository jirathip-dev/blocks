#[path = "hero.rs"]
mod hero;

use blocks_core::theme::{Hex, Mode, ToneName};
use blocks_core::Block;
use blocks_desktop::{Kit, Look, Stage};
use egui::Color32;

fn draw(stage: &mut Stage, kit: &Kit, block: &Block) -> String {
    stage.set(Some(block));
    let ctx = egui::Context::default();
    let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
        stage.show(ui, kit, 0.0);
    });
    out.textures_delta.clear();
    format!("{:?}", out.shapes)
}

fn tone_cases() -> [(&'static str, serde_json::Value); 4] {
    [
        (
            "card badge",
            serde_json::json!({
                "type": "card",
                "id": "c1",
                "title": "Quote",
                "badge": { "text": "Budgetary", "tone": "orange" }
            }),
        ),
        (
            "row badge",
            serde_json::json!({
                "type": "row",
                "id": "r1",
                "title": "Q-1042",
                "badge": { "text": "Budgetary", "tone": "orange" }
            }),
        ),
        (
            "stat",
            serde_json::json!({
                "type": "stat",
                "id": "s1",
                "items": [{ "label": "Budgetary", "value": 4, "tone": "orange" }]
            }),
        ),
        (
            "chart series",
            serde_json::json!({
                "type": "chart",
                "id": "ch1",
                "chart": "bar",
                "title": "Pipeline",
                "x": ["Jan", "Feb"],
                "series": [{ "name": "Budgetary", "values": [12, 18], "tone": "orange" }]
            }),
        ),
    ]
}

#[test]
fn desktop_draws_declared_extra_tones_on_badge_row_stat_and_chart_in_each_mode() {
    let cases = tone_cases();
    let mut look = Look::default();
    let orange = ToneName::try_from("orange".to_owned()).unwrap();
    look.schemes
        .light
        .tones
        .insert(orange.clone(), Hex::try_from("#c2410c".to_owned()).unwrap());
    look.schemes
        .dark
        .tones
        .insert(orange, Hex::try_from("#fb923c".to_owned()).unwrap());

    let mut stage = Stage::default();
    for (mode, want) in [
        (Mode::Light, Color32::from_rgb(0xc2, 0x41, 0x0c)),
        (Mode::Dark, Color32::from_rgb(0xfb, 0x92, 0x3c)),
    ] {
        look.mode = Some(mode);
        let kit = Kit::new(look.clone());
        let needle = format!("{want:?}");
        for (name, value) in &cases {
            let block: Block = serde_json::from_value(value.clone()).unwrap();
            let shapes = draw(&mut stage, &kit, &block);
            assert!(
                shapes.contains(&needle),
                "{name} ({mode:?}): expected {needle} in painted shapes"
            );
        }
    }
}
