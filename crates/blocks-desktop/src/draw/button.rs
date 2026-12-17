use blocks_core::theme::{Buttons, LabelRole};
use blocks_core::{Button, ButtonStyle, Tone};
use egui::{pos2, vec2, AtomExt, Button as Press, Color32, CornerRadius, Response, RichText, Stroke, Ui};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::kbd::{self, KbdTone};
use crate::menu;

pub(super) const DRAW: Option<Draw<Button>> = Some(draw);

fn base_radius(cx: &Cx<'_>) -> CornerRadius {
    if cx.look.buttons() == Buttons::Pill {
        CornerRadius::same(255)
    } else {
        cx.look.radius()
    }
}

fn draw(b: &Button, ui: &mut Ui, cx: &mut Cx<'_>) {
    let menu_items = b.menu.as_deref().unwrap_or_default();
    let has_act = b.action.is_some() || b.tap.is_some();
    if !menu_items.is_empty() && !has_act {
        let base = base_radius(cx);
        let corner = cx.joined.map_or(base, |(f, l)| kbd::corner_for(base, f, l));
        let keys = b.kbd.as_deref().unwrap_or_default();
        let press = styled(b, ui, cx, corner, true, cx.joined.is_some());
        let r = menu::acts_resp(ui, cx, &b.label, press, None, menu_items);
        finish(b, ui, cx, &r, corner, keys);
        act::hinted(ui, r, b.hint.as_deref());
        return;
    }
    if !menu_items.is_empty() && has_act {
        draw_split(b, menu_items, ui, cx);
        return;
    }
    let tap = b.tap.as_ref();
    let action = tap.map_or(b.action.as_deref(), |t| t.action.as_deref());
    let (key, on) = (cx.me, cx.on);
    let base = base_radius(cx);
    let corner = cx.joined.map_or(base, |(f, l)| kbd::corner_for(base, f, l));
    let keys = b.kbd.as_deref().unwrap_or_default();
    let r = act::pressed(ui, cx, key, on, action, styled(b, ui, cx, corner, false, cx.joined.is_some()));
    finish(b, ui, cx, &r, corner, keys);
    if !act::hinted(ui, r, b.hint.as_deref()).clicked() {
        return;
    }
    match (tap, &b.action) {
        (Some(t), _) => act::tap(ui, cx, t),
        (None, Some(a)) => act::send(cx, a, act::with_form(cx, b.values.as_ref(), b.form.as_deref())),
        (None, None) => {}
    }
}

fn draw_split(b: &Button, items: &[blocks_core::Act], ui: &mut Ui, cx: &mut Cx<'_>) {
    let base = base_radius(cx);
    let (first_corner, last_corner) = split_corners(base, cx.joined);
    let tap = b.tap.as_ref();
    let action = tap.map_or(b.action.as_deref(), |t| t.action.as_deref());
    let (key, on) = (cx.me, cx.on);
    let keys = b.kbd.as_deref().unwrap_or_default();
    let filled_primary = b.style == Some(ButtonStyle::Primary) && (cx.desktop.is_some() || cx.look.buttons() != Buttons::Plain);
    let draw_frame = cx.joined.is_none() && !filled_primary && b.style != Some(ButtonStyle::Plain);
    let no_stroke = cx.joined.is_some() || draw_frame;
    let mut focus_target: Option<(egui::Rect, CornerRadius)> = None;
    let group = ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = 0.0;
        let room = ui.available_width() - chevron_width(ui);
        let r1 = ui
            .scope(|ui| {
                ui.set_max_width(room.max(0.0));
                ui.style_mut().wrap_mode = Some(egui::TextWrapMode::Wrap);
                act::pressed(ui, cx, key, on, action, styled(b, ui, cx, first_corner, false, no_stroke))
            })
            .inner;
        finish(b, ui, cx, &r1, first_corner, keys);
        if r1.has_focus() {
            focus_target = Some((r1.rect, first_corner));
        }
        let div_color = if filled_primary {
            cx.look.bg(ui).gamma_multiply(0.28)
        } else {
            cx.look.edge(ui)
        };
        let said = format!("{} {}", cx.art.word("more").unwrap_or("More"), b.label);
        let chev = split_trigger(b, ui, cx, last_corner, no_stroke);
        let r2 = menu::acts_resp(ui, cx, "menu", chev, Some(&said), items);
        if r2.has_focus() {
            focus_target = Some((r2.rect, last_corner));
        }
        ui.painter()
            .vline(r2.rect.left(), r1.rect.y_range(), Stroke::new(1.0, div_color));
        act::hinted(ui, r1, b.hint.as_deref()).clicked()
    });
    if draw_frame {
        ui.painter().rect_stroke(
            group.response.rect,
            base,
            Stroke::new(1.0, cx.look.edge(ui)),
            egui::StrokeKind::Inside,
        );
    }
    if let Some((rect, rad)) = focus_target {
        if cx.joined.is_some() {
            cx.joined_focus = Some((rect, rad));
        } else {
            kbd::focus_ring(ui, cx, rect, rad);
        }
    }
    if group.inner {
        fire(b, ui, cx);
    }
}

fn split_corners(base: CornerRadius, joined: Option<(bool, bool)>) -> (CornerRadius, CornerRadius) {
    let (first, last) = joined.unwrap_or((true, true));
    (kbd::corner_for(base, first, false), kbd::corner_for(base, false, last))
}

fn fire(b: &Button, ui: &mut Ui, cx: &mut Cx<'_>) {
    match (b.tap.as_ref(), &b.action) {
        (Some(t), _) => act::tap(ui, cx, t),
        (None, Some(a)) => act::send(cx, a, act::with_form(cx, b.values.as_ref(), b.form.as_deref())),
        (None, None) => {}
    }
}

