use std::time::Duration;

use blocks_core::{ColourField, Field, Fields, Form, Num, SecretField, SliderField, TickField};
use egui::epaint::MarginF32;
use egui::style::StyleModifier;
use egui::{
    vec2, Align, Button, Checkbox, ComboBox, Layout, Rect, Response, RichText, Slider, TextStyle,
    TextWrapMode, Ui, UiBuilder,
};
use serde_json::Value;

use crate::{act, bidi};
use crate::cx::{Cx, Draw};

mod calendar;
mod cascade;
mod combo;
mod group;
mod number;

pub(super) const DRAW: Option<Draw<Form>> = Some(draw);

macro_rules! each {
    ($f:expr, $x:ident => $e:expr) => {
        match $f {
            Field::Text($x) => $e,
            Field::Toggle($x) => $e,
            Field::Picker($x) => $e,
            Field::Secret($x) => $e,
            Field::Search($x) => $e,
            Field::Upload($x) => $e,
            Field::Scan($x) => $e,
            Field::Slider($x) => $e,
            Field::Tick($x) => $e,
            Field::Date($x) => $e,
            Field::Time($x) => $e,
            Field::Colour($x) => $e,
            Field::Signature($x) => $e,
            Field::Number($x) => $e,
            Field::Cascader($x) => $e,
            Field::Other($x) => $e,
        }
    };
}

fn blank(v: &Value) -> bool {
    match v {
        Value::Null | Value::Bool(false) => true,
        Value::String(s) => s.trim().is_empty(),
        _ => false,
    }
}

const COPIED: f64 = 1.5;
const PICKER_WIDTH: f32 = 260.0;
const PICKER_HEIGHT: f32 = 280.0;

pub(super) fn word(k: &str) -> &'static str {
    Field::WORDS.iter().flat_map(|w| w.iter()).find(|w| w.0 == k).map_or("", |w| w.1)
}

fn room(ui: &Ui, pairs: &[[&str; 2]]) -> f32 {
    let pad = ui.spacing().button_padding.x * 2.0 + ui.spacing().item_spacing.x;
    let wide = |k: &str| {
        let text = bidi::text(ui, RichText::new(word(k)).small());
        text.into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Small).size().x
    };
    pairs.iter().map(|[a, b]| wide(a).max(wide(b)) + pad).sum::<f32>() + ui.spacing().item_spacing.x
}

fn trailing(pad: f32) -> MarginF32 {
    MarginF32 {
        left: 4.0,
        right: pad,
        top: 4.0,
        bottom: 4.0,
    }
}

fn trail(ui: &mut Ui, at: Rect, key: &str, value: &str, eye: Option<bool>) -> bool {
    let id = ui.scope_id().with(("copied", key));
    let now = ui.input(|i| i.time);
    let since = ui.data(|d| d.get_temp::<f64>(id)).map(|t| now - t).filter(|s| (0.0..COPIED).contains(s));
    if let Some(s) = since {
        ui.ctx().request_repaint_after(Duration::from_secs_f64(COPIED - s));
    }
    let flat = |ui: &Ui, k: &str| Button::new(bidi::text(ui, RichText::new(word(k)).small())).frame(false);
    let place = UiBuilder::new().max_rect(at).layout(Layout::right_to_left(Align::Center));
    ui.scope_builder(place, |ui| {
        ui.add_space(4.0);
        if ui.add(flat(ui, if since.is_some() { "copied" } else { "copy" })).clicked() {
            ui.ctx().copy_text(value.to_owned());
            ui.data_mut(|d| d.insert_temp(id, now));
            ui.ctx().request_repaint_after(Duration::from_secs_f64(COPIED));
        }
        eye.is_some_and(|open| ui.add(flat(ui, if open { "conceal" } else { "reveal" })).clicked())
    })
    .inner
}

pub(super) fn hush(ui: &mut Ui, cx: &mut Cx<'_>, key: &str, on: bool, hint: &str, pad: f32) -> (Response, String) {
    let id = ui.scope_id().with(("hush", key));
    let mut text: String = ui.data_mut(|d| d.get_temp(id)).unwrap_or_default();
    let (hint, wide) = (bidi::text(ui, hint), ui.available_width());
    let r = bidi::hidden(ui, &mut text, on, |e| {
        let e = e.hint_text(hint).desired_width(wide);
        if pad > 0.0 {
            e.margin(trailing(pad))
        } else {
            e
        }
    });
    cx.rec.field(key, r.rect, on);
    ui.data_mut(|d| d.insert_temp(id, text.clone()));
    (r, text)
}

