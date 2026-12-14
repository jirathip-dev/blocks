use crate::theme::{At, Axis, Finish, Rule, Variant};

pick!(
    /// How a button is drawn: the renderer's plain button, filled primary and quiet ghost buttons with no brackets, or those as pills.
    pub Buttons { Plain, Filled, Pill }
);

const PLAIN: &[Rule] = &[Rule::on(
    Finish::Button,
    "background:none;color:var(--l);padding:0 1ch;font-weight:inherit",
)
.at(At::Variant(Variant::Primary))];
const PILL: &[Rule] = &[
    Rule::on(Finish::Button, "border-radius:999px"),
    Rule::sheet(":root{--r-btn:var(--r-pill,999px)}"),
];

pub(super) const AXIS: Axis = Axis {
    name: "buttons",
    values: &[("filled", &[]), ("plain", PLAIN), ("pill", PILL)],
    of: |s| match s.buttons {
        Buttons::Filled => &[],
        Buttons::Plain => PLAIN,
        Buttons::Pill => PILL,
    },
};
