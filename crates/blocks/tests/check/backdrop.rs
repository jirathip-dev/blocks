use blocks::{Built, Fault};
use serde_json::{json, Value};

fn bird(x: u64, on: Option<&str>) -> Value {
    let mut it = json!({"image": {"rest": "/media/bird.svg"}, "at": {"x": x, "y": 50}, "depth": 50});
    if let Some(on) = on {
        it["land"] = json!({"on": on, "x": 50});
    }
    it
}

pub(super) fn lands() -> Value {
    let items = vec![
        bird(10, Some("mac")),
        bird(20, Some("gone")),
        bird(30, Some("hero")),
        bird(40, Some("copy")),
        bird(50, None),
    ];
    json!({"type": "screen", "id": "s", "blocks": [
        {"type": "section", "id": "hero", "blocks": [{"type": "text", "id": "copy", "markdown": "cooee"}],
         "backdrop": {"label": "Birds", "items": items}},
        {"type": "hero", "id": "top", "title": "Hi", "backdrop": {"label": "Birds", "items": [bird(5, Some("mac"))]}},
        {"type": "card", "id": "mac", "title": "Mac"}
    ]})
}

#[test]
fn a_landing_that_names_no_block_outside_its_holder_is_a_land_fault() {
    let lands: Vec<(String, String)> = Built::new(lands())
        .check(&[])
        .into_iter()
        .filter_map(|f| match f {
            Fault::Land { item, on } => Some((item, on)),
            _ => None,
        })
        .collect();
    let want = [
        ("/blocks/0/backdrop/items/1", "gone"),
        ("/blocks/0/backdrop/items/2", "hero"),
        ("/blocks/0/backdrop/items/3", "copy"),
    ];
    assert_eq!(lands, want.map(|(a, b)| (a.to_string(), b.to_string())));
}

fn shape(backdrop: &Value, side: bool) -> Vec<String> {
    let mut s = json!({"type": "section", "id": "h", "blocks": [], "backdrop": backdrop});
    if side {
        s["side"] = json!(true);
    }
    let screen = json!({"type": "screen", "id": "s", "blocks": [s]});
    Built::new(screen)
        .check(&[])
        .into_iter()
        .filter_map(|f| match f {
            Fault::Shape { why, .. } => Some(why),
            _ => None,
        })
        .collect()
}

#[test]
fn a_backdrop_out_of_its_bounds_is_a_shape_fault_naming_the_field() {
    let ok = json!({"label": "Birds", "items": [bird(10, None)]});
    assert_eq!(shape(&ok, false), Vec::<String>::new());
    let mut over = ok.clone();
    over["items"][0]["at"]["x"] = json!(101);
    assert_eq!(shape(&over, false), ["backdrop.items[0].at.x is 101, over 100"]);
    let mut deep = ok.clone();
    deep["items"][0]["depth"] = json!(120);
    assert_eq!(shape(&deep, false), ["backdrop.items[0].depth is 120, over 100"]);
    let many = json!({"label": "Birds", "items": vec![bird(10, None); 33]});
    assert_eq!(shape(&many, false), ["backdrop holds 33 items, at most 32"]);
    let twice = json!({"label": "Birds", "items": [{"image": {"rest": "a.svg", "looks": [
        {"toward": "up", "src": "u.svg"}, {"toward": "up", "src": "v.svg"}]}, "at": {"x": 1, "y": 1}, "depth": 1}]});
    assert_eq!(
        shape(&twice, false),
        ["backdrop.items[0].image.looks has two frames toward Up"]
    );
    let unnamed = json!({"label": "", "items": []});
    assert_eq!(shape(&unnamed, false), ["backdrop.label is empty"]);
    assert_eq!(shape(&ok, true).len(), 1);
}
