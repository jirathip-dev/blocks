use blocks_core::{Num, NumberField};
use egui::accesskit::Role;
use egui::{vec2, Align2, Button, Key, Response, RichText, Ui, WidgetInfo};
use serde_json::Value;

use crate::bidi;
use crate::cx::Cx;

fn read(held: &Value) -> Option<f64> {
    match held {
        Value::Number(n) => n.as_f64(),
        Value::String(s) => s.trim().parse().ok(),
        _ => None,
    }
}

fn wire(f: &NumberField, n: Option<f64>) -> Value {
    n.and_then(|n| serde_json::from_str(&f.shown(n)).ok()).unwrap_or(Value::Null)
}

fn cap(ui: &mut Ui, f: &NumberField, up: bool, on: bool) -> bool {
    let (glyph, k) = if up { ("+", "numInc") } else { ("−", "numDec") };
    let side = ui.spacing().interact_size.y.max(30.0);
    let r = ui.add_enabled(on, Button::new(bidi::text(ui, glyph)).min_size(vec2(side, side)));
    let name = super::word(k).replace("{label}", f.label.as_deref().unwrap_or(&f.name));
    r.widget_info(|| WidgetInfo::labeled(Role::Button, on, &name));
    r.clicked()
}

fn keyed(ui: &Ui, f: &NumberField, n: f64) -> Option<f64> {
    let times = ui.input(|i| if i.modifiers.shift { 10.0 } else { 1.0 });
    let pressed = |k: Key| ui.input(|i| i.key_pressed(k));
    let end = |e: &Option<Num>| e.as_ref().map(Num::get);
    if pressed(Key::ArrowUp) {
        Some(f.stepped(n, times))
    } else if pressed(Key::ArrowDown) {
        Some(f.stepped(n, -times))
    } else if pressed(Key::Home) {
        end(&f.min)
    } else if pressed(Key::End) {
        end(&f.max)
    } else {
        None
    }
}

pub(super) fn number(f: &NumberField, held: &Value, ui: &mut Ui, cx: &mut Cx<'_>, on: bool) -> (Response, Value) {
    let now = read(held).or_else(|| f.value.as_ref().map(Num::get));
    let id = ui.scope_id().with(("number", &f.name));
    let on = on && f.disabled != Some(true);
    let edits = on && f.read_only != Some(true);
    let base = now.unwrap_or_else(|| f.min.as_ref().map_or(0.0, Num::get));
    let mut text = ui.data(|d| d.get_temp::<String>(id)).unwrap_or_else(|| now.map(|n| f.shown(n)).unwrap_or_default());
    let mute = cx.look.mute(ui);
    let mut next = None;
    let r = ui
        .horizontal(|ui| {
            if cap(ui, f, false, edits && f.can(base, false)) {
                next = Some(f.stepped(base, -1.0));
            }
            if let Some(p) = f.prefix.as_deref() {
                bidi::label(ui, RichText::new(p).color(mute));
            }
            let room = if f.suffix.is_some() { 120.0 } else { 80.0 };
            let wide = (ui.available_width() - room).max(48.0);
            let hint = bidi::text(ui, f.placeholder.as_deref().unwrap_or_default());
            let r = bidi::edit(ui, &mut text, on, |e| {
                e.desired_width(wide).align(Align2::RIGHT_CENTER).hint_text(hint).interactive(edits)
            });
            if let Some(s) = f.suffix.as_deref() {
                bidi::label(ui, RichText::new(s).color(mute));
            }
            if cap(ui, f, true, edits && f.can(base, true)) {
                next = Some(f.stepped(base, 1.0));
            }
            r
        })
        .inner;
    cx.rec.field(&f.name, r.rect, on);
    if r.has_focus() {
        next = next.or_else(|| keyed(ui, f, base));
    }
    let done = r.lost_focus() || (r.has_focus() && ui.input(|i| i.key_pressed(Key::Enter)));
    if done && next.is_none() {
        let typed = text.trim();
        next = if typed.is_empty() { None } else { Some(typed.parse().map_or(base, |n| f.clamp(n))) };
        if typed.is_empty() {
            ui.data_mut(|d| d.remove::<String>(id));
            let mut r = r;
            r.mark_changed();
            return (r, Value::Null);
        }
    }
    let mut r = r;
    match next {
        Some(n) => {
            ui.data_mut(|d| d.remove::<String>(id));
            r.mark_changed();
            (r, wire(f, Some(n)))
        }
        None if r.has_focus() => {
            ui.data_mut(|d| d.insert_temp(id, text));
            (r, wire(f, now))
        }
        None => (r, wire(f, now)),
    }
}
