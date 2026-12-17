use blocks_desktop::{Desktop, Event, Kit, Stage};
use egui::epaint::{ClippedShape, Shape};
use egui::{pos2, vec2, Key, Modifiers, MouseWheelSource, MouseWheelUnit, Rect, TouchPhase};
use serde_json::{json, Value};

use crate::support::run::{fixture, key, sent, sized};
use crate::support::{node_at, pass_with, staged};

const PHONE: Rect = Rect::from_min_max(pos2(0.0, 0.0), pos2(390.0, 844.0));

struct Clocked {
    ctx: egui::Context,
    stage: Stage,
    time: f64,
}

impl Clocked {
    fn new(v: Value) -> Self {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(v).unwrap()));
        Self { ctx, stage, time: 0.0 }
    }

    fn pass(&mut self, after: f64, events: Vec<egui::Event>) -> (Vec<Event>, Vec<ClippedShape>) {
        self.time += after;
        let input = egui::RawInput {
            events,
            screen_rect: Some(PHONE),
            time: Some(self.time),
            ..Default::default()
        };
        let (mut sent, stage) = (vec![], &mut self.stage);
        let mut out = self.ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0));
        out.textures_delta.clear();
        (sent, out.shapes)
    }

    fn pill(&mut self, after: f64, events: Vec<egui::Event>) -> f32 {
        let (_, shapes) = self.pass(after, events);
        let mut most = 0.0_f32;
        for s in &shapes {
            seen(&s.shape, "Dock talk", &mut most);
        }
        most
    }
}

fn seen(s: &Shape, title: &str, most: &mut f32) {
    match s {
        Shape::Vec(v) => v.iter().for_each(|s| seen(s, title, most)),
        Shape::Text(t) if t.galley.text() == title => *most = most.max(t.opacity_factor),
        _ => {}
    }
}

fn wheel(dy: f32) -> Vec<egui::Event> {
    vec![
        egui::Event::PointerMoved(pos2(195.0, 500.0)),
        egui::Event::MouseWheel {
            unit: MouseWheelUnit::Point,
            delta: vec2(0.0, dy),
            phase: TouchPhase::Move,
            source: MouseWheelSource::Unknown,
            modifiers: Modifiers::NONE,
        },
    ]
}

fn long_chat() -> Value {
    let mut v = fixture("screen-chat.json");
    v["title"] = "Dock talk".into();
    let say = |i: usize| {
        json!({"type": "message", "id": format!("m{i}"), "role": "agent", "name": "Pip",
            "blocks": [{"type": "text", "id": format!("t{i}"), "text": format!("Stop {i} is loaded and ready to go.")}]})
    };
    v["blocks"] = (0..40).map(say).collect();
    v
}

#[test]
fn the_floating_header_draws_round_back_and_call_buttons_that_post_their_actions() {
    let mut run = sized(fixture("screen-chat.json"), Some(PHONE));
    for name in ["Chats", "Call"] {
        let b = run.node(name).bounds().unwrap();
        assert!(b.width() >= 44.0 && b.height() >= 44.0, "{name}: {b:?}");
    }
    assert_eq!(
        sent(&run.press("Chats")),
        [(String::new(), "back".to_owned(), json!({}))]
    );
    assert_eq!(
        sent(&run.press("Call")),
        [(String::new(), "call".to_owned(), json!({}))]
    );
}

#[test]
fn the_title_pill_hides_while_the_blocks_scroll_and_returns_once_they_rest() {
    let mut c = Clocked::new(long_chat());
    c.pass(0.0, vec![]);
    assert!(c.pill(0.02, vec![]) > 0.9, "shown at rest");
    for _ in 0..4 {
        c.pill(0.02, wheel(120.0));
    }
    for _ in 0..6 {
        c.pill(0.02, vec![]);
    }
    assert!(c.pill(0.02, wheel(120.0)) < 0.1, "hidden while scrolling");
    for _ in 0..30 {
        c.pill(0.05, vec![]);
    }
    assert!(c.pill(0.05, vec![]) > 0.9, "back once the scroll rests");
}

