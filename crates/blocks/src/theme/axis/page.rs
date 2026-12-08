use crate::theme::{Axis, Rule};

pick!(
    /// What the page behind the blocks is drawn as: the dot grid, or plain `--bg`.
    pub Backdrop { Dots, Plain }
);

const PLAIN: &[Rule] = &[Rule::page("--dot:transparent")];

pub(super) const AXIS: Axis = Axis {
    name: "page",
    values: &[("dots", &[]), ("plain", PLAIN)],
    of: |s| match s.page {
        Backdrop::Dots => &[],
        Backdrop::Plain => PLAIN,
    },
};
