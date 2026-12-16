use crate::theme::{Axis, Rule};

pick!(
    /// What the page behind the blocks is drawn as: the dot grid, or plain `--bg`.
    pub Backdrop { Dots, Plain }
);

const DOTS: &[Rule] = &[
    Rule::page("--dot:var(--edge)"),
    Rule::sheet("html{background:conic-gradient(from 90deg at calc(100% - var(--dot-size)) calc(100% - var(--dot-size)),var(--dot) 25%,transparent 0) 0 0/var(--dot-gap) var(--dot-gap),var(--bg)}"),
];

pub(super) const AXIS: Axis = Axis {
    name: "page",
    values: &[("plain", &[]), ("dots", DOTS)],
    of: |s| match s.page {
        Backdrop::Plain => &[],
        Backdrop::Dots => DOTS,
    },
};
