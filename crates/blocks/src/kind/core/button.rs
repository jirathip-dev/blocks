use crate::expr::Expr;
use crate::kind::{Block, ButtonStyle, Confirm, Fields, Tap};

listed! { 11: Button(Button) = "button" }

kind! {
    /// A button; `hint` is a short tip shown on hover, keyboard focus or a long press, also while it is disabled (say why); `form` names a form on the screen whose values its action sends too, over its own `values`.
    pub struct Button {
        id: Option<String>,
        label: String,
        style: Option<ButtonStyle>,
        action: Option<String>,
        values: Option<Fields>,
        tap: Option<Tap>,
        confirm: Option<Confirm>,
        enabled: Option<Expr>,
        hint: Option<String>,
        form: Option<String>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let off = Expr::Lit(crate::expr::Lit::Bool(false));
    let hinted = Button::new("Publish")
        .id("hint")
        .action("publish")
        .enabled(off)
        .hint("Add a title before you publish");
    vec![
        Block::Button(Box::new(Button::new("Save").id("save").action("save"))),
        Block::Button(Box::new(hinted)),
    ]
}
