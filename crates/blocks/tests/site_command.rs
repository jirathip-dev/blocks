use blocks::{site, Built, Command, Fault};
use serde_json::{json, Value};

fn fixture() -> Value {
    let path = format!("{}/../../fixtures/blocks/command.json", env!("CARGO_MANIFEST_DIR"));
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

fn with_item(item: &Value) -> Value {
    json!({"type": "command", "id": "cmd", "groups": [{"items": [item]}]})
}

fn whys(v: Value) -> Vec<String> {
    Built::new(v)
        .check(&[])
        .into_iter()
        .filter_map(|f| match f {
            Fault::Shape { why, .. } => Some(why),
            _ => None,
        })
        .collect()
}

#[test]
fn a_shortcut_with_no_mod_ctrl_or_alt_is_refused_with_its_fix() {
    for keys in [json!(["G", "H"]), json!(["shift", "H"])] {
        let why = whys(with_item(
            &json!({"id": "home", "label": "Home", "shortcut": keys, "tap": {"url": "/"}}),
        ));
        assert_eq!(why.len(), 1, "{keys}: {why:?}");
        assert!(why[0].contains("add mod, ctrl or alt"), "{why:?}");
    }
    for keys in [
        json!(["mod", "D"]),
        json!(["alt", "H"]),
        json!(["mod", "shift", "Z"]),
        json!(["ctrl", "K"]),
    ] {
        let why = whys(with_item(
            &json!({"id": "go", "label": "Go", "shortcut": keys, "tap": {"url": "/"}}),
        ));
        assert_eq!(why, Vec::<String>::new(), "{keys}");
    }
}

#[test]
fn a_shortcut_of_only_modifiers_over_four_keys_or_with_a_blank_key_is_refused() {
    for (keys, want) in [
        (json!(["mod", "shift"]), "add a key"),
        (json!(["mod", "ctrl", "alt", "shift", "K"]), "more than 4 keys"),
        (json!(["mod", " "]), "blank key"),
    ] {
        let why = whys(with_item(
            &json!({"id": "go", "label": "Go", "shortcut": keys, "tap": {"url": "/"}}),
        ));
        assert!(why.iter().any(|w| w.contains(want)), "{keys}: {why:?}");
    }
}

#[test]
fn two_commands_sharing_an_id_in_one_palette_are_refused() {
    let v = json!({"type": "command", "groups": [
        {"items": [{"id": "a", "label": "One", "tap": {"url": "/1"}}]},
        {"items": [{"id": "a", "label": "Two", "tap": {"url": "/2"}}]}
    ]});
    assert_eq!(whys(v), vec!["two commands share the id a".to_owned()]);
}

#[test]
fn commands_in_one_palette_may_send_the_same_action_with_their_own_values() {
    let item = |id: &str| json!({"id": id, "label": id, "tap": {"action": "open", "values": {"id": id}}});
    let v = json!({"type": "command", "id": "cmd", "groups": [{"items": [item("a"), item("b")]}]});
    assert_eq!(Built::new(v).check(&[]), vec![]);
}

#[test]
fn the_filter_puts_substring_matches_before_subsequence_ones_and_hides_emptied_groups() {
    let p: Command = serde_json::from_value(fixture()).unwrap();
    let ids = |q: &str| -> Vec<(Option<String>, Vec<String>)> {
        p.seen(q)
            .into_iter()
            .map(|(h, items)| (h.map(Into::into), items.into_iter().map(|f| f.0.id.clone()).collect()))
            .collect()
    };
    assert_eq!(
        ids("ship"),
        vec![(Some("Suggestions".into()), vec!["new-deploy".into()])],
        "a keyword matches"
    );
    assert_eq!(
        ids("SETT"),
        vec![(Some("Navigation".into()), vec!["billing".into(), "settings".into()])]
    );
    let ndp = p.seen("ndp");
    let hits: Vec<(usize, usize)> = ndp[0].1[0].1.clone();
    assert_eq!(
        (ndp[0].1[0].0.id.as_str(), hits),
        ("new-deploy", vec![(0, 1), (4, 5), (6, 7)])
    );
    assert_eq!(ids("kubernetes"), vec![]);
}

#[test]
fn a_static_palette_draws_a_combobox_over_grouped_options_with_the_first_enabled_one_active() {
    let h = site::fragment(&Built::new(fixture()), "/act");
    assert!(
        h.contains(
            "<input class=\"cmdq\" type=\"text\" role=\"combobox\" aria-expanded=\"true\" aria-controls=\"b-cmd1\""
        ),
        "{h}"
    );
    assert!(h.contains("aria-activedescendant=\"b-cmd1-0\""), "{h}");
    assert!(h.contains("<div class=\"cmdl\" id=\"b-cmd1\" role=\"listbox\""), "{h}");
    assert!(h.contains("<div class=\"cmdg\" role=\"group\" aria-labelledby=\"b-cmd1-g0\"><div class=\"cmdh\" id=\"b-cmd1-g0\" role=\"presentation\">Suggestions</div>"), "{h}");
    assert!(
        h.contains("id=\"b-cmd1-0\" role=\"option\" aria-selected=\"true\" aria-keyshortcuts=\"Meta+D\""),
        "{h}"
    );
    assert!(h.contains("<span class=\"cmdk\"><span class=\"b-kbds\" aria-hidden=\"true\"><kbd class=\"b-kbd\">⌘</kbd><kbd class=\"b-kbd\">D</kbd></span></span>"), "{h}");
    assert!(
        h.contains("<kbd class=\"b-kbd\">⌥</kbd><kbd class=\"b-kbd\">H</kbd>"),
        "{h}"
    );
    assert!(
        h.contains("role=\"option\" aria-selected=\"false\" aria-disabled=\"true\" type=\"button\">"),
        "{h}"
    );
    assert!(h.contains("<span class=\"tag cmdbd info\">3 new</span>"), "{h}");
    assert!(h.contains("<div class=\"cmdx\">"), "{h}");
    assert!(
        !h.contains("class=\"cmde\""),
        "no empty state while commands are listed: {h}"
    );
}

#[test]
fn a_static_palette_with_no_commands_draws_its_empty_state() {
    let mut v = fixture();
    v["groups"] = json!([]);
    let h = site::fragment(&Built::new(v), "/act");
    assert!(
        h.contains("<div class=\"cmde\" role=\"status\"><div class=\"empty empty-rich\">"),
        "{h}"
    );
    assert!(h.contains("<p class=\"empty-t\">No commands match</p>"), "{h}");
    assert!(!h.contains("aria-activedescendant"), "{h}");
}
