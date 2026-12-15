use blocks::{Block, Built, Fault, Form, Screen, TextField, TextPreview};

fn why(f: TextField) -> Option<String> {
    let form = Form::new(vec![f.into()]).id("f");
    let faults = Built::of(&Screen::new().id("s").blocks(vec![Block::Form(Box::new(form))])).check(&[]);
    faults.into_iter().find_map(|f| match f {
        Fault::Shape { kind, why } if kind == "form" => Some(why),
        _ => None,
    })
}

#[test]
fn rich_and_preview_ride_on_a_lines_box_and_are_refused_on_one_line() {
    let bare = || TextField::new("notes").label("Notes");
    let want = Some("`rich` or `preview` set with no `lines`".to_owned());
    assert_eq!(why(bare().rich(true)), want);
    assert_eq!(why(bare().preview(TextPreview::Markdown)), want);
    assert_eq!(
        why(bare()
            .lines(4_u8)
            .rich(true)
            .preview(TextPreview::Markdown)
            .under("note")),
        None
    );
    let wire = serde_json::to_value(bare().lines(4_u8).preview(TextPreview::Markdown)).unwrap();
    assert_eq!(wire["preview"], "markdown");
}