#[test]
fn command_f_opens_the_search_and_typing_posts_its_action_with_q() {
    let mut c = Clocked::new(fixture("screen-inbox.json"));
    c.pass(0.0, vec![]);
    c.pass(0.02, vec![key(Key::F, Modifiers::COMMAND)]);
    c.pass(0.02, vec![]);
    let (out, _) = c.pass(0.02, vec![egui::Event::Text("ship".into())]);
    assert_eq!(sent(&out), [(String::new(), "find".to_owned(), json!({"q": "ship"}))]);
}

#[test]
fn a_query_draws_the_results_in_place_of_the_blocks() {
    let run = sized(fixture("screen-inbox-found.json"), Some(PHONE));
    assert!(run.has("Shipping desk") && run.has("Fine by me. Ship it."));
    assert!(
        !run.has("Van 7 is back from the depot."),
        "the blocks give way to the results"
    );
}

#[test]
fn a_query_with_no_results_draws_one_line_saying_so() {
    let v = fixture("screen-inbox-none.json");
    let q = v["search"]["value"].as_str().unwrap().to_owned();
    let run = sized(v, Some(PHONE));
    assert!(run.has(&format!("No chats or messages match \u{201c}{q}\u{201d}.")));
    assert!(!run.has("Thanks both."), "the blocks give way to the line");
}

fn count_meshes(s: &Shape) -> usize {
    match s {
        Shape::Vec(v) => v.iter().map(count_meshes).sum(),
        Shape::Mesh(_) => 1,
        _ => 0,
    }
}

fn text_rect(s: &Shape, needle: &str) -> Option<Rect> {
    match s {
        Shape::Vec(v) => v.iter().find_map(|x| text_rect(x, needle)),
        Shape::Text(t) if t.galley.text().contains(needle) => Some(Rect::from_min_size(t.pos, t.galley.rect.size())),
        _ => None,
    }
}

fn find_text(shapes: &[ClippedShape], needle: &str) -> Option<Rect> {
    shapes.iter().find_map(|s| text_rect(&s.shape, needle))
}

fn click(at: egui::Pos2) -> Vec<egui::Event> {
    vec![
        egui::Event::PointerMoved(at),
        egui::Event::PointerButton {
            pos: at,
            button: egui::PointerButton::Primary,
            pressed: true,
            modifiers: Modifiers::NONE,
        },
        egui::Event::PointerButton {
            pos: at,
            button: egui::PointerButton::Primary,
            pressed: false,
            modifiers: Modifiers::NONE,
        },
    ]
}

fn screen_fixture(rel: &str) -> Value {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let raw = std::fs::read_to_string(root.join("fixtures/screens").join(rel)).unwrap();
    serde_json::from_str(&raw).unwrap()
}

fn streaming_screen(head_extra: &str, tail_text: &str) -> Value {
    let mut v = screen_fixture("sample-chat/stream-follow.json");
    let mut blocks: Vec<Value> = (0..40)
        .map(|i| {
            let text_block = if i == 39 {
                json!({
                    "type": "text",
                    "id": format!("sf-lt-{i}"),
                    "streaming": true,
                    "parts": [{"part": "para", "spans": [{"text": tail_text}]}]
                })
            } else {
                let body = if i == 0 {
                    format!("Dispatch log entry 0: berth manifest verified and sealed.{head_extra}")
                } else {
                    format!("Dispatch log entry {i}: berth manifest verified and sealed.")
                };
                json!({
                    "type": "text",
                    "id": format!("sf-lt-{i}"),
                    "text": body
                })
            };
            json!({
                "type": "message",
                "id": format!("sf-l-{i}"),
                "role": if i % 2 == 0 { "agent" } else { "owner" },
                "name": if i % 2 == 0 { "Pip" } else { "Me" },
                "blocks": [text_block]
            })
        })
        .collect();
    blocks.push(json!({"type": "composer", "id": "sf-cmp", "action": "send", "look": "pill", "placeholder": "Reply"}));
    v["blocks"] = Value::Array(blocks);
    let built = blocks_core::Built::new(v.clone());
    assert!(built.check(&[]).is_empty(), "{:?}", built.check(&[]));
    v
}

