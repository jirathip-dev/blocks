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

fn chat(ids: &[&str]) -> blocks_core::Block {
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

fn shapes_in_at(
    ctx: &egui::Context,
    stage: &mut Stage,
    kit: &Kit,
    now: f64,
    input: egui::RawInput,
) -> Vec<egui::Shape> {
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, kit, now);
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

fn shapes_in(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, input: egui::RawInput) -> Vec<egui::Shape> {
    shapes_in_at(ctx, stage, kit, 0.0, input)
}

fn shapes(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, time: f64) -> Vec<egui::Shape> {
    shapes_in(
        ctx,
        stage,
        kit,
        egui::RawInput {
            time: Some(time),
            ..Default::default()
        },
    )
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
        blocks_core::theme::Mode::Dark
    } else {
        blocks_core::theme::Mode::Light
    };
    let hue = hex(blocks_core::theme::series(mode)[7]);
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

fn activity_texts(shimmer: Option<bool>, still: bool) -> Vec<String> {
    let ctx = egui::Context::default();
    let kit = Kit::new(blocks_desktop::Look {
        still,
        ..blocks_desktop::Look::default()
    });
    let mut stage = Stage::default();
    let mut b = json("blocks/message-activity.json");
    b["activity"]["since"] = "1970-01-01T00:00:00Z".into();
    if let Some(s) = shimmer {
        b["activity"]["shimmer"] = s.into();
    }
    stage.set(Some(&serde_json::from_value(b).unwrap()));
    let mut last = vec![];
    for time in [0.0_f64, 0.4, 0.8] {
        last = shapes_in_at(
            &ctx,
            &mut stage,
            &kit,
            42.0,
            egui::RawInput {
                time: Some(time),
                ..Default::default()
            },
        );
    }
    last.iter()
        .filter_map(|s| match s {
            egui::Shape::Text(t) => Some(t.galley.text().to_owned()),
            _ => None,
        })
        .collect()
}

#[test]
fn a_default_activity_draws_sheen_with_header_and_clock_and_shimmer_false_or_still_drops_it() {
    let phrases = |texts: &[String]| texts.iter().filter(|t| t.as_str() == "Reading both files").count();
    let default_texts = activity_texts(None, false);
    assert_eq!(phrases(&default_texts), 2, "{default_texts:?}");
    assert!(default_texts.iter().any(|t| t == "Scout"), "{default_texts:?}");
    assert!(default_texts.iter().any(|t| t == "· 42s"), "{default_texts:?}");
    let still_texts = activity_texts(None, true);
    assert_eq!(phrases(&still_texts), 1, "{still_texts:?}");
    let off_texts = activity_texts(Some(false), false);
    assert_eq!(phrases(&off_texts), 1, "{off_texts:?}");
    assert!(off_texts.iter().any(|t| t == "Scout") && off_texts.iter().any(|t| t == "· 42s"));
    let quiet_texts = activity_texts(Some(true), false);
    assert_eq!(phrases(&quiet_texts), 2, "{quiet_texts:?}");
    assert!(!quiet_texts.iter().any(|t| t == "Scout") && !quiet_texts.iter().any(|t| t == "· 42s"));
}

fn shapes_at(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, width: f32, height: f32) -> Vec<egui::Shape> {
    shapes_in(
        ctx,
        stage,
        kit,
        egui::RawInput {
            screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(width, height))),
            time: Some(0.0),
            ..Default::default()
        },
    )
}

fn is_tinted(c: egui::Color32) -> bool {
    c.a() == 255 && i16::from(c.b()) - i16::from(c.r()) > 20 && c.r() > 180 && c.b() > 220
}

fn assert_owner_at(ctx: &egui::Context, kit: &Kit, w: f32, h: f32) {
    let mut stage = Stage::default();
    stage.set(Some(
        &serde_json::from_value(json("blocks/message-owner.json")).unwrap(),
    ));
    shapes_at(ctx, &mut stage, kit, w, h);
    let all = shapes_at(ctx, &mut stage, kit, w, h);
    let bubble = all
        .iter()
        .find_map(|s| match s {
            egui::Shape::Rect(r) if is_tinted(r.fill) => Some(r.rect),
            _ => None,
        })
        .expect("tinted owner bubble rect");
    let share = if w <= 600.0 { 0.84 } else { 0.78 };
    assert!(bubble.max.x > w - 32.0, "{w}: bubble on trailing edge: {bubble:?}");
    assert!(bubble.min.x > w * 0.15, "{w}: bubble not left-aligned: {bubble:?}");
    assert!(bubble.width() <= w * share + 1.0, "{w}: bubble within cap: {bubble:?}");
    let text_pos = |needle: &str| {
        all.iter()
            .find_map(|s| match s {
                egui::Shape::Text(t) if t.galley.text() == needle => Some(t.pos),
                _ => None,
            })
            .unwrap_or_else(|| panic!("{w}: missing text {needle}"))
    };
    let file = text_pos("page.svg");
    let time = text_pos("14:35");
    assert!(
        file.y >= bubble.max.y,
        "{w}: attachment under bubble: {file:?} vs {bubble:?}"
    );
    assert!(file.x > w * 0.3, "{w}: attachment on trailing side: {file:?}");
    assert!(time.y > file.y, "{w}: time under attachments: {time:?} vs {file:?}");
    assert!(time.x > w * 0.5, "{w}: time on trailing side: {time:?}");
}

fn assert_chat_owner_at(ctx: &egui::Context, kit: &Kit, w: f32, h: f32) {
    let mut chat = Stage::default();
    chat.set(Some(&serde_json::from_value(json("blocks/screen-chat.json")).unwrap()));
    shapes_at(ctx, &mut chat, kit, w, h);
    let chat_shapes = shapes_at(ctx, &mut chat, kit, w, h);
    let agent = chat_shapes
        .iter()
        .find_map(|s| match s {
            egui::Shape::Text(t) if t.galley.text().starts_with("Morning!") => Some(t.pos),
            _ => None,
        })
        .expect("agent text");
    let owner_bubbles = chat_shapes
        .iter()
        .filter(|s| matches!(s, egui::Shape::Rect(r) if is_tinted(r.fill) && r.rect.max.x > w - 40.0))
        .count();
    assert!(agent.x < w * 0.25, "{w}: agent stays left-aligned: {agent:?}");
    assert_eq!(owner_bubbles, 2, "{w}: two owner bubbles in screen-chat");
}

#[test]
fn an_owner_message_draws_right_aligned_in_an_accent_tinted_bubble_with_trailing_files_and_time() {
    let mut schemes = blocks_core::theme::default().clone();
    schemes.light.tokens.l = serde_json::from_str(r##""#2563eb""##).unwrap();
    let look = blocks_desktop::Look {
        schemes,
        mode: Some(blocks_core::theme::Mode::Light),
        still: true,
        ..blocks_desktop::Look::default()
    };
    let kit = Kit::new(look);
    for (w, h) in [(390.0_f32, 844.0_f32), (1440.0_f32, 900.0_f32)] {
        let ctx = egui::Context::default();
        assert_owner_at(&ctx, &kit, w, h);
        assert_chat_owner_at(&ctx, &kit, w, h);
    }
}
