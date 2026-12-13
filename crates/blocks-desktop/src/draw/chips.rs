use blocks::theme::LabelRole;
use blocks::Choice;
use egui::{vec2, Button, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Choice>> = super::choice::DRAW;

pub(super) fn draw(b: &Choice, name: &str, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.options.is_empty() {
        ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
    }
    let now = cx.value(name);
    ui.horizontal_wrapped(|ui| {
        for o in &b.options {
            let on = now == Some(o.value.as_str());
            let text = cx.look.label(LabelRole::Chip, &o.label);
            let label = if on { format!("✓ {text}") } else { text };
            let mut chip = Button::selectable(on, bidi::text(ui, label)).corner_radius(cx.look.pill_radius());
            let tone = o.tone.as_ref().map(|t| cx.look.tone(ui, Some(t)));
            if on {
                chip = chip
                    .fill(tone.map_or_else(|| cx.look.accent_tint(ui), |t| cx.look.tint(ui, t, 0.3)))
                    .stroke(egui::Stroke::new(1.0, tone.unwrap_or_else(|| cx.look.link(ui))));
            } else if let Some(t) = tone {
                chip = chip.stroke(egui::Stroke::new(1.0, t));
            }
            let picked = act::press(ui, cx, b.action.as_deref(), chip);
            for a in o.acts.iter().flatten() {
                act::act(ui, cx, a);
            }
            if !picked {
                continue;
            }
            act::pick(cx, name, o.value.as_str());
            if let Some(a) = &b.action {
                let mut values = b.values.clone().unwrap_or_default();
                values.extend(o.values.clone().unwrap_or_default());
                let picked = if b.multi == Some(true) { Value::from(vec![o.value.clone()]) } else { Value::from(o.value.clone()) };
                values.insert(name.into(), picked);
                act::send(cx, a, values);
            }
        }
    });
}
