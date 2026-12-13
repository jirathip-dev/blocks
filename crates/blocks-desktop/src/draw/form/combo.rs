use blocks::{DateField, Fields, PickerField, TextField};
use egui::accesskit::Role;
use egui::text::{CCursor, CCursorRange};
use egui::text_edit::TextEditState;
use egui::{Button, Key, Response, RichText, Ui, WidgetInfo};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::Cx;

#[derive(Clone, Default)]
struct Typed {
    text: String,
    hi: usize,
    open: bool,
}

fn word(k: &str) -> &'static str {
    PickerField::WORDS.iter().find(|w| w.0 == k).map_or("", |w| w.1)
}

fn picked(p: &PickerField, held: &Value) -> Vec<String> {
    match held {
        Value::Array(a) => a.iter().filter_map(Value::as_str).map(String::from).collect(),
        _ => p.values.clone().unwrap_or_default(),
    }
}

fn chips(ui: &mut Ui, cx: &Cx<'_>, all: &[String], on: bool) -> Option<usize> {
    let mut drop = None;
    ui.horizontal_wrapped(|ui| {
        for (i, x) in all.iter().enumerate() {
            bidi::label(ui, RichText::new(x).color(cx.look.fg(ui)));
            let r = ui.add_enabled(on, Button::new(bidi::text(ui, "✕")).small());
            let name = word("pickDrop").replace("{x}", x);
            r.widget_info(|| WidgetInfo::labeled(Role::Button, on, &name));
            if r.clicked() {
                drop = Some(i);
            }
        }
    });
    drop
}

fn steer(ui: &Ui, t: &mut Typed, count: usize) -> bool {
    let keys = |k: Key| ui.input(|i| i.key_pressed(k));
    if keys(Key::ArrowDown) {
        t.hi = (t.hi + 1).min(count.saturating_sub(1));
    }
    if keys(Key::ArrowUp) {
        t.hi = t.hi.saturating_sub(1);
    }
    let enter = keys(Key::Enter);
    if keys(Key::Escape) {
        *t = Typed::default();
    }
    enter
}

fn options(ui: &mut Ui, rows: &[String], add: Option<&String>, hi: usize, enter: bool, on: bool) -> Option<String> {
    let mut chose = None;
    for (i, o) in rows.iter().chain(add).enumerate() {
        let label = if Some(o) == add { word("pickAdd").replace("{q}", o) } else { o.clone() };
        let row = ui.add_enabled(on, Button::selectable(i == hi, bidi::text(ui, &label)));
        if row.clicked() || (enter && i == hi) {
            chose = Some(o.clone());
        }
    }
    chose
}

pub(super) fn picker(p: &PickerField, held: &Value, ui: &mut Ui, cx: &mut Cx<'_>, on: bool) -> (Response, Value) {
    let multi = p.multi == Some(true);
    let mut all = if multi { picked(p, held) } else { vec![] };
    let id = ui.scope_id().with(("combo", &p.name));
    let mut t: Typed = ui.data(|d| d.get_temp(id)).unwrap_or_default();
    let mut chose = None::<String>;
    let mut changed = false;
    let scope = ui.vertical(|ui| {
        if multi {
            if let Some(i) = chips(ui, cx, &all, on) {
                all = std::mem::take(&mut all).into_iter().enumerate().filter(|(j, _)| *j != i).map(|(_, x)| x).collect();
                changed = true;
            }
        }
        let was = t.text.clone();
        let (hint, wide) = (bidi::text(ui, word("pickFind")), ui.available_width());
        let r = bidi::edit(ui, &mut t.text, on, |e| e.hint_text(hint).desired_width(wide));
        cx.rec.field(&p.name, r.rect, on);
        let live = r.has_focus() || r.lost_focus();
        if t.text != was {
            t.hi = 0;
            if let Some(q) = &p.query {
                act::send(cx, q, Fields::from_iter([(p.name.clone(), Value::from(t.text.clone()))]));
            }
        }
        let (rows, add) = p.shortlist(&t.text, &all);
        let count = rows.len() + usize::from(add.is_some());
        let enter = live && steer(ui, &mut t, count);
        if live && was.is_empty() && ui.input(|i| i.key_pressed(Key::Backspace)) && all.pop().is_some() {
            changed = true;
        }
        let pointer = ui.input(|i| i.pointer.any_down() || i.pointer.any_released());
        t.open = live || !t.text.is_empty() || (t.open && pointer);
        if t.open {
            chose = options(ui, &rows, add.as_ref(), t.hi, enter, on);
        }
        if chose.is_some() && multi {
            r.request_focus();
        }
        r
    });
    if let Some(o) = chose {
        t = Typed::default();
        if multi {
            all.push(o.clone());
        }
        ui.data_mut(|d| d.insert_temp(id, t));
        let value = if multi { Value::from(all) } else { Value::from(o) };
        return mark(scope.response, value);
    }
    ui.data_mut(|d| d.insert_temp(id, t));
    let value = if multi { Value::from(all) } else { held.clone() };
    let r = scope.response;
    (if changed { mark(r, value.clone()).0 } else { r }, value)
}

