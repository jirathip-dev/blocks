use blocks_core::{Choice, ChoiceLayout, ChoiceOption, ChoiceStyle, Picked};
use egui::{vec2, Button, RichText, Ui};
use serde_json::Value;

use crate::bidi;
use crate::act;
use crate::cx::{Cx, Draw};
use crate::look::TAP;
use crate::picture::{Crop, Fit, Frame, Have, Size};
use crate::text::{age, shown};

pub(super) const DRAW: Option<Draw<Choice>> = Some(draw);

fn draw(b: &Choice, ui: &mut Ui, cx: &mut Cx<'_>) {
    super::settle::or(ui, cx, b.settled.as_ref(), b.id.as_deref(), |ui, cx| full(b, ui, cx));
}

fn full(b: &Choice, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.style == Some(ChoiceStyle::FollowUp) {
        return super::chips::follow_up(b, ui, cx);
    }
    let rich = |o: &ChoiceOption| o.icon.is_some() || o.subtitle.is_some() || o.badge.is_some();
    let carded = !b.tiled() && (b.layout == Some(ChoiceLayout::Cards) || b.options.iter().any(rich));
    if let Some(name) = b.name.as_deref().filter(|_| !b.tiled() && !carded) {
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
    if carded {
        cards(b, ui, cx);
    } else {
        answers(b, selected, ui, cx);
    }
    if let Some(d) = &b.default {
        let t = blocks_core::Time {
            until: Some(d.until.clone()),
            label: d.label.clone(),
            since: None,
        };
        bidi::label(ui, RichText::new(age(&t, cx.now)).color(look.mute(ui)));
    }
    other(b, ui, cx);
}

fn cards(b: &Choice, ui: &mut Ui, cx: &mut Cx<'_>) {
    let picked: Vec<&str> = match &b.selected {
        Some(Picked::One(v)) => vec![v.as_str()],
        Some(Picked::Many(all)) => all.iter().map(String::as_str).collect(),
        None => vec![],
    };
    let gap = ui.spacing().item_spacing.x;
    let wide = ui.available_width() >= 600.0;
    let per = if wide { b.options.len().clamp(1, 3) } else { 1 };
    let n = f32::from(u8::try_from(per).unwrap_or(1));
    let width = (ui.available_width() - gap * (n - 1.0)) / n;
    ui.horizontal_wrapped(|ui| {
        for o in &b.options {
            let on = picked.contains(&o.value.as_str());
            let glyph = o.icon.as_deref().and_then(crate::art::icon_glyph);
            let mut head = glyph.map_or_else(|| o.label.clone(), |g| format!("{g} {}", o.label));
            if Some(&o.value) == b.recommended.as_ref() {
                head.push_str(" · Recommended");
            }
            if let Some(l) = &o.badge {
                head.push_str(&format!(" · {}", shown(&l.text, cx.values(), cx.now)));
            }
            let text = o.subtitle.as_ref().map_or_else(|| head.clone(), |s| format!("{head}\n{s}"));
            let mut card = Button::selectable(on, bidi::text(ui, text)).min_size(vec2(width, TAP));
            if let Some(t) = o.tone.as_ref().filter(|_| !on) {
                card = card.stroke(egui::Stroke::new(1.0, cx.look.tone(ui, Some(t))));
            }
            let tap = o.tap.as_ref();
            if !act::press(ui, cx, tap.map_or(b.action.as_deref(), |t| t.action.as_deref()), card) {
                continue;
            }
            if let Some(t) = tap {
                act::tap(ui, cx, t);
            } else if let Some(a) = &b.action {
                let mut values = b.values.clone().unwrap_or_default();
                values.extend(o.values.clone().unwrap_or_default());
                let pick = if b.multi == Some(true) {
                    let mut next: Vec<&str> = picked.iter().copied().filter(|v| *v != o.value).collect();
                    if !on {
                        next.push(&o.value);
                    }
                    Value::from(next)
                } else {
                    Value::from(o.value.clone())
                };
                values.insert(b.name.clone().unwrap_or_else(|| "choice".into()), pick);
                act::send(cx, a, values);
            }
        }
    });
}

fn answers(b: &Choice, selected: Option<&String>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let mut opts: Vec<_> = b.options.iter().collect();
    opts.sort_by_key(|o| Some(&o.value) != b.recommended.as_ref());
    if cx.desktop.is_some()
        && b.tiled() && ui.available_width() >= 144.0 && opts.iter().all(|o| o.src.is_some()) {
        return gallery(b, &opts, selected, ui, cx);
    }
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
            let pick = match (have, selected) {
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
            choose(b, o, ui, cx);
        }
    });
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

