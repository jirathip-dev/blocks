use blocks::{
    site, Block, Built, Field, FieldDefault, FieldValue, Form, Lang, Locale, NamedDefault, PickerField, Row, Screen,
    SliderField, TextField, TickField, ToggleField, ToggleLook,
};
use serde_json::{json, Number};

fn named(value: FieldValue, label: &str) -> FieldDefault {
    FieldDefault::Named(NamedDefault {
        value,
        label: Some(label.into()),
    })
}

fn built_block(block: Block) -> Built {
    Built::of(&Screen::new().id("s").blocks(vec![block]))
}

#[test]
fn row_changed_writes_the_dot_after_its_title_with_accessible_name() {
    let changed = built_block(Block::Row(Box::new(Row::new("Safety briefing").id("c").changed(true))));
    let html = site::fragment(&changed, "/act");
    assert!(
        html.contains(
            "<span class=\"rt b-row__title as-title-label\">Safety briefing<span class=\"b-changed\" role=\"img\" aria-label=\"changed\" title=\"changed\"></span></span>"
        ),
        "{html}"
    );
    let plain = built_block(Block::Row(Box::new(Row::new("Safety briefing").id("p"))));
    let plain_html = site::fragment(&plain, "/act");
    assert!(!plain_html.contains("b-changed"), "{plain_html}");
}

#[test]
fn field_is_changed_and_default_note_cover_text_picker_and_slider() {
    let en = Locale::default();
    let th = Locale {
        lang: Some(Lang::Th),
        ..Locale::default()
    };

    let drift = Field::Text(
        TextField::new("drift")
            .label("Drift")
            .value(FieldValue::Text("0.008".into()))
            .default(named(FieldValue::Text("0.005".into()), "company 0.005 %")),
    );
    assert!(drift.is_changed(None));
    assert_eq!(drift.default_note(None, &en).as_deref(), Some("company 0.005 %"));
    assert!(!drift.is_changed(Some(&json!("0.005"))));
    assert_eq!(drift.default_note(Some(&json!("0.005")), &en), None);

    let price = Field::Text(
        TextField::new("price")
            .currency("USD")
            .value(FieldValue::Number(Number::from(1500)))
            .default(FieldDefault::Value(FieldValue::Number(Number::from(1200)))),
    );
    assert!(price.is_changed(None));
    assert_eq!(price.default_note(None, &en).as_deref(), Some("default USD 1,200"));
    assert!(!price.is_changed(Some(&json!("1,200"))));

    let mode = Field::Picker(
        PickerField::new("mode")
            .options(vec!["Auto".into(), "Manual".into()])
            .value(FieldValue::Text("Manual".into()))
            .default("Auto"),
    );
    assert!(mode.is_changed(None));
    assert_eq!(mode.default_note(None, &en).as_deref(), Some("default Auto"));
    assert_eq!(mode.default_note(None, &th).as_deref(), Some("ค่าเริ่มต้น Auto"));
    assert!(!mode.is_changed(Some(&json!("Auto"))));

    let margin = Field::Slider(
        SliderField::new("margin", 0, 100)
            .unit("%")
            .value(30)
            .default(FieldDefault::Value(FieldValue::Number(Number::from(15)))),
    );
    assert!(margin.is_changed(None));
    assert_eq!(margin.default_note(None, &en).as_deref(), Some("default 15\u{a0}%"));
    assert!(!margin.is_changed(Some(&json!(15))));
}

#[test]
fn field_is_changed_and_default_note_cover_toggle_and_explicit_flag() {
    let en = Locale::default();

    let check = Field::Toggle(
        ToggleField::new("safety")
            .label("Safety briefing")
            .look(ToggleLook::Check)
            .value(FieldValue::Flag(true))
            .changed(true),
    );
    assert!(check.is_changed(None));
    assert_eq!(check.default_note(None, &en), None);

    let switch = Field::Toggle(
        ToggleField::new("auto")
            .label("Auto shutoff")
            .value(FieldValue::Flag(false))
            .default(named(FieldValue::Flag(true), "company on")),
    );
    assert!(switch.is_changed(None));
    assert_eq!(switch.default_note(None, &en).as_deref(), Some("company on"));
    assert!(!switch.is_changed(Some(&json!(true))));

    let forced_off = Field::Text(
        TextField::new("note")
            .value(FieldValue::Text("x".into()))
            .default("y")
            .changed(false),
    );
    assert!(!forced_off.is_changed(None));
    assert_eq!(forced_off.default_note(None, &en), None);
}

fn changed_form() -> Form {
    Form::new(vec![
        Field::Text(
            TextField::new("drift")
                .label("Drift")
                .value(FieldValue::Text("0.008".into()))
                .default(named(FieldValue::Text("0.005".into()), "company 0.005 %")),
        ),
        Field::Toggle(
            ToggleField::new("safety")
                .label("Safety briefing")
                .look(ToggleLook::Check)
                .value(FieldValue::Flag(true))
                .changed(true),
        ),
        Field::Toggle(
            ToggleField::new("auto")
                .label("Auto shutoff")
                .value(FieldValue::Flag(false))
                .default(named(FieldValue::Flag(true), "company on")),
        ),
        Field::Tick(
            TickField::new("crew")
                .label("Crew hours")
                .on(true)
                .value(FieldValue::Text("10".into()))
                .default("8"),
        ),
        Field::Text(
            TextField::new("steady")
                .label("Steady")
                .value(FieldValue::Text("0.005".into()))
                .default("0.005"),
        ),
    ])
    .id("calc")
}

#[test]
fn site_form_draws_changed_fields_with_warn_class_default_note_and_toggle_dot() {
    let built = built_block(Block::Form(Box::new(changed_form())));
    assert_eq!(built.check(&[]), vec![]);
    let html = site::fragment(&built, "/act");
    assert!(html.contains("class=\"fd chg\""), "{html}");
    assert!(html.contains("<span class=\"fn def\">company 0.005 %</span>"), "{html}");
    assert!(html.contains("aria-description=\"company 0.005 %\""), "{html}");
    assert!(html.contains("class=\"fd tg chg\""), "{html}");
    assert!(
        html.contains(
            "Safety briefing<span class=\"b-changed\" role=\"img\" aria-label=\"changed\" title=\"changed\"></span>"
        ),
        "{html}"
    );
    assert!(
        html.contains(
            "Auto shutoff<span class=\"b-changed\" role=\"img\" aria-label=\"changed\" title=\"changed\"></span>"
        ),
        "{html}"
    );
    assert!(html.contains("<span class=\"fn def\">company on</span>"), "{html}");
    assert!(html.contains("class=\"fd tk chg\""), "{html}");
    assert!(html.contains("<span class=\"fn def\">default 8</span>"), "{html}");
    assert!(html.contains("aria-description=\"default 8\""), "{html}");
    assert_eq!(html.matches("class=\"b-changed\"").count(), 2, "{html}");
    assert!(!html.contains("default 0.005"), "{html}");
}
