use blocks::{Built, Fault};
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
    assert_eq!(faults(&nav("bar", false)), shape("a bar with `children` on an item"));
    let flat = json!({"type": "nav", "id": "n", "label": "main", "variant": "bar",
        "groups": [{"links": [{"label": "Docs", "href": "/docs"}]}]});
    assert_eq!(faults(&flat), vec![]);
}
