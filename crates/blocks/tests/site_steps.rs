use blocks::site;
use blocks::Built;

#[test]
fn a_stepper_writes_done_now_and_to_do_steps_and_links_only_a_done_step_that_opens() {
    let b = Built::new(
        serde_json::json!({"type": "steps", "id": "s", "title": "Stop 3", "current": "c", "steps": [
            {"id": "a", "label": "Stop", "sub": "09:42", "tap": {"open": "stop"}},
            {"id": "b", "label": "Lines", "tap": {"action": "lines"}},
            {"id": "c", "label": "Proof", "tap": {"open": "proof"}},
            {"id": "d", "label": "Leave"}
        ]}),
    );
    let h = site::fragment(&b, "/act");
    assert!(h.starts_with("<div class=\"sp b b-steps\" data-block=\"steps\" data-id=\"s\" role=\"group\" aria-label=\"Stop 3\"><div class=\"sh as-section-label\">Stop 3</div><ol class=\"spl\">"), "{h}");
    assert!(h.contains("<li class=\"spi done\"><a class=\"spc tap\" aria-label=\"Stop, step 1 of 4, done\" title=\"Stop\" href=\"stop\"><span class=\"spr\" aria-hidden=\"true\"><i class=\"spm as-mark as-tint\" data-mark=\"done\">✓</i><span class=\"spk\"></span></span><span class=\"spn\">Stop</span><span class=\"sps\">09:42</span></a></li>"), "{h}");
    assert!(h.contains("<div class=\"spc tap\" aria-label=\"Lines, step 2 of 4, done\" title=\"Lines\" role=\"button\" tabindex=\"0\" data-action=\"lines\">"), "{h}");
    assert!(h.contains("<li class=\"spi now\" aria-current=\"step\"><div class=\"spc\" aria-label=\"Proof, step 3 of 4, current\" title=\"Proof\"><span class=\"spr\" aria-hidden=\"true\"><i class=\"spm\">3</i><span class=\"spk\"></span></span><span class=\"spn\">Proof</span><span class=\"sps\">step 3 of 4</span></div></li>"), "{h}");
    assert!(
        h.contains("<li class=\"spi todo\"><div class=\"spc\" aria-label=\"Leave, step 4 of 4, to do\""),
        "{h}"
    );
    assert!(
        h.ends_with(
            "</ol><div class=\"spx\" aria-hidden=\"true\"><b>Proof</b><span class=\"m\">step 3 of 4</span></div></div>"
        ),
        "{h}"
    );
    let done = Built::new(
        serde_json::json!({"type": "steps", "id": "s", "done": true, "steps": [{"id": "a", "label": "Stop"}]}),
    );
    let h = site::fragment(&done, "/act");
    assert!(
        h.contains("<li class=\"spi done\"><div class=\"spc\" aria-label=\"Stop, step 1 of 1, done\""),
        "{h}"
    );
    assert!(h.contains("<b>All done</b><span class=\"m\">1 of 1</span>"), "{h}");
}

#[test]
fn bars_write_a_clamped_progressbar_each_and_no_steps_or_no_bars_write_the_fallback() {
    let b = Built::new(
        serde_json::json!({"type": "steps", "id": "p", "title": "Week 47", "bars": [
            {"label": "Boiler", "value": 130, "tone": "ok", "sub": "done Mon"},
            {"label": "Lights", "value": 0}
        ]}),
    );
    let h = site::fragment(&b, "/act");
    assert!(h.starts_with("<div class=\"pg b b-steps\" data-block=\"steps\" data-id=\"p\" role=\"group\" aria-label=\"Week 47\"><div class=\"sh as-section-label\">Week 47</div><div class=\"pgl rows\">"), "{h}");
    assert!(h.contains("<div class=\"pgr ok\" role=\"progressbar\" aria-valuemin=\"0\" aria-valuemax=\"100\" aria-valuenow=\"100\" aria-label=\"Boiler\" aria-valuetext=\"100%, done Mon\"><span class=\"pgn\">Boiler</span><span class=\"pgv\">100%</span><span class=\"pgt\" style=\"--v:100\"><b></b></span><span class=\"pgs\">done Mon</span></div>"), "{h}");
    assert!(h.contains("<div class=\"pgr zero\" role=\"progressbar\" aria-valuemin=\"0\" aria-valuemax=\"100\" aria-valuenow=\"0\" aria-label=\"Lights\"><span class=\"pgn\">Lights</span><span class=\"pgv\">0%</span>"), "{h}");
    let one = site::fragment(
        &Built::new(serde_json::json!({"type": "steps", "id": "p", "bars": [{"label": "Fire", "value": 62}]})),
        "/act",
    );
    assert!(
        one.contains("<div class=\"pgl\"><div class=\"pgr\" role=\"progressbar\""),
        "{one}"
    );
    for empty in [
        serde_json::json!({"type": "steps", "id": "e", "steps": [], "fallback": {"title": "No steps yet"}}),
        serde_json::json!({"type": "steps", "id": "e", "bars": [], "fallback": {"title": "No steps yet"}}),
        serde_json::json!({"type": "steps", "id": "e", "steps": [{"id": "a", "label": "Stop"}], "fallback": {"title": "No steps yet"}}),
    ] {
        let h = site::fragment(&Built::new(empty), "/act");
        assert!(
            h.starts_with("<div class=\"b b-steps\" data-block=\"steps\" data-id=\"e\" data-fallback=\"\""),
            "{h}"
        );
        assert!(h.contains("No steps yet"), "{h}");
    }
}

#[test]
fn steps_with_style_dots_write_a_dot_per_step_named_by_the_current_step_and_no_label() {
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/screens/steps-dots.json");
    let screen: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let h = site::fragment(&Built::new(screen["blocks"][0].clone()), "/act");
    assert_eq!(
        h,
        "<div class=\"spd b b-steps\" data-block=\"steps\" data-id=\"flow\" role=\"group\" aria-label=\"flow\"><ol class=\"spo\" aria-label=\"Step 2 of 4: Address\"><li class=\"done\" aria-label=\"Step 1 of 4: Cart, done\"></li><li class=\"now\" aria-label=\"Step 2 of 4: Address, current\" aria-current=\"step\"></li><li class=\"todo\" aria-label=\"Step 3 of 4: Payment, to do\"></li><li class=\"todo\" aria-label=\"Step 4 of 4: Review, to do\"></li></ol></div>"
    );
}

#[test]
fn an_upload_with_style_photo_writes_one_camera_input_for_images_and_none_without_it() {
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/screens/upload-photo.json");
    let screen: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let mut form = screen["blocks"][0].clone();
    form["fields"][0]["many"] = serde_json::json!(true);
    let h = site::fragment(&Built::new(form.clone()), "/act");
    assert!(
        h.contains("type=\"file\" accept=\"image/*\" capture=\"environment\">"),
        "{h}"
    );
    form["fields"][0].as_object_mut().unwrap().remove("style");
    let h = site::fragment(&Built::new(form), "/act");
    assert!(h.contains("type=\"file\" multiple=\"\">"), "{h}");
    assert!(!h.contains("capture"), "{h}");
}
