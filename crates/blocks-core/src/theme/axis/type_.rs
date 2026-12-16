use crate::theme::{Axis, Rule};

pick!(
    /// The font design every label is set in.
    pub TypeDesign { Default, Mono, Serif, Inter }
);

const DEFAULT: &[Rule] = &[Rule::page(
    "font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif",
)];

const MONO: &[Rule] = &[Rule::page(
    "font-family:var(--font-code,ui-monospace,SFMono-Regular,Menlo,monospace)",
)];

const SERIF: &[Rule] = &[Rule::page("font-family:ui-serif,Georgia,Cambria,serif")];

const INTER: &[Rule] = &[
    Rule::page("font-family:Inter,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;font-feature-settings:\"cv11\";-webkit-font-smoothing:antialiased"),
    Rule::sheet(":is(h1,h2,h3,.b-screen__title,.st b,.sdh .sdl){font-weight:600;letter-spacing:-.011em}.rt{font-weight:500}"),
];

pub(super) const AXIS: Axis = Axis {
    name: "type",
    values: &[("default", DEFAULT), ("mono", MONO), ("serif", SERIF), ("inter", INTER)],
    of: |s| match s.type_ {
        TypeDesign::Default => DEFAULT,
        TypeDesign::Mono => MONO,
        TypeDesign::Serif => SERIF,
        TypeDesign::Inter => INTER,
    },
};
