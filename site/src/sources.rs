/// The site file a sample outside the crate is cut from, by its path from the repo's top, as built.
pub const SITE: (&str, &str) = ("site/src/kinds.rs", include_str!("kinds.rs"));
macro_rules! core {
    ($kind:literal) => {
        (
            concat!("crates/blocks-core/src/kind/core/", $kind, ".rs"),
            include_str!(concat!("../../crates/blocks-core/src/kind/core/", $kind, ".rs")),
        )
    };
}

/// The crate files a core kind's sample is cut from, by path from the repo's top, as built.
pub const CRATE: [(&str, &str); 36] = [
    core!("chart"),
    core!("choice"),
    core!("import"),
    core!("lines"),
    core!("message"),
    core!("modal"),
    core!("table/sample"),
    core!("table/detail"),
    core!("table/request"),
    core!("toast"),
    core!("timeline"),
    core!("tool"),
    core!("nav"),
    core!("heat"),
    core!("plot"),
    core!("chips"),
    core!("boxplot"),
    core!("glance"),
    core!("gauge"),
    core!("terminal"),
    core!("keyrow"),
    core!("tokens"),
    core!("filter"),
    core!("alert"),
    core!("skeleton"),
    core!("tree"),
    core!("list/feed"),
    core!("list/pairs"),
    core!("toolbar"),
    core!("steps"),
    core!("pagination"),
    core!("command"),
    core!("carousel"),
    core!("hover_card"),
    core!("section/device"),
    (
        "crates/blocks-core/src/kind/sample.rs",
        include_str!("../../crates/blocks-core/src/kind/sample.rs"),
    ),
];
