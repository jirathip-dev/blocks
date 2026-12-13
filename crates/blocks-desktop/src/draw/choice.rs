use blocks::{Choice, Picked};
use egui::{vec2, Button, RichText, Ui};
use serde_json::Value;

use crate::bidi;
use crate::act;
use crate::cx::{Cx, Draw};
use crate::look::TAP;
use crate::picture::{Crop, Fit, Frame, Have, Size};
use crate::text::age;

pub(super) const DRAW: Option<Draw<Choice>> = Some(draw);

fn draw(b: &Choice, ui: &mut Ui, cx: &mut Cx<'_>) {
    super::settle::or(ui, cx, b.settled.as_ref(), b.id.as_deref(), |ui, cx| full(b, ui, cx));
}

fn full(b: &Choice, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(name) = b.name.as_deref().filter(|_| !b.tiled()) {
        return super::chips::draw(b, name, ui, cx);
    }
    let look = cx.look;
    if let Some(q) = &b.question {
        bidi::label(ui, RichText::new(q).strong().color(look.fg(ui)));
    }
    let selected = match &b.selected {
        Some(Picked::One(v)) => Some(v),
        Some(Picked::Many(all)) => all.first(),
        None => None,
    };
    let mut opts: Vec<_> = b.options.iter().collect();
    opts.sort_by_key(|o| Some(&o.value) != b.recommended.as_ref());
    ui.horizontal_wrapped(|ui| {
        for o in opts {
            let best = Some(&o.value) == b.recommended.as_ref();
            let label = if best { format!("{} · recommended", o.label) } else { o.label.clone() };
            let text = bidi::text(ui, label);
            let tile = Frame {
                size: Size::Exact(vec2(2.0 * TAP, 2.0 * TAP)),
                fit: Fit::Thumb,
                crop: Crop::Cover,
            };
            let have = o.src.as_deref().map_or(Have::Missing, |src| cx.have(ui, src, &tile));
            let size = tile.room(&have, ui.available_width());
            let pick = match (have, &selected) {
                (Have::Ready(t), Some(s)) => Button::selectable(**s == o.value, (tile.image(t, size), text)),
                (Have::Ready(t), None) => Button::new((tile.image(t, size), text)),
                (Have::Loading, Some(s)) => Button::selectable(**s == o.value, text).fill(look.card(ui)).min_size(size),
                (Have::Loading, None) => Button::new(text).fill(look.card(ui)).min_size(size),
                (Have::Missing, Some(s)) => Button::selectable(**s == o.value, text),
                (Have::Missing, None) => Button::new(text),
            };
            let tap = o.tap.as_ref();
            if !act::press(ui, cx, tap.map_or(b.action.as_deref(), |t| t.action.as_deref()), pick) {
                continue;
            }
            if let Some(t) = tap {
                act::tap(ui, cx, t);
            } else if let Some(a) = &b.action {
                let mut values = b.values.clone().unwrap_or_default();
                values.extend(o.values.clone().unwrap_or_default());
                values.insert(b.name.clone().unwrap_or_else(|| "choice".into()), o.value.clone().into());
                act::send(cx, a, values);
            }
        }
    });
    if let Some(d) = &b.default {
        let t = blocks::Time {
            until: Some(d.until.clone()),
            label: d.label.clone(),
            since: None,
        };
        bidi::label(ui, RichText::new(age(&t, cx.now)).color(look.mute(ui)));
    }
    other(b, ui, cx);
}

fn other(b: &Choice, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(other) = &b.other else { return };
    let id = ui.scope_id().with("other");
    let mut text: String = ui.data_mut(|d| d.get_temp(id)).unwrap_or_default();
    let sent = ui.horizontal(|ui| {
        let hint = bidi::text(ui, other.placeholder.as_deref().unwrap_or("other…"));
        bidi::edit(ui, &mut text, cx.on, |e| e.hint_text(hint));
        act::press(ui, cx, b.action.as_deref(), Button::new("send")) && !text.trim().is_empty()
    });
    if let Some(a) = b.action.as_deref().filter(|_| sent.inner) {
        let mut values = b.values.clone().unwrap_or_default();
        values.insert("choice".into(), other.r#for.clone().unwrap_or_default().into());
        values.insert("other".into(), Value::from(std::mem::take(&mut text)));
        act::send(cx, a, values);
    }
    ui.data_mut(|d| d.insert_temp(id, text));
}
