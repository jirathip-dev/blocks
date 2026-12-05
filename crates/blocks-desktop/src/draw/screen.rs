use blocks::{Block, Screen};
use egui::{RichText, Ui};

use crate::bidi;
use crate::menu;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Screen>> = Some(draw);

fn draw(b: &Screen, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(t) = &b.title {
        bidi::label(ui, RichText::new(t).heading().color(cx.look.fg(ui)));
    }
    let acts = b.actions.as_deref().unwrap_or_default();
    if !acts.is_empty() {
        ui.horizontal_wrapped(|ui| {
            for a in acts {
                menu::act(ui, cx, a);
            }
        });
    }
    let all = b.blocks.as_deref().unwrap_or_default();
    let aside = |x: &&Block| matches!(x, Block::Section(s) if s.side == Some(true));
    let (side, main): (Vec<&Block>, Vec<&Block>) = all.iter().partition(aside);
    if b.focus == Some(true) || side.is_empty() || main.is_empty() {
        return cx.blocks(ui, all);
    }
    let read: Vec<Block> = main.into_iter().chain(side).cloned().collect();
    cx.blocks(ui, &read);
}
