pub mod behave;
mod built;
pub mod catalog;
mod diff;
pub mod expr;
mod extensions;
pub mod gesture;
pub mod guard;
#[cfg(feature = "input")]
pub mod input;
mod kind;
pub mod layout;
mod mirror;
pub mod model;
mod patch;
mod route;
mod shelf;
pub mod site;
pub mod theme;
pub mod tree;
pub mod web;
pub mod wire;

#[cfg(feature = "schema")]
pub mod codegen;

#[cfg(feature = "testing")]
pub mod testing;

#[cfg(feature = "input")]
pub use blocks_macros::FromValues;
pub use built::{Built, Fault};
pub use diff::diff;
pub use extensions::{Extensions, Refused};
#[cfg(feature = "input")]
pub use input::{FromValues, Invalid};
pub use kind::*;
pub use mirror::{Mirror, Took};
pub use patch::{apply, ApplyError};
pub use route::ScreenRoute;
pub use shelf::{Delta, Put, Shelf};
pub use wire::{
    Action, Answer, Bye, Child, Format, Frame, Have, Hello, KeyState, MediaType, OldFrame, Op, Outdated, Sync, Synced,
    Why,
};

/// The wire schema's version: docs/schema.md says when it changes.
pub const SCHEMA_VERSION: u8 = 3;
