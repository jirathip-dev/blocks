use crate::support::json;
use blocks_desktop::{Kit, Stage};
use egui::accesskit::{Live, Node, Role, TreeUpdate};

fn at(ctx: &egui::Context, stage: &mut Stage, time: f64) -> TreeUpdate {
    let input = egui::RawInput {
        time: Some(time),
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, &Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    out.platform_output.accesskit_update.unwrap()
}

fn status(u: &TreeUpdate) -> Node {
    u.nodes
        .iter()
        .find(|(_, n)| n.role() == Role::Status)
        .map(|(_, n)| n.clone())
        .expect("a status node")
}

#[test]
fn a_phrase_is_a_polite_status_read_with_its_speaker_once_it_has_stayed_one_second() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let mut b = json("blocks/message-activity.json");
    stage.set(Some(&serde_json::from_value(b.clone()).unwrap()));
    let first = status(&at(&ctx, &mut stage, 0.0));
    assert_eq!(first.live(), Some(Live::Polite));
    assert_eq!(first.label(), Some("Scout: Reading both files"));
    b["activity"]["phrase"] = "Writing the fix".into();
    stage.set(Some(&serde_json::from_value(b.clone()).unwrap()));
    assert_eq!(status(&at(&ctx, &mut stage, 5.0)).label(), Some(""));
    assert_eq!(status(&at(&ctx, &mut stage, 5.5)).label(), Some(""));
    assert_eq!(
        status(&at(&ctx, &mut stage, 6.0)).label(),
        Some("Scout: Writing the fix")
    );
    b["activity"] = serde_json::Value::Null;
    stage.set(Some(&serde_json::from_value(b).unwrap()));
    let gone = at(&ctx, &mut stage, 7.0);
    assert!(gone.nodes.iter().all(|(_, n)| n.role() != Role::Status));
}

fn chat(ids: &[&str]) -> blocks::Block {
    let said = |id: &str| serde_json::json!({"type": "message", "id": id, "role": "agent", "name": "Scout", "blocks": [{"type": "text", "id": format!("{id}-t"), "markdown": format!("said {id}")}]});
    serde_json::from_value(
        serde_json::json!({"type": "screen", "id": "s", "blocks": ids.iter().map(|i| said(i)).collect::<Vec<_>>()}),
    )
    .unwrap()
}

type Seen = Vec<(String, f32, u8)>;

fn seen(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, time: f64) -> Seen {
    let mut all: Seen = shapes(ctx, stage, kit, time)
        .into_iter()
        .filter_map(|s| match s {
            egui::Shape::Text(t) if t.galley.text().starts_with("said ") => {
                let alpha = t.galley.rows[0].visuals.mesh.vertices[0].color.a();
                Some((t.galley.text().to_owned(), t.pos.y, alpha))
            }
            _ => None,
        })
        .collect();
    all.sort_by(|a, b| a.0.cmp(&b.0));
    all
}

fn arrival(still: bool) -> (Seen, Seen) {
    let ctx = egui::Context::default();
    let kit = Kit::new(blocks_desktop::Look {
        still,
        ..blocks_desktop::Look::default()
    });
    let mut stage = Stage::default();
    stage.set(Some(&chat(&["m1"])));
    let first = seen(&ctx, &mut stage, &kit, 0.0);
    stage.set(Some(&chat(&["m0", "m1", "m2"])));
    let landing = seen(&ctx, &mut stage, &kit, 1.0);
    let midway = seen(&ctx, &mut stage, &kit, 1.08);
    let settled = seen(&ctx, &mut stage, &kit, 2.0);
    let full = settled[1].2;
    assert_eq!(
        first,
        [("said m1".into(), first[0].1, full)],
        "the first draw does not move"
    );
    assert_eq!(
        landing.iter().map(|s| (s.0.as_str(), s.2)).collect::<Vec<_>>(),
        [("said m0", full), ("said m1", full)],
        "a scroll-back load does not move and the new one starts unseen"
    );
    assert!(settled.iter().all(|s| s.2 == full), "{settled:?}");
    (midway, settled)
}

