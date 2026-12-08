use blocks::{Block, Built, Choice, ChoiceDefault, ChoiceOption, Fault, MediaType, Other, Screen};
use serde_json::{json, Value};

fn opts() -> Vec<ChoiceOption> {
    vec![ChoiceOption {
        value: "low".into(),
        label: "Low".into(),
        src: None,
        values: Some(json!({"k": 1}).as_object().unwrap().clone()),
        ..ChoiceOption::default()
    }]
}

fn why(c: Choice) -> Option<String> {
    let faults = Built::of(&Screen::new().id("s").blocks(vec![Block::Choice(Box::new(c))])).check(&[]);
    faults.into_iter().find_map(|f| match f {
        Fault::Shape { kind, why } if kind == "choice" => Some(why),
        _ => None,
    })
}

#[test]
fn a_choice_is_refused_with_neither_action_nor_name_multi_with_no_name_and_multi_with_other_or_default() {
    let other = Other {
        placeholder: None,
        r#for: None,
    };
    let default = ChoiceDefault {
        value: "low".into(),
        until: "2026-12-08T00:00:00Z".into(),
        label: None,
    };
    let cases = [
        (Choice::new(opts()), Some("a choice with neither `action` nor `name`")),
        (
            Choice::new(opts()).action("a").multi(true),
            Some("`multi` with no `name`"),
        ),
        (
            Choice::new(opts()).name("n").multi(true).other(other),
            Some("`multi` with `other` or `default`"),
        ),
        (
            Choice::new(opts()).name("n").multi(true).default(default),
            Some("`multi` with `other` or `default`"),
        ),
        (Choice::new(opts()).name("n"), None),
        (Choice::new(opts()).action("a"), None),
        (Choice::new(opts()).name("n").multi(true).action("a"), None),
    ];
    for (c, says) in cases {
        assert_eq!(why(c).as_deref(), says);
    }
}

#[test]
fn a_named_choice_goes_one_version_behind_as_chips_with_its_pick_as_a_list_and_options_of_value_and_label() {
    let c = Choice::new(opts())
        .id("e")
        .name("effort")
        .action("filter")
        .selected("low")
        .question("How hard?");
    let m = MediaType::pick("application/vnd.blocks+json;v=2").unwrap();
    let before: Value = serde_json::from_slice(&m.write(&Block::Choice(Box::new(c))).unwrap()).unwrap();
    let want = json!({"type": "chips", "id": "e", "name": "effort", "action": "filter", "selected": ["low"], "options": [{"value": "low", "label": "Low"}]});
    assert_eq!(before, want);
    let plain = Choice::new(opts()).id("q").action("answer").selected("low");
    let kept: Value = serde_json::from_slice(&m.write(&Block::Choice(Box::new(plain))).unwrap()).unwrap();
    assert_eq!(kept["type"], "choice");
    assert_eq!(kept["selected"], "low");
}
