use std::collections::BTreeMap;

use std::f32::consts::{FRAC_PI_2, FRAC_PI_4};

use blocks_core::{Composer, ComposerChip, ComposerLook, Dictating, Fields, Queued};
use egui::emath::Numeric;
use egui::{
    vec2, Align, Button, Color32, CornerRadius, Frame, Key, Label, Layout, Margin, Response, RichText, Stroke,
    TextStyle, TextWrapMode, Ui,
};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{MARK, TAP};
use crate::menu;
use crate::picture::{Crop, Fit, Frame as PicFrame, Have, Size};
use crate::text::{clock, unix};

pub(super) const DRAW: Option<Draw<Composer>> = Some(draw);

const ENTER: f64 = 0.16;

#[derive(Clone, Default)]
struct Draft {
    text: String,
    edit: Option<u64>,
    picks: BTreeMap<String, String>,
    stopping: bool,
    composing: bool,
}

fn draw(b: &Composer, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let (Some(action), Some(target)) = (act(b, "row_drop"), b.id.as_deref()) {
        let area = ui.scope(|ui| content(b, ui, cx)).response;
        act::receive_row(ui, cx, &area, action, target);
    } else {
        content(b, ui, cx);
    }
}

fn content(b: &Composer, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("draft");
    let mut d: Draft = ui.data_mut(|m| m.get_temp(id)).unwrap_or_else(|| seeded(b));
    if let Some(t) = ui.data_mut(|m| m.remove_temp::<String>(egui::Id::unique(super::chips::FILL))) {
        d.text = t;
    }
    if b.working.is_none() {
        d.stopping = false;
    }
    if b.look == Some(ComposerLook::Pill) {
        if b.working.is_some() {
            working(b, &mut d, ui, cx);
        }
        for q in b.queued.as_deref().unwrap_or_default() {
            queued(b, q, &mut d, ui, cx);
        }
        pill_chips(b, &mut d, ui, cx);
        match &b.dictating {
            Some(on) => dictating(b, on, &d, ui, cx),
            None => pill(b, &mut d, ui, cx),
        }
    } else {
        let look = cx.look;
        let r = if look.radius() == CornerRadius::ZERO {
            CornerRadius::ZERO
        } else {
            CornerRadius::same(14)
        };
        Frame::new()
            .fill(look.well(ui))
            .stroke(Stroke::new(1.0, look.edge(ui)))
            .corner_radius(r)
            .inner_margin(Margin::symmetric(16, 12))
            .show(ui, |ui| {
                ui.set_width(ui.available_width());
                if b.working.is_some() {
                    working(b, &mut d, ui, cx);
                }
                for q in b.queued.as_deref().unwrap_or_default() {
                    queued(b, q, &mut d, ui, cx);
                }
                let keyed = input_area(b, &mut d, ui, cx);
                ui.add_space(6.0);
                toolbar(b, &mut d, keyed, ui, cx);
            });
    }
    ui.data_mut(|m| m.insert_temp(id, d));
}

fn seeded(b: &Composer) -> Draft {
    let pill = b.look == Some(ComposerLook::Pill);
    let text = b.values.as_ref().and_then(|v| v.get("text")).and_then(Value::as_str);
    Draft {
        text: text.filter(|_| pill).unwrap_or_default().into(),
        ..Draft::default()
    }
}

fn act<'a>(b: &'a Composer, k: &str) -> Option<&'a str> {
    b.acts.as_ref().and_then(|a| a.get(k)).map(String::as_str)
}

fn key(cx: &Cx<'_>, part: &str) -> Option<String> {
    cx.me.map(|m| format!("{m}:{part}"))
}

fn post(b: &Composer, cx: &mut Cx<'_>, action: &str, extra: Fields) {
    let mut values = b.values.clone().unwrap_or_default();
    values.extend(extra);
    act::send(cx, action, values);
}

fn press(ui: &mut Ui, cx: &mut Cx<'_>, part: &str, action: Option<&str>, label: impl Into<RichText>, on: bool) -> bool {
    let k = key(cx, part);
    let b = Button::new(bidi::text(ui, label.into()));
    act::press_as(ui, cx, k.as_deref(), on && cx.act_on(action), action, b)
}