pub(super) fn forget(ui: &Ui, key: &str) {
    ui.data_mut(|d| d.remove::<String>(ui.scope_id().with(("hush", key))));
}

fn bad_note<'a>(f: &'a Field, cx: &'a Cx<'_>) -> Option<&'a str> {
    let name = f.name();
    let edited = cx.held(name).is_some_and(|v| !v.is_null());
    let error = each!(f, x => x.error.as_deref());
    error.or_else(|| cx.say(name).filter(|_| edited))
}

fn note(f: &Field, ui: &Ui, cx: &Cx<'_>) -> Option<RichText> {
    let look = cx.look;
    if let Some(e) = bad_note(f, cx) {
        return Some(RichText::new(e).color(look.tone(ui, Some(&blocks_core::Tone::Bad))));
    }
    if let Some(t) = f.default_note(cx.held(f.name()), cx.locale()) {
        return Some(RichText::new(t).color(look.tone(ui, Some(&blocks_core::Tone::Warn))));
    }
    let (was, doc) = each!(f, x => (x.was.as_deref(), x.doc.as_deref()));
    was.map(|w| format!("was {w}"))
        .or_else(|| doc.map(String::from))
        .map(|t| RichText::new(t).color(look.mute(ui)))
}

pub(super) fn warn_scope<R>(ui: &mut Ui, amber: Option<egui::Color32>, draw: impl FnOnce(&mut Ui) -> R) -> R {
    let Some(amber) = amber else {
        return draw(ui);
    };
    ui.scope(|ui| {
        let s = ui.style_mut();
        s.visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0, amber);
        s.visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.5, amber);
        s.visuals.widgets.active.bg_stroke = egui::Stroke::new(1.5, amber);
        s.visuals.selection.stroke = egui::Stroke::new(1.5, amber);
        s.visuals.override_text_color = Some(amber);
        draw(ui)
    })
    .inner
}

pub(super) struct AffixBox<'a> {
    pub(super) name: &'a str,
    pub(super) prefix: Option<&'a blocks_core::Affix>,
    pub(super) suffix: Option<&'a blocks_core::Affix>,
    pub(super) hide_kbd: bool,
    pub(super) reserve: f32,
    pub(super) on: bool,
    pub(super) amber: Option<egui::Color32>,
    pub(super) bad: bool,
}

pub(super) fn affix_frame(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    spec: &AffixBox<'_>,
    draw_edit: impl FnOnce(&mut Ui, f32) -> Response,
) -> (Response, Rect) {
    let wide = ui.available_width();
    let stroke_color = if spec.bad {
        cx.look.tone(ui, Some(&blocks_core::Tone::Bad))
    } else if let Some(a) = spec.amber {
        a
    } else {
        cx.look.edge(ui)
    };
    let frame_id = ui.scope_id().with(("affix-focus", spec.name));
    let was_focused: bool = ui.data(|d| d.get_temp(frame_id)).unwrap_or(false);
    let stroke = if was_focused {
        egui::Stroke::new(crate::look::RING, cx.look.link(ui))
    } else {
        egui::Stroke::new(1.0, stroke_color)
    };
    let variant = cx.desktop.and_then(|d| d.profile.inputs);
    let quiet = matches!(variant, Some(crate::InputStyle::Minimal | crate::InputStyle::Filled));
    let stroke = if quiet && !was_focused && !spec.bad && spec.amber.is_none() { egui::Stroke::NONE } else { stroke };
    let fill = if variant == Some(crate::InputStyle::Minimal) { egui::Color32::TRANSPARENT } else { cx.look.card(ui) };
    let framed = egui::Frame::NONE
        .fill(fill)
        .stroke(stroke)
        .corner_radius(cx.look.radius())
        .inner_margin(egui::Margin::symmetric(8, 4))
        .show(ui, |ui| {
            ui.set_width((wide - 20.0).max(0.0));
            ui.horizontal(|ui| {
                if let Some(p) = spec.prefix {
                    crate::kbd::paint_affix(ui, cx, p, false);
                }
                let gap = ui.spacing().item_spacing.x;
                let suf_w = spec
                    .suffix
                    .map_or(0.0, |s| crate::kbd::affix_width(ui, s, spec.hide_kbd) + gap + 8.0);
                let edit_w = (ui.available_width() - (spec.reserve + suf_w)).max(24.0);
                let r = draw_edit(ui, edit_w);
                if let Some(s) = spec.suffix {
                    crate::kbd::paint_affix(ui, cx, s, spec.hide_kbd);
                }
                r
            })
            .inner
        });
    let r = framed.inner;
    let focused = r.has_focus();
    if focused != was_focused {
        ui.data_mut(|d| d.insert_temp(frame_id, focused));
        ui.ctx().request_repaint();
    }
    cx.rec.field(spec.name, framed.response.rect, spec.on);
    (r, framed.response.rect)
}