#[test]
fn a_message_added_after_the_first_draw_fades_and_slides_up_and_the_first_draws_and_older_ones_stay_put() {
    let (midway, settled) = arrival(false);
    let (mid, end) = (&midway[2], &settled[2]);
    assert!(mid.2 > 0 && mid.2 < end.2, "half faded in: {mid:?} {end:?}");
    assert!(mid.1 > end.1, "it rises into place: {mid:?} {end:?}");
}

#[test]
fn a_still_look_fades_the_new_message_in_with_no_slide() {
    let (midway, settled) = arrival(true);
    let (mid, end) = (&midway[2], &settled[2]);
    assert!(mid.2 > 0 && mid.2 < end.2, "half faded in: {mid:?} {end:?}");
    assert_eq!(mid.1, end.1, "no slide");
}

fn role_of(r: &crate::support::run::Run, name: &str) -> Role {
    r.node(name).role()
}

#[test]
fn a_reaction_chip_is_a_named_toggle_that_sends_react_and_flips_at_once() {
    use crate::support::run::{fixture, run, sent};
    let mut r = run(fixture("message-reactions.json"));
    assert_eq!(
        r.node("👍 thumbs up, 3, you reacted").toggled(),
        Some(egui::accesskit::Toggled::True)
    );
    assert_eq!(
        r.node("🎉 party popper, 2").toggled(),
        Some(egui::accesskit::Toggled::False)
    );
    let s = sent(&r.press("🎉 party popper, 2"));
    assert_eq!(
        s,
        [(
            "reactions".into(),
            "react".into(),
            serde_json::json!({"emoji": "🎉", "on": true})
        )]
    );
    assert!(r.has("🎉 party popper, 3, you reacted"));
    let s = sent(&r.press("👍 thumbs up, 3, you reacted"));
    assert_eq!(s[0].2, serde_json::json!({"emoji": "👍", "on": false}));
    assert!(r.has("👍 thumbs up, 2"));
}

#[test]
fn the_add_chip_opens_a_picker_of_named_emoji_whose_pick_sends_react_and_a_mine_pick_sends_nothing() {
    use crate::support::run::{fixture, run, sent};
    let mut r = run(fixture("message-reactions.json"));
    assert!(!r.has("😀 grinning face"));
    r.press("Add reaction");
    r.pass(vec![]);
    let grid = r
        .tree_nodes()
        .into_iter()
        .any(|n| n.role() == Role::Grid && n.label() == Some("Smileys & people"));
    assert!(grid, "the emoji sit in a named grid");
    assert!(sent(&r.press("👍 thumbs up")).is_empty(), "already mine");
    r.pass(vec![]);
    assert!(!r.has("😀 grinning face"), "a pick closes the picker");
    r.press("Add reaction");
    r.pass(vec![]);
    let s = sent(&r.press("😀 grinning face"));
    assert_eq!(s[0].1, "react");
    assert_eq!(s[0].2, serde_json::json!({"emoji": "😀", "on": true}));
    assert!(r.has("😀 grinning face, 1, you reacted"));
}

#[test]
fn the_picker_opens_with_its_search_focused_and_enter_picks_the_first_match() {
    use crate::support::run::{fixture, key, run, sent};
    let mut r = run(fixture("message-reactions.json"));
    r.press("Add reaction");
    r.pass(vec![]);
    r.pass(vec![egui::Event::Text("folded".into())]);
    r.pass(vec![]);
    assert!(!r.has("😀 grinning face"), "search filters the grid");
    let s = sent(&r.pass(vec![key(egui::Key::Enter, egui::Modifiers::NONE)]));
    assert_eq!(s[0].2, serde_json::json!({"emoji": "🙏", "on": true}));
}

#[test]
fn the_message_menu_holds_add_reaction_then_its_acts() {
    use crate::support::run::{fixture, run, sent};
    let mut r = run(fixture("message-reactions.json"));
    r.press("More Mira");
    r.pass(vec![]);
    assert_eq!(role_of(&r, "Reply"), Role::MenuItem);
    assert_eq!(sent(&r.press("Reply"))[0].1, "reply");
    r.press("More Mira");
    r.pass(vec![]);
    r.press("Add reaction…");
    r.pass(vec![]);
    assert!(r.has("😀 grinning face"));
}