fn finish(b: &Button, ui: &Ui, cx: &mut Cx<'_>, r: &Response, corner: CornerRadius, keys: &[String]) {
    if !keys.is_empty() {
        let tone = match &b.style {
            Some(ButtonStyle::Primary) if (cx.desktop.is_some() || cx.look.buttons() != Buttons::Plain) => KbdTone::Primary,
            Some(ButtonStyle::Destructive) => KbdTone::Destructive,
            _ => KbdTone::Plain,
        };
        let pad = ui.spacing().button_padding.x;
        kbd::paint_caps_right(ui, cx, pos2(r.rect.right() - pad, r.rect.center().y), keys, tone);
    }
    if let Some(p) = b.pressed {
        ui.ctx().accesskit_node_builder(r.id, |n| {
            n.set_toggled(if p {
                egui::accesskit::Toggled::True
            } else {
                egui::accesskit::Toggled::False
            });
        });
    }
    if cx.joined.is_some() && r.has_focus() {
        cx.joined_focus = Some((r.rect, corner));
    }
}

fn chevron_width(ui: &Ui) -> f32 {
    let chev = act::glyph("chevron-down").unwrap_or("▾");
    let font = egui::TextStyle::Button.resolve(ui.style());
    let glyph = ui.fonts_mut(|f| f.layout_no_wrap(chev.to_owned(), font, Color32::PLACEHOLDER).size().x);
    (glyph + 2.0 * ui.spacing().button_padding.x).max(ui.spacing().interact_size.y)
}

fn split_trigger<'a>(b: &Button, ui: &Ui, cx: &Cx<'_>, corner: CornerRadius, no_stroke: bool) -> Press<'a> {
    let look = cx.look;
    let buttons = look.buttons();
    let chev = act::glyph("chevron-down").unwrap_or("▾");
    let press = match &b.style {
        Some(ButtonStyle::Primary) if cx.desktop.is_none() && buttons == Buttons::Plain => {
            Press::new(bidi::text(ui, RichText::new(chev).color(look.lead(ui))))
                .fill(Color32::TRANSPARENT)
                .stroke(Stroke::NONE)
        }
        Some(ButtonStyle::Primary) => Press::new(bidi::text(ui, RichText::new(chev).color(look.bg(ui))))
            .fill(look.lead(ui))
            .stroke(Stroke::NONE),
        Some(ButtonStyle::Destructive) => {
            Press::new(bidi::text(ui, RichText::new(chev).color(look.tone(ui, Some(&Tone::Bad)))))
        }
        Some(ButtonStyle::Plain) => Press::new(bidi::text(ui, RichText::new(chev).color(look.mute(ui))))
            .fill(Color32::TRANSPARENT)
            .stroke(Stroke::NONE),
        None | Some(ButtonStyle::Other(_)) => Press::new(bidi::text(ui, chev)),
    };
    let press = if no_stroke { press.stroke(Stroke::NONE) } else { press };
    press.corner_radius(corner)
}

fn press_with<'a>(ui: &Ui, text: RichText, kw: f32) -> Press<'a> {
    let label = bidi::text(ui, text);
    if kw > 0.0 {
        Press::new((label, "".atom_size(vec2(kw + 6.0, 0.0))))
    } else {
        Press::new(label)
    }
}

fn styled<'a>(b: &Button, ui: &Ui, cx: &Cx<'_>, corner: CornerRadius, chevron: bool, no_stroke: bool) -> Press<'a> {
    let look = cx.look;
    let buttons = look.buttons();
    let active = b.pressed == Some(true);
    let kw = kbd::caps_width(ui, b.kbd.as_deref().unwrap_or_default());
    let base_label = look.label(LabelRole::Button, &b.label);
    let mut shown = match b.icon.as_deref().and_then(act::glyph) {
        Some(g) => format!("{g} {base_label}"),
        None => base_label,
    };
    if chevron {
        let chev = act::glyph("chevron-down").unwrap_or("▾");
        shown = format!("{shown} {chev}");
    }
    let mut text = RichText::new(shown);
    let press = match &b.style {
        Some(ButtonStyle::Primary) if cx.desktop.is_none() && buttons == Buttons::Plain => {
            text = text.color(look.lead(ui));
            press_with(ui, text, kw).fill(Color32::TRANSPARENT).stroke(Stroke::NONE)
        }
        Some(ButtonStyle::Primary) => {
            text = text.color(look.bg(ui)).strong();
            press_with(ui, text, kw).fill(look.lead(ui)).stroke(Stroke::NONE)
        }
        Some(ButtonStyle::Destructive) => {
            text = text.color(look.tone(ui, Some(&Tone::Bad)));
            if active {
                text = text.strong();
            }
            let p = press_with(ui, text, kw);
            if active { p.fill(look.edge(ui)) } else { p }
        }
        Some(ButtonStyle::Plain) => {
            text = text.color(if active { look.fg(ui) } else { look.mute(ui) });
            if active {
                text = text.strong();
            }
            let p = press_with(ui, text, kw).stroke(Stroke::NONE);
            p.fill(if active { look.edge(ui) } else { Color32::TRANSPARENT })
        }
        None | Some(ButtonStyle::Other(_)) => {
            if active {
                text = text.strong().color(look.fg(ui));
            }
            let p = press_with(ui, text, kw);
            if active { p.fill(look.edge(ui)) } else { p }
        }
    };
    let press = if no_stroke { press.stroke(Stroke::NONE) } else { press };
    press.corner_radius(corner)
}
