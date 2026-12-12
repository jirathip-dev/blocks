use blocks::{Built, Fault, Figure, Lang, Locale};
use serde_json::json;

fn figure(names: &[&str], limit: Option<u8>, count: Option<u32>) -> Figure {
    serde_json::from_value(json!({
        "avatars": names.iter().map(|n| json!({"name": n})).collect::<Vec<_>>(),
        "limit": limit,
        "count": count,
    }))
    .unwrap()
}

fn shown(f: &Figure) -> (Vec<&str>, Option<u32>) {
    let (faces, more) = f.stack();
    (faces.iter().map(|p| p.name.as_str()).collect(), more)
}

#[test]
fn a_stack_draws_up_to_its_limit_then_one_less_and_a_count() {
    assert_eq!(shown(&figure(&["Ana", "Ben"], None, None)), (vec!["Ana", "Ben"], None));
    assert_eq!(
        shown(&figure(&["Ana", "Ben", "Chai"], None, None)),
        (vec!["Ana", "Ben", "Chai"], None)
    );
    let six = figure(&["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"], None, None);
    assert_eq!(shown(&six), (vec!["Ana", "Ben"], Some(4)));
    assert_eq!(
        shown(&figure(&["Ana", "Ben"], None, Some(240))),
        (vec!["Ana", "Ben"], Some(238))
    );
    assert_eq!(
        shown(&figure(&["Ana", "Ben", "Chai"], Some(1), None)),
        (vec!["Ana"], Some(2))
    );
}

#[test]
fn a_stack_reads_as_one_name_in_the_screens_language() {
    let en = Locale::default();
    let th = Locale {
        lang: Some(Lang::Th),
        ..Locale::default()
    };
    assert_eq!(figure(&["Ana"], None, None).said(&en), "Ana");
    assert_eq!(figure(&["Ana", "Ben"], None, None).said(&en), "Ana and Ben");
    assert_eq!(
        figure(&["Ana", "Ben", "Chai"], None, None).said(&en),
        "Ana, Ben and Chai"
    );
    let six = figure(&["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"], None, None);
    assert_eq!(six.said(&en), "Ana, Ben and 4 more");
    assert_eq!(six.said(&th), "Ana, Ben และอีก 4 คน");
}

#[test]
fn a_rows_peek_is_checked_like_its_other_blocks() {
    let built = Built::new(json!({"type": "screen", "id": "s", "blocks": [
        {"type": "text", "id": "t", "markdown": "hi"},
        {"type": "list", "id": "l", "rows": [
            {"type": "row", "id": "r", "title": "Crit", "peek": [{"type": "text", "id": "t", "markdown": "again"}]}
        ]}
    ]}));
    let faults = built.check(&[]);
    assert!(
        faults
            .iter()
            .any(|f| matches!(f, Fault::Twice { id, at } if id == "t" && at.iter().any(|a| a.contains("peek")))),
        "{faults:?}"
    );
}
