use blocks::{Built, Fault};
use serde_json::{json, Value};

fn screen(toggle: &Value) -> Value {
    json!({"type": "screen", "id": "page", "title": "Harbour notes", "toggle": toggle, "blocks": []})
}

#[test]
fn a_toggle_chip_needs_both_its_on_and_its_off_word() {
    let check = |t: Value| Built::new(screen(&t)).check(&[]);
    assert_eq!(
        check(json!({"on": "Public", "off": "Hidden", "action": "visibility"})),
        vec![]
    );
    let shape = vec![Fault::Shape {
        kind: "screen".into(),
        why: "a toggle chip with an empty on or off word".into(),
    }];
    assert_eq!(
        check(json!({"on": "Public", "off": " ", "action": "visibility"})),
        shape
    );
    assert_eq!(check(json!({"on": "", "off": "Hidden", "action": "visibility"})), shape);
}

#[test]
fn the_static_page_draws_the_chip_after_the_title_with_its_word_and_posts_the_state_it_flips_to() {
    let on = blocks::site::fragment(
        &Built::new(screen(
            &json!({"on": "Public", "off": "Hidden", "action": "visibility", "pressed": true, "tone": "ok"}),
        )),
        "/act",
    );
    let title = on.find("Harbour notes</span>").expect("title");
    let chip = on
        .find("<button class=\"sbt ok\" aria-pressed=\"true\"")
        .expect("pressed chip");
    assert!(title < chip, "{on}");
    assert!(on[chip..].starts_with("<button class=\"sbt ok\" aria-pressed=\"true\" type=\"submit\" form=\"b-f1\" data-action=\"visibility\"><span class=\"as-button-label\">Public</span>"), "{on}");
    assert!(on.contains("<input type=\"hidden\" name=\"_action\" value=\"visibility\"><input type=\"hidden\" name=\"on\" value=\"false\">"), "{on}");
    let off = blocks::site::fragment(
        &Built::new(screen(
            &json!({"on": "Public", "off": "Hidden", "action": "visibility"}),
        )),
        "/act",
    );
    assert!(off.contains("<button class=\"sbt\" aria-pressed=\"false\" type=\"submit\" form=\"b-f1\" data-action=\"visibility\"><span class=\"as-button-label\">Hidden</span>"), "{off}");
    assert!(
        off.contains("<input type=\"hidden\" name=\"on\" value=\"true\">"),
        "{off}"
    );
}
