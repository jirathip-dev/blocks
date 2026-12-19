use blocks_desktop::{Desktop, Event, Kit, Look, Stage};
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

fn phone_at(time: f64, events: Vec<egui::Event>) -> egui::RawInput {
    egui::RawInput {
        screen_rect: Some(PHONE),
        time: Some(time),
        events,
        ..Default::default()
    }
}

fn assert_one_link(events: &[Event], source: &str, target: &str) {
    let acts: Vec<_> = events
        .iter()
        .filter_map(|e| if let Event::Act(a) = e { Some(a) } else { None })
        .collect();
    assert_eq!(acts.len(), 1, "{events:?}");
    assert_eq!(acts[0].action, "link");
    assert_eq!(acts[0].values["source"], source);
    assert_eq!(acts[0].values["target"], target);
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
        (Kit::default().desktop(Desktop::default()).terminal_drawer(), 96.0, 6),
        (Kit::default().desktop(Desktop::default()).terminal_drawer(), 192.0, 12),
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

#[test]
fn compact_panes_scroll_separately_and_keep_the_full_footer_still() -> Result<(), &'static str> {
    let rows = |prefix: &str| {
        (0..24)
            .map(|i| json!({"type":"row","id":format!("{prefix}{i}"),"title":"Entry","tap":{"action":"pick"}}))
            .collect::<Vec<_>>()
    };
    let mut stage = staged(json!({"type":"screen","id":"s","blocks":[
        {"type":"section","id":"start","side":"start","blocks":rows("a")},
        {"type":"section","id":"center","blocks":rows("b")},
        {"type":"section","id":"end","side":"end","blocks":rows("c")}
    ],"footer":{"primary":{"label":"Finish","action":"finish"}}}));
    let ctx = egui::Context::default();
    let kit = Kit::default().desktop(Desktop::default().panes(76, 208, 180).icon_rail());
    let mut frame = |events| {
        let input = egui::RawInput {
            events,
            screen_rect: Some(Rect::from_min_size(egui::Pos2::ZERO, vec2(590.0, 380.0))),
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &kit, 0.0);
        });
        out.textures_delta.clear();
        let hits = &stage.drawn().ok_or("missing draw")?.hits;
        let done = find_text(&out.shapes, "Finish").ok_or("missing footer")?;
        Ok::<_, &str>(([hits["a0"].rect, hits["b0"].rect, hits["c0"].rect], done))
    };
    frame(vec![])?;
    let ([a, b, c], footer) = frame(vec![])?;
    assert!(a[0] < b[0] && b[0] < c[0] && c[0] + c[2] <= 590.0, "{a:?} {b:?} {c:?}");
    assert!(footer.left() > 410.0 && footer.top() >= 180.0, "{footer:?}");
    let mut scroll = wheel(-60.0);
    *scroll.first_mut().ok_or("missing scroll")? = egui::Event::PointerMoved(pos2(185.0, 90.0));
    frame(scroll)?;
    let ([left, main, right], done) = frame(vec![])?;
    assert!(main[1] < b[1], "{main:?} {b:?}");
    assert_eq!((left, right, done), (a, c, footer));
    Ok(())
}

fn rect_alpha(shapes: &[ClippedShape], target: [f64; 4]) -> u8 {
    fn walk(s: &Shape, target: [f32; 4], most: &mut u8) {
        match s {
            Shape::Vec(v) => v.iter().for_each(|x| walk(x, target, most)),
            Shape::Rect(r) => {
                let near = (r.rect.left() - target[0]).abs() <= 2.0
                    && (r.rect.top() - target[1]).abs() <= 2.0
                    && (r.rect.width() - target[2]).abs() <= 2.0
                    && (r.rect.height() - target[3]).abs() <= 2.0;
                if near {
                    *most = (*most).max(r.fill.a());
                }
            }
            _ => {}
        }
    }
    let box_f32 = target.map(egui::emath::Numeric::from_f64);
    let mut most = 0u8;
    for s in shapes {
        walk(&s.shape, box_f32, &mut most);
    }
    most
}

fn tap_in(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, size: egui::Vec2, pos: egui::Pos2) -> Vec<Event> {
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: Modifiers::NONE,
    };
    let mut events = vec![];
    for batch in [vec![egui::Event::PointerMoved(pos), press(true)], vec![press(false)]] {
        let input = egui::RawInput {
            events: batch,
            screen_rect: Some(Rect::from_min_size(egui::Pos2::ZERO, size)),
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| events.extend(stage.show(ui, kit, 0.0)));
        out.textures_delta.clear();
    }
    events
}

