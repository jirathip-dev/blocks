use blocks::site::{self, Head, Site};
use blocks::Built;

#[test]
fn a_section_id_is_its_html_id_so_a_tap_opening_hash_id_lands_on_it() {
    let look = super::look();
    let site = Site {
        head: Head {
            title: "Home",
            description: "",
            canonical: "",
            image: None,
            icon: None,
            lang: "en",
        },
        look: &look,
        css: &[],
        action: "/act",
        live: None,
    };
    let screen = Built::new(serde_json::json!({"type": "screen", "id": "home", "blocks": [
        {"type": "button", "id": "get", "label": "Install", "tap": {"open": "#install"}},
        {"type": "section", "id": "install", "header": "Install", "blocks": [
            {"type": "text", "id": "how", "markdown": "cargo install blocks"}
        ]}
    ]}));
    let p = site::page(&screen, &site);
    assert!(p.contains("href=\"#install\""), "{p}");
    assert!(
        p.contains("<section class=\"sec b b-section\" data-block=\"section\" data-id=\"install\" id=\"install\""),
        "{p}"
    );
}
