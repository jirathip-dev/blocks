use crate::support::{click, frame};
use blocks_desktop::Stage;

#[test]
fn a_tap_on_a_nav_link_opens_its_href_and_the_current_link_says_it_is_the_page() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let nav = serde_json::json!({"type": "nav", "id": "n", "label": "site", "variant": "bar", "brand": {"label": "Blocks", "href": "/"}, "groups": [{"links": [
        {"label": "Docs", "href": "https://example.com/docs", "current": true},
        {"label": "Blog", "href": "/blog"}
    ]}]});
    stage.set(Some(&serde_json::from_value(nav).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let links: Vec<_> = update
        .nodes
        .iter()
        .filter(|(_, n)| n.role() == egui::accesskit::Role::Link)
        .map(|(_, n)| n)
        .collect();
    let named = |l: &str| {
        *links
            .iter()
            .find(|n| n.value() == Some(l) || n.label() == Some(l))
            .unwrap_or_else(|| panic!("{l}: {links:?}"))
    };
    assert_eq!(links.len(), 3, "{links:?}");
    assert_eq!(named("Docs").aria_current(), Some(egui::accesskit::AriaCurrent::Page));
    assert_eq!(named("Blog").aria_current(), None);
    for (label, href) in [("Docs", "https://example.com/docs"), ("Blog", "/blog"), ("Blocks", "/")] {
        let commands = click(&ctx, &mut stage, named(label).bounds().unwrap());
        let opened = commands
            .iter()
            .any(|c| matches!(c, egui::OutputCommand::OpenUrl(u) if u.url == href));
        assert!(opened, "{label}: {commands:?}");
    }
}
