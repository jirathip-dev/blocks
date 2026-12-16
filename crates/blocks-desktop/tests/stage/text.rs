use crate::support::{click, frame, labels};
use blocks_desktop::Stage;

#[test]
fn markdown_text_draws_its_parts_and_a_tap_on_its_link_opens_the_url() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let md = "# Notes\n\n- one\n- two `code`\n\n```\nfenced\n```\n\nSee [docs](https://example.com/docs).";
    let text = serde_json::json!({"type": "text", "id": "t", "markdown": md});
    stage.set(Some(&serde_json::from_value(text).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    for part in ["Notes", "one", "code", "fenced", "docs"] {
        assert!(said.iter().any(|l| l == part), "{part} not its own label: {said:?}");
    }
    assert!(
        !said.iter().any(|l| l.contains("# Notes") || l.contains("](")),
        "{said:?}"
    );
    let link = update
        .nodes
        .iter()
        .find(|(_, n)| n.role() == egui::accesskit::Role::Link)
        .and_then(|(_, n)| n.bounds())
        .expect("a link node");
    let commands = click(&ctx, &mut stage, link);
    let opened = commands
        .iter()
        .any(|c| matches!(c, egui::OutputCommand::OpenUrl(u) if u.url == "https://example.com/docs"));
    assert!(opened, "{commands:?}");
}

fn frame_at(
    ctx: &egui::Context,
    stage: &mut Stage,
    time: f64,
    events: Vec<egui::Event>,
) -> (egui::accesskit::TreeUpdate, Vec<egui::OutputCommand>) {
    let input = egui::RawInput {
        time: Some(time),
        events,
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, &blocks_desktop::Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    (
        out.platform_output.accesskit_update.unwrap(),
        out.platform_output.commands,
    )
}

fn button_bounds(update: &egui::accesskit::TreeUpdate, name: &str) -> Option<egui::accesskit::Rect> {
    update
        .nodes
        .iter()
        .find(|(_, n)| n.role() == egui::accesskit::Role::Button && n.label() == Some(name))
        .and_then(|(_, n)| n.bounds())
}

fn click_at_time(
    ctx: &egui::Context,
    stage: &mut Stage,
    time: f64,
    at: egui::accesskit::Rect,
) -> Vec<egui::OutputCommand> {
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let pos = egui::pos2(mid(at.x0, at.x1), mid(at.y0, at.y1));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    frame_at(ctx, stage, time, vec![egui::Event::PointerMoved(pos), press(true)]);
    frame_at(ctx, stage, time, vec![press(false)]).1
}

#[test]
fn prose_and_text_code_copy_buttons_copy_full_text_and_show_copied_briefly() {
    let cases = [
        (
            "prose",
            serde_json::json!({
                "type": "prose",
                "id": "p",
                "parts": [{"part": "code", "lang": "sh", "text": "1\n2\n3\n4\n5", "fold": 3}]
            }),
            "1\n2\n3\n4\n5",
        ),
        (
            "text",
            serde_json::json!({
                "type": "text",
                "id": "t",
                "markdown": "Run:\n```sh\njust gen\necho ok\n```"
            }),
            "just gen\necho ok",
        ),
    ];
    for (name, value, want) in cases {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(value).unwrap()));

        let (before, _) = frame_at(&ctx, &mut stage, 0.0, vec![]);
        let copy = button_bounds(&before, "Copy").unwrap_or_else(|| panic!("{name}: no Copy button"));
        let cmds = click_at_time(&ctx, &mut stage, 0.0, copy);
        let copied = cmds
            .iter()
            .any(|c| matches!(c, egui::OutputCommand::CopyText(t) if t == want));
        assert!(copied, "{name}: {cmds:?}");

        let (during, _) = frame_at(&ctx, &mut stage, 0.5, vec![]);
        assert!(button_bounds(&during, "Copied").is_some(), "{name}: no Copied state");
        assert!(button_bounds(&during, "Copy").is_none(), "{name}: Copy still shown");

        let (after, _) = frame_at(&ctx, &mut stage, 1.6, vec![]);
        assert!(button_bounds(&after, "Copy").is_some(), "{name}: Copy not restored");
        assert!(button_bounds(&after, "Copied").is_none(), "{name}: Copied lingered");
    }
}

fn label_bounds(update: &egui::accesskit::TreeUpdate, text: &str) -> egui::accesskit::Rect {
    update
        .nodes
        .iter()
        .find(|(_, n)| n.value() == Some(text))
        .and_then(|(_, n)| n.bounds())
        .unwrap_or_else(|| panic!("no bounds for {text:?}"))
}

