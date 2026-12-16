use blocks_core::{Block, Fields};
use egui::{RichText, Ui};

use crate::bidi;
use crate::cx::Cx;

fn loose(f: &Fields) -> Vec<Block> {
    f.get("blocks")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default()
}

fn under(b: &Block) -> Vec<Block> {
    match b {
        Block::App(a) => loose(&a.more),
        _ => serde_json::to_value(b)
            .ok()
            .and_then(|v| v.get("blocks").cloned())
            .and_then(|v| serde_json::from_value(v).ok())
            .unwrap_or_default(),
    }
}

pub(crate) fn draw(b: &Block, name: &str, ui: &mut Ui, cx: &mut Cx<'_>) {
    let app = match b {
        Block::App(a) => a.fallback.as_ref(),
        _ => None,
    };
    let title = app.map_or(name, |f| f.title.as_str());
    let look = cx.look;
    bidi::label(ui, RichText::new(title).color(look.mute(ui)));
    if let Some(s) = app.and_then(|f| f.subtitle.as_deref()) {
        bidi::label(ui, RichText::new(s).color(look.mute(ui)));
    }
    cx.blocks(ui, &under(b));
}