fn input_frame(ui: &Ui, cx: &Cx<'_>, inset: egui::Margin) -> Option<egui::Frame> {
    let inputs = cx.desktop.and_then(|d| d.profile.inputs)?;
    let frame = egui::Frame::new().inner_margin(inset).corner_radius(cx.look.control_radius());
    Some(match inputs {
        crate::InputStyle::Minimal => frame,
        crate::InputStyle::Filled => frame.fill(cx.look.card(ui)),
        crate::InputStyle::Outlined => frame.fill(cx.look.card(ui)).stroke(egui::Stroke::new(1.0, cx.look.edge(ui))),
    })
}

fn plain_input(
    f: &Field,
    mut v: String,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    on: bool,
    amber: Option<egui::Color32>,
    bad: bool,
) -> (Response, Value) {
    let name = f.name();
    let (hint, prefix, suffix) = match f {
        Field::Text(t) => (t.placeholder.as_deref(), t.prefix.as_ref(), t.suffix.as_ref()),
        Field::Search(t) => (t.placeholder.as_deref(), t.prefix.as_ref(), t.suffix.as_ref()),
        _ => (None, None, None),
    };
    let (hint, wide) = (bidi::text(ui, hint.unwrap_or_default()), ui.available_width());
    let search = matches!(f, Field::Search(_));
    let copy = (matches!(f, Field::Text(_)) && f.locked() && !v.is_empty()).then(|| room(ui, &[["copy", "copied"]]));
    let shown = v.clone();
    if prefix.is_some() || suffix.is_some() {
        let hide_kbd = search && !v.is_empty();
        let show_suffix = suffix.filter(|s| !(hide_kbd && crate::kbd::affix_kbd_only(s)));
        let spec = AffixBox {
            name,
            prefix,
            suffix: show_suffix,
            hide_kbd,
            reserve: copy.unwrap_or(0.0),
            on,
            amber,
            bad,
        };
        let (r, rect) = affix_frame(ui, cx, &spec, |ui, edit_w| {
            warn_scope(ui, amber, |ui| {
                bidi::edit(ui, &mut v, on, |e| e.frame(egui::Frame::NONE).hint_text(hint).desired_width(edit_w))
            })
        });
        if copy.is_some() {
            trail(ui, rect, name, &shown, None);
        }
        return (r, Value::from(v));
    }
    let inset = if search {
        egui::Margin { left: 28, right: 6, top: 4, bottom: 4 }
    } else {
        copy.map_or(egui::Margin::symmetric(8, 4), |pad| trailing(pad).into())
    };
    let framed = input_frame(ui, cx, inset).filter(|_| !bad && amber.is_none());
    let r = warn_scope(ui, amber, |ui| {
        bidi::edit(ui, &mut v, on, |e| {
            let e = e.hint_text(hint).desired_width(wide);
            let e = if let Some(frame) = framed { e.frame(frame) } else { e };
            match copy {
                _ if search => e.margin(inset),
                Some(pad) => e.margin(trailing(pad)),
                None if cx.desktop.is_some() => e.margin(egui::Margin::from(crate::look::RISE * 0.75)),
                None => e,
            }
        })
    });
    if search {
        magnifier(ui, &r, cx);
    }
    if copy.is_some() {
        trail(ui, r.rect, name, &shown, None);
    }
    cx.rec.field(name, r.rect, on);
    (r, Value::from(v))
}