#[test]
fn a_divider_with_tap_is_a_button_that_sends_it_and_its_menu_is_a_more_button() {
    use crate::support::run::{fixture, run, sent};
    let mut r = run(fixture("message-divider.json"));
    let label = "Fresh start · earlier summarized";
    let button = r
        .tree_nodes()
        .into_iter()
        .find(|n| n.label() == Some(label) && n.role() == Role::Button);
    assert!(button.is_some(), "the label is a button");
    let at = button.unwrap().bounds().unwrap();
    assert_eq!(sent(&r.click(at))[0].1, "open-summary");
    r.press(&format!("More {label}"));
    r.pass(vec![]);
    assert_eq!(sent(&r.press("Forget this"))[0].1, "forget");
    let plain = run(fixture("message-day.json"));
    assert!(
        plain.tree_nodes().iter().all(|n| n.role() != Role::Button),
        "a plain divider has nothing to press"
    );
}

fn hex(h: &str) -> egui::Color32 {
    let byte = |i: usize| u8::from_str_radix(&h[i..i + 2], 16).unwrap();
    egui::Color32::from_rgb(byte(1), byte(3), byte(5))
}

fn shapes(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, time: f64) -> Vec<egui::Shape> {
    let input = egui::RawInput {
        time: Some(time),
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, kit, 0.0);
    });
    out.textures_delta.clear();
    let mut all = vec![];
    let mut flat = vec![out.shapes.into_iter().map(|c| c.shape).collect::<Vec<_>>()];
    while let Some(v) = flat.pop() {
        for s in v {
            match s {
                egui::Shape::Vec(v) => flat.push(v),
                s => all.push(s),
            }
        }
    }
    all
}

#[test]
fn a_group_run_names_its_sender_once_in_its_palette_colour_and_shows_one_face_at_its_last_bubble() {
    let one = |id: &str| {
        let mut m = json("blocks/message-group.json");
        m["id"] = id.into();
        m["blocks"][0]["id"] = format!("{id}-t").into();
        m
    };
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [one("a"), one("b")]});
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    let kit = Kit::default();
    shapes(&ctx, &mut stage, &kit, 0.0);
    let all = shapes(&ctx, &mut stage, &kit, 0.0);
    let mode = if ctx.global_style().visuals.dark_mode {
        blocks::theme::Mode::Dark
    } else {
        blocks::theme::Mode::Light
    };
    let hue = hex(blocks::theme::series(mode)[7]);
    let names: Vec<_> = all
        .iter()
        .filter_map(|s| match s {
            egui::Shape::Text(t) if t.galley.text() == "Mira" => Some(t.galley.rows[0].visuals.mesh.vertices[0].color),
            _ => None,
        })
        .collect();
    assert_eq!(names, [hue], "one name, in --cat-7");
    let faces = all
        .iter()
        .filter(|s| matches!(s, egui::Shape::Circle(c) if c.fill == hue))
        .count();
    assert_eq!(faces, 1, "one face, at the run's last bubble");
}

fn sheen(still: bool) -> usize {
    let ctx = egui::Context::default();
    let kit = Kit::new(blocks_desktop::Look {
        still,
        ..blocks_desktop::Look::default()
    });
    let mut stage = Stage::default();
    stage.set(Some(
        &serde_json::from_value(json("blocks/message-working.json")).unwrap(),
    ));
    shapes(&ctx, &mut stage, &kit, 0.0);
    shapes(&ctx, &mut stage, &kit, 0.4);
    let all = shapes(&ctx, &mut stage, &kit, 0.8);
    let line = "Mira and Scout are working…";
    all.iter()
        .filter(|s| matches!(s, egui::Shape::Text(t) if t.galley.text() == line))
        .count()
}

#[test]
fn the_shimmer_line_is_a_polite_status_with_a_moving_sheen_that_a_still_look_drops() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(
        &serde_json::from_value(json("blocks/message-working.json")).unwrap(),
    ));
    let s = status(&at(&ctx, &mut stage, 0.0));
    assert_eq!(s.live(), Some(Live::Polite));
    assert_eq!(s.label(), Some("Mira and Scout: Mira and Scout are working…"));
    assert_eq!(sheen(false), 2, "the line and its sheen");
    assert_eq!(sheen(true), 1, "the still line only");
}
