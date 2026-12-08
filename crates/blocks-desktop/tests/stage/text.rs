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
