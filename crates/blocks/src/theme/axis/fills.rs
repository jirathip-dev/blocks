use crate::theme::{Axis, Finish, Rule};

pick!(
    /// How a tinted part is filled.
    pub Fills { Tint, Outline, Solid }
);

const OUTLINE: &[Rule] = &[
    Rule::on(
        Finish::Tint,
        "background:none;color:var(--l);box-shadow:inset 0 0 0 1px var(--l)",
    ),
    Rule::sheet(".itile:not(.bare){background:transparent;border-color:var(--it-ink)}"),
];

const SOLID: &[Rule] = &[Rule::sheet(
    ".itile:not(.bare){background:var(--it-ink);border-color:transparent;color:var(--bg)}",
)];

pub(super) const AXIS: Axis = Axis {
    name: "fills",
    values: &[("tint", &[]), ("outline", OUTLINE), ("solid", SOLID)],
    of: |s| match s.fills {
        Fills::Tint => &[],
        Fills::Outline => OUTLINE,
        Fills::Solid => SOLID,
    },
};
