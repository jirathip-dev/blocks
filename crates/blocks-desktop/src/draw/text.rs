use blocks::{Text, TextStyle};
use egui::emath::Numeric;
use egui::{FontFamily, FontId, RichText, Ui};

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
    let px = |n: Option<&serde_json::Number>| n.and_then(serde_json::Number::as_f64).map(f32::from_f64);
    if let Some(top) = px(b.top.as_ref()).filter(|t| *t > 0.0) {
        ui.add_space(top);
    }
    let mut t = RichText::new(s).color(tone);
    if foot {
        t = t.small();
    }
    if let Some(size) = px(b.size.as_ref()).filter(|s| *s > 0.0) {
        t = t.size(size);
    }
    if b.font.as_deref() == Some("mono") {
        t = t.monospace();
    }
    if heavy(b.weight.as_deref()) {
        t = bold(ui, t);
    }
    if b.center == Some(true) {
        ui.vertical_centered(|ui| bidi::para(ui, t));
    } else {
        bidi::para(ui, t);
    }
}

fn heavy(weight: Option<&str>) -> bool {
    match weight {
        Some("bold" | "semibold" | "bolder") => true,
        Some(w) => w.parse::<u16>().is_ok_and(|n| n >= 600),
        None => false,
    }
}

fn bold_family(ui: &Ui) -> Option<FontFamily> {
    let family = FontFamily::Name(crate::BOLD_FAMILY.into());
    ui.ctx().fonts(|f| f.definitions().families.contains_key(&family)).then_some(family)
}

fn bold(ui: &Ui, t: RichText) -> RichText {
    match bold_family(ui) {
        Some(family) => t.family(family),
        None => t.strong(),
    }
}

pub(super) fn small_and_bold(ui: &Ui) -> (FontId, FontId) {
    let font = egui::TextStyle::Small.resolve(ui.style());
    let heavy = FontId { family: bold_family(ui).unwrap_or_else(|| font.family.clone()), ..font.clone() };
    (font, heavy)
}

#[cfg(test)]
mod tests {
    use super::heavy;

    #[test]
    fn weight_reads_names_and_numbers() {
        for w in ["bold", "semibold", "600", "700", "900"] {
            assert!(heavy(Some(w)), "{w}");
        }
        for w in ["normal", "500", "400", "light", ""] {
            assert!(!heavy(Some(w)), "{w}");
        }
        assert!(!heavy(None));
    }
}
