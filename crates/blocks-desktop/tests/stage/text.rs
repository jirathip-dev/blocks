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