fn pass_labels(c: &mut Clocked) -> (Vec<ClippedShape>, Vec<String>) {
    c.time += 0.02;
    let mut out = c.ctx.run_ui(
        egui::RawInput {
            screen_rect: Some(PHONE),
            time: Some(c.time),
            ..Default::default()
        },
        |ui| {
            let _ = c.stage.show(ui, &Kit::default(), 0.0);
        },
    );
    out.textures_delta.clear();
    let mut labels = vec![];
    if let Some(update) = &out.platform_output.accesskit_update {
        for (_, node) in &update.nodes {
            if let Some(label) = node.label() {
                labels.push(label.to_owned());
            }
        }
    }
    (out.shapes, labels)
}

#[test]
fn overflowing_scroll_strips_paint_edge_fade_meshes_on_desktop() {
    let mut c = Clocked::new(screen_fixture("sample-dashboard/scroll-strips.json"));
    c.pass(0.0, vec![]);
    let (_, shapes) = c.pass(0.02, vec![]);
    let meshes: usize = shapes.iter().map(|s| count_meshes(&s.shape)).sum();
    assert!(
        meshes >= 3,
        "expected fade gradient meshes for list.across, choice.across, and wide table, got {meshes}"
    );
}

fn settle(c: &mut Clocked, steps: usize) -> Vec<ClippedShape> {
    for _ in 0..steps {
        c.pass(0.02, vec![]);
    }
    c.pass(0.02, vec![]).1
}

fn set_stream(c: &mut Clocked, head_extra: &str, tail_text: &str) {
    c.stage.set(Some(
        &serde_json::from_value(streaming_screen(head_extra, tail_text)).unwrap(),
    ));
}

fn scroll_up_and_anchor(c: &mut Clocked) -> (Rect, String, f32) {
    for _ in 0..16 {
        c.pass(0.02, wheel(20.0));
    }
    for _ in 0..20 {
        c.pass(0.05, vec![]);
    }
    let (_, paused_shapes) = c.pass(0.02, vec![]);
    let pill = find_text(&paused_shapes, "Jump to latest").expect("pill appears once scrolled up");
    assert!(
        find_text(&paused_shapes, "Dispatch log entry 0:").is_none(),
        "entry 0 is above viewport"
    );
    let (needle, top) = (1..39)
        .find_map(|i| {
            let needle = format!("Dispatch log entry {i}:");
            find_text(&paused_shapes, &needle)
                .filter(|r| r.top() > 140.0 && r.bottom() < 640.0)
                .map(|r| (needle, r.top()))
        })
        .expect("a middle log entry is visible while paused");
    (pill, needle, top)
}

#[test]
fn streaming_chat_follows_compensates_marks_unread_and_jumps_to_latest() {
    let mut c = Clocked::new(streaming_screen("", "Initial streamed token."));
    assert!(find_text(&settle(&mut c, 4), "Jump to latest").is_none());

    let grew = "Initial streamed token. More tokens appended to the same paragraph part.";
    set_stream(&mut c, "", grew);
    assert!(find_text(&settle(&mut c, 4), "Jump to latest").is_none());

    let (pill_before, needle, before_y) = scroll_up_and_anchor(&mut c);

    let tall = " Extra cold-chain verification line added above the viewport.".repeat(18);
    set_stream(&mut c, &tall, grew);
    let after_grow = settle(&mut c, 1);
    let after_y = find_text(&after_grow, &needle)
        .expect("anchored visible entry remains")
        .top();
    assert!((after_y - before_y).abs() <= 2.0, "before={before_y}, after={after_y}");

    let unread_tail = format!("{grew} Unread delta while paused.");
    set_stream(&mut c, &tall, &unread_tail);
    let (shapes, labels) = pass_labels(&mut c);
    assert!(labels.iter().any(|l| l == "Jump to latest, new messages"), "{labels:?}");
    let pill_after = find_text(&shapes, "Jump to latest").expect("pill visible with unread dot");
    assert!((pill_after.center().y - pill_before.center().y).abs() <= 2.0);

    c.pass(0.02, click(pill_after.center()));
    assert!(find_text(&settle(&mut c, 4), "Jump to latest").is_none());
}