fn wide(ui: &Ui, words: &[&str]) -> f32 {
    let s = ui.spacing();
    let pad = s.button_padding.x * 2.0 + s.item_spacing.x;
    let one = |w: &&str| {
        let g = bidi::text(ui, *w).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Button);
        g.size().x.max(s.interact_size.x - s.button_padding.x * 2.0) + pad
    };
    words.iter().map(one).sum()
}

fn clipped(ui: &mut Ui, room: f32, text: RichText) {
    ui.scope(|ui| {
        ui.set_max_width(room.max(0.0));
        ui.set_min_width(room.max(0.0));
        ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
        let t = bidi::text(ui, text);
        ui.add(Label::new(t).truncate());
    });
}

fn since(b: &Composer, now: f64) -> String {
    let start = b.working.as_ref().and_then(|w| unix(&w.since)).unwrap_or(now);
    format!("working {}", clock(now - start))
}

fn working(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let stop = act(b, "stop").filter(|_| !d.stopping);
    let said = if d.stopping { "stopping…".into() } else { since(b, cx.now) };
    let look = cx.look;
    ui.horizontal(|ui| {
        let room = ui.available_width() - stop.map_or(0.0, |_| wide(ui, &["stop"]));
        clipped(ui, room, RichText::new(said).small().color(look.tone(ui, Some(&blocks_core::Tone::Ok))));
        let Some(s) = stop else { return };
        let red = RichText::new("stop").color(look.tone(ui, Some(&blocks_core::Tone::Bad)));
        if press(ui, cx, "stop", Some(s), red, cx.on) {
            post(b, cx, s, Fields::new());
            d.stopping = true;
        }
    });
}

fn queued(b: &Composer, q: &Queued, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let n = q.q;
    let (now, rm) = (act(b, "steer"), act(b, "unqueue"));
    let (fg, bad) = (cx.look.fg(ui), cx.look.tone(ui, Some(&blocks_core::Tone::Bad)));
    ui.horizontal(|ui| {
        let room = ui.available_width() - wide(ui, &["send now", "edit", "remove"]);
        clipped(ui, room, RichText::new(&q.text).small().color(fg));
        let picked = Fields::from_iter([("q".into(), Value::from(n))]);
        if let Some(s) = now.filter(|s| press(ui, cx, &format!("steer:{n}"), Some(s), "send now", cx.on)) {
            post(b, cx, s, picked.clone());
        }
        if press(ui, cx, &format!("edit:{n}"), None, "edit", cx.on) {
            d.text.clone_from(&q.text);
            d.edit = Some(n);
        }
        if let Some(u) = rm.filter(|u| press(ui, cx, &format!("unqueue:{n}"), Some(u), RichText::new("remove").color(bad), cx.on)) {
            post(b, cx, u, picked);
        }
    });
}

fn caret(b: &Composer, ui: &mut Ui, cx: &Cx<'_>) {
    let ink = b.caret.as_ref().and_then(blocks_core::SeriesColour::index).map(|k| cx.look.cat(ui, k));
    let pen = &mut ui.visuals_mut().text_cursor;
    pen.blink = !cx.look.still;
    if let Some(ink) = ink {
        pen.stroke.color = ink;
    }
}

fn line_break(cx: &Cx<'_>) -> egui::KeyboardShortcut {
    let modifiers = if cx.desktop.is_some_and(|d| d.enter_sends) {
        egui::Modifiers::SHIFT
    } else {
        egui::Modifiers::NONE
    };
    egui::KeyboardShortcut::new(modifiers, Key::Enter)
}

