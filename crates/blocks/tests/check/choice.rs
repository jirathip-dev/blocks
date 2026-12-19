use blocks::{
    Act, Block, Built, Choice, ChoiceDefault, ChoiceLayout, ChoiceMode, ChoiceOption, ChoiceStyle, Fault, Label,
    MediaType, Other, Screen, Tone,
};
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

#[test]
fn an_option_takes_a_tone_and_at_most_three_acts_only_as_a_chip() {
    let act = |a: &str| Act {
        label: a.into(),
        action: Some(a.into()),
        ..Act::default()
    };
    let with = |tone: Option<Tone>, n: usize| {
        vec![ChoiceOption {
            tone,
            acts: (n > 0).then(|| ["a", "b", "c", "d"].into_iter().take(n).map(act).collect()),
            ..opts().remove(0)
        }]
    };
    let cases = [
        (Choice::new(with(Some(Tone::Ok), 3)).name("n"), None),
        (
            Choice::new(with(None, 4)).name("n"),
            Some("an option with more than 3 `acts`"),
        ),
        (
            Choice::new(with(Some(Tone::Ok), 0)).action("a"),
            Some("an option's `tone` outside chips or cards"),
        ),
        (
            Choice::new(vec![ChoiceOption {
                src: Some("/p.png".into()),
                ..with(None, 1).remove(0)
            }])
            .name("n"),
            Some("an option's `acts` outside chips (a `name`, no `src` and no card)"),
        ),
    ];
    for (c, says) in cases {
        assert_eq!(why(c).as_deref(), says);
    }
}

#[test]
fn each_option_is_its_own_scope_for_its_acts_actions() {
    let (_, screen, _) = super::faulty().into_iter().find(|(n, ..)| *n == "option-acts").unwrap();
    let faults = serde_json::to_value(Built::new(screen).check(&[])).unwrap();
    let want = json!([{"fault": "act-twice", "block": "t/a", "action": "copy", "at": ["/blocks/0/options/0/acts/0", "/blocks/0/options/0/acts/1"]}]);
    assert_eq!(faults, want);
}

fn rich() -> [ChoiceOption; 3] {
    let o = || opts().remove(0);
    [
        ChoiceOption {
            subtitle: Some("why".into()),
            ..o()
        },
        ChoiceOption {
            icon: Some("search".into()),
            ..o()
        },
        ChoiceOption {
            badge: Some(Label {
                text: "Fast".into(),
                ..Label::default()
            }),
            tone: Some(Tone::Ok),
            ..o()
        },
    ]
}

#[test]
fn a_card_option_turns_on_cards_and_cards_are_refused_beside_a_picture() {
    let [sub, icon, badge] = rich();
    assert!(!Choice::new(opts()).action("a").cards());
    assert!(!Choice::new(opts()).name("n").cards());
    assert!(Choice::new(opts()).action("a").layout(ChoiceLayout::Cards).cards());
    for o in [sub, icon.clone(), badge.clone()] {
        assert!(Choice::new(vec![o]).action("a").cards());
    }
    assert!(!Choice::new(vec![icon]).style(ChoiceStyle::FollowUp).action("a").cards());
    let pic = ChoiceOption {
        src: Some("/p.png".into()),
        ..opts().remove(0)
    };
    let cases = [
        (Choice::new(vec![badge.clone()]).action("a"), None),
        (Choice::new(vec![badge]).name("n").multi(true), None),
        (
            Choice::new(vec![pic.clone()]).action("a").layout(ChoiceLayout::Cards),
            Some("`layout: cards` with a picture (`src`)"),
        ),
        (
            Choice::new(vec![ChoiceOption {
                icon: Some("search".into()),
                ..pic
            }])
            .action("a"),
            Some("an option's `icon`, `subtitle` or `badge` beside a picture (`src`)"),
        ),
        (
            Choice::new(opts()).action("a").mode(ChoiceMode::Fill),
            Some("`mode` outside `style: follow_up`"),
        ),
    ];
    for (c, says) in cases {
        assert_eq!(why(c).as_deref(), says);
    }
}

#[test]
fn a_follow_up_is_refused_without_a_way_to_send_or_with_card_fields() {
    let [sub, icon, _] = rich();
    let follow = |o: Vec<ChoiceOption>| Choice::new(o).style(ChoiceStyle::FollowUp);
    let card_fields = Some("a follow-up prompt with an empty label, a `subtitle`, `badge`, `acts` or `muted`");
    let blank = ChoiceOption {
        label: " ".into(),
        ..icon.clone()
    };
    let cases = [
        (follow(vec![icon]).action("a"), None),
        (follow(opts()).mode(ChoiceMode::Fill), None),
        (follow(opts()), Some("a `follow_up` that sends with no `action`")),
        (
            follow(opts()).mode(ChoiceMode::Send),
            Some("a `follow_up` that sends with no `action`"),
        ),
        (
            follow(opts()).name("n").multi(true).action("a"),
            Some("`style: follow_up` with `multi`, `other` or `default`"),
        ),
        (
            follow(opts()).action("a").layout(ChoiceLayout::Cards),
            Some("`style: follow_up` with `layout` or a picture (`src`)"),
        ),
        (follow(vec![sub]).action("a"), card_fields),
        (follow(vec![blank]).action("a"), card_fields),
    ];
    for (c, says) in cases {
        assert_eq!(why(c).as_deref(), says);
    }
}

#[test]
fn a_choice_with_no_new_fields_writes_the_same_wire_as_before() {
    let c = Choice::new(opts())
        .id("q")
        .action("answer")
        .recommended("low")
        .selected("low");
    let wire = serde_json::to_value(Block::Choice(Box::new(c))).unwrap();
    let want = json!({"type": "choice", "id": "q", "action": "answer", "recommended": "low", "selected": "low", "options": [{"value": "low", "label": "Low", "values": {"k": 1}}]});
    assert_eq!(wire, want);
    let back: Block = serde_json::from_value(json!({"type": "choice", "action": "a", "style": "follow_up", "mode": "fill", "layout": "cards", "options": []})).unwrap();
    let Block::Choice(c) = back else { panic!("not a choice") };
    assert_eq!(
        (c.style, c.mode, c.layout),
        (
            Some(ChoiceStyle::FollowUp),
            Some(ChoiceMode::Fill),
            Some(ChoiceLayout::Cards)
        )
    );
}