fn compact_workspace(count: usize, selected_nav: &str) -> Value {
    let rows: Vec<Value> = (0..count)
        .map(|i| json!({"type":"row","id":format!("item{i}"),"title":format!("Item {i}"),"tap":{"action":"open"}}))
        .collect();
    let nav = |id: &str, title: &str, icon: Option<&str>| {
        let mut r = json!({"type":"row","id":id,"title":title,"tap":{"action":id}});
        if let Some(name) = icon {
            r["figure"] = json!({"icon": name});
        }
        if id == selected_nav {
            r["current"] = json!(true);
        }
        r
    };
    json!({"type":"screen","id":"ws","blocks":[
        {"type":"section","id":"start","side":"start","blocks":[
            nav("all", "All", None),
            nav("sun", "Sunshine", Some("sun")),
            nav("star", "Saved", Some("star"))
        ]},
        {"type":"section","id":"center","blocks":rows},
        {"type":"section","id":"end","side":"end","blocks":[{"type":"text","id":"detail","text":"Inspector"}]}
    ],"footer":{
        "title":"Summary",
        "actions":[{"label":"Reset","action":"reset"}],
        "primary":{"label":"Apply","action":"apply"}
    }})
}

#[test]
fn compact_panes_keep_named_nav_actions_and_stable_footer_when_results_shrink() {
    let mut stage = staged(compact_workspace(12, "sun"));
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let kit = Kit::default().desktop(Desktop::default().panes(76, 208, 180).icon_rail());
    let size = vec2(590.0, 380.0);
    let pass = |stage: &mut Stage| {
        let input = egui::RawInput {
            screen_rect: Some(Rect::from_min_size(egui::Pos2::ZERO, size)),
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &kit, 0.0);
        });
        out.textures_delta.clear();
        (out.platform_output.accesskit_update.unwrap(), out.shapes)
    };
    let _ = pass(&mut stage);
    let (tree, shapes) = pass(&mut stage);
    for name in ["All", "Sunshine", "Saved"] {
        assert!(tree
            .nodes
            .iter()
            .any(|(_, n)| n.label() == Some(name) && n.bounds().is_some_and(|r| r.x1 < 120.0)));
    }
    assert!(!tree.nodes.iter().any(|(_, n)| n.value() == Some("Sunshine")));
    let apply_before = find_text(&shapes, "Apply").unwrap();
    let reset_pos = find_text(&shapes, "Reset").unwrap().center();
    let star_pos = crate::support::centre(stage.drawn().unwrap().hits["star"].rect);
    let item_pos = crate::support::centre(stage.drawn().unwrap().hits["item0"].rect);
    let nav_acts = sent(&tap_in(&ctx, &mut stage, &kit, size, star_pos));
    let row_acts = sent(&tap_in(&ctx, &mut stage, &kit, size, item_pos));
    let foot_acts = sent(&tap_in(&ctx, &mut stage, &kit, size, reset_pos));
    let primary_acts = sent(&tap_in(&ctx, &mut stage, &kit, size, apply_before.center()));
    assert_eq!(nav_acts[0].1, "star");
    assert_eq!(row_acts[0].1, "open");
    assert_eq!(foot_acts[0].1, "reset");
    assert_eq!(primary_acts[0].1, "apply");
    stage.set(Some(&serde_json::from_value(compact_workspace(1, "star")).unwrap()));
    let _ = pass(&mut stage);
    let (_, after_shapes) = pass(&mut stage);
    let apply_after = find_text(&after_shapes, "Apply").unwrap();
    assert_eq!(apply_after, apply_before);
}

#[test]
fn compact_spacing_tightens_panes_and_falls_back_when_widths_exceed_room() {
    let measure = |width: f32, panes: Desktop| {
        let mut stage = staged(compact_workspace(4, "sun"));
        let ctx = egui::Context::default();
        let kit = Kit::default().desktop(panes);
        for _ in 0..2 {
            let input = egui::RawInput {
                screen_rect: Some(Rect::from_min_size(egui::Pos2::ZERO, vec2(width, 400.0))),
                ..Default::default()
            };
            ctx.run_ui(input, |ui| {
                stage.show(ui, &kit, 0.0);
            })
            .textures_delta
            .clear();
        }
        let h = &stage.drawn().unwrap().hits;
        (h["start"].rect, h["center"].rect, h["item0"].rect)
    };
    let panes = Desktop::default().panes(76, 208, 180).icon_rail();
    let mid = measure(590.0, panes);
    let wide = measure(960.0, panes);
    let gap_mid = mid.1[0] - (mid.0[0] + mid.0[2]);
    let gap_wide = wide.1[0] - (wide.0[0] + wide.0[2]);
    assert!(gap_mid < gap_wide, "mid={gap_mid} wide={gap_wide}");
    assert!(mid.2[3] < wide.2[3], "compact row={:?} wide row={:?}", mid.2, wide.2);
    let fallback = measure(590.0, Desktop::default().panes(220, 220, 180));
    assert!(
        fallback.1[1] > fallback.0[1] && (fallback.1[0] - fallback.0[0]).abs() < 1.0,
        "start={:?} center={:?}",
        fallback.0,
        fallback.1
    );
}

