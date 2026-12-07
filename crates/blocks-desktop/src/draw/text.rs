use blocks::{Text, TextStyle};
use egui::{RichText, Ui};

use super::prose;
use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Text>> = Some(draw);

fn draw(b: &Text, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(all) = &b.parts {
        let streaming = b.streaming == Some(true);
        if streaming {
            ui.ctx().accesskit_node_builder(ui.unique_id(), egui::accesskit::Node::set_busy);
        }
        return prose::parts(all, b.id.as_deref(), &egui::TextStyle::Body, streaming, ui, cx);
    }
    let tone = cx.look.tone(ui, b.tone.as_ref());
    let foot = b.style == Some(TextStyle::Footnote);
    if let Some(md) = &b.markdown {
        let body = if foot { egui::TextStyle::Small } else { egui::TextStyle::Body };
        ui.scope(|ui| {
            ui.visuals_mut().override_text_color = Some(tone);
            prose::parts(&Text::read(md), b.id.as_deref(), &body, false, ui, cx);
        });
        return;
    }
    let Some(s) = &b.text else {
        return;
    };
    let mut t = RichText::new(s).color(tone);
    if foot {
        t = t.small();
    }
    bidi::para(ui, t);
}
