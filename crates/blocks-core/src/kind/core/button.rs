use crate::expr::Expr;
use crate::kind::{Act, Block, ButtonStyle, Confirm, Fields, Tap};

listed! { 11: Button(Button) = "button" }

kind! {
    /// A button; `icon_only` with a known icon draws a round action with the label spoken and shown on hover; `hint` is a short tip shown on hover, keyboard focus or a long press, also while it is disabled (say why); `form` names a form on the screen whose values its action sends too, over its own `values`; `kbd` shows keycap hints, `group` joins consecutive buttons sharing a name, `pressed` marks toggle state, `icon` draws a leading symbol, and `menu` adds a dropdown (or split menu when paired with `action` or `tap`).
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
        kbd: Option<Vec<String>>,
        group: Option<String>,
        pressed: Option<bool>,
        icon: Option<String>,
        icon_only: Option<bool>,
        menu: Option<Vec<Act>>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let off = Expr::Lit(crate::expr::Lit::Bool(false));
    let hinted = Button::new("Publish")
        .id("hint")
        .action("publish")
        .enabled(off)
        .hint("Add a title before you publish");
    let kbd = Button::new("Deploy")
        .id("kbd")
        .action("deploy")
        .style(ButtonStyle::Primary)
        .icon("send")
        .kbd(vec!["mod".into(), "Enter".into()]);
    let split = Button::new("Merge")
        .id("split")
        .action("merge")
        .style(ButtonStyle::Primary)
        .kbd(vec!["mod".into(), "Enter".into()])
        .menu(vec![
            Act {
                label: "Squash and merge".into(),
                action: Some("squash".into()),
                kbd: Some(vec!["mod".into(), "⇧".into(), "Enter".into()]),
                ..Act::default()
            },
            Act {
                label: "Rebase and merge".into(),
                action: Some("rebase".into()),
                ..Act::default()
            },
        ]);
    let menu = Button::new("Export").id("menu").menu(vec![
        Act {
            label: "CSV".into(),
            action: Some("export-csv".into()),
            ..Act::default()
        },
        Act {
            label: "JSON".into(),
            action: Some("export-json".into()),
            ..Act::default()
        },
    ]);
    let round = Button::new("Call Ada").id("round").icon("phone").icon_only(true).tap(Tap {
        url: Some("tel:+441234567890".into()),
        ..Tap::default()
    });
    vec![
        Block::Button(Box::new(Button::new("Save").id("save").action("save"))),
        Block::Button(Box::new(hinted)),
        Block::Button(Box::new(kbd)),
        Block::Button(Box::new(split)),
        Block::Button(Box::new(menu)),
        Block::Button(Box::new(round)),
    ]
}