fn two_rows(selected: &str) -> Value {
    let row = |id: &str, title: &str| {
        let mut v = json!({"type":"row","id":id,"title":title,"tap":{"action":id}});
        if id == selected {
            v["current"] = json!(true);
        }
        v
    };
    json!({"type":"screen","id":"list","blocks":[row("r0", "First"), row("r1", "Second")]})
}

fn motion_stage(still: bool) -> (egui::Context, Stage, Kit) {
    let stage = staged(two_rows("r0"));
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let kit = Kit::new(Look {
        still,
        ..Look::default()
    })
    .desktop(Desktop::default());
    (ctx, stage, kit)
}

fn run_step(
    ctx: &egui::Context,
    stage: &mut Stage,
    kit: &Kit,
    time: f64,
    events: Vec<egui::Event>,
) -> (u8, u8, egui::CursorIcon, egui::accesskit::TreeUpdate) {
    let input = egui::RawInput {
        events,
        time: Some(time),
        screen_rect: Some(Rect::from_min_size(egui::Pos2::ZERO, vec2(480.0, 320.0))),
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, kit, time);
    });
    out.textures_delta.clear();
    let h = &stage.drawn().unwrap().hits;
    (
        rect_alpha(&out.shapes, h["r0"].rect),
        rect_alpha(&out.shapes, h["r1"].rect),
        out.platform_output.cursor_icon,
        out.platform_output.accesskit_update.unwrap(),
    )
}

fn hover_and_focus_probe(still: bool) -> (egui::CursorIcon, [u8; 2], [u8; 2]) {
    let (ctx, mut stage, kit) = motion_stage(still);
    let _ = run_step(&ctx, &mut stage, &kit, 0.0, vec![]);
    let (_, _, _, tree) = run_step(&ctx, &mut stage, &kit, 0.02, vec![]);
    let target = crate::support::centre(stage.drawn().unwrap().hits["r1"].rect);
    let (_, _, cursor, _) = run_step(&ctx, &mut stage, &kit, 0.04, vec![egui::Event::PointerMoved(target)]);
    let (_, hover_mid, _, _) = run_step(&ctx, &mut stage, &kit, 0.06, vec![egui::Event::PointerMoved(target)]);
    let (_, hover_end, _, _) = run_step(&ctx, &mut stage, &kit, 0.30, vec![egui::Event::PointerMoved(target)]);
    let _ = run_step(&ctx, &mut stage, &kit, 0.32, vec![egui::Event::PointerGone]);
    let _ = run_step(&ctx, &mut stage, &kit, 0.60, vec![]);
    let _ = run_step(&ctx, &mut stage, &kit, 0.62, vec![]);
    let second_node = tree.nodes.iter().find(|(_, n)| n.label() == Some("Second")).unwrap().0;
    let focus = egui::Event::AccessKitActionRequest(egui::accesskit::ActionRequest {
        action: egui::accesskit::Action::Focus,
        target_tree: egui::accesskit::TreeId::ROOT,
        target_node: second_node,
        data: None,
    });
    let _ = run_step(&ctx, &mut stage, &kit, 0.64, vec![focus]);
    let (_, focus_mid, _, _) = run_step(&ctx, &mut stage, &kit, 0.66, vec![]);
    let (_, focus_end, _, _) = run_step(&ctx, &mut stage, &kit, 0.90, vec![]);
    (cursor, [hover_mid, hover_end], [focus_mid, focus_end])
}

