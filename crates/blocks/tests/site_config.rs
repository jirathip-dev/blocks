use blocks::site;
use blocks::Built;

#[test]
fn a_config_writes_each_field_as_a_settings_row_with_its_note_and_a_save_bar() {
    let b = serde_json::json!({
        "type": "config", "id": "edgar",
        "submit": { "action": "store", "label": "save", "off": true },
        "fields": [
            { "type": "text", "name": "agent", "value": "parrot", "doc": "sent to SEC" },
            { "type": "text", "name": "base", "value": "https://x.test", "keyboard": "url", "was": "https://www.sec.gov" },
            { "type": "text", "name": "every", "value": 4.5, "keyboard": "number", "error": "must be under 4", "doc": "minutes" },
            { "type": "toggle", "name": "on", "value": true },
            { "type": "secret", "name": "key", "set": true, "value": "hidden" },
            { "type": "secret", "name": "pin", "open": true }
        ]
    });
    let html = site::fragment(&Built::new(b), "/act");
    for part in [
        r#"<div class="form cfg as-surface b b-config" data-block="config" data-id="edgar" role="form" aria-label="edgar">"#,
        r#"<label class="fd"><span class="fl"><span class="fk">agent</span><span class="fn">sent to SEC</span></span><input name="agent" form="b-f1" type="text" autocomplete="off" placeholder="" value="parrot"></label>"#,
        r#"<span class="fn was">was https://www.sec.gov</span></span><input name="base" form="b-f1" type="url" autocomplete="off" inputmode="url""#,
        r#"<label class="fd err"><span class="fl"><span class="fk">every</span><span class="fn err">must be under 4</span></span><input name="every" form="b-f1" aria-invalid="true" type="text" autocomplete="off" inputmode="decimal" placeholder="" value="4.5">"#,
        r#"<label class="fd tg"><span class="fl"><span class="fk">on</span><span class="fn"></span></span><input name="on" form="b-f1" type="checkbox" role="switch" checked="">"#,
        r#"<input name="key" form="b-f1" type="password" autocomplete="off" placeholder="set ✓ · type to replace"></label>"#,
        r#"<label class="fd open"><span class="fl"><span class="fk">pin</span><span class="fn"></span></span><input name="pin" form="b-f1" autofocus="" type="password" autocomplete="off" placeholder="not set">"#,
        r#"<div class="bar"><button"#,
    ] {
        assert!(html.contains(part), "{part}\nnot in\n{html}");
    }
    assert!(!html.contains("value=\"hidden\""), "{html}");
    assert!(html.contains(" disabled=\"\""), "{html}");
}

fn split_form() -> serde_json::Value {
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/screens/split-footer.json");
    let screen: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    screen["blocks"][1].clone()
}

#[test]
fn a_form_with_beside_writes_its_act_then_the_submit_in_one_foot_each_posting_its_own_action() {
    let h = site::fragment(&Built::new(split_form()), "/act");
    let foot = h.find("<div class=\"foot\">").unwrap_or_else(|| panic!("{h}"));
    let reject = h.find("data-action=\"reject\"").unwrap();
    let accept = h.find("data-action=\"accept\"").unwrap();
    assert!(foot < reject && reject < accept, "{h}");
    assert!(h.contains("name=\"_action\" value=\"reject\""), "{h}");
    assert!(h.contains("name=\"_action\" value=\"accept\""), "{h}");
}

#[test]
fn a_form_without_beside_writes_its_submit_with_no_foot() {
    let mut b = split_form();
    b.as_object_mut().unwrap().remove("beside");
    let h = site::fragment(&Built::new(b), "/act");
    assert!(!h.contains("foot"), "{h}");
    assert!(h.contains("data-action=\"accept\""), "{h}");
}

#[test]
fn a_form_with_columns_writes_a_cols_surface_with_its_count_and_one_column_writes_none() {
    let mut b = split_form();
    b["columns"] = serde_json::json!(3);
    let h = site::fragment(&Built::new(b.clone()), "/act");
    assert!(
        h.contains(r#"<div class="form as-surface cols b b-form" data-block="form""#),
        "{h}"
    );
    assert!(h.contains(r#"style="--cols:3""#), "{h}");
    b["columns"] = serde_json::json!(1);
    let h = site::fragment(&Built::new(b), "/act");
    assert!(h.contains(r#"<div class="form say b b-form""#), "{h}");
    assert!(!h.contains("cols"), "{h}");
}

#[test]
fn a_config_with_groups_writes_tri_state_headers_fold_buttons_and_open_rows() {
    let b = serde_json::json!({
        "type": "card", "id": "crew-card", "title": "Crew",
        "blocks": [{
            "type": "config", "id": "crew", "action": "toggle-crew",
            "groups": [
                {
                    "id": "team-a", "label": "Team A", "meta": "1/2 · 16 h",
                    "fold": { "open": true },
                    "fields": [
                        { "type": "toggle", "as": "check", "name": "ann", "label": "Ann", "value": true },
                        { "type": "toggle", "as": "check", "name": "bo", "label": "Bo", "value": false }
                    ]
                },
                {
                    "id": "team-b", "label": "Team B", "meta": "2/2 · 16 h",
                    "fold": { "open": false },
                    "fields": [
                        { "type": "toggle", "as": "check", "name": "cy", "label": "Cy", "value": true },
                        { "type": "toggle", "as": "check", "name": "di", "label": "Di", "value": true }
                    ]
                },
                {
                    "label": "Team C",
                    "fold": { "open": true },
                    "fields": [
                        { "type": "toggle", "as": "check", "name": "ed", "label": "Ed", "value": false }
                    ]
                }
            ]
        }]
    });
    let html = site::fragment(&Built::new(b), "/act");
    for part in [
        r#"<div class="cfg-g" data-group="team-a">"#,
        r#"<div class="cfg-g" data-group="team-b">"#,
        r#"<div class="cfg-g" data-group="Team C">"#,
        r#"<input class="cfg-chk" type="checkbox" aria-label="Team A" aria-checked="mixed" data-mixed="">"#,
        r#"<input class="cfg-chk" type="checkbox" aria-label="Team B" aria-checked="true" checked="">"#,
        r#"<input class="cfg-chk" type="checkbox" aria-label="Team C" aria-checked="false">"#,
        r#"<span class="cfg-gl">Team A</span><span class="cfg-gm">1/2 · 16 h</span>"#,
        r#"name="group" value="team-a""#,
        r#"name="open" value="false""#,
        r#"name="group" value="team-b""#,
        r#"name="open" value="true""#,
        r#"name="group" value="Team C""#,
        r#"aria-expanded="true""#,
        r#"aria-expanded="false""#,
        r#"<div class="cfg-gb">"#,
        r#"name="ann""#,
        r#"name="bo""#,
        r#"name="ed""#,
    ] {
        assert!(html.contains(part), "{part}\nnot in\n{html}");
    }
    assert!(!html.contains(r#"name="cy""#), "{html}");
    assert!(!html.contains(r#"name="di""#), "{html}");
}