fn submitted(ui: &Ui, cx: &Cx<'_>, r: &Response, d: &mut Draft) -> bool {
    if !cx.on || !r.has_focus() {
        d.composing = false;
        return false;
    }
    let plain = cx.desktop.is_some_and(|desktop| desktop.enter_sends);
    ui.input(|input| {
        let mut ime = d.composing;
        let mut send = false;
        for event in &input.events {
            match event {
                egui::Event::Ime(egui::ImeEvent::Preedit { text, .. }) => {
                    ime = true;
                    d.composing = !text.is_empty();
                }
                egui::Event::Ime(egui::ImeEvent::Commit(_)) => {
                    ime = true;
                    d.composing = false;
                }
                egui::Event::Key {
                    key: Key::Enter,
                    pressed: true,
                    repeat: false,
                    modifiers,
                    ..
                } => {
                    send |= !modifiers.shift && !modifiers.alt && (modifiers.command || (plain && modifiers.is_none()));
                }
                _ => {}
            }
        }
        send && !ime
    })
}

fn input_area(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    caret(b, ui, cx);
    let hint = bidi::text(ui, b.placeholder.as_deref().unwrap_or_default());
    let width = ui.available_width();
    let r = bidi::area(ui, &mut d.text, cx.on, |e| {
        e.return_key(line_break(cx))
            .frame(Frame::NONE)
            .hint_text(hint)
            .desired_rows(2)
            .desired_width(width)
    });
    if let Some(me) = cx.me {
        cx.rec.field(me, r.rect, cx.on);
    }
    submitted(ui, cx, &r, d)
}

fn toolbar(b: &Composer, d: &mut Draft, keyed: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let queue = act(b, "queue").filter(|_| b.working.is_some() || d.edit.is_some());
    let action = queue.unwrap_or(&b.action);
    let has_text = !d.text.trim().is_empty();
    let mut fired = keyed;
    ui.horizontal(|ui| {
        if b.adds.as_ref().and_then(|a| a.menu.as_ref()).is_some_and(|m| !m.is_empty()) {
            plus(b, ui, cx);
        } else {
            attach(b, ui, cx);
        }
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
            if send_button(b, d, queue, action, has_text, ui, cx) {
                fired = true;
            }
            chips(b, d, ui, cx);
        });
    });
    if fired && has_text && cx.on && cx.act_on(Some(action)) {
        send(b, d, cx, action, queue.is_some());
    }
}

fn send_button(
    b: &Composer,
    d: &Draft,
    queue: Option<&str>,
    action: &str,
    has_text: bool,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    let look = cx.look;
    let custom = match (d.edit, queue) {
        (Some(_), _) => Some("save"),
        (None, Some(_)) => Some("queue"),
        (None, None) => b.label.as_deref(),
    };
    let pill_r = if look.radius() == CornerRadius::ZERO {
        CornerRadius::ZERO
    } else {
        CornerRadius::same(17)
    };
    let go = if let Some(lbl) = custom {
        let fill = if has_text { look.link(ui) } else { look.hover(ui) };
        let fg = if has_text { Color32::WHITE } else { look.mute(ui) };
        Button::new(bidi::text(ui, RichText::new(lbl).small().color(fg)))
            .fill(fill)
            .stroke(Stroke::NONE)
            .corner_radius(pill_r)
    } else {
        let (fill, fg) = if has_text {
            (look.link(ui), Color32::WHITE)
        } else {
            (look.hover(ui), look.mute(ui))
        };
        Button::new(RichText::new("↑").strong().color(fg))
            .fill(fill)
            .stroke(Stroke::NONE)
            .corner_radius(pill_r)
            .min_size(vec2(34.0, 34.0))
    };
    act::press(ui, cx, Some(action), go)
}

fn attach(b: &Composer, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(a) = act(b, "attach") else { return };
    let look = cx.look;
    let k = key(cx, "attach");
    let btn = Button::new(RichText::new("📎").color(look.mute(ui)))
        .fill(Color32::TRANSPARENT)
        .stroke(Stroke::NONE)
        .min_size(vec2(28.0, 28.0));
    if act::press_as(ui, cx, k.as_deref(), cx.on && cx.act_on(Some(a)), Some(a), btn) {
        post(b, cx, a, Fields::new());
    }
}

