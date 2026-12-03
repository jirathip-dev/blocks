pick!(
    /// The font design every label is set in.
    pub TypeDesign { Default, Mono, Serif }
);

impl TypeDesign {
    /// The rule this value adds to the look's CSS.
    #[must_use]
    pub const fn css(self) -> &'static str {
        match self {
            Self::Default => ":root{font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}",
            Self::Mono => "",
            Self::Serif => ":root{font-family:ui-serif,Georgia,Cambria,serif}",
        }
    }
}

pick!(
    /// The figures number and money cells, tiles and chart labels are set in.
    pub Figures { Default, Tabular }
);

impl Figures {
    /// The rule this value adds to the look's CSS.
    #[must_use]
    pub const fn css(self) -> &'static str {
        match self {
            Self::Default => "",
            Self::Tabular => ".b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:tabular-nums}",
        }
    }
}
