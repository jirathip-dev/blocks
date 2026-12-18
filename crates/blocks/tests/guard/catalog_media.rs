use crate::repo::root;
use blocks::catalog::Catalog;
use blocks::guard;
use blocks::Built;

#[test]
fn catalog_media_covers_a_sidebar_links_and_items_image_icon() {
    let json = std::fs::read_to_string(root().join("fixtures/guard/bad/catalog.json")).unwrap();
    let catalog = Catalog::read(&json).unwrap();
    let media = |link: &str, item: &str| {
        let screen = Built::new(
            serde_json::from_value(serde_json::json!({
                "type": "screen", "id": "s", "title": "Agents",
                "blocks": [{"type": "sidebar", "id": "side", "label": "agents",
                    "groups": [{"links": [{"label": "Scout", "href": "#scout", "image": item}]}],
                    "footer": [{"label": "Mira", "href": "#mira", "image": link}]}]
            }))
            .unwrap(),
        );
        guard::lint_in(&screen, &catalog)
            .into_iter()
            .filter(|s| s.rule == "catalog/media")
            .map(|s| s.detail)
            .collect::<Vec<_>>()
    };
    let ok = "https://cdn.example/a.svg";
    assert_eq!(media(ok, ok), Vec::<String>::new());
    let link = media("https://evil.example/a.svg", ok);
    let item = media(ok, "data:image/svg+xml;base64,AA==");
    assert_eq!(link.len(), 1, "{link:?}");
    assert!(link[0].starts_with("`https://evil.example/a.svg`"), "{link:?}");
    assert_eq!(item.len(), 1, "{item:?}");
    assert!(item[0].starts_with("`data:image/svg+xml;base64,AA==`"), "{item:?}");
}

#[test]
fn catalog_media_covers_a_chip_options_image_icon() {
    let json = std::fs::read_to_string(root().join("fixtures/guard/bad/catalog.json")).unwrap();
    let catalog = Catalog::read(&json).unwrap();
    let media = |src: &str| {
        let screen = Built::new(
            serde_json::from_value(serde_json::json!({
                "type": "screen", "id": "s", "title": "Agents",
                "blocks": [{"type": "choice", "id": "agents", "name": "agent", "layout": "chips", "action": "pick",
                    "options": [{"value": "scout", "label": "Scout", "image": src},
                        {"value": "mira", "label": "Mira", "icon": "✦"}, {"value": "any", "label": "Any"}]}]
            }))
            .unwrap(),
        );
        guard::lint_in(&screen, &catalog)
            .into_iter()
            .filter(|s| s.rule == "catalog/media")
            .map(|s| s.detail)
            .collect::<Vec<_>>()
    };
    assert_eq!(media("https://cdn.example/scout.svg"), Vec::<String>::new());
    for bad in ["https://evil.example/scout.svg", "data:image/svg+xml;base64,AA=="] {
        let seen = media(bad);
        assert_eq!(seen.len(), 1, "{seen:?}");
        assert!(seen[0].starts_with(&format!("`{bad}`")), "{seen:?}");
    }
}