fn selection_probe(still: bool) -> (u8, u8, [u8; 3], [u8; 3]) {
    let (ctx, mut stage, kit) = motion_stage(still);
    let _ = run_step(&ctx, &mut stage, &kit, 0.0, vec![]);
    let (initial_first, initial_second, _, _) = run_step(&ctx, &mut stage, &kit, 0.02, vec![]);
    stage.set(Some(&serde_json::from_value(two_rows("r1")).unwrap()));
    let (leaving_start, entering_start, _, _) = run_step(&ctx, &mut stage, &kit, 0.04, vec![]);
    let (leaving_mid, entering_mid, _, _) = run_step(&ctx, &mut stage, &kit, 0.08, vec![]);
    let (leaving_end, entering_end, _, _) = run_step(&ctx, &mut stage, &kit, 0.30, vec![]);
    (
        initial_first,
        initial_second,
        [leaving_start, leaving_mid, leaving_end],
        [entering_start, entering_mid, entering_end],
    )
}

#[test]
fn hover_focus_and_selection_transition_and_respect_reduced_motion() {
    let (cursor, hover, focus) = hover_and_focus_probe(false);
    let (initial_first, initial_second, leaving, entering) = selection_probe(false);
    assert!(initial_first > 0 && initial_second == 0 && cursor == egui::CursorIcon::PointingHand);
    assert!(hover[0] > 0 && hover[0] < hover[1], "hover={hover:?}");
    assert!(focus[0] > 0 && focus[0] < focus[1], "focus={focus:?}");
    assert!(
        entering[1] > 0 && entering[1] < entering[2] && leaving[1] > 0 && leaving[1] < initial_first && leaving[2] == 0,
        "leaving={leaving:?} entering={entering:?}"
    );
    let (_, still_hover, still_focus) = hover_and_focus_probe(true);
    let (_, _, still_leaving, still_entering) = selection_probe(true);
    assert!(
        still_hover[1] > 0 && still_hover[0] == still_hover[1],
        "still hover={still_hover:?}"
    );
    assert!(
        still_focus[1] > 0 && still_focus[0] == still_focus[1],
        "still focus={still_focus:?}"
    );
    assert!(
        still_leaving[0] == 0 && still_entering[0] > 0 && still_entering[0] == still_entering[2],
        "still leaving={still_leaving:?} entering={still_entering:?}"
    );
}

fn workspace() -> Stage {
    staged(json!({"type":"modal","title":"Workspace","id":"dialog","blocks":[
        {"type":"row","id":"story","title":"การออกแบบ • Review changes","subtitle":"Jo asked for a review","meta":["2m"],"current":true,"actor":{"name":"Team","avatar":"TM"},"figure":{"avatars":[{"name":"Jo"}]},"tap":{"action":"open"}},
        {"type":"form","id":"entry","fields":[{"type":"text","name":"name","label":"Name"}],"submit":{"label":"Create project","action":"create"},"beside":{"label":"Cancel","action":"cancel"}}]}))
}

fn painted(profile: Value) -> String {
    let p: blocks_desktop::Presentation = serde_json::from_value(profile).unwrap();
    let kit = Kit::default().desktop(Desktop::default().presentation(p));
    let (ctx, mut stage) = (egui::Context::default(), workspace());
    let mut shapes = vec![];
    for t in [0.0, 1.0, 2.0] {
        let input = egui::RawInput {
            time: Some(t),
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &kit, t);
        });
        out.textures_delta.clear();
        shapes = out.shapes;
    }
    format!("{shapes:?}")
}

#[test]
fn presentation_profiles_keep_the_dialog_controls_and_inbox_accessible() {
    for value in [
        json!({"rows":"byline","selection":"neutral","inputs":"filled","dialogs":"raised"}),
        json!({"rows":"standard","selection":"edge","inputs":"outlined","dialogs":"bordered"}),
        json!({"rows":"compact","selection":"tinted","inputs":"minimal","dialogs":"flat"}),
    ] {
        let p: blocks_desktop::Presentation = serde_json::from_value(value.clone()).unwrap();
        assert_eq!(serde_json::to_value(p).unwrap(), value);
        let kit = Kit::default().desktop(Desktop::default().presentation(p));
        let mut stage = workspace();
        let tree = pass_with(&mut stage, &kit, 0.0);
        let save = node_at(&tree, "Create project");
        let cancel = node_at(&tree, "Cancel");
        assert!(save.x > cancel.x && (save.y - cancel.y).abs() < 1.0);
        assert!(stage.drawn().unwrap().hits["story"].tap.is_some());
    }
    assert!(serde_json::from_value::<blocks_desktop::Presentation>(json!({"inputs":"invalid"})).is_err());
}

