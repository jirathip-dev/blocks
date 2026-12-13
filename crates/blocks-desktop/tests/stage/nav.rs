use crate::support::{click, frame, node_at, tap};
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

fn flat(s: egui::Shape, all: &mut Vec<egui::Shape>) {
    match s {
        egui::Shape::Vec(v) => v.into_iter().for_each(|s| flat(s, all)),
        s => all.push(s),
    }
}

fn painted(nav: serde_json::Value) -> Vec<egui::Shape> {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(nav).unwrap()));
    let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
        stage.show(ui, &blocks_desktop::Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    let mut all = vec![];
    out.shapes.into_iter().for_each(|c| flat(c.shape, &mut all));
    all
}

fn ink(shapes: &[egui::Shape], text: &str) -> egui::Color32 {
    shapes
        .iter()
        .find_map(|s| match s {
            egui::Shape::Text(t) if t.galley.text() == text => Some(t.galley.job.sections[0].format.color),
            _ => None,
        })
        .unwrap_or_else(|| panic!("no text {text}"))
}

#[test]
fn a_named_icon_is_drawn_as_line_strokes_in_its_rows_text_colour_and_an_unknown_name_as_its_text() {
    let side = serde_json::json!({"type": "nav", "id": "n", "label": "main", "groups": [{"links": [
        {"label": "Inbox", "href": "#inbox", "icon": "inbox", "current": true},
        {"label": "Settings", "href": "#settings", "icon": "gear"},
        {"label": "Mail", "href": "#mail", "icon": "mailbox"}
    ]}]});
    let shapes = painted(side);
    let (current, plain) = (ink(&shapes, "Inbox"), ink(&shapes, "Settings"));
    assert_ne!(current, plain);
    let outline = shapes.iter().find_map(|s| match s {
        egui::Shape::Path(p) if p.closed && p.points.len() == 6 => Some(p.stroke.color.clone()),
        _ => None,
    });
    assert_eq!(outline, Some(egui::epaint::ColorMode::Solid(current)));
    let rings: Vec<_> = shapes
        .iter()
        .filter_map(|s| match s {
            egui::Shape::Circle(c) => Some(c.stroke.color),
            _ => None,
        })
        .collect();
    assert_eq!(rings, [plain, plain]);
    assert!(shapes
        .iter()
        .any(|s| matches!(s, egui::Shape::Text(t) if t.galley.text() == "mailbox")));
    assert!(!shapes
        .iter()
        .any(|s| matches!(s, egui::Shape::Text(t) if t.galley.text() == "inbox" || t.galley.text() == "gear")));
}

#[test]
fn mic_phone_and_send_are_drawn_as_line_strokes_not_their_words() {
    let side = serde_json::json!({"type": "nav", "id": "n", "label": "main", "groups": [{"links": [
        {"label": "Dictate", "href": "#mic", "icon": "mic"},
        {"label": "Call", "href": "#call", "icon": "phone"},
        {"label": "Send", "href": "#send", "icon": "send"}
    ]}]});
    let shapes = painted(side);
    let words = ["mic", "phone", "send"];
    assert!(!shapes
        .iter()
        .any(|s| matches!(s, egui::Shape::Text(t) if words.contains(&t.galley.text()))));
    let handset = shapes
        .iter()
        .any(|s| matches!(s, egui::Shape::Path(p) if p.closed && p.points.len() == 14));
    assert!(handset, "the phone's outline");
}

#[test]
fn a_bar_link_draws_its_named_icon_in_the_links_colour() {
    let bar = serde_json::json!({"type": "nav", "id": "n", "label": "site", "variant": "bar", "groups": [{"links": [
        {"label": "Docs", "href": "/docs", "icon": "search", "current": true},
        {"label": "Blog", "href": "/blog", "icon": "folder"}
    ]}]});
    let shapes = painted(bar);
    let rings: Vec<_> = shapes
        .iter()
        .filter_map(|s| match s {
            egui::Shape::Circle(c) => Some(c.stroke.color),
            _ => None,
        })
        .collect();
    assert_eq!(rings, [ink(&shapes, "Docs")]);
    let folder = shapes.iter().find_map(|s| match s {
        egui::Shape::Path(p) if p.closed => Some(p.stroke.color.clone()),
        _ => None,
    });
    assert_eq!(folder, Some(egui::epaint::ColorMode::Solid(ink(&shapes, "Blog"))));
}

#[test]
fn a_footer_item_with_a_menu_opens_its_acts_and_fires_the_picked_one() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let nav = serde_json::json!({
        "type": "nav",
        "id": "side",
        "label": "main",
        "groups": [{"links": [{"label": "Home", "href": "#home"}]}],
        "footer": [{
            "label": "Account",
            "menu": [
                {"label": "Settings", "action": "open-settings"},
                {"label": "OneDrive · connected", "action": "onedrive"},
                {"label": "Sign out", "action": "sign-out", "tone": "bad"}
            ]
        }]
    });
    stage.set(Some(&serde_json::from_value(nav).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let btn = update
        .nodes
        .iter()
        .find_map(|(_, n)| (n.role() == egui::accesskit::Role::Button && n.label() == Some("Account")).then_some(n))
        .expect("Account menu button");
    let _ = click(&ctx, &mut stage, btn.bounds().unwrap());
    let (open, _) = frame(&ctx, &mut stage, vec![]);
    let events = tap(&ctx, &mut stage, node_at(&open, "OneDrive · connected"));
    assert!(
        matches!(&events[..], [blocks_desktop::Event::Act(a)] if a.action == "onedrive" && a.block.as_deref() == Some("side")),
        "{events:?}"
    );
}