#[test]
fn prose_rhythm_scales_across_containers() {
    let sample = |id: &str| {
        serde_json::json!({
            "type": "text",
            "id": id,
            "parts": [
                {"part": "heading", "level": 2, "spans": [{"text": format!("{id}-h2")}]},
                {"part": "para", "spans": [{"text": format!("{id}-p")}]}
            ]
        })
    };
    let screen = serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            sample("doc"),
            {"type": "card", "id": "c", "title": "Card", "blocks": [sample("body")]},
            {"type": "message", "id": "m", "role": "agent", "name": "Scout", "blocks": [sample("compact")]}
        ]
    });
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    let (u, _) = frame(&ctx, &mut stage, vec![]);
    let gap = |id: &str| {
        let h = label_bounds(&u, &format!("{id}-h2"));
        let p = label_bounds(&u, &format!("{id}-p"));
        (h.y1 - h.y0, p.y0 - h.y1)
    };
    let (doc_h, doc_g) = gap("doc");
    let (body_h, body_g) = gap("body");
    let (cmp_h, cmp_g) = gap("compact");
    assert!(
        doc_h > body_h && body_h > cmp_h,
        "heading height doc={doc_h} body={body_h} compact={cmp_h}"
    );
    assert!(
        doc_g > body_g && body_g > cmp_g,
        "h2+p gap doc={doc_g} body={body_g} compact={cmp_g}"
    );
}

#[test]
fn prose_streaming_appends_without_shifting_settled_parts() {
    let stream_ctx = egui::Context::default();
    stream_ctx.enable_accesskit();
    let mut stream = Stage::default();
    let msg = |parts: serde_json::Value, streaming: bool| {
        serde_json::json!({
            "type": "screen",
            "id": "s",
            "blocks": [{
                "type": "message",
                "id": "m",
                "role": "agent",
                "name": "Scout",
                "blocks": [{"type": "text", "id": "p", "streaming": streaming, "parts": parts}]
            }]
        })
    };
    let h2 = serde_json::json!({"part": "heading", "level": 2, "spans": [{"text": "Streaming heading"}]});
    let p1 = serde_json::json!({"part": "para", "spans": [{"text": "Settled paragraph line."}]});
    let ul = serde_json::json!({"part": "list", "ordered": false, "items": [[{"text": "Top list item"}]]});
    let sub = serde_json::json!({"part": "list", "ordered": false, "depth": 1, "items": [[{"text": "Nested item"}]]});
    let code = serde_json::json!({"part": "code", "lang": "rs", "text": "let x = 1;"});

    stream.set(Some(
        &serde_json::from_value(msg(serde_json::json!([h2]), true)).unwrap(),
    ));
    let (f1, _) = frame(&stream_ctx, &mut stream, vec![]);
    let h2_y = label_bounds(&f1, "Streaming heading").y0;

    stream.set(Some(
        &serde_json::from_value(msg(serde_json::json!([h2, p1]), true)).unwrap(),
    ));
    let (f2, _) = frame(&stream_ctx, &mut stream, vec![]);
    assert!((label_bounds(&f2, "Streaming heading").y0 - h2_y).abs() < 0.01);
    let p1_y = label_bounds(&f2, "Settled paragraph line.").y0;

    stream.set(Some(
        &serde_json::from_value(msg(serde_json::json!([h2, p1, ul]), true)).unwrap(),
    ));
    let (f3, _) = frame(&stream_ctx, &mut stream, vec![]);
    assert!((label_bounds(&f3, "Streaming heading").y0 - h2_y).abs() < 0.01);
    assert!((label_bounds(&f3, "Settled paragraph line.").y0 - p1_y).abs() < 0.01);
    let ul_y = label_bounds(&f3, "Top list item").y0;

    stream.set(Some(
        &serde_json::from_value(msg(serde_json::json!([h2, p1, ul, sub, code]), false)).unwrap(),
    ));
    let (f4, _) = frame(&stream_ctx, &mut stream, vec![]);
    assert!((label_bounds(&f4, "Streaming heading").y0 - h2_y).abs() < 0.01);
    assert!((label_bounds(&f4, "Settled paragraph line.").y0 - p1_y).abs() < 0.01);
    assert!((label_bounds(&f4, "Top list item").y0 - ul_y).abs() < 0.01);
}

