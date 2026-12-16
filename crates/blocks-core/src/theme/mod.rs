macro_rules! pick {
    ($(#[$m:meta])* pub $name:ident { $first:ident $(, $v:ident)* $(,)? }) => {
        $(#[$m])*
        #[derive(Debug, Clone, Copy, Default, PartialEq, Eq, PartialOrd, Ord, serde::Serialize, serde::Deserialize)]
        #[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
        #[serde(rename_all = "kebab-case")]
        pub enum $name {
            #[default]
            $first,
            $($v,)*
        }

        impl $name {
            /// Every value, in the order the schema lists them.
            pub const ALL: &'static [Self] = &[Self::$first, $(Self::$v),*];
        }
    };
}

mod axis;
mod brand;
mod code;
mod css;
mod finish;
mod gate;
mod icon;
mod pack;
mod pinned;
#[doc(hidden)]
pub mod prose;
mod scheme;
mod series;
mod style;
mod tone;

pub use finish::{At, Axis, Finish, LabelCase, LabelRole, On, Rule, Variant};
pub use style::{Affix, Easing, Format, Scale, Style, StyleLabel};
pub use {axis::*, brand::*, css::css, icon::*, prose::*, scheme::*, series::*, tone::*};
pub use {code::CodeError, code::LookCode, code::SchemeName, gate::gate, gate::gate_series, gate::Miss};
pub use {pack::check_pack, pack::Theme, pinned::resolve, pinned::Pinned};
