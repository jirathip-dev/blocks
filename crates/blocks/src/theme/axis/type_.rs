use crate::theme::{Axis, Rule};

pick!(
    /// The font design every label is set in.
    pub TypeDesign { Default, Mono, Serif }
);

const DEFAULT: &[Rule] = &[Rule::page(
    "font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif",
)];

const SERIF: &[Rule] = &[Rule::page("font-family:ui-serif,Georgia,Cambria,serif")];

pub(super) const AXIS: Axis = Axis {
    name: "type",
    values: &[("default", DEFAULT), ("mono", &[]), ("serif", SERIF)],
    of: |s| match s.type_ {
        TypeDesign::Default => DEFAULT,
        TypeDesign::Mono => &[],
        TypeDesign::Serif => SERIF,
    },
};
