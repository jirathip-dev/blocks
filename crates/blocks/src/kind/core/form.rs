use crate::kind::sample::field;
use crate::kind::{Act, Block, Field, FieldValue, PickerField, PickerLook, Submit};

listed! { 7: Form(Form) = "form", 8: #[doc = "Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and Swift renderers send on change only."] Config(Form) = "config" }

kind! {
    /// A form of fields; also the `config` kind. `beside` draws a second button at the submit's leading side, the two at equal width (the desktop renderer stacks it under the submit).
    pub struct Form {
        id: Option<String>,
        submit: Option<Submit>,
        beside: Option<Act>,
        action: Option<String>,
        fields: Vec<Field>,
        #[serde(rename = "more")]
        next: Option<String>,
        live: Option<bool>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    vec![
        Block::Form(Box::new(
            Form::new(vec![field("email", "Email")]).id("signup").action("sign-up"),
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
    ]
}

fn segmented(name: &str, label: &str, options: &[&str], value: &str) -> Field {
    PickerField::new(name)
        .label(label)
        .look(PickerLook::Segmented)
        .options(options.iter().map(|o| (*o).to_string()).collect::<Vec<_>>())
        .value(FieldValue::Text(value.into()))
        .into()
}
