use blocks::{Prose, Text, TextStyle};
use egui::{RichText, Ui};

use super::prose;
use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Text>> = Some(draw);

fn draw(b: &Text, ui: &mut Ui, cx: &mut Cx<'_>) {
    let tone = cx.look.tone(ui, b.tone.as_ref());
    let foot = b.style == Some(TextStyle::Footnote);
    if let Some(md) = &b.markdown {
        let body = if foot { egui::TextStyle::Small } else { egui::TextStyle::Body };
        ui.scope(|ui| {
            ui.visuals_mut().override_text_color = Some(tone);
            prose::parts(&Prose::read(md), b.id.as_deref(), &body, false, ui, cx);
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