fn input(f: &Field, ui: &mut Ui, cx: &mut Cx<'_>, on: bool, inline: bool, filled: &mut bool) -> (Response, Value) {
    let name = f.name();
    let held = cx.held(name).unwrap_or(&Value::Null);
    let changed = f.is_changed(cx.held(name));
    let bad = bad_note(f, cx).is_some();
    let warn = changed && !bad;
    let amber = warn.then(|| cx.look.tone(ui, Some(&blocks_core::Tone::Warn)));
    let text = held.as_str().map_or_else(|| if held.is_null() { String::new() } else { held.to_string() }, String::from);
    let (r, v) = match f {
        Field::Toggle(t) => toggle_row(t, held, ui, cx, on, inline, (changed, warn)),
        Field::Picker(p) if p.searched() => warn_scope(ui, amber, |ui| combo::picker(p, held, ui, cx, on)),
        Field::Picker(p) => picker_input(p, name, &text, ui, cx, on, warn),
        Field::Text(t) if t.code.is_some_and(|n| n > 0) => {
            let (r, v, done) = combo::code(t, t.code.unwrap_or(1), held, ui, cx, on, (warn, bad));
            *filled = done;
            (r, v)
        }
        Field::Text(t) if t.currency.is_some() => combo::money(t, held, ui, cx, on, amber, bad),
        Field::Date(d) if d.range == Some(true) => warn_scope(ui, amber, |ui| combo::range(d, &text, ui, cx, on)),
        Field::Secret(s) => warn_scope(ui, amber, |ui| secret(s, ui, cx, on, amber, bad)),
        Field::Slider(s) => slider(s, held, ui, cx, on, warn),
        Field::Tick(t) => tick(t, held, ui, cx, on, warn),
        Field::Colour(c) => colour(c, &text, ui, cx, on),
        Field::Number(n) => warn_scope(ui, amber, |ui| number::number(n, held, ui, cx, on)),
        Field::Cascader(c) => warn_scope(ui, amber, |ui| cascade::cascader(c, held, ui, cx, on)),
        Field::Text(_)
        | Field::Search(_)
        | Field::Upload(_)
        | Field::Scan(_)
        | Field::Date(_)
        | Field::Time(_)
        | Field::Signature(_)
        | Field::Other(_) => plain_input(f, text, ui, cx, on, amber, bad),
    };
    if changed {
        let desc = f
            .default_note(cx.held(name), cx.locale())
            .unwrap_or_else(|| cx.locale().word("changed").to_owned());
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_description(desc));
    }
    if r.changed() && !matches!(f, Field::Secret(_)) {
        act::pick(cx, name, v.clone());
    }
    (r, v)
}

pub(super) fn search(s: &blocks_core::SearchField, ui: &mut Ui, cx: &mut Cx<'_>) {
    let mut filled = false;
    input(&Field::Search(s.clone()), ui, cx, true, false, &mut filled);
}

fn toggle_control(ui: &mut Ui, cx: &Cx<'_>, as_check: bool, v: &mut bool, on: bool, warn: bool) -> Response {
    if !as_check {
        return toggle_switch(ui, cx, v, on, warn);
    }
    if !warn {
        return ui.add_enabled(on, Checkbox::without_text(v));
    }
    let amber = cx.look.tone(ui, Some(&blocks_core::Tone::Warn));
    ui.scope(|ui| {
        let s = ui.style_mut();
        s.visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0, amber);
        s.visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.5, amber);
        s.visuals.widgets.active.bg_stroke = egui::Stroke::new(1.5, amber);
        s.visuals.widgets.inactive.fg_stroke.color = amber;
        s.visuals.widgets.hovered.fg_stroke.color = amber;
        s.visuals.widgets.active.fg_stroke.color = amber;
        ui.add_enabled(on, Checkbox::without_text(v))
    })
    .inner
}

fn toggle_row(
    t: &blocks_core::ToggleField,
    held: &Value,
    ui: &mut Ui,
    cx: &Cx<'_>,
    on: bool,
    inline: bool,
    (changed, warn): (bool, bool),
) -> (Response, Value) {
    let mut v = held.as_bool().unwrap_or_default();
    let as_check = t.look == Some(blocks_core::ToggleLook::Check);
    let text = t.label.as_deref().unwrap_or(&t.name);
    if inline {
        bidi::label(ui, RichText::new(text).color(cx.look.fg(ui)));
        if changed {
            super::row::changed_dot(ui, cx);
        }
        if let Some(l) = &t.badge {
            super::card::pill(l, ui, cx);
        }
        return (toggle_control(ui, cx, as_check, &mut v, on, warn), Value::Bool(v));
    }
    let r = ui
        .horizontal(|ui| {
            ui.set_min_width(ui.available_width());
            ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
                let r = toggle_control(ui, cx, as_check, &mut v, on, warn);
                ui.with_layout(Layout::top_down(Align::Min), |ui| {
                    ui.set_width(ui.available_width().max(0.0));
                    ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
                    label_with_badge(text, t.badge.as_ref(), changed, ui, cx);
                });
                r
            })
            .inner
        })
        .inner;
    (r, Value::Bool(v))
}

