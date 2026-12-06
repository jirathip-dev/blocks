use blocks::theme::LabelRole;
use blocks::Section;
use egui::{Button, RichText, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Section>> = Some(draw);

fn draw(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let open = b.fold.as_ref().map(|f| f.open);
    if let Some(h) = &b.header {
        let plain = look.label(LabelRole::Section, h);
        let key = h.split(' ').next().unwrap_or_default();
        let said = cx.art.word(key).map_or(plain.clone(), |w| format!("{w} · {plain}"));
        match open {
            None => {
                bidi::label(ui, RichText::new(said).color(look.mute(ui)));
            }
            Some(open) => {
                let mark = if open { "▾" } else { "▸" };
                let text = RichText::new(format!("{mark} {said}")).color(look.mute(ui));
                let head = Button::new(bidi::text(ui, text)).frame(false);
                if act::press(ui, cx, Some("fold"), head) {
                    let values = [("open".to_string(), Value::Bool(!open))].into_iter().collect();
                    act::send(cx, "fold", values);
                }
            }
        }
    }
    if open == Some(false) {
        return;
    }
    cx.blocks(ui, &b.blocks);
    if let Some(f) = &b.footer {
        bidi::para(ui, RichText::new(f).small().color(look.mute(ui)));
    }
}
