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
fn a_working_message_draws_its_phrase_with_sheen_by_default_and_shimmer_false_disables_it() {
    let b: serde_json::Value =
        serde_json::from_str(include_str!("../../../fixtures/blocks/message-activity.json")).unwrap();
    let html = site::fragment(&Built::new(b.clone()), "/act");
    let row = r#"<p class="mact msh" role="status" aria-live="polite" aria-atomic="true"><span class="b-sr">Scout: Reading both files</span><span class="maw"><span class="map" title="Reading both files" aria-hidden="true">Reading both files</span><span class="msw" aria-hidden="true" data-p="Reading both files"></span></span></p></div></article>"#;
    assert!(html.contains(row), "{html}");
    assert!(
        html.contains(r#"class="mav "#) && html.contains(r#"class="mh""#) && !html.contains("shimmer"),
        "{html}"
    );
    let mut off = b;
    off["activity"]["shimmer"] = false.into();
    let still = site::fragment(&Built::new(off), "/act");
    assert!(
        still.contains(r#"<p class="mact" role="status" aria-live="polite" aria-atomic="true">"#)
            && !still.contains("msw")
            && !still.contains("msh")
            && still.contains(r#"class="mh""#),
        "{still}"
    );
}

fn html(b: serde_json::Value) -> String {
    site::fragment(&Built::new(b), "/act")
}

#[test]
fn reactions_are_post_buttons_with_counts_and_mine_an_add_button_and_the_menu_is_a_popover_of_post_buttons() {
    let b = serde_json::json!({"type": "message", "id": "m", "role": "agent", "name": "Mira", "react": "react",
        "reactions": [
            {"emoji": "👍", "count": 3, "mine": true},
            {"emoji": "🎉", "count": 1234},
            {"emoji": "👀", "count": 12500},
            {"emoji": "🙈", "count": 0}
        ],
        "menu": [{"label": "Reply", "action": "reply"}, {"label": "Forget", "action": "forget", "tone": "bad"}]});
    let out = html(b);
    let chips = out.split(r#"<div class="rxr""#).nth(1).unwrap_or_default();
    let chips = chips.split("</div>").next().unwrap_or_default();
    assert!(!chips.contains("🙈") && !chips.contains("b-sr"), "{out}");
    let mine = r#"<button class="rxc mine" type="submit" form="b-f1" aria-label="👍, 3, you reacted" aria-pressed="true"><span class="rxpill"><span class="rxm" aria-hidden="true">✓</span><span class="rxe">👍</span><span class="rxn">3</span></span></button>"#;
    assert!(chips.contains(mine), "{out}");
    assert!(
        out.contains(r#"<input type="hidden" name="_action" value="react"><input type="hidden" name="emoji" value="👍"><input type="hidden" name="on" value="false">"#)
            && out.contains(r#"<input type="hidden" name="emoji" value="🎉"><input type="hidden" name="on" value="true">"#),
        "{out}"
    );
    assert!(
        chips.contains(r#"<span class="rxn">1.2k</span>"#) && chips.contains(r#"<span class="rxn">12k</span>"#),
        "{out}"
    );
    assert!(
        chips.contains(r#"<button class="rxc rxa" type="button" aria-label="Add reaction" aria-haspopup="dialog" aria-expanded="false">"#),
        "{out}"
    );
    let menu = r#"<button class="mmo mnb" type="button" popovertarget="m-m-m-menu" aria-haspopup="menu" data-menu="menu" aria-label="More: Mira"><span class="as-button-label">⋯</span></button><span class="mnu" id="m-m-m-menu" popover="" role="menu" aria-label="More: Mira"><button class="mni" role="menuitem" type="submit" form="b-f4" data-action="reply"><span class="as-button-label">Reply</span></button><span class="mnr" role="separator"></span><button class="mni bad" role="menuitem" type="submit" form="b-f5" data-action="forget">"#;
    assert!(out.contains(menu), "{out}");
    assert!(
        out.contains(
            r#"<input type="hidden" name="_block" value="m"><input type="hidden" name="_action" value="forget">"#
        ),
        "{out}"
    );
}

#[test]
fn reactions_without_a_react_action_are_named_chips_with_no_button() {
    let b = serde_json::json!({"type": "message", "id": "m", "role": "agent", "name": "Mira",
        "reactions": [{"emoji": "👍", "count": 3, "mine": true}]});
    let out = html(b);
    let chips = out.split(r#"<div class="rxr""#).nth(1).unwrap_or_default();
    let chips = chips.split("</div>").next().unwrap_or_default();
    assert!(!chips.contains("<button") && !chips.contains("<form"), "{out}");
    assert!(
        chips.contains(r#"<span class="rxc mine" role="img" aria-label="👍, 3, you reacted"><span class="rxpill">"#),
        "{out}"
    );
}

#[test]
fn a_system_message_is_a_labelled_divider_plain_or_with_a_tap_and_menu() {
    let plain = html(serde_json::json!({"type": "message", "id": "d", "role": "system", "name": "Yesterday"}));
    assert!(plain.starts_with(r#"<article class="msg dv b b-message""#), "{plain}");
    assert!(plain.ends_with(r#"aria-label="Yesterday"><span class="dvl" aria-hidden="true"></span><span class="dvt">Yesterday</span><span class="dvl" aria-hidden="true"></span></article>"#), "{plain}");
    let url = html(
        serde_json::json!({"type": "message", "id": "d", "role": "system", "name": "Summary",
        "tap": {"url": "https://example.com/s"}}),
    );
    assert!(
        url.contains(r#"<a class="btn dvt tap" aria-label="Summary" href="https://example.com/s""#),
        "{url}"
    );
    let full = html(
        serde_json::json!({"type": "message", "id": "d", "role": "system", "name": "Fresh start",
        "tap": {"action": "open-summary"},
        "menu": [{"label": "Open summary", "action": "summary"}]}),
    );
    assert!(full.contains(r#"<button class="dvt tap" aria-label="Fresh start" type="submit" form="b-f1" data-action="open-summary"><span class="as-button-label">Fresh start ›</span></button>"#), "{full}");
    assert!(full.contains(r#"<button class="dvm mnb" type="button" popovertarget="m-d-d-menu" aria-haspopup="menu" data-menu="menu" aria-label="More: Fresh start"><span class="as-button-label">⋯</span></button>"#), "{full}");
    assert!(full.contains(r#"role="menu" aria-label="More: Fresh start"><button class="mni" role="menuitem" type="submit" form="b-f2" data-action="summary">"#), "{full}");
    assert!(!full.contains(r#"class="mh""#), "{full}");
}

#[test]
fn the_group_look_colours_the_sender_shows_one_face_per_run_and_greys_mine_without_a_head() {
    let said = |id: &str, role: &str, name: &str| serde_json::json!({"type": "message", "id": id, "role": role, "name": name, "look": "group", "time": "09:12"});
    let mut first = said("a", "agent", "Mira");
    first["color"] = 7.into();
    let mut second = said("b", "agent", "Mira");
    second["color"] = 7.into();
    let b = serde_json::json!({"type": "section", "id": "s", "blocks": [
        first, second, said("c", "agent", "Scout"), said("d", "owner", "Me")
    ]});
    let out = html(b);
    let at = |id: &str| {
        out.split(&format!(r#"data-id="{id}""#))
            .next()
            .unwrap_or_default()
            .rsplit("<article")
            .next()
            .unwrap_or_default()
            .to_owned()
    };
    assert_eq!(
        at("a"),
        r#" class="msg grp b b-message" data-block="message" "#,
        "{out}"
    );
    assert_eq!(
        at("b"),
        r#" class="msg cont grp run-end b b-message" data-block="message" "#,
        "{out}"
    );
    let a = out.split(r#"data-id="a""#).nth(1).unwrap_or_default();
    assert!(a.starts_with(r#" data-variant="agent" style="--who:var(--cat-7)" role="article" aria-label="Mira"><span class="gav" aria-hidden="true">M</span><div class="mh"><span class="mn b-message__name">Mira</span><time class="mt">09:12</time></div>"#), "{out}");
    let scout = format!("--who:var(--cat-{})", blocks::slot("Scout"));
    assert!(
        out.split(r#"data-id="c""#).nth(1).unwrap_or_default().contains(&scout),
        "{out}"
    );
    let me = out.split(r#"data-id="d""#).nth(1).unwrap_or_default();
    assert!(
        me.starts_with(r#" data-variant="owner" role="article" aria-label="Me"><div class="mb">"#),
        "{out}"
    );
}

#[test]
fn a_shimmer_line_is_drawn_with_sheen_no_head_and_its_phrase_in_a_polite_status() {
    let out = html(
        serde_json::json!({"type": "message", "id": "w", "role": "system", "name": "Mira and Scout", "look": "group",
        "activity": {"phrase": "Mira and Scout are working…", "shimmer": true}}),
    );
    assert!(
        out.starts_with(r#"<article class="msg grp run-end shimmer b b-message""#),
        "{out}"
    );
    assert!(!out.contains(r#"class="mh""#) && !out.contains("dvl"), "{out}");
    assert!(
        out.contains(r#"<p class="mact msh" role="status" aria-live="polite" aria-atomic="true">"#)
            && out.contains(r#"<span class="msw" aria-hidden="true" data-p="Mira and Scout are working…"></span>"#),
        "{out}"
    );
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

#[test]
fn an_owner_message_omits_avatar_and_head_and_places_files_and_time_after_its_bubble() {
    let owner: serde_json::Value =
        serde_json::from_str(include_str!("../../../fixtures/blocks/message-owner.json")).unwrap();
    let out = html(owner);
    assert!(out.contains(r#"data-variant="owner""#), "{out}");
    assert!(
        !out.contains(r#"class="mav"#) && !out.contains(r#"class="mh""#),
        "{out}"
    );
    let body = out.find(r#"<div class="mb">"#).unwrap();
    let files = out.find(r#"<div class="mf b-message__files">"#).unwrap();
    let time = out.find(r#"<time class="mt">14:35</time>"#).unwrap();
    assert!(body < files && files < time, "{out}");
    assert!(
        out.ends_with(r#"</div><time class="mt">14:35</time></article>"#),
        "{out}"
    );
    let agent: serde_json::Value = serde_json::from_str(include_str!("../../../fixtures/blocks/message.json")).unwrap();
    let agent_out = html(agent);
    assert!(
        agent_out.contains(r#"class="mav "#) && agent_out.contains(r#"class="mh""#),
        "{agent_out}"
    );
    let agent_files = agent_out.find(r#"<div class="mf b-message__files">"#).unwrap();
    let agent_body = agent_out.find(r#"<div class="mb">"#).unwrap();
    assert!(
        agent_body < agent_files && agent_out.ends_with("</div></div></article>"),
        "{agent_out}"
    );
}