fn picker_input(
    p: &blocks_core::PickerField,
    name: &str,
    text: &str,
    ui: &mut Ui,
    cx: &Cx<'_>,
    on: bool,
    warn: bool,
) -> (Response, Value) {
    let mut v = text.to_owned();
    let cur = text.to_owned();
    let opts = p.options.iter().flatten().filter(|o| o.as_str() != text);
    let opts: Vec<&String> = std::iter::once(&cur).chain(opts).filter(|o| !o.is_empty()).collect();
    let popup = StyleModifier::from(ui.style().as_ref().clone());
    let selected = bidi::text(ui, text);
    let r = ui.scope(|ui| {
        if warn {
            let amber = cx.look.tone(ui, Some(&blocks_core::Tone::Warn));
            let s = ui.style_mut();
            s.visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0, amber);
            s.visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.5, amber);
            s.visuals.widgets.active.bg_stroke = egui::Stroke::new(1.5, amber);
            s.visuals.override_text_color = Some(amber);
        }
        ui.add_enabled_ui(on, |ui| {
            let c = ComboBox::from_id_salt(name)
                .selected_text(selected)
                .popup_style(popup)
                .truncate()
                .width(ui.available_width().min(PICKER_WIDTH))
                .height(PICKER_HEIGHT);
            c.show_ui(ui, |ui| {
                for o in opts {
                    let t = bidi::text(ui, o);
                    ui.selectable_value(&mut v, o.clone(), t);
                }
            })
        })
    });
    let mut r = r.inner.inner.response;
    if p.clear == Some(true) && !text.is_empty() {
        let x = ui.add_enabled(on, Button::new(bidi::text(ui, "✕")).small());
        if x.clicked() {
            v.clear();
        }
        r = r.union(x);
    }
    if v != text {
        r.mark_changed();
    }
    (r, Value::from(v))
}

fn colour(c: &ColourField, text: &str, ui: &mut Ui, cx: &Cx<'_>, on: bool) -> (Response, Value) {
    let now = if text.is_empty() { c.value.as_ref().map(blocks_core::SeriesHue::name).unwrap_or_default() } else { text.to_owned() };
    let mut v = now.clone();
    let side = ui.spacing().interact_size.y;
    let r = ui.horizontal_wrapped(|ui| {
        let mut all = None::<Response>;
        for (k, name) in c.swatches() {
            let sense = if on { egui::Sense::click() } else { egui::Sense::hover() };
            let (rect, r) = ui.allocate_exact_size(vec2(side, side), sense);
            let picked = name == now;
            r.widget_info(|| egui::WidgetInfo::selected(egui::Role::RadioButton, on, picked, &name));
            ui.painter().circle_filled(rect.center(), side * 0.4, cx.look.cat(ui, k));
            if picked {
                ui.painter().circle_stroke(rect.center(), side * 0.48, egui::Stroke::new(2.0, cx.look.fg(ui)));
            }
            if r.clicked() {
                v.clone_from(&name);
            }
            all = Some(match all {
                Some(a) => a.union(r),
                None => r,
            });
        }
        all
    });
    let mut r = r.inner.unwrap_or(r.response);
    if v != now {
        r.mark_changed();
    }
    (r, Value::from(v))
}

fn toggle_switch(ui: &mut Ui, cx: &Cx<'_>, on_val: &mut bool, enabled: bool, warn: bool) -> Response {
    let size = vec2(36.0, 20.0);
    let sense = if enabled { egui::Sense::click() } else { egui::Sense::hover() };
    let (rect, mut r) = ui.allocate_exact_size(size, sense);
    if enabled && r.clicked() {
        *on_val = !*on_val;
        r.mark_changed();
    }
    if enabled {
        r = r.on_hover_cursor(egui::CursorIcon::PointingHand);
    }
    r.widget_info(|| egui::WidgetInfo::selected(egui::Role::Switch, enabled, *on_val, ""));
    let amber = cx.look.tone(ui, Some(&blocks_core::Tone::Warn));
    let fill = if *on_val {
        if warn { amber } else { cx.look.link(ui) }
    } else {
        cx.look.edge(ui)
    };
    let radius = egui::CornerRadius::same(10);
    ui.painter().rect_filled(rect, radius, fill);
    if warn && !*on_val {
        ui.painter()
            .rect_stroke(rect, radius, egui::Stroke::new(1.0, amber), egui::StrokeKind::Inside);
    }
    let knob_x = if *on_val { rect.right() - 10.0 } else { rect.left() + 10.0 };
    ui.painter()
        .circle_filled(egui::pos2(knob_x, rect.center().y), 7.5, egui::Color32::WHITE);
    r
}

fn magnifier(ui: &Ui, r: &Response, cx: &Cx<'_>) {
    let ink = egui::Stroke::new(1.4, cx.look.mute(ui));
    let c = r.rect.left_center() + vec2(13.0, -1.0);
    ui.painter().circle_stroke(c, 4.5, ink);
    ui.painter().line_segment([c + vec2(3.3, 3.3), c + vec2(6.5, 6.5)], ink);
}

