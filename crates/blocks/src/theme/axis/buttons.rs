use crate::theme::{At, Axis, Finish, Rule, Variant};

pick!(
    /// How a button is drawn: the renderer's plain button, filled primary and quiet ghost buttons with no brackets, or those as pills.
    pub Buttons { Plain, Filled, Pill }
);

const UNBRACKETED: Rule = Rule::on(Finish::Button, "content:none").at(At::Before);
const UNCLOSED: Rule = Rule::on(Finish::Button, "content:\"\"").at(At::After);
const PRIMARY: Rule = Rule::on(
    Finish::Button,
    "background:var(--l);color:var(--bg);padding:0 var(--s3);font-weight:600",
)
.at(At::Variant(Variant::Primary));

const FILLED: &[Rule] = &[UNBRACKETED, UNCLOSED, PRIMARY];
const PILL: &[Rule] = &[
    UNBRACKETED,
    UNCLOSED,
    PRIMARY,
    Rule::on(Finish::Button, "border-radius:999px"),
];

pub(super) const AXIS: Axis = Axis {
    name: "buttons",
    values: &[("plain", &[]), ("filled", FILLED), ("pill", PILL)],
    of: |s| match s.buttons {
        Buttons::Plain => &[],
        Buttons::Filled => FILLED,
        Buttons::Pill => PILL,
    },
};
