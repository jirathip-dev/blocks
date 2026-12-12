use crate::kind::sample::field;
use crate::kind::{
    Act, Autosave, Block, Field, FieldValue, Label, PickerField, PickerLook, SaveState, Submit, ToggleField,
    ToggleLook, Tone,
};

listed! { 7: Form(Form) = "form", 8: #[doc = "Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and Swift renderers send on change only."] Config(Form) = "config" }

kind! {
    /// A form of fields; also the `config` kind. `beside` draws a second button at the submit's leading side, the two at equal width (the desktop renderer stacks it under the submit). `columns` (2 or more) puts short fields side by side, that many to a line with each label above its value, fewer on a narrow screen (web, React and HTML; the Swift views and the desktop keep one field to a line). `autosave` sends its action once after the edits settle and shows unsaved, saving, saved or a conflict beside the fields.
    pub struct Form {
        id: Option<String>,
        submit: Option<Submit>,
        beside: Option<Act>,
        action: Option<String>,
        fields: Vec<Field>,
        #[serde(rename = "more")]
        next: Option<String>,
        live: Option<bool>,
        columns: Option<u8>,
        inline: Option<bool>,
        autosave: Option<Autosave>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    vec![
        Block::Form(Box::new(
            Form::new(vec![field("email", "Email")]).id("signup").action("sign-up"),
        )),
        Block::Form(Box::new(
            Form::new(vec![field("total", "Total"), field("sun", "Sun"), field("days", "OT days"), field("hours", "OT hr")])
                .id("crew")
                .submit(Submit { label: "Apply".into(), action: "set-crew".into(), ..Submit::default() })
                .columns(4),
        )),
        Block::Form(Box::new(
            Form::new(vec![
                segmented("sort", "Sort", &["Date", "Sales", "Zone"], "Date"),
                dropdown("sales", "Sales", &["Ann", "Ben", "Chai"]).divider(true).into(),
                dropdown("zone", "Zone", &["North", "South"]).into(),
                segmented("kind", "Type", &["RFQ", "PO"], "RFQ"),
                ToggleField::new("pending").label("RFQ pending").into(),
            ])
            .id("filters")
            .action("filter")
            .inline(true),
        )),
        Block::Form(Box::new(
            Form::new(vec![field("name", "Name"), field("phone", "Phone")]).id("contact").autosave(Autosave {
                action: "save-contact".into(),
                version: Some("v7".into()),
                state: Some(SaveState::Saved),
                ..Autosave::default()
            }),
        )),
        Block::Config(Box::new(
            Form::new(vec![field("repo", "Repo")]).id("settings").action("save"),
        )),
        Block::Config(Box::new(
            Form::new(vec![
                segmented("mode", "Delivery", &["Pickup", "Delivery"], "Delivery"),
                segmented("slot", "Time", &["Morning", "Noon", "Evening", "Night"], "Noon"),
            ])
            .id("delivery")
            .action("set-delivery"),
        )),
        Block::Config(Box::new(
            Form::new(vec![
                check_item("pour", "Pour slab B", "May 12 – May 14", "2 days late", Tone::Bad, true),
                check_item("rebar", "Inspect rebar", "May 15", "Tomorrow", Tone::Ok, true),
                check_item("curb", "Form north curb", "May 17 – May 18", "In 2 days", Tone::Mute, false),
            ])
            .id("tomorrow-plan")
            .action("toggle-plan"),
        )),
    ]
}

fn check_item(name: &str, label: &str, doc: &str, chip: &str, tone: Tone, on: bool) -> Field {
    ToggleField::new(name)
        .label(label)
        .look(ToggleLook::Check)
        .doc(doc)
        .badge(Label {
            text: chip.into(),
            tone: Some(tone),
            ..Label::default()
        })
        .value(FieldValue::Flag(on))
        .into()
}

fn segmented(name: &str, label: &str, options: &[&str], value: &str) -> Field {
    PickerField::new(name)
        .label(label)
        .look(PickerLook::Segmented)
        .options(options.iter().map(|o| (*o).to_string()).collect::<Vec<_>>())
        .value(FieldValue::Text(value.into()))
        .into()
}

fn dropdown(name: &str, label: &str, options: &[&str]) -> PickerField {
    PickerField::new(name)
        .label(label)
        .options(options.iter().map(|o| (*o).to_string()).collect::<Vec<_>>())
        .clear(true)
}