fn choose(b: &Choice, o: &ChoiceOption, ui: &Ui, cx: &mut Cx<'_>) {
    if let Some(t) = &o.tap {
        act::tap(ui, cx, t);
    } else if let Some(a) = &b.action {
        let mut values = b.values.clone().unwrap_or_default();
        values.extend(o.values.clone().unwrap_or_default());
        values.insert(
            b.name.clone().unwrap_or_else(|| "choice".into()),
            o.value.clone().into(),
        );
        act::send(cx, a, values);
    }
}

fn gallery(b: &Choice, options: &[&ChoiceOption], selected: Option<&String>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let gap = 12.0;
    let room = ui.available_width();
    let columns = ((room + gap) / 196.0).floor().clamp(1.0, 3.0);
    let width = ((room + gap) / columns - gap).floor().min(320.0);
    let height = (width * 0.58).round();
    ui.horizontal_wrapped(|ui| {
        ui.spacing_mut().item_spacing = vec2(gap, gap);
        for o in options {
            picture_option(b, o, selected.is_some_and(|s| s == &o.value), vec2(width, height), ui, cx);
        }
    });
}

fn picture_option(b: &Choice, o: &ChoiceOption, active: bool, size: egui::Vec2, ui: &mut Ui, cx: &mut Cx<'_>) {
    let (width, height) = (size.x, size.y);
    let label = if b.recommended.as_ref() == Some(&o.value) {
        format!("{} · recommended", o.label)
    } else {
        o.label.clone()
    };
    let tile = Frame {
        size: Size::Exact(vec2(width - 16.0, height)),
        fit: Fit::Full,
        crop: Crop::Contain,
    };
    let button = Button::new("").min_size(vec2(width, height + 42.0)).corner_radius(10);
    let action = o.tap.as_ref().map_or(b.action.as_deref(), |t| t.action.as_deref());
    let r = act::pressed(ui, cx, cx.me, cx.on, action, button);
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_label(label.as_str());
        n.set_selected(active);
    });
    let area = egui::Rect::from_min_size(r.rect.min + vec2(8.0, 8.0), vec2(width - 16.0, height));
    if let Some(src) = &o.src {
        let region = ui.new_child(egui::UiBuilder::new().max_rect(area));
        if let Have::Ready(texture) = cx.have(&region, src, &tile) {
            let dest = egui::Rect::from_center_size(
                area.center(),
                texture.size * (area.width() / texture.size.x).min(height / texture.size.y),
            );
            tile.image(texture, dest.size()).corner_radius(6).paint_at(ui, dest);
        }
    }
    let color = if active || r.hovered() {
        cx.look.fg(ui)
    } else {
        cx.look.mute(ui)
    };
    let galley = bidi::text(ui, label.clone()).into_galley(
        ui,
        Some(egui::TextWrapMode::Truncate),
        width - 16.0,
        egui::TextStyle::Body,
    );
    let pos = r.rect.center_bottom() - vec2(galley.size().x / 2.0, 17.0 + galley.size().y / 2.0);
    ui.painter().galley(pos, galley, color);
    if active {
        ui.painter().rect_stroke(
            r.rect,
            10,
            egui::Stroke::new(2.0, cx.look.link(ui)),
            egui::StrokeKind::Inside,
        );
    }
    if r.on_hover_text(label).clicked() {
        choose(b, o, ui, cx);
    }
}