fn table_fade_meshes(pins: [Option<&str>; 2]) -> usize {
    let mut t: Value = serde_json::from_str(
        &std::fs::read_to_string(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../fixtures/blocks/table-budget.json"
        ))
        .unwrap(),
    )
    .unwrap();
    let cols = t["columns"].as_array_mut().unwrap();
    for c in cols.iter_mut() {
        c.as_object_mut().unwrap().remove("pin");
    }
    let last = cols.len() - 1;
    for (i, pin) in [0, last].into_iter().zip(pins) {
        if let Some(p) = pin {
            cols[i]["pin"] = json!(p);
        }
    }
    let mut c = Clocked::new(json!({"v": 3, "type": "screen", "id": "s", "blocks": [t]}));
    c.pass(0.0, vec![]);
    let (_, shapes) = c.pass(0.02, vec![]);
    shapes.iter().map(|s| count_meshes(&s.shape)).sum()
}

#[test]
fn a_pinned_table_seam_draws_its_shadow_instead_of_an_edge_fade() {
    let plain = table_fade_meshes([None, None]);
    let pinned = table_fade_meshes([None, Some("end")]);
    assert!(
        plain >= 1,
        "an unpinned wide table fades its hidden end, got {plain} meshes"
    );
    assert!(
        pinned < plain,
        "a pinned end seam has its shadow, so no fade stacks on it: {pinned} vs {plain}"
    );
}

#[test]
fn a_phone_draws_side_sections_as_tabs_over_the_screen_and_a_wide_window_draws_the_column() {
    let mut r = sized(fixture("screen-side.json"), Some(PHONE));
    assert!(r.has("Lines · 4 of 6") && r.has("Trip") && r.has("Customer"));
    assert!(r.has("Sourdough loaf × 24") && !r.has("Vehicle") && !r.has("Ana Marlow"));
    r.press("Customer");
    r.pass(vec![]);
    assert!(r.has("Ana Marlow") && !r.has("Sourdough loaf × 24") && !r.has("Vehicle"));
    r.press("Trip");
    r.pass(vec![]);
    assert!(r.has("Vehicle") && !r.has("Ana Marlow"));
    let wide = sized(
        fixture("screen-side.json"),
        Some(Rect::from_min_max(pos2(0.0, 0.0), pos2(1440.0, 900.0))),
    );
    assert!(!wide.has("Trip") && wide.has("Sourdough loaf × 24") && wide.has("Vehicle") && wide.has("Ana Marlow"));
    let stacked = sized(fixture("screen-rail.json"), Some(PHONE));
    assert!(stacked.has("Sourdough loaf × 24") && stacked.has("stops left"));
}

fn shell() -> blocks_core::Terminal {
    let mut rows = vec![json!({"runs":[]}); 30];
    rows[1] = json!({"runs":[{"text":"$ "}]});
    serde_json::from_value(json!({"type":"terminal","id":"live","input":"type","title":"Shell",
        "cols":20,"rows":rows,"cursor":{"row":1,"col":2}}))
    .unwrap()
}

#[test]
fn used_rows_keep_the_cursor_and_painted_blanks_without_padding_or_history() {
    let mut t = shell();
    t.history = Some(t.rows.clone());
    assert_eq!(t.used_rows(), 2);
    t.cursor.row = 4;
    assert_eq!(t.used_rows(), 5);
    t.rows[8] = serde_json::from_value(json!({"runs":[{"text":" ","bg":0}]})).unwrap();
    assert_eq!(t.used_rows(), 9);
    assert_eq!(t.rows.len(), 30);
}

#[test]
fn live_drawer_resizes_to_its_panel_and_the_regular_terminal_keeps_24_rows() {
    for (kit, height, rows) in [
        (Kit::default().terminal_drawer(), 96.0, 6),
        (Kit::default().terminal_drawer(), 192.0, 12),
        (Kit::default(), 640.0, 24),
    ] {
        let ctx = egui::Context::default();
        let mut stage = Stage::default();
        stage.set(Some(&blocks_core::Block::Terminal(Box::new(shell()))));
        let mut events = vec![];
        for t in [0.0, 0.1, 0.6, 1.2] {
            let input = egui::RawInput {
                screen_rect: Some(Rect::from_min_size(pos2(0.0, 0.0), vec2(600.0, height))),
                time: Some(t),
                ..egui::RawInput::default()
            };
            let mut output = ctx.run_ui(input, |ui| events.extend(stage.show(ui, &kit, t)));
            output.textures_delta.clear();
        }
        let batch = sent(&events);
        assert_eq!(batch.len(), 1, "{batch:?}");
        assert_eq!(batch[0].2["events"][0]["rows"], rows);
    }
}

