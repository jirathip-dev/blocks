use blocks_core::{CascaderField, CascaderOption};
use egui::accesskit::Role;
use egui::{Button, Response, RichText, Ui, WidgetInfo};
use serde_json::Value;

use crate::bidi;
use crate::cx::Cx;

const NARROW: f32 = 640.0;

fn path(f: &CascaderField, held: &Value) -> Vec<String> {
    let of = |v: &Value| v.as_array().map(|a| a.iter().filter_map(Value::as_str).map(String::from).collect());
    match held {
        Value::String(s) => serde_json::from_str::<Value>(s).ok().as_ref().and_then(of).unwrap_or_default(),
        Value::Null => f.value.clone().unwrap_or_default(),
        v => of(v).unwrap_or_default(),
    }
}

fn sent(path: &[String]) -> Value {
    Value::Array(path.iter().cloned().map(Value::String).collect())
}

fn level(ui: &mut Ui, f: &CascaderField, opts: &[CascaderOption], at: &mut Vec<String>, next: &mut Option<Vec<String>>) {
    for o in opts {
        at.push(o.value.clone());
        let text = bidi::text(ui, o.label.as_str());
        if o.disabled == Some(true) {
            ui.add_enabled(false, Button::new(text));
        } else if o.branch() {
            ui.menu_button(text, |ui| {
                if f.change_on_select == Some(true) {
                    let said = super::word("casSelect").replace("{path}", &f.said(at));
                    if ui.button(bidi::text(ui, RichText::new(said).strong())).clicked() {
                        *next = Some(at.clone());
                        ui.close();
                    }
                }
                level(ui, f, o.children.as_deref().unwrap_or_default(), at, next);
            });
        } else if ui.button(text).clicked() {
            *next = Some(at.clone());
            ui.close();
        }
        at.pop();
    }
}

fn flat(ui: &mut Ui, f: &CascaderField, q: &str, next: &mut Option<Vec<String>>) {
    let hits = f.found(q);
    if hits.is_empty() {
        bidi::label(ui, super::word("casNone"));
    }
    for (values, labels) in hits {
        if ui.button(bidi::text(ui, labels.join(f.separator()))).clicked() {
            *next = Some(values.into_iter().map(String::from).collect());
            ui.close();
        }
    }
}

fn menu(ui: &mut Ui, f: &CascaderField, narrow: bool, next: &mut Option<Vec<String>>) {
    let id = ui.scope_id().with("find");
    let mut q: String = ui.data(|d| d.get_temp(id)).unwrap_or_default();
    if f.searched() {
        let hint = bidi::text(ui, super::word("casFind"));
        bidi::edit(ui, &mut q, true, |e| e.hint_text(hint).desired_width(240.0));
        ui.data_mut(|d| d.insert_temp(id, q.clone()));
    }
    if narrow || !q.trim().is_empty() {
        flat(ui, f, &q, next);
    } else {
        level(ui, f, &f.options, &mut vec![], next);
    }
}

pub(super) fn cascader(f: &CascaderField, held: &Value, ui: &mut Ui, cx: &mut Cx<'_>, on: bool) -> (Response, Value) {
    let now = path(f, held);
    let narrow = ui.available_width() < NARROW;
    let hint = f.placeholder.as_deref().unwrap_or_else(|| super::word("casPick"));
    let said = Some(f.said(&now)).filter(|s| !s.is_empty());
    let ink = if said.is_some() { cx.look.fg(ui) } else { cx.look.mute(ui) };
    let mut next = None;
    let label = f.label.as_deref().unwrap_or(&f.name).to_owned();
    let r = ui
        .horizontal(|ui| {
            let text = bidi::text(ui, RichText::new(format!("{}  ▾", said.as_deref().unwrap_or(hint))).color(ink));
            let r = ui.add_enabled_ui(on, |ui| ui.menu_button(text, |ui| menu(ui, f, narrow, &mut next)).response).inner;
            r.widget_info(|| WidgetInfo::labeled(Role::ComboBox, on, &label));
            if f.clear == Some(true) && !now.is_empty() && ui.add_enabled(on, Button::new(bidi::text(ui, "✕")).small()).clicked() {
                next = Some(vec![]);
            }
            r
        })
        .inner;
    cx.rec.field(&f.name, r.rect, on);
    match next {
        Some(p) => {
            let mut r = r;
            r.mark_changed();
            (r, sent(&p))
        }
        None => (r, sent(&now)),
    }
}
