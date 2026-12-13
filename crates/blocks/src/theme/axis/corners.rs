use crate::theme::{Axis, Rule};

pick!(
    /// The corners: the one radius on every part, or cards at the radius, rows and buttons at two thirds of it and chips and tabs as pills.
    pub Corners { One, Nested }
);

impl Corners {
    pub(crate) const fn omitted() -> Self {
        Self::Nested
    }
}

const ONE: &[Rule] = &[Rule::sheet(":root{--r-row:var(--radius);--r-pill:var(--radius)}")];

pub(super) const AXIS: Axis = Axis {
    name: "corners",
    values: &[("nested", &[]), ("one", ONE)],
    of: |s| match s.corners {
        Corners::Nested => &[],
        Corners::One => ONE,
    },
};
