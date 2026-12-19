use serde::{Deserialize, Serialize};

use crate::kind::sample::field;
use crate::kind::{
    Act, Autosave, Block, Field, FieldDefault, FieldValue, Fit, Keyboard, Label, NamedDefault, PickerField, PickerLook,
    SaveState, SectionFold, SliderField, Submit, TextField, ToggleField, ToggleLook, Tone,
};

listed! { 7: Form(Form) = "form", 8: #[doc = "Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and Swift renderers send on change only."] Config(Form) = "config" }

wire! {
    /// A titled group of fields in a `form` or `config`; `meta` sits beside `label`, `fold` adds a chevron sending `fold` (`{ group, open }`), and toggle fields give the header a tri-state check that toggles the group in one action.
    pub struct FieldGroup {
        id: Option<String>,
        label: String,
        meta: Option<String>,
        fold: Option<SectionFold>,
        fields: Vec<Field>,
    }
}

impl FieldGroup {
    /// The key sent in `fold`'s `group` value: `id` when set and non-empty, else `label`.
    #[must_use]
    pub fn key(&self) -> &str {
        self.id.as_deref().filter(|s| !s.is_empty()).unwrap_or(&self.label)
    }
}

kind! {
    /// A form of fields; also the `config` kind. `beside` draws a second button at the submit's leading side, the two at equal width (the desktop renderer stacks it under the submit). `columns` (2 or more) puts short fields side by side, that many to a line with each label above its value, fewer on a narrow screen (web, React and HTML; the Swift views and the desktop keep one field to a line). `autosave` sends its action once after the edits settle and shows unsaved, saving, saved or a conflict beside the fields. `groups` arranges fields under titled headers with optional `meta`, a tri-state tick-all header check for toggle rows, and optional `fold`. `numpad` draws an on-screen number pad under the fields that stays up between them, bound to its `number` fields and `keyboard: number` text fields in place of the phone's keyboard: digits, a decimal point, a minus that flips the sign, Undo (the last pad edit) and Next (the next empty number field); the web and React renderers only.
    pub struct Form {
        id: Option<String>,
        submit: Option<Submit>,
        beside: Option<Act>,
        action: Option<String>,
        #[serde(default)]
        fields: Vec<Field>,
        groups: Option<Vec<FieldGroup>>,
        #[serde(rename = "more")]
        next: Option<String>,
        live: Option<bool>,
        columns: Option<u8>,
        inline: Option<bool>,
        autosave: Option<Autosave>,
        numpad: Option<bool>,
    }
}

impl Form {
    /// Every field of the form: its own `fields` followed by every group's `fields`, in order.
    pub fn all_fields(&self) -> impl Iterator<Item = &Field> {
        self.fields
            .iter()
            .chain(self.groups.iter().flatten().flat_map(|g| g.fields.iter()))
    }
}

impl Fit for Form {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|f| {
        f.all_fields().find_map(Field::unfit).or_else(|| {
            (f.numpad == Some(true) && f.all_fields().next().is_some() && !f.all_fields().any(Field::takes_numpad))
                .then(|| "`numpad` set on fields with no `number` field or `keyboard: number` text field".into())
        })
    });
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
        changed_sample(),
        code_sample(),
        affix_sample(),
        readings_sample(),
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
        crew_sample(),
    ]
}

fn readings_sample() -> Block {
    let reading = |name: &str, label: &str| -> Field { TextField::new(name).label(label).keyboard(Keyboard::Number).into() };
    let first = TextField::new("r1").label("Reading 1 (mm)").keyboard(Keyboard::Number).value(FieldValue::Text("-0.42".into()));
    Block::Form(Box::new(
        Form::new(vec![first.into(), reading("r2", "Reading 2 (mm)"), reading("r3", "Reading 3 (mm)")])
            .id("readings")
            .submit(Submit { label: "Save readings".into(), action: "save-readings".into(), ..Submit::default() })
            .numpad(true),
    ))
}