fn slider(s: &SliderField, held: &Value, ui: &mut Ui, cx: &Cx<'_>, on: bool, warn: bool) -> (Response, Value) {
    let mut v = held.as_f64().unwrap_or_else(|| s.start());
    let ink = if warn { cx.look.tone(ui, Some(&blocks_core::Tone::Warn)) } else { cx.look.fg(ui) };
    bidi::para(ui, RichText::new(s.said(v)).color(ink));
    let step = s.step.as_ref().map_or(1.0, Num::get);
    let r = ui.scope(|ui| {
        if warn {
            let amber = cx.look.tone(ui, Some(&blocks_core::Tone::Warn));
            let st = ui.style_mut();
            st.visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0, amber);
            st.visuals.widgets.inactive.fg_stroke.color = amber;
            st.visuals.widgets.hovered.fg_stroke.color = amber;
            st.visuals.widgets.active.fg_stroke.color = amber;
            st.visuals.selection.bg_fill = amber;
        }
        let bar = Slider::new(&mut v, s.min.get()..=s.max.get()).step_by(step).show_value(false);
        ui.add_enabled(on, bar)
    });
    (r.inner, serde_json::from_str(&SliderField::number(v)).unwrap_or_default())
}

fn tick(t: &TickField, held: &Value, ui: &mut Ui, cx: &mut Cx<'_>, on: bool, warn: bool) -> (Response, Value) {
    let mut ticked = *held != Value::Bool(false);
    let start = || t.value.as_ref().and_then(|v| serde_json::to_value(v).ok()).unwrap_or_default();
    let shown = if ticked { held.clone() } else { start() };
    let mut text = shown.as_str().map_or_else(|| if shown.is_null() { String::new() } else { shown.to_string() }, String::from);
    let look = cx.look;
    let r = ui.horizontal(|ui| {
        let r = toggle_control(ui, cx, true, &mut ticked, on, warn);
        let wide = ui.spacing().interact_size.x * 2.0;
        let title = ui.vertical(|ui| {
            ui.set_width((ui.available_width() - wide).max(0.0));
            ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
            label_with_badge(t.label.as_deref().unwrap_or(&t.name), t.badge.as_ref(), false, ui, cx);
            if let Some(sub) = &t.subtitle {
                bidi::para(ui, RichText::new(sub).color(look.mute(ui)));
            }
        });
        let hint = bidi::text(ui, t.placeholder.as_deref().unwrap_or_default());
        let amber = warn.then(|| look.tone(ui, Some(&blocks_core::Tone::Warn)));
        let e = warn_scope(ui, amber, |ui| {
            bidi::edit(ui, &mut text, on && ticked, |e| e.hint_text(hint).desired_width(wide))
        });
        cx.rec.field(&t.name, e.rect, on && ticked);
        title.response.union(r).union(e)
    });
    let v = if ticked { Value::from(text) } else { Value::Bool(false) };
    (r.inner, v)
}

fn secret(
    s: &SecretField,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    on: bool,
    amber: Option<egui::Color32>,
    bad: bool,
) -> (Response, Value) {
    let own = |k: &str| SecretField::WORDS.iter().find(|w| w.0 == k).map_or("", |w| w.1);
    let kept = s.value.as_deref().filter(|v| s.set == Some(true) && s.reveal == Some(true) && !v.is_empty());
    let id = ui.scope_id().with(("reveal", &s.name));
    let open = ui.data(|d| d.get_temp(id)).unwrap_or(false);
    let hint = match kept {
        Some(v) if open => v.to_owned(),
        Some(v) => "•".repeat(v.chars().count()),
        None if s.set == Some(true) => own("set").to_owned(),
        None => s.placeholder.clone().unwrap_or_else(|| own("unset").to_owned()),
    };
    let pad = kept.map_or(0.0, |_| room(ui, &[["copy", "copied"], ["reveal", "conceal"]]));
    if s.prefix.is_some() || s.suffix.is_some() {
        let hush_id = ui.scope_id().with(("hush", &s.name));
        let mut text: String = ui.data_mut(|d| d.get_temp(hush_id)).unwrap_or_default();
        let spec = AffixBox {
            name: &s.name,
            prefix: s.prefix.as_ref(),
            suffix: s.suffix.as_ref(),
            hide_kbd: false,
            reserve: pad,
            on,
            amber,
            bad,
        };
        let (r, rect) = affix_frame(ui, cx, &spec, |ui, edit_w| {
            let hint_text = bidi::text(ui, &hint);
            bidi::hidden(ui, &mut text, on, |e| {
                e.frame(egui::Frame::NONE).hint_text(hint_text).desired_width(edit_w)
            })
        });
        ui.data_mut(|d| d.insert_temp(hush_id, text.clone()));
        if kept.is_some_and(|v| trail(ui, rect, &s.name, v, Some(open))) {
            ui.data_mut(|d| d.insert_temp(id, !open));
        }
        return (r, if text.is_empty() { Value::Null } else { Value::from(text) });
    }
    let (r, text) = hush(ui, cx, &s.name, on, &hint, pad);
    if kept.is_some_and(|v| trail(ui, r.rect, &s.name, v, Some(open))) {
        ui.data_mut(|d| d.insert_temp(id, !open));
    }
    (r, if text.is_empty() { Value::Null } else { Value::from(text) })
}

