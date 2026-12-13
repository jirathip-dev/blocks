use crate::theme::{Axis, Rule};

pick!(
    /// The figures number and money cells, tiles and chart labels are set in.
    pub Figures { Default, Tabular }
);

impl Figures {
    pub(crate) const fn omitted() -> Self {
        Self::Tabular
    }
}

const DEFAULT: &[Rule] = &[Rule::kinds(
    &["stat", "table", "lines", "chart"],
    "font-variant-numeric:normal",
)];

pub(super) const AXIS: Axis = Axis {
    name: "figures",
    values: &[("tabular", &[]), ("default", DEFAULT)],
    of: |s| match s.figures {
        Figures::Tabular => &[],
        Figures::Default => DEFAULT,
    },
};
