use std::rc::Rc;

use blocks_core::behave::{forms, lit, start, view};
use blocks_core::expr::{eval, Lit, State};
use blocks_core::tree::{expect, Node};
use blocks_core::{AppBlock, Block, Built};
use egui::{Frame, Ui};
use serde_json::Value;

use crate::act::{Did, Event};
use crate::art::{Art, Plain};
use crate::cx::{ids, Arrivals, Cx, Ground, Local, Scoped};
use crate::draw::{kinds, reopen};
use crate::drawn::{Drawn, Rec};
use crate::island::{Clash, Extensions, Island, Live, Out, Styled};
use crate::look::Look;
use crate::picture::{self, Pictures};

/// What an app hands every pass: its look, its art, its pictures and one bundle of its and its packages' views.
#[derive(Clone)]
pub struct Kit {
    look: Look,
    art: Rc<dyn Art>,
    apps: Extensions,
    pictures: Option<Pictures>,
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
            look,
            art: Rc::new(Plain),
            apps: Extensions::default(),
            pictures: None,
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

struct Held {
    block: Block,
    built: Built,
    plan: Node,
    local: Local,
}

/// One screen on this client: the screen, its local state and what the last pass drew.
#[derive(Default)]
pub struct Stage {
    held: Option<Held>,
    state: State,
    scoped: Scoped,
    drawn: Option<Drawn>,
    islands: Live,
    loading: usize,
    arrivals: Arrivals,
}

fn local(built: &Built, state: &State, scoped: &Scoped) -> Local {
    let v = view(built, state);
    let mut values: std::collections::BTreeMap<_, _> = state
        .iter()
        .filter_map(|(k, l)| match l {
            Lit::Str(s) => Some((k.clone(), s.clone())),
            _ => None,
        })
        .collect();
    values.extend(v.values);
    let held = state
        .iter()
        .map(|(k, l)| (k.clone(), serde_json::to_value(l).unwrap_or_default()))
        .collect();
    Local {
        values,
        off: v.disabled,
        acts: v.acts,
        held,
        forms: scoped.over(forms(built)),
        hidden: v.hidden,
        says: v.says,
    }
}

impl Stage {
    /// A screen or an op landed; `None` when the key closes.
    pub fn set(&mut self, screen: Option<&Block>) {
        let Some(b) = screen else {
            *self = Self::default();
            return;
        };
        let built = Built::new(serde_json::to_value(b).unwrap_or_default());
        self.arrivals.saw(built.value(), self.held.is_none());
        for (k, v) in start(&built) {
            self.state.entry(k).or_insert(v);
        }
        let plan = expect(&built, &kinds(), &self.state);
        let local = local(&built, &self.state, &self.scoped);
        if !self.islands.is_empty() {
            let mut kept = std::collections::BTreeSet::new();
            ids(&plan, &mut kept);
            self.islands.retain(|k, _| kept.contains(k));
        }
        self.held = Some(Held {
            block: b.clone(),
            built,
            plan,
            local,
        });
    }

    /// One pass: draws the screen into `ui` and gives back what the user did.
    pub fn show(&mut self, ui: &mut Ui, kit: &Kit, unix_now: f64) -> Vec<Event> {
        let Some(h) = &self.held else { return vec![] };
        ui.painter().rect_filled(ui.max_rect(), 0.0, kit.look.bg(ui));
        let mut rec = Rec::default();
        rec.islands = std::mem::take(&mut self.islands);
        let ground = Ground {
            look: &kit.look,
            art: kit.art.as_ref(),
            apps: &kit.apps,
            pictures: kit.pictures.as_ref(),
            local: &h.local,
            now: unix_now,
            arrivals: &self.arrivals,
        };
        let mut cx = Cx::new(ground, &mut rec, std::slice::from_ref(&h.plan));
        Frame::new().inner_margin(kit.look.margin()).show(ui, |ui| {
            kit.look.dress(ui);
            cx.block(ui, &h.block);
        });
        cx.full(ui);
        let tree = cx.done().into_iter().next();
        self.islands = std::mem::take(&mut rec.islands);
        let (drawn, did) = rec.done(tree.unwrap_or_else(|| h.plan.clone()));
        let screen = h.block.id().unwrap_or_default().to_owned();
        let own = matches!(h.block, Block::Screen(_)).then(|| screen.clone());
        self.drawn = Some(drawn);
        self.loading = picture::loading(ui.ctx());
        let (mut out, mut changed) = (vec![], false);
        for d in did {
            changed |= !matches!(d, Did::Event(_));
            match d {
                Did::Event(Event::Act(mut a)) => {
                    a.screen.clone_from(&screen);
                    if a.block.is_some() && a.block == own {
                        a.block = None;
                    }
                    out.push(Event::Act(a));
                }
                Did::Event(e) => out.push(e),
                Did::Set(sets) => {
                    for s in sets {
                        let to = eval(&s.to, &self.state);
                        self.scoped.set(&s.key, serde_json::to_value(&to).ok());
                        self.state.insert(s.key, to);
                    }
                }
                Did::Pill(open) => self.held.iter_mut().for_each(|h| h.built = reopen(&mut h.block, open)),
                Did::Pick(scope, name, value) => {
                    self.state.insert(name.clone(), lit(&Value::Null, &value));
                    self.scoped.pick(scope, name, value);
                }
            }
        }
        if let Some(h) = self.held.as_mut().filter(|_| changed) {
            h.plan = expect(&h.built, &kinds(), &self.state);
            h.local = local(&h.built, &self.state, &self.scoped);
            ui.ctx().request_repaint();
        }
        out
    }

    /// What the last pass drew.
    pub fn drawn(&self) -> Option<&Drawn> {
        self.drawn.as_ref()
    }

    /// How many pictures the last pass drew as placeholders.
    pub fn loading(&self) -> usize {
        self.loading
    }

    /// The screen's local state.
    pub fn state(&self) -> &State {
        &self.state
    }
}