fn send(b: &Composer, d: &mut Draft, cx: &mut Cx<'_>, action: &str, queued: bool) {
    let mut values: Fields = d.picks.iter().map(|(k, v)| (k.clone(), Value::from(v.as_str()))).collect();
    values.insert("text".into(), std::mem::take(&mut d.text).into());
    if let Some(q) = d.edit.take().filter(|_| queued) {
        values.insert("q".into(), q.into());
    }
    cx.sent = true;
    post(b, cx, action, values);
}

fn took(cx: &Cx<'_>) -> f32 {
    let motion = cx.look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
    if cx.look.still {
        0.0
    } else {
        f32::from_f64(ENTER * motion)
    }
}

fn pill(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let queue = act(b, "queue").filter(|_| b.working.is_some() || d.edit.is_some());
    let action = queue.unwrap_or(&b.action);
    let frame = cx.look.floating(ui).unwrap_or_else(|| cx.look.surface(ui, None));
    frame.show(ui, |ui| {
        ui.horizontal(|ui| {
            plus(b, ui, cx);
            let mic = act(b, "mic");
            let call = act(b, "call").filter(|_| d.text.trim().is_empty());
            let n = if mic.is_some() { 2.0 } else { 1.0 };
            let width = ui.available_width() - n * (TAP + ui.spacing().item_spacing.x);
            caret(b, ui, cx);
            let hint = bidi::text(ui, b.placeholder.as_deref().unwrap_or_default());
            let r = bidi::area(ui, &mut d.text, cx.on, |e| {
                e.return_key(line_break(cx))
                    .hint_text(hint)
                    .desired_rows(1)
                    .desired_width(width)
            });
            if let Some(me) = cx.me {
                cx.rec.field(me, r.rect, cx.on);
            }
            let keyed = submitted(ui, cx, &r, d);
            if let Some(m) = mic.filter(|m| round(ui, cx, "mic", Some(m), "mic", "Dictate").clicked()) {
                post(b, cx, m, Fields::new());
            }
            let said = if call.is_some() { "Call" } else { "Send" };
            let go = round(ui, cx, "go", Some(call.unwrap_or(action)), "", said);
            morph(ui, cx, &go, call.is_none());
            match call {
                Some(c) if go.clicked() => post(b, cx, c, Fields::new()),
                None if (go.clicked() || keyed) && !d.text.trim().is_empty() && cx.on && cx.act_on(Some(action)) => {
                    send(b, d, cx, action, queue.is_some());
                }
                _ => {}
            }
        });
    });
}

fn dictating(b: &Composer, on: &Dictating, d: &Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let (typed, heard) = (d.text.trim(), on.heard.as_deref().unwrap_or_default().trim());
    let text = [typed, heard].into_iter().filter(|t| !t.is_empty()).collect::<Vec<_>>().join(" ");
    let level = on.level.as_ref().and_then(serde_json::Number::as_f64).unwrap_or(0.0).clamp(0.0, 1.0);
    let look = cx.look;
    let frame = look.floating(ui).unwrap_or_else(|| look.surface(ui, None));
    frame.show(ui, |ui| {
        ui.set_width(ui.available_width());
        let row = ui.text_style_height(&TextStyle::Body);
        egui::ScrollArea::vertical()
            .id_salt("heard")
            .max_height(row * 3.0 + ui.spacing().item_spacing.y * 2.0)
            .stick_to_bottom(true)
            .show(ui, |ui| {
                let mut job = egui::text::LayoutJob::default();
                job.wrap.max_width = ui.available_width();
                let font = TextStyle::Body.resolve(ui.style());
                if !typed.is_empty() {
                    job.append(typed, 0.0, egui::TextFormat::simple(font.clone(), look.mute(ui)));
                    job.append(" ", 0.0, egui::TextFormat::simple(font.clone(), look.mute(ui)));
                }
                job.append(heard, 0.0, egui::TextFormat::simple(font, look.fg(ui)));
                bidi::para(ui, job);
            });
        ui.horizontal(|ui| {
            let room = ui.available_width() - wide(ui, &["Stop", "Send"]);
            meter(ui, cx, room, level);
            let stop = round_said(ui, cx, "stop", &on.stop, ("Stop", "Stop and edit"), (true, false));
            let go = round_said(ui, cx, "send", &on.send, ("Send", "Send"), (!heard.is_empty(), true));
            let free = ui.memory(|m| m.focused().is_none());
            let (esc, ret) = ui.input(|i| (free && i.key_pressed(Key::Escape), free && i.key_pressed(Key::Enter)));
            let said = Fields::from_iter([("text".into(), Value::from(text))]);
            if stop.clicked() || esc {
                post(b, cx, &on.stop, said);
            } else if (go.clicked() || ret) && !heard.is_empty() {
                cx.sent = true;
                post(b, cx, &on.send, said);
            }
        });
    });
}

