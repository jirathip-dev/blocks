use blocks_core::theme::LabelRole;
use blocks_core::{Choice, ChoiceMode, ChoiceOption, Muted};
use egui::{vec2, Button, Id, RichText, ScrollArea, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Choice>> = super::choice::DRAW;

pub(super) const FILL: &str = "blocks-fill";

pub(super) fn draw(b: &Choice, name: &str, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(q) = &b.question {
        let label = RichText::new(q).strong().color(cx.look.fg(ui));
        if ui.available_width() >= 600.0 {
            ui.horizontal_top(|ui| {
                bidi::label(ui, label);
                ui.vertical(|ui| strip(b, name, ui, cx, options));
            });
            return;
        }
        bidi::label(ui, label);
    }
    strip(b, name, ui, cx, options);
}

pub(super) fn follow_up(b: &Choice, ui: &mut Ui, cx: &mut Cx<'_>) {
    strip(b, "follow-up", ui, cx, |b, _, ui, cx| {
        for o in &b.options {
            prompt(b, o, ui, cx);
        }
    });
}

fn strip(b: &Choice, name: &str, ui: &mut Ui, cx: &mut Cx<'_>, options: fn(&Choice, &str, &mut Ui, &mut Cx<'_>)) {
    if b.options.is_empty() {
        ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
    }
    if b.across == Some(true) {
        let shown = ScrollArea::horizontal()
            .id_salt(("chips", name))
            .show(ui, |ui| ui.horizontal(|ui| options(b, name, ui, cx)));
        let edges = super::fade::FadeEdges::compute(
            shown.state.clamped_offset().x,
            shown.inner_rect.width(),
            shown.content_size.x,
        );
        super::fade::paint_x(ui, shown.inner_rect, edges, cx.look.bg(ui));
        return;
    }
    ui.horizontal_wrapped(|ui| options(b, name, ui, cx));
}

fn options(b: &Choice, name: &str, ui: &mut Ui, cx: &mut Cx<'_>) {
    let now = cx.value(name);
    for o in &b.options {
        let on = now == Some(o.value.as_str());
        let text = cx.look.label(LabelRole::Chip, &o.label);
        if let Some(m) = &o.muted {
            muted(ui, cx, text, m);
            continue;
        }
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
            let picked = if b.multi == Some(true) {
                Value::from(vec![o.value.clone()])
            } else {
                Value::from(o.value.clone())
            };
            values.insert(name.into(), picked);
            act::send(cx, a, values);
        }
    }
}

fn muted(ui: &mut Ui, cx: &mut Cx<'_>, text: String, m: &Muted) {
    let ink = cx.look.mute(ui);
    let r = ui
        .scope(|ui| {
            ui.visuals_mut().override_text_color = Some(ink);
            ui.add(Button::new(bidi::text(ui, text)).corner_radius(cx.look.pill_radius()))
        })
        .inner;
    if let Some(t) = &m.tap {
        act::tapped(ui, cx, t, &r);
    }
}

fn prompt(b: &Choice, o: &ChoiceOption, ui: &mut Ui, cx: &mut Cx<'_>) {
    let glyph = o.icon.as_deref().and_then(crate::art::icon_glyph);
    let text = glyph.map_or_else(|| o.label.clone(), |g| format!("{g} {}", o.label));
    let mut pill = Button::new(bidi::text(ui, text)).corner_radius(cx.look.pill_radius());
    if let Some(t) = o.tone.as_ref().map(|t| cx.look.tone(ui, Some(t))) {
        pill = pill.fill(cx.look.tint(ui, t, 0.1)).stroke(egui::Stroke::new(1.0, t));
    }
    let fills = b.mode == Some(ChoiceMode::Fill);
    if !act::press(ui, cx, b.action.as_deref().filter(|_| !fills), pill) {
        return;
    }
    if fills {
        ui.data_mut(|m| m.insert_temp(Id::unique(FILL), o.value.clone()));
        return;
    }
    if let Some(a) = &b.action {
        let mut values = b.values.clone().unwrap_or_default();
        values.extend(o.values.clone().unwrap_or_default());
        values.insert(b.name.clone().unwrap_or_else(|| "choice".into()), Value::from(o.value.clone()));
        act::send(cx, a, values);
    }
}