fn label_with_badge(text: &str, badge: Option<&blocks_core::Label>, changed: bool, ui: &mut Ui, cx: &Cx<'_>) {
    let label = RichText::new(text).color(cx.look.fg(ui));
    let Some(l) = badge else {
        if changed {
            ui.horizontal(|ui| {
                bidi::label(ui, label);
                super::row::changed_dot(ui, cx);
            });
        } else {
            bidi::label(ui, label);
        }
        return;
    };
    let shown = crate::text::shown(&l.text, cx.values(), cx.now);
    let pill = match l.glyph.as_deref().filter(|g| !g.is_empty()) {
        Some(g) => format!("{g} {shown}"),
        None => shown,
    };
    let mut rt = RichText::new(pill).small();
    if l.mono == Some(true) {
        rt = rt.monospace();
    }
    let lw = bidi::text(ui, label.clone())
        .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body)
        .size()
        .x
        + if changed { 10.0 } else { 0.0 };
    let pw = bidi::text(ui, rt)
        .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Small)
        .size()
        .x
        + 16.0;
    if lw + ui.spacing().item_spacing.x + pw <= ui.available_width() {
        ui.horizontal(|ui| {
            bidi::label(ui, label);
            if changed {
                super::row::changed_dot(ui, cx);
            }
            super::card::pill(l, ui, cx);
        });
    } else {
        if changed {
            ui.horizontal(|ui| {
                bidi::label(ui, label);
                super::row::changed_dot(ui, cx);
            });
        } else {
            bidi::label(ui, label);
        }
        super::card::pill(l, ui, cx);
    }
}

fn draw(b: &Form, ui: &mut Ui, cx: &mut Cx<'_>) {
    let checked = b.all_fields().any(|f| cx.say(f.name()).is_some());
    let open = if checked || b.submit.is_some() { cx.up } else { cx.on };
    let empty = b.fields.is_empty() && b.groups.as_deref().is_none_or(<[_]>::is_empty);
    if empty && b.submit.is_none() {
        ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
    }
    let live = b.action.as_deref().filter(|_| b.submit.is_none() && b.autosave.is_none());
    let pending_id = ui.scope_id().with("code-auto-submit");
    let pending = ui.data_mut(|d| d.remove_temp::<bool>(pending_id)).unwrap_or_default();
    let mut values = Fields::new();
    let mut auto_submit = false;
    if b.inline == Some(true) {
        ui.horizontal_wrapped(|ui| field_list(&b.fields, true, ui, cx, open, live, &mut values, &mut auto_submit));
    } else {
        field_list(&b.fields, false, ui, cx, open, live, &mut values, &mut auto_submit);
    }
    for g in b.groups.iter().flatten() {
        group::draw(g, ui, cx, open, live, &mut values, |list, ui, cx, values| {
            field_list(list, false, ui, cx, open, live, values, &mut auto_submit);
        });
    }
    if let Some(a) = &b.autosave {
        super::save::save(a, values.clone(), ui, cx);
    }
    let Some(s) = &b.submit else { return };
    if auto_submit {
        ui.data_mut(|d| d.insert_temp(pending_id, true));
        ui.ctx().request_repaint();
    }
    let held = b.all_fields().any(|f| match f {
        Field::Tick(t) => t.holds(cx.held(&t.name).unwrap_or(&Value::Null)),
        _ => false,
    });
    let on = cx.on && s.off != Some(true) && !held;
    let pressed = if cx.desktop.is_some() {
        let size = egui::vec2(ui.available_width(), ui.spacing().interact_size.y);
        let layout = Layout::right_to_left(Align::Center).with_main_wrap(true);
        ui.allocate_ui_with_layout(size, layout, |ui| {
            let text = egui::RichText::new(&s.label).strong().color(cx.look.bg(ui));
            let label = Button::new(bidi::text(ui, text)).fill(cx.look.lead(ui)).stroke(egui::Stroke::NONE);
            let hit = act::press_as(ui, cx, cx.me, on, Some(&s.action), label);
            if let Some(a) = &b.beside {
                act::act(ui, cx, a);
            }
            hit
        }).inner
    } else {
        let label = Button::new(bidi::text(ui, &s.label));
        act::press_as(ui, cx, cx.me, on, Some(&s.action), label)
    };
    if (pressed || (on && pending)) && (s.empty == Some(true) || !values.values().all(blank)) {
        b.all_fields().for_each(|f| forget(ui, f.name()));
        let mut all = s.values.clone().unwrap_or_default();
        all.extend(values);
        act::send(cx, &s.action, all);
    }
    if let Some(a) = b.beside.as_ref().filter(|_| cx.desktop.is_none()) {
        act::act(ui, cx, a);
    }
}

