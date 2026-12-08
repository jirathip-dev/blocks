use blocks::Choice;
use egui::{vec2, Button, Ui};
use serde_json::Value;

use crate::bidi;
use crate::act;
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
            let chip = Button::selectable(on, bidi::text(ui, &o.label));
            if !act::press(ui, cx, b.action.as_deref(), chip) {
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
