use blocks::{site, Built, Chip, Fault};
use serde_json::json;

fn chip(color: &str) -> Chip {
    serde_json::from_value(json!({"text": "bug", "color": color})).unwrap()
}

#[test]
fn a_chips_colour_takes_light_text_on_a_dark_fill_and_dark_text_on_a_light_one() {
    assert_eq!(chip("#5319e7").fill(), Some(([0x53, 0x19, 0xe7], true)));
    assert_eq!(chip("#d73a4a").fill(), Some(([0xd7, 0x3a, 0x4a], true)));
    assert_eq!(chip("#C5DEF5").fill(), Some(([0xc5, 0xde, 0xf5], false)));
    assert_eq!(chip("#fbca04").fill(), Some(([0xfb, 0xca, 0x04], false)));
    for bad in ["d73a4a", "#d73a4", "#d73a4aff", "#zzzzzz", "red"] {
        assert_eq!(chip(bad).fill(), None, "{bad}");
    }
}

#[test]
fn a_row_or_card_chip_whose_colour_is_not_rrggbb_is_a_fault_and_a_valid_one_is_not() {
    let faults = |color: &str| {
        let badges = json!([{"text": "bug", "color": color, "tap": {"action": "filter-bug"}}]);
        let built = Built::new(json!({"type": "screen", "id": "s", "blocks": [
            {"type": "row", "id": "r", "title": "Checkout", "badges": badges},
            {"type": "card", "id": "c", "title": "Checkout", "badges": badges}
        ]}));
        built
            .check(&[])
            .iter()
            .filter_map(|f| match f {
                Fault::Shape { kind, why } => Some(format!("{kind}: {why}")),
                _ => None,
            })
            .collect::<Vec<_>>()
    };
    assert_eq!(faults("#d73a4a"), Vec::<String>::new());
    let why = "a chip colour \"red\" that is not #rrggbb";
    assert_eq!(faults("red"), [format!("row: {why}"), format!("card: {why}")]);
}

#[test]
fn the_site_writes_a_tapped_chip_as_its_own_button_filled_with_its_colour_inside_the_rows_own_tap() {
    let built = Built::new(
        json!({"type": "row", "id": "r", "title": "Checkout", "tap": {"action": "open-issue"},
        "badges": [
            {"text": "#49", "glyph": "⛓", "tap": {"url": "https://tracker.example/49"}},
            {"text": "ui", "color": "#5319E7", "tap": {"action": "filter-ui"}},
            {"text": "triage", "tone": "warn"}
        ]}),
    );
    let html = site::fragment(&built, "/act");
    assert!(html.contains("data-action=\"open-issue\""), "{html}");
    assert!(html.contains("<span class=\"rcp b-row__badges\"><a class=\"tag b-row__chip tgp\" href=\"https://tracker.example/49\" target=\"_blank\" rel=\"noopener\"><i class=\"tgg\" aria-hidden=\"true\">⛓</i>#49</a><button class=\"tag b-row__chip hue dk tgp\" style=\"--hue:#5319e7\" type=\"submit\" form=\"b-f1\" data-action=\"filter-ui\">ui</button><span class=\"tag b-row__chip warn\"><i class=\"tgg\" aria-hidden=\"true\">!</i>triage</span></span>"), "{html}");
}
