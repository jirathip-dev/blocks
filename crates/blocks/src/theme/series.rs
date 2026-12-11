use super::Mode;

/// The twelve categorical series names, in palette order.
pub const SERIES_NAMES: [&str; 12] = [
    "blue", "teal", "green", "olive", "amber", "orange", "red", "rose", "purple", "indigo", "brown", "slate",
];

/// The twelve categorical series colours for light schemes, in `SERIES_NAMES` order.
pub const SERIES_LIGHT: [&str; 12] = [
    "#1d64bd", "#0f7c78", "#2a7f3e", "#6b7514", "#966706", "#be4e10", "#b82830", "#b3327c", "#843aa8", "#3b40ba",
    "#7b4d32", "#5a636a",
];

/// The twelve categorical series colours for dark schemes, in `SERIES_NAMES` order.
pub const SERIES_DARK: [&str; 12] = [
    "#5ca4f8", "#36c2be", "#52c870", "#a8bd38", "#e6b632", "#f57e36", "#f05b62", "#ee6cb8", "#be7ee8", "#787ef2",
    "#a87c64", "#98a2ab",
];

/// The twelve categorical series colours for `mode`, in `SERIES_NAMES` order.
pub fn series(mode: Mode) -> &'static [&'static str; 12] {
    match mode {
        Mode::Light => &SERIES_LIGHT,
        Mode::Dark => &SERIES_DARK,
    }
}
