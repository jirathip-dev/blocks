mod act;
mod art;
pub mod bidi;
mod cx;
mod desktop;
mod draw;
mod drawn;
mod fallback;
mod island;
mod kbd;
mod kit;
mod look;
mod menu;
mod palette;
mod picture;
mod stage;
mod text;
pub mod words;

pub use act::Event;
pub use art::{Art, Pack, Plain};
pub use blocks_core::theme::{DialogStyle, InputStyle, Presentation, RowLayout, SelectionStyle};
pub use desktop::Desktop;
pub use draw::kinds;
pub use drawn::{Drawn, Hit};
pub use island::{Clash, Extensions, Island, Out, Styled};
pub use kit::Kit;
pub use look::Look;
pub use palette::Palette;
pub use picture::Pictures;
pub use stage::Stage;

/// The font family an app registers its bold face under; a text whose `weight` asks for bold draws in it.
pub const BOLD_FAMILY: &str = "bold";
