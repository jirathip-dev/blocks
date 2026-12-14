mod ticks;

use blocks::Steps;

use crate::cx::Draw;

// TODO(#45)
pub(super) const DRAW: Option<Draw<Steps>> = None;

pub(super) use ticks::draw as ticks;
