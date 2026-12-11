use blocks::site;
use blocks::Built;
use serde_json::json;

fn pic(id: &str, alt: &str) -> serde_json::Value {
    json!({"type": "media", "id": id, "src": format!("/m/{id}.jpg"), "alt": alt, "width": 640, "height": 480, "caption": format!("{alt} photo")})
}

fn html(v: serde_json::Value) -> String {
    site::fragment(&Built::new(v), "/act")
}

#[test]
fn each_picture_opens_a_full_screen_view_with_close_and_its_neighbours() {
    let out =
        html(json!({"type": "section", "id": "s", "blocks": [pic("a", "Front"), pic("b", "Back"), pic("c", "Roof")]}));
    for want in [
        "<button class=\"mfo\" type=\"button\" popovertarget=\"b-mv1\" aria-label=\"Open full screen: Front\"><img src=\"/m/a.jpg\"",
        "<div class=\"mfv\" popover=\"\" id=\"b-mv1\" role=\"dialog\" aria-label=\"Front\"><img class=\"mfi\" src=\"/m/a.jpg\" alt=\"Front\"><p class=\"mfc\">Front photo</p><button class=\"mfn\" type=\"button\" popovertarget=\"b-mv2\" aria-label=\"Next\">›</button><button class=\"mfx\" type=\"button\" popovertarget=\"b-mv1\" popovertargetaction=\"hide\" aria-label=\"Close\" autofocus=\"\">✕</button></div>",
        "id=\"b-mv2\" role=\"dialog\" aria-label=\"Back\"><img class=\"mfi\" src=\"/m/b.jpg\" alt=\"Back\"><p class=\"mfc\">Back photo</p><button class=\"mfp\" type=\"button\" popovertarget=\"b-mv1\" aria-label=\"Previous\">‹</button><button class=\"mfn\" type=\"button\" popovertarget=\"b-mv3\" aria-label=\"Next\">›</button>",
    ] {
        assert!(out.contains(want), "{want} in {out}");
    }
    assert!(!out.contains("popovertarget=\"b-mv4\""), "{out}");
    assert!(!out.contains("popovertarget=\"b-mv0\""), "{out}");
}

#[test]
fn a_video_or_a_drawing_surface_opens_no_full_screen_view() {
    let mut video = pic("v", "Clip");
    video["video"] = json!(true);
    let mut drawn = pic("d", "Dent");
    drawn["tools"] = json!(["arrow"]);
    let out = html(json!({"type": "section", "id": "s", "blocks": [video, drawn]}));
    assert!(!out.contains("mfo"), "{out}");
    assert!(!out.contains("popover"), "{out}");
}