fn cell(f: &Field, ui: &mut Ui, cx: &mut Cx<'_>, on: bool, inline: bool, filled: &mut bool) -> (Response, Value) {
    let skip_label = matches!(f, Field::Tick(_) | Field::Toggle(_))
        || matches!(f, Field::Search(s) if s.label.as_deref().is_none_or(str::is_empty));
    if !skip_label {
        label_with_badge(f.label(), each!(f, x => x.badge.as_ref()), false, ui, cx);
    }
    let (r, v) = input(f, ui, cx, on, inline, filled);
    if let Some(n) = note(f, ui, cx) {
        bidi::para(ui, n);
    }
    (r, v)
}

fn inline_cell(
    f: &Field,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    on: bool,
    edge: f32,
    filled: &mut bool,
) -> (Response, Value) {
    let name = f.name();
    let (id, row_id) = (ui.scope_id().with(("inline", name)), ui.scope_id().with(("inline row", name)));
    let (wide, row): (f32, f32) = ui.data(|d| (d.get_temp(id).unwrap_or_default(), d.get_temp(row_id).unwrap_or_default()));
    if wide > edge - ui.cursor().min.x {
        ui.end_row();
    }
    let full = edge - ui.max_rect().left();
    let stacked = row > full;
    let mut draw = |ui: &mut Ui, cx: &mut Cx<'_>| {
        if each!(f, x => x.divider) == Some(true) {
            ui.separator();
        }
        cell(f, ui, cx, on, true, filled)
    };
    let cell = if stacked {
        ui.vertical(|ui| {
            ui.set_max_width(full);
            draw(ui, cx)
        })
    } else {
        ui.horizontal(|ui| draw(ui, cx))
    };
    let now = cell.response.rect.width();
    if (now - wide).abs() > 0.5 || (!stacked && (now - row).abs() > 0.5) {
        ui.data_mut(|d| {
            d.insert_temp(id, now);
            if !stacked {
                d.insert_temp(row_id, now);
            }
        });
        ui.ctx().request_repaint();
    }
    cell.inner
}

#[allow(clippy::too_many_arguments, reason = "form fields share inline flag, live action, values, and code auto-submit")]
fn field_list(
    list: &[Field],
    inline: bool,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    open: bool,
    live: Option<&str>,
    values: &mut Fields,
    auto_submit: &mut bool,
) {
    let edge = ui.max_rect().right();
    for f in list {
        let name = f.name();
        if cx.hidden(name) {
            continue;
        }
        let on = open && !cx.off(name);
        let mut filled = false;
        let (r, v) = if inline {
            inline_cell(f, ui, cx, on, edge, &mut filled)
        } else {
            cell(f, ui, cx, on, false, &mut filled)
        };
        if filled {
            *auto_submit = true;
        }
        let typed = !matches!(f, Field::Toggle(_) | Field::Picker(_) | Field::Slider(_) | Field::Colour(_));
        if let Some(me) = cx.me.filter(|_| typed) {
            cx.rec.field(me, r.rect, open);
        }
        let commit = match f {
            Field::Text(t) if t.code.is_some_and(|n| n > 0) => filled,
            Field::Slider(_) => r.drag_stopped() || (r.changed() && !r.dragged()),
            Field::Tick(_) => r.lost_focus() || (r.changed() && !r.has_focus()),
            Field::Search(_) => r.changed(),
            _ if typed => r.lost_focus(),
            _ => r.changed(),
        };
        let sends_blank = matches!(f, Field::Tick(_) | Field::Search(_) | Field::Toggle(_))
            || matches!(f, Field::Picker(p) if p.clear == Some(true));
        if let Some(a) = live.filter(|_| commit && (sends_blank || !blank(&v))) {
            forget(ui, name);
            act::send(cx, a, Fields::from_iter([(name.to_owned(), v.clone())]));
        }
        if !v.is_null() {
            values.insert(name.into(), v);
        }
    }
}