#[test]
fn an_unset_presentation_draws_the_desktop_default_and_each_variant_draws_its_own_look() {
    let unset = painted(json!({}));
    assert_eq!(painted(json!({"rows":"byline","selection":"tinted"})), unset);
    for (group, names) in [
        ("rows", ["standard", "compact", "byline"]),
        ("selection", ["neutral", "tinted", "edge"]),
        ("inputs", ["outlined", "filled", "minimal"]),
        ("dialogs", ["bordered", "flat", "raised"]),
    ] {
        let looks = names.map(|name| painted(json!({ group: name })));
        assert!(
            looks[0] != looks[1] && looks[1] != looks[2] && looks[0] != looks[2],
            "{group}"
        );
    }
}

#[test]
fn contextual_toolbar_follows_pointer_without_moving_the_next_message() {
    let mut app = Clocked::new(json!({"type":"screen","id":"talk","blocks":[
        {"type":"message","id":"reply","name":"Agent","role":"agent","blocks":[{"type":"text","text":"Here it is"}]},
        {"type":"toolbar","label":"Actions","id":"tools","start":[{"label":"Copy turn","tap":{"action":"copy"}}]},
        {"type":"text","text":"Following turn"}
    ]}));
    let kit = Kit::default().desktop(Desktop::default().contextual().hide_agent_headers());
    let mut paint = |at| {
        app.time += 0.1;
        let mut out = app.ctx.run_ui(
            egui::RawInput {
                screen_rect: Some(PHONE),
                time: Some(app.time),
                events: vec![egui::Event::PointerMoved(at)],
                ..Default::default()
            },
            |ui| {
                app.stage.show(ui, &kit, 0.0);
            },
        );
        out.textures_delta.clear();
        out.shapes
    };
    let away = pos2(300.0, 700.0);
    paint(away);
    let initial = paint(away);
    assert!(find_text(&initial, "Agent").is_none());
    assert!(find_text(&initial, "Copy turn").is_none());
    let at = find_text(&initial, "Here it is").unwrap().center();
    let shown = paint(at);
    let button = find_text(&shown, "Copy turn").unwrap().center();
    assert!(find_text(&paint(button), "Copy turn").is_some());
    assert_eq!(
        find_text(&initial, "Following turn"),
        find_text(&shown, "Following turn")
    );
    assert!(find_text(&paint(away), "Copy turn").is_none());
}

#[test]
fn dragging_actor_rows_emits_one_reference_and_no_navigation() {
    let mut app = Clocked::new(json!({"type":"screen","blocks":[
        {"type":"row","id":"a","title":"First","actor":{"name":"Team"},"tap":{"action":"open"},"menu":[{"label":"Later","action":"later"}]},
        {"type":"row","id":"b","title":"Second","actor":{"name":"Team"},"tap":{"action":"open"},"menu":[{"label":"Later","action":"later"}]}
    ]}));
    let kit = Kit::default().desktop(Desktop::default().contextual().row_drop("link"));
    let mut events = vec![];
    let mut paint = |input| {
        app.time += 0.1;
        let mut out = app.ctx.run_ui(phone_at(app.time, input), |ui| {
            events.extend(app.stage.show(ui, &kit, 0.0));
        });
        out.textures_delta.clear();
        out.shapes
    };
    paint(vec![]);
    let initial = paint(vec![]);
    assert!(find_text(&initial, "…").is_none());
    let a = find_text(&initial, "First").unwrap().center();
    let b = find_text(&initial, "Second").unwrap().center();
    paint(click(a).into_iter().take(2).collect());
    paint(vec![egui::Event::PointerMoved(b)]);
    paint(click(b).into_iter().skip(2).collect());
    let mut secondary = click(b);
    for event in &mut secondary {
        if let egui::Event::PointerButton { button, .. } = event {
            *button = egui::PointerButton::Secondary;
        }
    }
    paint(secondary);
    assert!(find_text(&paint(vec![]), "Later").is_some());
    assert_one_link(&events, "a", "b");
}

#[test]
fn framed_preview_keeps_its_view_controls() {
    for frame in ["window", "phone"] {
        let mut app = Clocked::new(
            json!({"type":"screen","blocks":[{"type":"section","id":"view","frame":frame,"bar":[{"label":"Source","action":"source"}],"blocks":[{"type":"text","text":"A page"}]}]}),
        );
        let (_, shapes) = app.pass(0.1, vec![]);
        assert!(find_text(&shapes, "Source").is_some());
    }
}

mod byline;
mod chat_input;
mod row_drop;