fn mark(mut r: Response, v: Value) -> (Response, Value) {
    r.mark_changed();
    (r, v)
}

fn caret(text: &str, digits: usize) -> usize {
    let mut seen = 0;
    for (i, c) in text.chars().enumerate() {
        if seen == digits {
            return i;
        }
        if c != ',' {
            seen += 1;
        }
    }
    text.chars().count()
}

pub(super) fn money(t: &TextField, code: &str, held: &Value, ui: &mut Ui, cx: &mut Cx<'_>, on: bool) -> (Response, Value) {
    let id = ui.scope_id().with(("hush", &t.name));
    let start = held.as_str().map_or_else(|| if held.is_null() { String::new() } else { held.to_string() }, String::from);
    let mut text: String = ui.data(|d| d.get_temp(id)).unwrap_or_else(|| TextField::grouped(&start));
    let look = cx.look;
    let r = ui
        .horizontal(|ui| {
            bidi::label(ui, RichText::new(code).color(look.mute(ui)));
            let wide = ui.available_width();
            let hint = bidi::text(ui, t.placeholder.as_deref().unwrap_or_default());
            bidi::edit(ui, &mut text, on, |e| e.hint_text(hint).desired_width(wide))
        })
        .inner;
    cx.rec.field(&t.name, r.rect, on);
    let grouped = TextField::grouped(&text);
    if grouped != text {
        if let Some(mut s) = TextEditState::load(ui.ctx(), r.id) {
            let at = s.cursor.char_range().map_or(text.chars().count(), |c| c.primary.index.into());
            let digits = text.chars().take(at).filter(|c| *c != ',').count();
            s.cursor.set_char_range(Some(CCursorRange::one(CCursor::new(caret(&grouped, digits)))));
            s.store(ui.ctx(), r.id);
        }
        text = grouped;
    }
    ui.data_mut(|d| d.insert_temp(id, text.clone()));
    let n = TextField::ungrouped(&text).and_then(serde_json::Number::from_f64);
    (r, n.map_or(Value::Null, Value::Number))
}

pub(super) fn range(d: &DateField, text: &str, ui: &mut Ui, cx: &mut Cx<'_>, on: bool) -> (Response, Value) {
    let (mut a, mut b) = DateField::ends(text).map_or((text.to_owned(), String::new()), |(a, b)| (a.to_owned(), b.to_owned()));
    let look = cx.look;
    let (ra, rb) = ui
        .horizontal(|ui| {
            let wide = (ui.available_width() / 2.0 - ui.spacing().item_spacing.x * 2.0).max(0.0);
            let ra = bidi::edit(ui, &mut a, on, |e| e.desired_width(wide));
            bidi::label(ui, RichText::new("–").color(look.mute(ui)));
            let rb = bidi::edit(ui, &mut b, on, |e| e.desired_width(wide));
            (ra, rb)
        })
        .inner;
    cx.rec.field(&d.name, ra.rect, on);
    cx.rec.field(&format!("{}:to", d.name), rb.rect, on);
    let v = if a.is_empty() && b.is_empty() { String::new() } else { format!("{a}/{b}") };
    (ra.union(rb), Value::from(v))
}
