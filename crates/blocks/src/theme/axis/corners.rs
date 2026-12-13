use crate::theme::{Axis, Rule};

pick!(
    /// The corners: the one radius on every part, or cards at the radius, rows and buttons at two thirds of it and chips and tabs as pills.
    pub Corners { One, Nested }
);

const NESTED: &[Rule] = &[Rule::sheet(concat!(
    ":root{--r-row:calc(var(--radius) * 2 / 3);--r-pill:999px}",
    ":is(button,a.btn,input,select,.row,.rw,.sdk,.tag){border-radius:var(--r-row)}",
    ":is(.chips button,.sdk .tag,.tabh.float>[data-action=back],.sha>.b-screen__actions,.sfo,.sfind>.sb,.scr-rnd,.scr-pill,.scr-call,.scr-end,.scr-side .row[aria-current=page]){border-radius:var(--r-pill)}",
))];

pub(super) const AXIS: Axis = Axis {
    name: "corners",
    values: &[("one", &[]), ("nested", NESTED)],
    of: |s| match s.corners {
        Corners::One => &[],
        Corners::Nested => NESTED,
    },
};
