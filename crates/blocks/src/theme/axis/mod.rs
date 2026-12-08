use super::Axis;

mod buttons;
mod corners;
mod current;
mod figures;
mod fills;
mod frames;
mod marks;
mod page;
mod sections;
mod sizes;
mod surface;
mod type_;

pub use buttons::Buttons;
pub use corners::Corners;
pub use current::Current;
pub use figures::Figures;
pub use fills::Fills;
pub use frames::Frames;
pub use marks::Marks;
pub use page::Backdrop;
pub use sections::Sections;
pub use sizes::Sizes;
pub use surface::Surface;
pub use type_::TypeDesign;

/// Every axis, in the order `Style` lists them.
pub const AXES: [Axis; 12] = [
    type_::AXIS,
    figures::AXIS,
    page::AXIS,
    current::AXIS,
    frames::AXIS,
    corners::AXIS,
    sizes::AXIS,
    surface::AXIS,
    fills::AXIS,
    buttons::AXIS,
    marks::AXIS,
    sections::AXIS,
];