fn meter(ui: &mut Ui, cx: &Cx<'_>, room: f32, level: f64) {
    let tone = cx.look.tone(ui, Some(&blocks_core::Tone::Ok));
    let (rect, _) = ui.allocate_exact_size(vec2(room.max(0.0), 16.0), egui::Sense::hover());
    for (i, k) in [0.6_f32, 0.8, 0.6, 1.0, 0.6, 0.8, 0.6].into_iter().enumerate() {
        let n = f32::from(u8::try_from(i).unwrap_or_default());
        let h = rect.height() * (0.15 + f32::from_f64(level) * 0.85 * k);
        let at = egui::pos2(rect.left() + 3.0 + n * 6.0, rect.center().y);
        ui.painter().line_segment([at - vec2(0.0, h / 2.0), at + vec2(0.0, h / 2.0)], (3.0, tone));
    }
}

fn round_said(ui: &mut Ui, cx: &mut Cx<'_>, part: &str, action: &str, (label, said): (&str, &str), (on, lead): (bool, bool)) -> Response {
    let k = key(cx, part);
    let look = cx.look;
    let face = RichText::new(label);
    let b = if lead {
        Button::new(bidi::text(ui, face.color(Color32::WHITE))).fill(look.link(ui))
    } else {
        Button::new(bidi::text(ui, face))
    };
    let r = act::pressed(ui, cx, k.as_deref(), on && cx.on && cx.act_on(Some(action)), Some(action), b.min_size(vec2(TAP, TAP)));
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said));
    r
}

fn round(ui: &mut Ui, cx: &mut Cx<'_>, part: &str, action: Option<&str>, label: &str, said: &str) -> Response {
    let k = key(cx, part);
    let b = Button::new(bidi::text(ui, label)).min_size(vec2(TAP, TAP));
    let r = act::pressed(ui, cx, k.as_deref(), cx.on && cx.act_on(action), action, b);
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said));
    r
}

fn morph(ui: &Ui, cx: &Cx<'_>, r: &Response, send: bool) {
    let k = ui.ctx().animate_bool_with_time(r.id.with("morph"), send, took(cx));
    let ink = cx.look.fg(ui);
    let size = TextStyle::Button.resolve(ui.style()).size;
    let face = |word: &str, scale: f32, alpha: f32| {
        if alpha <= 0.0 {
            return;
        }
        let text = RichText::new(word).size(size * scale);
        let g = bidi::text(ui, text).into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Button);
        let mut p = ui.painter().clone();
        p.set_opacity(alpha);
        p.galley(r.rect.center() - g.size() / 2.0, g, ink);
    };
    face("call", 1.0 - 0.4 * k, 1.0 - k);
    face("send", 0.6 + 0.4 * k, k);
}

fn plus(b: &Composer, ui: &mut Ui, cx: &mut Cx<'_>) {
    let items = b.adds.as_ref().and_then(|a| a.menu.as_deref()).filter(|m| !m.is_empty());
    let Some(items) = items else {
        if let Some(a) = act(b, "attach").filter(|a| press(ui, cx, "attach", Some(a), "+", cx.on)) {
            post(b, cx, a, Fields::new());
        }
        return;
    };
    let blank = Button::new(bidi::text(ui, "")).min_size(vec2(TAP, TAP));
    let (r, k) = menu::grows(ui, cx, "add", blank, ("More", "Close"), items, took(cx));
    let (c, arm) = (r.rect.center(), TAP / 6.0);
    let stroke = Stroke::new(MARK / 2.0, cx.look.fg(ui));
    for a in [k * FRAC_PI_4, k * FRAC_PI_4 + FRAC_PI_2] {
        let v = vec2(a.cos(), a.sin()) * arm;
        ui.painter().line_segment([c - v, c + v], stroke);
    }
}

