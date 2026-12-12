use blocks::{Button, ButtonStyle, Tone};
use egui::{Button as Press, Color32, RichText, Stroke, Ui};

use crate::bidi;
use crate::act;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Button>> = Some(draw);

fn draw(b: &Button, ui: &mut Ui, cx: &mut Cx<'_>) {
    let tap = b.tap.as_ref();
    let action = tap.map_or(b.action.as_deref(), |t| t.action.as_deref());
    let (key, on) = (cx.me, cx.on);
    let r = act::pressed(ui, cx, key, on, action, styled(b, ui, cx));
    if !act::hinted(ui, r, b.hint.as_deref()).clicked() {
        return;
    }
    match (tap, &b.action) {
        (Some(t), _) => act::tap(ui, cx, t),
        (None, Some(a)) => act::send(cx, a, act::with_form(cx, b.values.as_ref(), b.form.as_deref())),
        (None, None) => {}
    }
}

fn styled<'a>(b: &Button, ui: &Ui, cx: &Cx<'_>) -> Press<'a> {
    let look = cx.look;
    match &b.style {
        Some(ButtonStyle::Primary) => {
            let text = RichText::new(&b.label).color(Color32::WHITE);
            Press::new(bidi::text(ui, text)).fill(look.link(ui)).stroke(Stroke::NONE)
        }
        Some(ButtonStyle::Destructive) => {
            let text = RichText::new(&b.label).color(look.tone(ui, Some(&Tone::Bad)));
            Press::new(bidi::text(ui, text))
        }
        Some(ButtonStyle::Plain) => {
            let text = RichText::new(&b.label).color(look.mute(ui));
            Press::new(bidi::text(ui, text)).fill(Color32::TRANSPARENT).stroke(Stroke::NONE)
        }
        None | Some(ButtonStyle::Other(_)) => Press::new(bidi::text(ui, &b.label)),
    }
}
