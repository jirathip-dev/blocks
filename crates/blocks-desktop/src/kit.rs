use std::rc::Rc;

use blocks_core::AppBlock;
use egui::Ui;

use crate::art::{Art, Plain};
use crate::island::{Clash, Extensions, Island, Out, Styled};
use crate::look::Look;
use crate::picture::Pictures;

/// What an app hands every pass: its look, its art, its pictures and one bundle of its and its packages' views.
#[derive(Clone)]
pub struct Kit {
    pub(crate) desktop: Option<crate::Desktop>,
    pub(crate) look: Look,
    pub(crate) terminal_drawer: bool,
    pub(crate) art: Rc<dyn Art>,
    pub(crate) apps: Extensions,
    pub(crate) pictures: Option<Pictures>,
}

impl Default for Kit {
    fn default() -> Self {
        Self::new(Look::default())
    }
}

impl Kit {
    /// A kit that draws with `look`, no art and no extensions.
    pub fn new(look: Look) -> Self {
        Self {
            desktop: None,
            look,
            terminal_drawer: false,
            art: Rc::new(Plain),
            apps: Extensions::default(),
            pictures: None,
        }
    }

    /// Opt into desktop dialog and pane presentation for this stage.
    #[must_use]
    pub fn desktop(self, desktop: crate::Desktop) -> Self {
        Self {
            desktop: Some(desktop),
            ..self
        }
    }

    /// Use a dedicated bounded stage with no outer padding and fit its live terminal to the remaining space.
    #[must_use]
    pub fn terminal_drawer(self) -> Self {
        Self {
            terminal_drawer: true,
            ..self
        }
    }

    /// The kit with `art` for figures and words.
    #[must_use]
    pub fn art(self, art: impl Art + 'static) -> Self {
        Self {
            art: Rc::new(art),
            ..self
        }
    }

    /// The kit with `pictures`; without them every picture draws its label.
    #[must_use]
    pub fn pictures(self, pictures: Pictures) -> Self {
        Self {
            pictures: Some(pictures),
            ..self
        }
    }

    /// The kit drawing `ext`'s kinds, islands and wraps, in place of the ones it had.
    #[must_use]
    pub fn extensions(self, ext: Extensions) -> Self {
        Self { apps: ext, ..self }
    }

    /// The kinds the kit has views for, as `check`, `lint` and `gate` take them.
    #[must_use]
    pub fn names(&self) -> &blocks_core::Extensions {
        self.apps.names()
    }

    /// The kit with `draw` for the app's own kind `name`; a core kind's name or one it has is refused.
    #[deprecated(note = "use `Kit::extensions` with `Extensions::kind`; goes at 4.0")]
    pub fn kind(self, name: &str, draw: impl Fn(&mut Ui, &AppBlock, &mut Out<'_>) + 'static) -> Result<Self, Clash> {
        let apps = self.apps.kind(name, draw).map_err(|_| Clash { kind: name.into() })?;
        Ok(Self { apps, ..self })
    }

    /// The kit with `make` for the island `name`; an island it has already keeps its first maker.
    #[must_use]
    #[deprecated(note = "use `Kit::extensions` with `Extensions::island`; goes at 4.0")]
    pub fn island<I: Island + 'static>(self, name: &str, make: impl Fn() -> Box<I> + 'static) -> Self {
        let apps = self
            .apps
            .clone()
            .island(name, make)
            .unwrap_or_else(|_| self.apps.clone());
        Self { apps, ..self }
    }

    /// The kit with `wrap` around every drawn block of `kind`, core or the app's.
    #[must_use]
    #[deprecated(note = "use `Kit::extensions` with `Extensions::wrap`; goes at 4.0")]
    pub fn wrap(self, kind: &str, wrap: impl Fn(&mut Ui, &Styled<'_>, &mut dyn FnMut(&mut Ui)) + 'static) -> Self {
        let apps = self.apps.wrap(kind, wrap);
        Self { apps, ..self }
    }
}
