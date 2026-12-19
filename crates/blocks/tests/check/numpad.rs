use blocks::{Block, Built, Fault, Field, Form, Keyboard, NumberField, Screen, TextField};

fn why(fields: Vec<Field>) -> Option<String> {
    let form = Form::new(fields).id("readings").numpad(true);
    let faults = Built::of(&Screen::new().id("s").blocks(vec![Block::Form(Box::new(form))])).check(&[]);
    faults.into_iter().find_map(|f| match f {
        Fault::Shape { kind, why } if kind == "form" => Some(why),
        _ => None,
    })
}

#[test]
fn a_numpad_needs_a_number_field_to_type_into() {
    let want = Some("`numpad` set on fields with no `number` field or `keyboard: number` text field".to_owned());
    assert_eq!(why(vec![TextField::new("note").label("Note").into()]), want);
    assert_eq!(
        why(vec![TextField::new("cost")
            .keyboard(Keyboard::Number)
            .currency("THB")
            .into()]),
        want
    );
    assert_eq!(
        why(vec![TextField::new("pin").keyboard(Keyboard::Number).code(4_u8).into()]),
        want
    );
    assert_eq!(
        why(vec![TextField::new("r1")
            .label("Reading 1")
            .keyboard(Keyboard::Number)
            .into()]),
        None
    );
    assert_eq!(why(vec![NumberField::new("r1").label("Reading 1").into()]), None);
    assert_eq!(why(vec![]), None);
}
