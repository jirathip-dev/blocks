use blocks::site;
use blocks::Built;

#[test]
fn a_message_draws_its_time_in_the_head_omits_it_unset_and_a_repeat_speaker_hides_the_head() {
    let said = |id: &str, name: &str, time: Option<&str>| {
        let mut m = serde_json::json!({"type": "message", "id": id, "role": "agent", "name": name, "blocks": []});
        if let Some(t) = time {
            m["time"] = t.into();
        }
        m
    };
    let b = serde_json::json!({"type": "section", "id": "s", "blocks": [
        said("a", "Scout", Some("14:32")),
        said("b", "Scout", Some("14:33")),
        said("c", "Mira", None),
    ]});
    let html = site::fragment(&Built::new(b), "/act");
    let head = r#"<div class="mh"><span class="mn b-message__name">Scout</span><span class="mr">agent</span><time class="mt">14:32</time></div>"#;
    assert!(html.contains(head), "{html}");
    let second = html.split(r#"data-id="b""#).next().unwrap_or_default();
    assert!(
        second.ends_with(r#"<article class="msg cont b b-message" data-block="message" "#),
        "{html}"
    );
    let third = html.split(r#"data-id="c""#).nth(1).unwrap_or_default();
    assert!(
        third.contains(r#"<span class="mr">agent</span></div>"#) && !third.contains("<time"),
        "{html}"
    );
}

#[test]
fn a_working_message_draws_its_phrase_still_in_a_polite_status_read_with_its_speaker() {
    let b: serde_json::Value =
        serde_json::from_str(include_str!("../../../fixtures/blocks/message-activity.json")).unwrap();
    let html = site::fragment(&Built::new(b), "/act");
    let row = r#"<p class="mact" role="status" aria-live="polite" aria-atomic="true"><span class="b-sr">Scout: Reading both files</span><span class="maw"><span class="map" title="Reading both files" aria-hidden="true">Reading both files</span></span></p></div></article>"#;
    assert!(html.contains(row), "{html}");
}

#[test]
fn a_screen_at_a_message_lights_only_that_message_and_an_unknown_or_unset_at_lights_none() {
    let said = |id: &str, name: &str| serde_json::json!({"type": "message", "id": id, "role": "agent", "name": name, "blocks": []});
    let screen = |at: Option<&str>| {
        let mut s = serde_json::json!({"type": "screen", "id": "chat", "blocks": [said("m1", "Pip"), said("m2", "Pip"), said("m3", "You")]});
        if let Some(at) = at {
            s["at"] = at.into();
        }
        site::fragment(&Built::new(s), "/act")
    };
    let lit = |html: &str| html.matches(" lit ").count();
    let html = screen(Some("m2"));
    assert_eq!(lit(&html), 1, "{html}");
    assert!(
        html.contains(r#"<article class="msg cont lit b b-message" data-block="message" data-id="m2""#),
        "{html}"
    );
    assert_eq!(lit(&screen(Some("nope"))), 0);
    assert_eq!(lit(&screen(None)), 0);
}
