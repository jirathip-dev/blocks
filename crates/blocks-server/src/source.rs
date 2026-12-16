use std::borrow::Cow;

use blocks_core::{Action, Answer, Block};

use crate::error::{ActionError, ScreenError};

/// Authenticated caller identity reduced to the three facts the hub needs.
pub trait Caller: Send + Sync {
    fn device_id(&self) -> &str;

    fn scope(&self, _screen: &str) -> Cow<'_, str> {
        Cow::Borrowed("")
    }

    fn max_streams(&self) -> usize {
        4
    }
}

/// Sync screen builder and action handler implemented by core callers.
pub trait ScreenSource: Send + Sync {
    type Context: Caller;

    fn build(&self, ctx: &Self::Context, screen: &str) -> Result<Block, ScreenError>;

    fn act(&self, ctx: &Self::Context, action: Action) -> Result<Answer, ActionError>;

    fn on_open(&self, _scope: &str, _screen: &str) {}

    fn on_close(&self, _scope: &str, _screen: &str) {}
}
