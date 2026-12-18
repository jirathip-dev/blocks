use blocks_core::behave::{forms, lit, start, view};
use blocks_core::expr::{eval, Lit, State};
use blocks_core::tree::{expect, Node};
use blocks_core::{Block, Built};
use egui::{Frame, Ui};
use serde_json::Value;

use crate::act::{Did, Event, Pending};
use crate::cx::{ids, Arrivals, Cx, Ground, Local, Scoped};
use crate::draw::{kinds, reopen};
use crate::drawn::{Drawn, Rec};
use crate::island::Live;
use crate::kit::Kit;
use crate::picture;

struct Held {
    block: Block,
    built: Built,
    plan: Node,
    local: Local,
}

/// One screen on this client: the screen, its local state and what the last pass drew.
#[derive(Default)]
pub struct Stage {
    asked: Option<Pending>,
    held: Option<Held>,
    state: State,
    scoped: Scoped,
    drawn: Option<Drawn>,
    islands: Live,
    loading: usize,
    arrivals: Arrivals,
    opened: Option<f64>,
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

fn page(ui: &mut Ui, kit: &Kit, block: &Block, opened: &mut Option<f64>, draw: impl FnOnce(&mut Ui)) {
    let dialog = kit.desktop.is_some() && matches!(block, Block::Modal(_));
    if !dialog {
        ui.painter().rect_filled(ui.max_rect(), 0.0, kit.look.bg(ui));
    }
    Frame::new()
        .inner_margin(if dialog || kit.terminal_drawer {
            0.0
        } else {
            kit.look.margin()
        })
        .show(ui, |ui| {
            kit.look.dress(ui);
            if kit.desktop.is_some() {
                crate::desktop::dress(ui, &kit.look);
                if dialog || kit.desktop.is_some_and(crate::Desktop::bounded) {
                    crate::desktop::enter(ui, opened);
                } else {
                    *opened = None;
                }
            }
            draw(ui);
        });
}

impl Stage {
    /// A screen or an op landed; `None` when the key closes.
    pub fn set(&mut self, screen: Option<&Block>) {
        let Some(b) = screen else {
            *self = Self::default();
            return;
        };
        let built = Built::new(serde_json::to_value(b).unwrap_or_default());
        if self.held.as_ref().is_some_and(|h| h.block.id() != b.id()) {
            self.asked = None;
        }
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
        let mut rec = Rec::default();
        rec.islands = std::mem::take(&mut self.islands);
        let ground = Ground {
            desktop: kit.desktop,
            icon_rail: false,
            look: &kit.look,
            terminal_drawer: kit.terminal_drawer,
            art: kit.art.as_ref(),
            apps: &kit.apps,
            pictures: kit.pictures.as_ref(),
            local: &h.local,
            now: unix_now,
            arrivals: &self.arrivals,
        };
        let mut cx = Cx::new(ground, &mut rec, std::slice::from_ref(&h.plan));
        page(ui, kit, &h.block, &mut self.opened, |ui| cx.block(ui, &h.block));
        cx.full(ui);
        Pending::hold(&mut self.asked, ui, &mut cx);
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
