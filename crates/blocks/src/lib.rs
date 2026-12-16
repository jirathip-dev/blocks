pub use blocks_core::*;
pub use blocks_guard::{catalog, guard, model};
pub use blocks_html::{site, web};

#[cfg(feature = "testing")]
pub use blocks_guard::testing;

#[cfg(feature = "schema")]
pub mod codegen;

#[cfg(all(doctest, feature = "input"))]
#[doc = include_str!("../../../docs/input.md")]
struct InputDoc;