fn pill_chips(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let all = b.chips.as_deref().unwrap_or_default();
    if all.is_empty() {
        return;
    }
    ui.horizontal_wrapped(|ui| {
        let n = f32::from(u16::try_from(all.len()).unwrap_or(1));
        let gaps = ui.spacing().item_spacing.x * (n - 1.0);
        let each = ((ui.available_width() - gaps) / n).floor().max(0.0);
        for c in all {
            let cur = d.picks.get(&c.name).map(String::as_str).or(c.cur.as_deref());
            let base = cur.map_or_else(|| c.name.clone(), |o| format!("{} {o}", c.name));
            let shown = c
                .icon
                .as_deref()
                .and_then(act::glyph)
                .map_or(base.clone(), |i| format!("{i}  {base}"));
            let chip = Button::new(bidi::text(ui, shown)).min_size(vec2(each, 0.0));
            pick(b, d, ui, cx, c, chip);
        }
    });
}

fn chips(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let all = b.chips.as_deref().unwrap_or_default();
    let pic = PicFrame {
        size: Size::Exact(vec2(15.0, 15.0)),
        fit: Fit::Thumb,
        crop: Crop::Contain,
    };
    for (i, c) in all.iter().enumerate().rev() {
        let cur = d.picks.get(&c.name).map(String::as_str).or(c.cur.as_deref());
        let value = cur.unwrap_or(&c.name);
        let color = if i == 0 { look.fg(ui) } else { look.mute(ui) };
        let chip = chip_button(ui, cx, c.icon.as_deref(), value, color, &pic);
        pick(b, d, ui, cx, c, chip);
    }
}

fn pick(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>, c: &ComposerChip, chip: Button<'_>) {
    let model = act(b, "model");
    if c.all.is_empty() {
        if let Some(a) = model {
            let k = key(cx, &c.name);
            if act::press_as(ui, cx, k.as_deref(), cx.on && cx.act_on(model), Some(a), chip) {
                post(b, cx, a, Fields::from_iter([("open".into(), Value::from(c.name.clone()))]));
            }
        }
        return;
    }
    let cur = d.picks.get(&c.name).map(String::as_str).or(c.cur.as_deref());
    let picked = menu::options(ui, cx, &c.name, chip, cx.act_on(model), &c.all, cur).1;
    let Some(next) = picked.filter(|p| Some(*p) != cur) else { return };
    match model {
        Some(a) => post(b, cx, a, Fields::from_iter([(c.name.clone(), Value::from(next))])),
        None => {
            d.picks.insert(c.name.clone(), next.into());
        }
    }
}

fn chip_button(
    ui: &Ui,
    cx: &Cx<'_>,
    icon: Option<&str>,
    value: &str,
    color: Color32,
    pic: &PicFrame,
) -> Button<'static> {
    if let Some(src) = icon.filter(|s| crate::art::is_picture_src(s)) {
        if let Have::Ready(t) = cx.have(ui, src, pic) {
        let text = bidi::text(ui, RichText::new(value.to_owned()).color(color));
            return Button::new((pic.image(t, vec2(15.0, 15.0)), text))
                .fill(Color32::TRANSPARENT)
                .stroke(Stroke::NONE);
        }
    }
    let shown = icon
        .filter(|s| !crate::art::is_picture_src(s))
        .and_then(act::glyph)
        .map_or_else(|| value.to_owned(), |g| format!("{g}  {value}"));
    Button::new(bidi::text(ui, RichText::new(shown).color(color)))
        .fill(Color32::TRANSPARENT)
        .stroke(Stroke::NONE)
}
