use blocks_desktop::{Kit, Look, Stage};
use egui::accesskit::Role;

use crate::support::run::{run, sent};

fn people(names: &[&str]) -> serde_json::Value {
    serde_json::json!({"avatars": names.iter().map(|n| serde_json::json!({"name": n})).collect::<Vec<_>>()})
}

#[test]
fn a_stack_in_a_row_and_in_a_header_reads_as_one_image_named_for_its_people() {
    let six = people(&["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"]);
    let r = run(
        serde_json::json!({"type": "screen", "id": "s", "title": "Launch", "figure": six, "blocks": [
            {"type": "list", "id": "l", "rows": [
                {"type": "row", "id": "two", "title": "Lunch", "figure": people(&["Ana", "Ben"])},
                {"type": "row", "id": "three", "title": "Crit", "figure": people(&["Ana", "Ben", "Chai"])},
                {"type": "row", "id": "six", "title": "Launch team", "figure": six}
            ]}
        ]}),
    );
    for name in ["Ana and Ben", "Ana, Ben and Chai"] {
        assert_eq!(r.node(name).role(), Role::Image, "{name}");
    }
    assert_eq!(r.node("Ana, Ben and 4 more").role(), Role::Image);
}

#[test]
fn rows_in_a_list_start_their_titles_in_one_column_after_the_widest_stack() {
    let r = run(serde_json::json!({"type": "list", "id": "l", "rows": [
        {"type": "row", "id": "two", "title": "Lunch", "figure": people(&["Ana", "Ben"])},
        {"type": "row", "id": "six", "title": "Launch team", "figure": people(&["Ana", "Ben", "Chai", "Dao"])}
    ]}));
    let x = |t: &str| r.text(t).x0;
    assert!(
        (x("Lunch") - x("Launch team")).abs() < 1.0,
        "{} vs {}",
        x("Lunch"),
        x("Launch team")
    );
}

#[test]
fn a_thai_screen_reads_its_stack_in_thai() {
    let r = run(
        serde_json::json!({"type": "screen", "id": "s", "locale": {"lang": "th"}, "title": "ทีม",
        "figure": people(&["Ana", "Ben", "Chai", "Dao"])}),
    );
    assert!(r.has("Ana, Ben และอีก 2 คน"));
}

#[test]
fn a_top_row_tile_is_a_wide_enough_button_whose_click_sends_its_tap() {
    let mut r = run(
        serde_json::json!({"type": "list", "id": "top", "across": true, "rows": [
            {"type": "row", "id": "ana", "title": "Ana", "figure": people(&["Ana"]), "tap": {"action": "open-ana"}},
            {"type": "row", "id": "crit", "title": "Design crit", "figure": people(&["Ana", "Ben", "Chai"]), "tap": {"action": "open-crit"}}
        ]}),
    );
    let (ana, crit) = (r.tap("ana"), r.tap("crit"));
    assert!(ana.width() >= 44.0 && ana.height() >= 44.0, "{ana:?}");
    assert!(
        (ana.y0 - crit.y0).abs() < 1.0 && crit.x0 > ana.x1 - 1.0,
        "side by side: {ana:?} {crit:?}"
    );
    let did = r.hit("crit");
    assert_eq!(sent(&did), [("crit".into(), "open-crit".into(), serde_json::json!({}))]);
}

fn nori(arriving: bool) -> blocks_core::Block {
    let v = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "row", "id": "r", "title": "Nori", "figure": {"avatars": [{"name": "Nori", "arriving": arriving}]}}
    ]});
    serde_json::from_value(v).unwrap()
}

fn letter(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, time: f64) -> u8 {
    let input = egui::RawInput {
        time: Some(time),
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, kit, 0.0);
    });
    out.textures_delta.clear();
    let mut flat = vec![out.shapes.into_iter().map(|c| c.shape).collect::<Vec<_>>()];
    while let Some(v) = flat.pop() {
        for s in v {
            match s {
                egui::Shape::Vec(v) => flat.push(v),
                egui::Shape::Text(t) if t.galley.text() == "N" => {
                    return t.galley.rows[0].visuals.mesh.vertices[0].color.a();
                }
                _ => {}
            }
        }
    }
    panic!("no N drawn")
}

fn arrives(still: bool) {
    let ctx = egui::Context::default();
    let kit = Kit::new(Look {
        still,
        ..Look::default()
    });
    let mut stage = Stage::default();
    stage.set(Some(&nori(true)));
    letter(&ctx, &mut stage, &kit, 0.0);
    let mid = letter(&ctx, &mut stage, &kit, 0.08);
    let full = letter(&ctx, &mut stage, &kit, 1.0);
    assert!(mid < full, "fades in: {mid} then {full}");
    stage.set(Some(&nori(true)));
    assert_eq!(
        letter(&ctx, &mut stage, &kit, 1.01),
        full,
        "a redraw does not play it again"
    );
    stage.set(Some(&nori(false)));
    assert_eq!(letter(&ctx, &mut stage, &kit, 1.5), full);
    stage.set(Some(&nori(true)));
    letter(&ctx, &mut stage, &kit, 2.0);
    assert!(letter(&ctx, &mut stage, &kit, 2.08) < full, "set again, it plays again");
}

#[test]
fn an_arriving_face_fades_in_once_and_a_redraw_does_not_replay_it() {
    arrives(false);
}

#[test]
fn a_still_look_still_fades_an_arriving_face_in() {
    arrives(true);
}

#[test]
fn a_stack_face_is_filled_in_its_sender_colour() {
    let ctx = egui::Context::default();
    let kit = Kit::new(Look {
        mode: Some(blocks_core::theme::Mode::Light),
        ..Look::default()
    });
    let mut stage = Stage::default();
    stage.set(Some(&nori(false)));
    let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
        stage.show(ui, &kit, 0.0);
    });
    out.textures_delta.clear();
    let nori: blocks_core::Person = serde_json::from_value(serde_json::json!({"name": "Nori"})).unwrap();
    let hex = blocks_core::theme::series(blocks_core::theme::Mode::Light)[nori.hue()].trim_start_matches('#');
    let byte = |i: usize| u8::from_str_radix(&hex[i..i + 2], 16).unwrap();
    let want = egui::Color32::from_rgb(byte(0), byte(2), byte(4));
    let mut fills = vec![];
    let mut flat = vec![out.shapes.into_iter().map(|c| c.shape).collect::<Vec<_>>()];
    while let Some(v) = flat.pop() {
        for s in v {
            match s {
                egui::Shape::Vec(v) => flat.push(v),
                egui::Shape::Circle(c) => fills.push(c.fill),
                _ => {}
            }
        }
    }
    assert!(fills.contains(&want), "{want:?} not in {fills:?}");
}
