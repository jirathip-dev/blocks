use std::collections::BTreeMap;

use std::f32::consts::{FRAC_PI_2, FRAC_PI_4};

use blocks::{Composer, ComposerLook, Fields, Queued};
use egui::emath::Numeric;
use egui::{vec2, Button, Key, Label, Response, RichText, Stroke, TextStyle, TextWrapMode, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{MARK, TAP};
use crate::menu;
use crate::text::{clock, unix};

pub(super) const DRAW: Option<Draw<Composer>> = Some(draw);

const ENTER: f64 = 0.16;

#[derive(Clone, Default)]
struct Draft {
    text: String,
    edit: Option<u64>,
    picks: BTreeMap<String, String>,
    stopping: bool,
}

fn draw(b: &Composer, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("draft");
    let mut d: Draft = ui.data_mut(|m| m.get_temp(id)).unwrap_or_else(|| seeded(b));
    if b.working.is_none() {
        d.stopping = false;
    }
    if b.working.is_some() {
        working(b, &mut d, ui, cx);
    }
    for q in b.queued.as_deref().unwrap_or_default() {
        queued(b, q, &mut d, ui, cx);
    }
    if b.look == Some(ComposerLook::Pill) {
        chips(b, &mut d, ui, cx);
        pill(b, &mut d, ui, cx);
    } else {
        row(b, &mut d, ui, cx);
        chips(b, &mut d, ui, cx);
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
        clipped(ui, room, RichText::new(said).small().color(look.tone(ui, Some(&blocks::Tone::Ok))));
        let Some(s) = stop else { return };
        let red = RichText::new("stop").color(look.tone(ui, Some(&blocks::Tone::Bad)));
        if press(ui, cx, "stop", Some(s), red, cx.on) {
            post(b, cx, s, Fields::new());
            d.stopping = true;
        }
    });
}

fn queued(b: &Composer, q: &Queued, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let n = q.q;
    let (now, rm) = (act(b, "steer"), act(b, "unqueue"));
    let (fg, bad) = (cx.look.fg(ui), cx.look.tone(ui, Some(&blocks::Tone::Bad)));
    ui.horizontal(|ui| {
        let room = ui.available_width() - wide(ui, &["send now", "edit", "remove"]);
        clipped(ui, room, RichText::new(&q.text).small().color(fg));
        let picked = Fields::from_iter([("q".into(), Value::from(n))]);
        if let Some(a) = now.filter(|a| press(ui, cx, &format!("{a}:{n}"), Some(a), "send now", cx.on)) {
            post(b, cx, a, picked.clone());
        }
        if press(ui, cx, &format!("edit:{n}"), None, "edit", cx.on) {
            (d.text, d.edit) = (q.text.clone(), Some(n));
        }
        if let Some(a) = rm.filter(|a| press(ui, cx, &format!("{a}:{n}"), Some(a), RichText::new("remove").color(bad), cx.on)) {
            post(b, cx, a, picked);
        }
    });
}

fn row(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let queue = act(b, "queue").filter(|_| b.working.is_some() || d.edit.is_some());
    let label = match (d.edit, queue) {
        (Some(_), _) => "save",
        (None, Some(_)) => "queue",
        (None, None) => b.label.as_deref().unwrap_or("send"),
    };
    let action = queue.unwrap_or(&b.action);
    ui.horizontal(|ui| {
        let attach = act(b, "attach");
        if let Some(a) = attach.filter(|a| press(ui, cx, "attach", Some(a), "+", cx.on)) {
            post(b, cx, a, Fields::new());
        }
        let hint = bidi::text(ui, b.placeholder.as_deref().unwrap_or_default());
        let width = ui.available_width() - wide(ui, &[label]);
        let r = bidi::area(ui, &mut d.text, cx.on, |e| e.hint_text(hint).desired_rows(1).desired_width(width));
        if let Some(me) = cx.me {
            cx.rec.field(me, r.rect, cx.on);
        }
        let keyed = r.has_focus() && ui.input(|i| i.modifiers.command && i.key_pressed(Key::Enter));
        let go = Button::new(bidi::text(ui, label));
        if (act::press(ui, cx, Some(action), go) || keyed) && !d.text.trim().is_empty() {
            send(b, d, cx, action, queue.is_some());
        }
    });
}

fn send(b: &Composer, d: &mut Draft, cx: &mut Cx<'_>, action: &str, queued: bool) {
    let mut values: Fields = d.picks.iter().map(|(k, v)| (k.clone(), Value::from(v.as_str()))).collect();
    values.insert("text".into(), std::mem::take(&mut d.text).into());
    if let Some(q) = d.edit.take().filter(|_| queued) {
        values.insert("q".into(), q.into());
    }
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
    cx.look.surface(ui, None).show(ui, |ui| {
        ui.horizontal(|ui| {
            plus(b, ui, cx);
            let mic = act(b, "mic");
            let call = act(b, "call").filter(|_| d.text.trim().is_empty());
            let n = if mic.is_some() { 2.0 } else { 1.0 };
            let width = ui.available_width() - n * (TAP + ui.spacing().item_spacing.x);
            let hint = bidi::text(ui, b.placeholder.as_deref().unwrap_or_default());
            let r = bidi::area(ui, &mut d.text, cx.on, |e| e.hint_text(hint).desired_rows(1).desired_width(width));
            if let Some(me) = cx.me {
                cx.rec.field(me, r.rect, cx.on);
            }
            let keyed = r.has_focus() && ui.input(|i| i.modifiers.command && i.key_pressed(Key::Enter));
            if let Some(m) = mic.filter(|m| round(ui, cx, "mic", Some(m), "mic", "Dictate").clicked()) {
                post(b, cx, m, Fields::new());
            }
            let said = if call.is_some() { "Call" } else { "Send" };
            let go = round(ui, cx, "go", Some(call.unwrap_or(action)), "", said);
            morph(ui, cx, &go, call.is_none());
            match call {
                Some(c) if go.clicked() => post(b, cx, c, Fields::new()),
                None if (go.clicked() || keyed) && !d.text.trim().is_empty() => {
                    send(b, d, cx, action, queue.is_some());
                }
                _ => {}
            }
        });
    });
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

fn chips(b: &Composer, d: &mut Draft, ui: &mut Ui, cx: &mut Cx<'_>) {
    let all = b.chips.as_deref().unwrap_or_default();
    if all.is_empty() {
        return;
    }
    let model = act(b, "model");
    ui.horizontal_wrapped(|ui| {
        let n = f32::from(u16::try_from(all.len()).unwrap_or(1));
        let gaps = ui.spacing().item_spacing.x * (n - 1.0);
        let each = ((ui.available_width() - gaps) / n).floor().max(0.0);
        for c in all {
            let cur = d.picks.get(&c.name).map(String::as_str).or(c.cur.as_deref());
            let shown = cur.map_or_else(|| c.name.clone(), |o| format!("{} {o}", c.name));
            let chip = Button::new(bidi::text(ui, shown)).min_size(vec2(each, 0.0));
            let on = cx.act_on(model);
            let picked = menu::options(ui, cx, &c.name, chip, on, &c.all, cur).1;
            let Some(next) = picked.filter(|p| Some(*p) != cur) else { continue };
            match model {
                Some(a) => post(b, cx, a, Fields::from_iter([(c.name.clone(), Value::from(next))])),
                None => {
                    d.picks.insert(c.name.clone(), next.into());
                }
            }
        }
    });
}
