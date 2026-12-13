use egui::{Key, Modifiers};
use serde_json::json;

use crate::support::run::{key, run};

fn set() -> serde_json::Value {
    let pic = |id: &str, alt: &str| json!({"type": "media", "id": id, "src": format!("/{id}.png"), "alt": alt, "width": 640, "height": 480});
    json!({"type": "screen", "id": "s", "blocks": [
        pic("a", "the dock"),
        {"type": "media", "id": "v", "src": "/v.mp4", "alt": "a clip", "width": 640, "height": 360, "video": true},
        pic("b", "the crate"),
    ]})
}

#[test]
fn a_tap_on_a_picture_opens_it_full_screen_next_moves_and_escape_closes() {
    let mut r = run(set());
    assert!(!r.has("Close"));
    assert!(!r.has("Open a clip full screen"), "a video opens no full screen");
    r.press("Open the dock full screen");
    assert!(r.has("Close") && r.has("Next") && r.has("Previous"));
    assert_eq!(r.dialog(), Some("the dock"));
    r.press("Next");
    assert_eq!(r.dialog(), Some("the crate"));
    r.pass(vec![key(Key::ArrowLeft, Modifiers::NONE)]);
    assert_eq!(r.dialog(), Some("the dock"));
    r.pass(vec![key(Key::Escape, Modifiers::NONE)]);
    r.pass(vec![]);
    assert!(!r.has("Close") && r.dialog().is_none());
}

#[test]
fn close_shuts_the_full_screen_view() {
    let mut r = run(set());
    r.press("Open the crate full screen");
    assert_eq!(r.dialog(), Some("the crate"));
    r.press("Close");
    assert!(!r.has("Close") && r.dialog().is_none());
}
