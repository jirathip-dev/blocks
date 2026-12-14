use blocks::site;
use blocks::Built;

fn hero(more: &serde_json::Value) -> String {
    let mut b = serde_json::json!({"type": "hero", "id": "h", "title": "Cooee", "actions": [
        {"label": "Get", "action": "get"}, {"label": "How", "action": "how"}
    ]});
    b.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
    site::fragment(&Built::new(b), "/act")
}

#[test]
fn a_centred_hero_writes_its_variant_a_decorative_logo_and_a_wordmark_over_the_hidden_title() {
    let h = hero(&serde_json::json!({"layout": "center", "logo": "/flock.svg", "wordmark": "/mark.svg"}));
    assert!(h.contains("data-variant=\"center\""), "{h}");
    assert!(
        h.contains("<img class=\"b-hero__logo\" src=\"/flock.svg\" alt=\"\" aria-hidden=\"true\"><h1 class=\"b-hero__title has-wordmark\"><span class=\"b-sr\">Cooee</span><span class=\"b-hero__wordmark\" aria-hidden=\"true\" style=\"--wm:url(&#34;/mark.svg&#34;)\"><img src=\"/mark.svg\" alt=\"\" aria-hidden=\"true\"></span></h1>"),
        "{h}"
    );
}

#[test]
fn only_a_hero_s_first_action_is_primary() {
    let h = hero(&serde_json::json!({}));
    assert!(
        h.contains("<button class=\"primary\" type=\"submit\" form=\"b-f1\" data-action=\"get\">"),
        "{h}"
    );
    assert!(
        h.contains("<button type=\"submit\" form=\"b-f2\" data-action=\"how\">"),
        "{h}"
    );
}

#[test]
fn a_wordmark_or_logo_that_is_no_image_url_is_left_out_and_a_quote_cannot_leave_the_mask() {
    let h = hero(&serde_json::json!({"logo": "javascript:alert(1)", "wordmark": "javascript:alert(1)"}));
    assert!(!h.contains("b-hero__logo") && !h.contains("b-hero__wordmark"), "{h}");
    assert!(h.contains("<h1 class=\"b-hero__title\">Cooee</h1>"), "{h}");
    let h = hero(&serde_json::json!({"wordmark": "/a\").x{color:red}/*.svg"}));
    assert!(h.contains("--wm:url(&#34;/a%22).x{color:red}/*.svg&#34;)"), "{h}");
}
