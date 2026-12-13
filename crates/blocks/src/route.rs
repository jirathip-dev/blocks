use serde_json::Value;

use crate::layout::{Layout, ScreenFault};
use crate::{Built, Screen};

/// A typed route bound to a layout path: always builds a `Screen`, never arbitrary JSON.
pub struct ScreenRoute<F> {
    path: String,
    build: F,
}

impl<F> ScreenRoute<F> {
    /// Binds a typed `Screen` builder to a layout `path`.
    pub fn new(path: impl Into<String>, build: F) -> Self {
        Self {
            path: path.into(),
            build,
        }
    }

    /// The layout path this route serves.
    #[must_use]
    pub fn path(&self) -> &str {
        &self.path
    }

    /// Builds the route's typed `Screen`.
    pub fn screen(&self) -> Screen
    where
        F: Fn() -> Screen,
    {
        (self.build)()
    }

    /// Builds the route's typed `Screen` with request input `arg`.
    pub fn call<A>(&self, arg: A) -> Screen
    where
        F: Fn(A) -> Screen,
    {
        (self.build)(arg)
    }

    /// Builds, validates against `layout`, and returns the checked `Built` screen.
    pub fn render(&self, layout: &Layout) -> Result<Built, Vec<ScreenFault>>
    where
        F: Fn() -> Screen,
    {
        self.validate(layout, &self.screen())
    }

    /// Validates `screen` against `layout` for this route's path and returns its `Built` value.
    pub fn validate(&self, layout: &Layout, screen: &Screen) -> Result<Built, Vec<ScreenFault>> {
        let built = Built::of(screen);
        layout.validate_screen(&self.path, built.value())?;
        Ok(built)
    }

    /// Validates `screen` against `layout` for this route's path and returns its wire JSON.
    pub fn json(&self, layout: &Layout, screen: &Screen) -> Result<Value, Vec<ScreenFault>> {
        self.validate(layout, screen).map(|b| b.value().clone())
    }
}
