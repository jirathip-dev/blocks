use blocks::site;
use blocks::Built;
use serde_json::json;

fn html(b: &serde_json::Value) -> String {
    site::fragment(&Built::new(b.clone()), "/act")
}

#[test]
fn a_row_stack_of_six_is_one_image_named_for_all_of_them_with_two_faces_and_plus_four() {
    let row = json!({"type": "row", "id": "r", "title": "Launch", "figure": {"avatars": [
        {"name": "Ana"}, {"name": "Ben"}, {"name": "Chai"}, {"name": "Dao"}, {"name": "Eve"}, {"name": "Fah"}]}});
    let out = html(&row);
    assert!(out.contains("<span class=\"b-stack b-row__figure\" role=\"img\" aria-label=\"Ana, Ben and 4 more\"><span class=\"b-avatar\" aria-hidden=\"true\" style=\"--who:var(--cat-8)\">A</span><span class=\"b-avatar\" aria-hidden=\"true\" style=\"--who:var(--cat-1)\">B</span><span class=\"b-avatar more\" aria-hidden=\"true\">+4</span></span>"), "{out}");
    let three = html(
        &json!({"type": "row", "id": "r", "title": "Crit", "figure": {"avatars": [{"name": "Ana"}, {"name": "Ben"}, {"name": "Chai", "image": "media/c.png"}]}}),
    );
    assert!(
        three.contains("aria-label=\"Ana, Ben and Chai\"")
            && three
                .contains("<span class=\"b-avatar\" aria-hidden=\"true\" style=\"--who:var(--cat-1)\"><img src=\"media/c.png\" alt=\"\"></span>"),
        "{three}"
    );
}

#[test]
fn a_thai_screen_reads_its_header_stack_in_thai_before_the_title() {
    let s = json!({"type": "screen", "id": "s", "title": "ทีม", "locale": {"lang": "th"}, "figure": {"avatars": [{"name": "Ana"}, {"name": "Ben"}, {"name": "Chai"}, {"name": "Dao"}]}});
    let out = html(&s);
    assert!(
        out.contains("<p class=\"tabh\"><span class=\"b-stack\" role=\"img\" aria-label=\"Ana, Ben และอีก 2 คน\">"),
        "{out}"
    );
    assert!(out.contains("</span></span><span class=\"tw b-screen__title"), "{out}");
}

#[test]
fn a_top_row_is_a_list_across_with_each_row_a_button_its_badge_said_as_unread_and_its_widest_stack_set() {
    let l = json!({"type": "list", "id": "top", "across": true, "rows": [
        {"type": "row", "id": "ana", "title": "Ana", "tap": {"action": "open-ana"}, "badge": {"text": "2"}, "figure": {"avatars": [{"name": "Ana"}]}},
        {"type": "row", "id": "crit", "title": "Crit", "tap": {"action": "open-crit"}, "figure": {"avatars": [{"name": "Ana"}, {"name": "Ben"}, {"name": "Chai"}]}}]});
    let out = html(&l);
    assert!(
        out.starts_with("<div class=\"list across b b-list\" data-block=\"list\" data-id=\"top\" style=\"--faces:3\""),
        "{out}"
    );
    assert!(out.contains("data-id=\"ana\" tabindex=\"0\" data-action=\"open-ana\" aria-description=\"2 unread\" data-dot=\"\" role=\"button\" aria-label=\"Ana\""), "{out}");
    assert!(
        out.contains("data-id=\"crit\" tabindex=\"0\" data-action=\"open-crit\" role=\"button\""),
        "{out}"
    );
    let many = html(&json!({"type": "list", "id": "top", "across": true, "rows": [
        {"type": "row", "id": "ana", "title": "Ana", "badge": {"text": "12"}}]}));
    assert!(
        many.contains("aria-description=\"12 unread\"") && !many.contains("data-dot"),
        "{many}"
    );
    let down = html(
        &json!({"type": "list", "id": "l", "rows": [{"type": "row", "id": "a", "title": "A", "badge": {"text": "2"}}]}),
    );
    assert!(
        down.starts_with("<div class=\"list b b-list\"")
            && !down.contains("aria-description")
            && !down.contains("--faces"),
        "{down}"
    );
}

#[test]
fn an_arriving_face_or_message_avatar_is_written_settled_and_marked_for_the_live_page() {
    let row = html(
        &json!({"type": "row", "id": "n", "title": "Nori", "figure": {"avatars": [{"name": "Nori", "arriving": true}]}}),
    );
    assert!(
        row.contains("<span class=\"b-avatar\" aria-hidden=\"true\" style=\"--who:var(--cat-0)\" data-arriving=\"true\">N</span>"),
        "{row}"
    );
    let msg = html(&json!({"type": "message", "id": "m", "role": "agent", "name": "Nori", "arriving": true}));
    assert!(
        msg.contains("<span class=\"mav ini\" aria-hidden=\"true\" data-face=")
            && msg.contains("data-arriving=\"true\">N</span>"),
        "{msg}"
    );
    let still = html(&json!({"type": "message", "id": "m", "role": "agent", "name": "Nori"}));
    assert!(!still.contains("data-arriving"), "{still}");
}

#[test]
fn a_row_with_a_peek_writes_no_overlay_at_rest() {
    let out = html(
        &json!({"type": "row", "id": "p", "title": "Crit", "tap": {"action": "open"}, "menu": [{"label": "Pin", "action": "pin"}],
        "peek": [{"type": "text", "id": "t", "markdown": "Hidden until held"}]}),
    );
    assert!(!out.contains("Hidden until held") && !out.contains("dialog"), "{out}");
    assert!(out.contains("data-menu=\"menu\""), "{out}");
}

#[test]
fn a_stack_face_takes_the_sender_colour_a_group_message_from_the_same_name_gets() {
    let msg =
        html(&json!({"type": "message", "id": "m", "role": "agent", "name": "Ana", "look": "group", "blocks": []}));
    let row = html(
        &json!({"type": "row", "id": "r", "title": "Crit", "figure": {"avatars": [{"name": "Ana"}, {"name": "Ben"}]}}),
    );
    let who = "--who:var(--cat-8)";
    assert!(msg.contains(who), "{msg}");
    assert!(
        row.contains(&format!("aria-hidden=\"true\" style=\"{who}\">A</span>")),
        "{row}"
    );
}
