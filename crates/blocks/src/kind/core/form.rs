use crate::kind::sample::field;
use crate::kind::{Block, Field, Submit};

listed! { 7: Form(Form) = "form", 8: #[doc = "Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and SwiftUI renderers send on change only."] Config(Form) = "config" }

kind! {
    /// A form of fields; also the `config` kind.
    pub struct Form {
        id: Option<String>,
        submit: Option<Submit>,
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
    ]
}
