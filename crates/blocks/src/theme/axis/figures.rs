use crate::theme::{Axis, Rule};

pick!(
    /// The figures number and money cells, tiles and chart labels are set in.
    pub Figures { Default, Tabular }
);

const TABULAR: &[Rule] = &[Rule::kinds(
    &["stat", "table", "lines", "chart"],
    "font-variant-numeric:tabular-nums",
)];

pub(super) const AXIS: Axis = Axis {
    name: "figures",
    values: &[("default", &[]), ("tabular", TABULAR)],
    of: |s| match s.figures {
        Figures::Default => &[],
        Figures::Tabular => TABULAR,
    },
};