#[test]
fn settled_prose_code_over_thirty_lines_auto_folds_to_twenty_unless_streaming_or_fold_zero() {
    let body = (1..=35).map(|i| format!("line-{i}")).collect::<Vec<_>>().join("\n");
    let settled =
        serde_json::json!({"type": "prose", "id": "long", "parts": [{"part": "code", "lang": "rs", "text": body}]});
    let live = serde_json::json!({"type": "prose", "id": "long", "streaming": true, "parts": [{"part": "code", "lang": "rs", "text": body}]});
    let opt_out = serde_json::json!({"type": "prose", "id": "long", "parts": [{"part": "code", "lang": "rs", "text": body, "fold": 0}]});

    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(settled).unwrap()));
    let (shut, _) = frame_at(&ctx, &mut stage, 0.0, vec![]);
    let toggle = button_bounds(&shut, "Show all 35 lines").expect("auto-fold button");
    let shut_labels = labels(&shut);
    assert!(shut_labels.iter().any(|l| l.contains("line-20")), "{shut_labels:?}");
    assert!(!shut_labels.iter().any(|l| l.contains("line-21")), "{shut_labels:?}");
    click_at_time(&ctx, &mut stage, 0.1, toggle);
    let (open, _) = frame_at(&ctx, &mut stage, 0.2, vec![]);
    assert!(button_bounds(&open, "Show all 35 lines").is_none());
    assert!(labels(&open).iter().any(|l| l.contains("line-35")));

    for (name, block) in [("streaming", live), ("fold-zero", opt_out)] {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(block).unwrap()));
        let (u, _) = frame_at(&ctx, &mut stage, 0.0, vec![]);
        assert!(button_bounds(&u, "Show all 35 lines").is_none(), "{name}");
        assert!(labels(&u).iter().any(|l| l.contains("line-35")), "{name}");
    }
}

fn code_file(n: usize) -> serde_json::Value {
    let text: Vec<String> = (1..=n).map(|i| format!("let x{i} = {i}; // the line")).collect();
    serde_json::json!({"type": "text", "id": "f", "parts": [
        {"part": "code", "lang": "rust", "text": text.join("\n"), "first": 1, "line": "why", "fold": 0}
    ]})
}

#[test]
fn a_2000_line_file_draws_a_line_button_per_row_and_a_tap_sends_its_line() {
    use crate::support::run::{sent, sized};
    let phone = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0));
    let mut r = sized(code_file(2000), Some(phone));
    let lines = r
        .tree_nodes()
        .into_iter()
        .filter(|n| n.label().is_some_and(|l| l.starts_with("Line ")))
        .count();
    assert_eq!(lines, 2000);
    let tall = r.node("Line 3").bounds().expect("Line 3 is drawn");
    assert!(tall.y1 - tall.y0 >= 44.0, "{tall:?}");
    assert_eq!(
        sent(&r.press("Line 3")),
        [("f".into(), "why".into(), serde_json::json!({"line": 3}))]
    );
}

#[test]
fn a_known_langs_code_draws_its_keywords_in_the_themes_keyword_ink_and_an_unknown_one_in_none() {
    let inks = |lang: &str| {
        let ctx = egui::Context::default();
        let mut stage = blocks_desktop::Stage::default();
        let b = serde_json::json!({"type": "text", "id": "c", "parts": [{"part": "code", "lang": lang, "text": "fn main() { 42 }"}]});
        stage.set(Some(&serde_json::from_value(b).unwrap()));
        let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
            stage.show(ui, &blocks_desktop::Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        let mut all = vec![];
        let mut flat = vec![out.shapes.into_iter().map(|c| c.shape).collect::<Vec<_>>()];
        while let Some(v) = flat.pop() {
            for s in v {
                match s {
                    egui::Shape::Vec(v) => flat.push(v),
                    egui::Shape::Text(t) => all.extend(t.galley.job.sections.iter().map(|s| s.format.color)),
                    _ => {}
                }
            }
        }
        all
    };
    let theme = blocks_core::theme::default();
    let keyword: Vec<egui::Color32> = [&theme.dark, &theme.light]
        .iter()
        .map(|s| egui::Color32::from_hex(s.tokens.fk_p.as_str()).unwrap())
        .collect();
    assert!(inks("rust").iter().any(|c| keyword.contains(c)), "{:?}", inks("rust"));
    assert!(!inks("brainfuck").iter().any(|c| keyword.contains(c)));
}