#[test]
fn desktop_dialog_aligns_submit_and_beside_without_changing_the_default() {
    let mut stage = staged(json!({"type":"modal","title":"Create","id":"dialog","blocks":[
        {"type":"form","id":"entry","fields":[{"type":"text","name":"name","label":"Name"}],
        "submit":{"label":"Create project","action":"create"},"beside":{"label":"Cancel","action":"cancel"}}]}));
    let standard = pass_with(&mut stage, &Kit::default(), 0.0);
    let desktop = pass_with(&mut stage, &Kit::default().desktop(Desktop::default()), 0.0);
    let save = node_at(&desktop, "Create project");
    let cancel = node_at(&desktop, "Cancel");
    assert!(
        save.x > cancel.x && (save.y - cancel.y).abs() < 1.0,
        "{save:?} {cancel:?}"
    );
    assert!(node_at(&standard, "Cancel").y > node_at(&standard, "Create project").y);
}

#[test]
fn a_wide_navigation_pane_preserves_names_and_limits_the_scrolling_area() {
    let mut stage = staged(json!({"type":"screen","id":"s","blocks":[
        {"type":"section","id":"start","side":"start","blocks":[
          {"type":"row","id":"all","title":"All","tap":{"action":"all"}},
          {"type":"row","id":"sun","title":"Sunshine","current":true,"figure":{"icon":"sun"},"tap":{"action":"sun"}}]},
        {"type":"section","id":"center","blocks":(0..30).map(|i|json!({"type":"row","id":format!("r{i}"),"title":"Item"})).collect::<Vec<_>>()},
        {"type":"section","id":"end","side":"end","blocks":[{"type":"text","text":"Settings"}]}
    ]}));
    let kit = Kit::default().desktop(Desktop::default().panes(84, 210, 180).icon_rail());
    let tree = pass_with(&mut stage, &kit, 0.0);
    let hits = &stage.drawn().unwrap().hits;
    for name in ["All", "Sunshine"] {
        assert!(tree
            .nodes
            .iter()
            .any(|(_, n)| n.label() == Some(name) && n.bounds().is_some_and(|r| r.x1 < 120.0)));
    }
    assert!(tree.nodes.iter().any(|(_, n)| n.value() == Some("All")));
    assert!(!tree.nodes.iter().any(|(_, n)| n.value() == Some("Sunshine")));
    assert!(hits["s"].rect[3] < 250.0, "{:?}", hits["s"]);
    assert!((hits["start"].rect[2] - 84.0).abs() < 1.0, "{:?}", hits["start"]);
}

#[test]
fn a_phone_width_keeps_the_narrow_layout_when_panes_are_requested() {
    let screen = json!({"type":"screen","id":"s","blocks":[
        {"type":"section","id":"start","side":"start","blocks":[
          {"type":"row","id":"sun","title":"Sunshine","figure":{"icon":"sun"},"tap":{"action":"sun"}}]},
        {"type":"section","id":"center","blocks":[{"type":"row","id":"r","title":"Item"}]},
        {"type":"section","id":"end","side":"end","blocks":[{"type":"text","text":"Settings"}]}
    ]});
    let at = |kit: &Kit| {
        let mut stage = staged(screen.clone());
        let ctx = egui::Context::default();
        let input = || egui::RawInput {
            screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0))),
            ..Default::default()
        };
        for _ in 0..2 {
            let mut out = ctx.run_ui(input(), |ui| {
                stage.show(ui, kit, 0.0);
            });
            out.textures_delta.clear();
        }
        let hits = &stage.drawn().unwrap().hits;
        hits.iter().map(|(id, h)| (id.clone(), h.rect)).collect::<Vec<_>>()
    };
    let kit = Kit::default().desktop(Desktop::default().panes(84, 210, 180).icon_rail());
    let (desktop, standard) = (at(&kit), at(&Kit::default()));
    assert!(standard.iter().any(|(id, _)| id == "center"), "{standard:?}");
    assert_eq!(desktop, standard);
}
