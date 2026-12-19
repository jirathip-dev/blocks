use blocks::{behave, guard, Built, Fault};
use serde_json::{json, Value};

fn faults(nav: &Value) -> Vec<Fault> {
    Built::new(json!({"type": "screen", "id": "s", "title": "S", "blocks": [nav]})).check(&[])
}

fn shape(why: &str) -> Vec<Fault> {
    vec![Fault::Shape {
        kind: "nav".into(),
        why: why.into(),
    }]
}

#[test]
fn a_bar_refuses_children_and_pinned_and_a_side_nav_takes_both() {
    let parent = json!({"label": "Work", "children": [{"label": "Spring", "href": "#spring"}]});
    let nav = |variant: &str, pinned: bool| {
        json!({"type": "nav", "id": "n", "label": "main", "variant": variant, "pinned": pinned.then_some(true),
            "groups": [{"links": [parent.clone()]}]})
    };
    assert_eq!(faults(&nav("side", true)), vec![]);
    assert_eq!(faults(&nav("bar", true)), shape("a bar with `pinned`"));
    assert_eq!(
        faults(&nav("bar", false)),
        shape("a bar with `children` or `muted` on an item")
    );
    let flat = json!({"type": "nav", "id": "n", "label": "main", "variant": "bar",
        "groups": [{"links": [{"label": "Docs", "href": "/docs"}]}]});
    assert_eq!(faults(&flat), vec![]);
}

#[test]
fn a_side_nav_takes_a_footer_menu_a_bar_refuses_it_and_guard_and_behave_see_its_acts() {
    let account = json!({
        "label": "Account",
        "icon": "user",
        "menu": [
            {"label": "Settings", "tap": {"url": "#settings"}},
            {"label": "OneDrive · connected", "action": "onedrive", "enabled": {"get": "online"}},
            {"label": "Sign out", "action": "sign-out", "tone": "bad", "confirm": {"title": "Sign out?"}}
        ]
    });
    let nav = |variant: &str, footer: Value| {
        json!({"type": "nav", "id": "n", "label": "main", "variant": variant,
            "groups": [{"links": [{"label": "Home", "href": "#home"}]}],
            "footer": footer})
    };
    let screen_of = |variant: &str, footer: Value, state: Value| {
        Built::new(json!({"type": "screen", "id": "s", "title": "S", "state": state, "blocks": [nav(variant, footer)]}))
    };
    assert_eq!(
        faults(&nav("side", json!([account]))),
        vec![Fault::State { key: "online".into() }]
    );
    assert_eq!(
        screen_of("side", json!([account]), json!({"online": true})).check(&[]),
        vec![]
    );
    assert_eq!(
        screen_of("bar", json!([account]), json!({"online": true})).check(&[]),
        shape("a bar with `menu` on a footer item")
    );

    let screen = screen_of("side", json!([account]), json!({"online": false}));
    let dead: Vec<_> = guard::lint(&screen, &[])
        .into_iter()
        .filter(|s| s.rule == "lint/dead-control")
        .collect();
    assert_eq!(dead, vec![], "footer item with menu needs no href");
    assert!(behave::view(&screen, &behave::start(&screen)).acts.contains("onedrive"));

    let empty = Built::new(json!({
        "type": "screen",
        "id": "s",
        "title": "S",
        "blocks": [nav("side", json!([{"label": "Account", "menu": []}]))]
    }));
    assert!(guard::lint(&empty, &[]).iter().any(|s| s.rule == "lint/dead-control"));

    let nested = Built::new(json!({
        "type": "screen",
        "id": "s",
        "title": "S",
        "blocks": [nav("side", json!([{"label": "Account", "menu": [{"label": "Sub", "action": "sub", "menu": [{"label": "Deep", "action": "deep"}]}]}]))]
    }));
    assert!(guard::lint(&nested, &[]).iter().any(|s| s.rule == "lint/menu-nested"));
}
