use super::Axis;

pub(super) mod buttons;
pub(super) mod figures;
pub(super) mod fills;
pub(super) mod marks;
pub(super) mod page;
pub(super) mod sections;
pub(super) mod surface;
pub(super) mod type_;

/// Every axis, in the order `Style` lists them.
pub const AXES: [Axis; 8] = [
    type_::AXIS,
    figures::AXIS,
    page::AXIS,
    surface::AXIS,
    fills::AXIS,
    buttons::AXIS,
    marks::AXIS,
    sections::AXIS,
];