fn affix_sample() -> Block {
    use crate::kind::{AffixPart, SearchField, SecretField};
    let icon = |name: &str| AffixPart {
        icon: Some(name.into()),
        ..AffixPart::default()
    };
    let kbd = |keys: &[&str]| AffixPart {
        kbd: Some(keys.iter().map(|k| (*k).to_string()).collect()),
        ..AffixPart::default()
    };
    let domain = TextField::new("domain")
        .label("Workspace URL")
        .prefix("https://")
        .suffix(".blocks.dev")
        .value(FieldValue::Text("studio".into()));
    let email = TextField::new("email")
        .label("Contact")
        .prefix(icon("inbox"))
        .suffix(kbd(&["mod", "K"]))
        .placeholder("name@company.com");
    let rate = TextField::new("rate")
        .label("Plan price")
        .currency("USD")
        .suffix("/mo")
        .value(FieldValue::Number(49.into()));
    let query = SearchField::new("query")
        .label("Quick filter")
        .placeholder("Search commands")
        .prefix(icon("search"))
        .suffix(kbd(&["mod", "K"]));
    let token = SecretField::new("api_key")
        .label("API key")
        .prefix(icon("gear"))
        .suffix("API")
        .set(true)
        .reveal(true)
        .value("sk_live_42");
    Block::Form(Box::new(
        Form::new(vec![
            domain.into(),
            email.into(),
            rate.into(),
            query.into(),
            token.into(),
        ])
        .id("affix")
        .action("save-affix"),
    ))
}

fn crew_sample() -> Block {
    let member = |name: &str, label: &str, on: bool| -> Field {
        ToggleField::new(name)
            .label(label)
            .look(ToggleLook::Check)
            .value(FieldValue::Flag(on))
            .into()
    };
    Block::Config(Box::new(
        Form::new(vec![])
            .id("crew")
            .action("toggle-crew")
            .groups(vec![
                FieldGroup {
                    id: Some("team-a".into()),
                    label: "Team A".into(),
                    meta: Some("2/3 · 24 h".into()),
                    fold: Some(SectionFold { open: true }),
                    fields: vec![
                        member("crew_ann", "Ann", true),
                        member("crew_ben", "Ben", true),
                        member("crew_chai", "Chai", false),
                    ],
                },
                FieldGroup {
                    id: Some("team-b".into()),
                    label: "Team B".into(),
                    meta: Some("2/2 · 16 h".into()),
                    fold: Some(SectionFold { open: false }),
                    fields: vec![
                        member("crew_dao", "Dao", true),
                        member("crew_ek", "Ek", true),
                    ],
                },
                FieldGroup {
                    id: Some("team-c".into()),
                    label: "Team C".into(),
                    meta: Some("0/1 · 0 h".into()),
                    fold: Some(SectionFold { open: true }),
                    fields: vec![member("crew_fa", "Fa", false)],
                },
            ]),
    ))
}

fn code_sample() -> Block {
    Block::Form(Box::new(
        Form::new(vec![TextField::new("code")
            .label("Pairing code")
            .value(FieldValue::Text("482913".into()))
            .code(6_u8)
            .into()])
        .id("code")
        .submit(Submit { label: "Pair".into(), action: "pair".into(), ..Submit::default() }),
    ))
}

fn changed_sample() -> Block {
    let drift = TextField::new("drift")
        .label("Drift %")
        .keyboard(Keyboard::Number)
        .value(FieldValue::Text("0.008".into()))
        .default(FieldDefault::Named(NamedDefault {
            value: FieldValue::Text("0.005".into()),
            label: Some("company 0.005 %".into()),
        }));
    let mode = PickerField::new("mode")
        .label("Mode")
        .options(vec!["Auto".into(), "Manual".into()])
        .value(FieldValue::Text("Manual".into()))
        .default("Auto");
    let margin = SliderField::new("margin", 0, 100)
        .label("Margin")
        .step(5)
        .unit("%")
        .value(30)
        .default(FieldDefault::Value(FieldValue::Number(15.into())));
    let safety = ToggleField::new("safety")
        .label("Safety briefing")
        .look(ToggleLook::Check)
        .value(FieldValue::Flag(true))
        .changed(true);
    let override_auto = ToggleField::new("override")
        .label("Auto-adjust")
        .value(FieldValue::Flag(false))
        .default(FieldDefault::Named(NamedDefault {
            value: FieldValue::Flag(true),
            label: Some("company on".into()),
        }));
    Block::Form(Box::new(
        Form::new(vec![
            drift.into(),
            mode.into(),
            margin.into(),
            safety.into(),
            override_auto.into(),
        ])
        .id("changed")
        .action("recalc"),
    ))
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
