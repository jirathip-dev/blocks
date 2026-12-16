use blocks_core::{PageSlot, Pagination, Tap};
use egui::accesskit::AriaCurrent;
use egui::{vec2, Button, RichText, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::menu;

pub(super) const DRAW: Option<Draw<Pagination>> = Some(draw);

const NARROW: f32 = 600.0;

fn draw(b: &Pagination, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("per-page");
    let mut p = b.clone();
    let chosen: Option<(Option<u32>, u32)> = ui.data(|d| d.get_temp(id));
    if let Some((_, n)) = chosen.filter(|(wire, _)| *wire == b.per_page) {
        p.per_page = Some(n);
    }
    let held = b.name.as_deref().and_then(|k| cx.held(k)).and_then(Value::as_u64);
    if let Some(n) = held.and_then(|n| u32::try_from(n).ok()) {
        p.page = n;
    }
    if let Some(a) = &b.action {
        cx.rec.action(a);
    }
    let narrow = ui.available_width() < NARROW;
    let mut go = None;
    let mut size = None;
    ui.horizontal_wrapped(|ui| {
        if narrow {
            go = steps(ui, cx, &p, true, |ui, cx| {
                bidi::label(ui, RichText::new(p.of()).strong().color(cx.look.fg(ui)));
                None
            });
            if p.total.is_some() || p.sizes.is_some() {
                ui.end_row();
                readout(ui, cx, &p);
                size = picker(ui, cx, &p);
            }
        } else {
            readout(ui, cx, &p);
            go = steps(ui, cx, &p, false, |ui, cx| slots(ui, cx, &p));
            size = picker(ui, cx, &p);
        }
    });
    if let Some(n) = size {
        ui.data_mut(|d| d.insert_temp(id, (b.per_page, n)));
        p.per_page = Some(n);
        go = Some(1);
    }
    if let Some(page) = go {
        send(b, &p, page, ui, cx);
    }
}

fn readout(ui: &mut Ui, cx: &Cx<'_>, p: &Pagination) {
    bidi::label(ui, RichText::new(p.range()).color(cx.look.mute(ui)));
}

fn press(ui: &mut Ui, cx: &mut Cx<'_>, on: bool, b: Button<'_>, said: &str) -> egui::Response {
    let side = ui.spacing().interact_size.y;
    let key = cx.me;
    let r = act::pressed(ui, cx, key, cx.on && on, None, b.min_size(vec2(side, side)));
    let said = said.to_owned();
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said));
    r
}

fn steps(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    p: &Pagination,
    worded: bool,
    middle: impl FnOnce(&mut Ui, &mut Cx<'_>) -> Option<u32>,
) -> Option<u32> {
    let (at, n) = (p.at(), p.count());
    let (prev, next) = if worded { ("‹ Prev", "Next ›") } else { ("‹", "›") };
    let b = Button::new(bidi::text(ui, prev));
    let back = press(ui, cx, at > 1, b, "Previous page").clicked();
    let picked = middle(ui, cx);
    let b = Button::new(bidi::text(ui, next));
    let on = press(ui, cx, at < n, b, "Next page").clicked();
    if back {
        return Some(at - 1);
    }
    if on {
        return Some(at + 1);
    }
    picked
}

fn slots(ui: &mut Ui, cx: &mut Cx<'_>, p: &Pagination) -> Option<u32> {
    let at = p.at();
    let mut picked = None;
    for s in p.slots() {
        let k = match s {
            PageSlot::Gap => {
                bidi::label(ui, RichText::new(menu::MORE).color(cx.look.mute(ui)));
                continue;
            }
            PageSlot::Page(k) => k,
        };
        let said = format!("Page {k}");
        if k == at {
            let text = RichText::new(k.to_string()).strong().color(cx.look.bg(ui));
            let b = Button::new(bidi::text(ui, text)).fill(cx.look.lead(ui));
            let r = press(ui, cx, true, b, &said);
            ui.ctx()
                .accesskit_node_builder(r.id, |n| n.set_aria_current(AriaCurrent::Page));
            continue;
        }
        let b = Button::new(bidi::text(ui, k.to_string()));
        if press(ui, cx, true, b, &said).clicked() {
            picked = Some(k);
        }
    }
    picked
}

fn picker(ui: &mut Ui, cx: &mut Cx<'_>, p: &Pagination) -> Option<u32> {
    let sizes = p.sizes.as_deref()?;
    let all: Vec<String> = sizes.iter().map(u32::to_string).collect();
    let cur = p.size().to_string();
    let b = Button::new(bidi::text(ui, format!("Per page: {cur}")));
    let (_, picked) = menu::options(ui, cx, "size", b, cx.on, &all, Some(&cur));
    picked.and_then(|s| s.parse().ok())
}

fn filled(v: &Value, page: u32, size: u32) -> Value {
    match v {
        Value::String(s) => Value::String(s.replace("{page}", &page.to_string()).replace("{per_page}", &size.to_string())),
        Value::Object(o) => Value::Object(o.iter().map(|(k, x)| (k.clone(), filled(x, page, size))).collect()),
        Value::Array(a) => Value::Array(a.iter().map(|x| filled(x, page, size)).collect()),
        x => x.clone(),
    }
}

fn send(b: &Pagination, p: &Pagination, page: u32, ui: &Ui, cx: &mut Cx<'_>) {
    let size = p.size();
    if let Some(name) = &b.name {
        act::pick(cx, name, page);
    }
    if let Some(t) = &b.tap {
        let wire = serde_json::to_value(t).unwrap_or_default();
        if let Ok(t) = serde_json::from_value::<Tap>(filled(&wire, page, size)) {
            act::tap(ui, cx, &t);
        }
        return;
    }
    let Some(action) = &b.action else { return };
    let mut values = b.values.clone().unwrap_or_default();
    values.insert("page".into(), page.into());
    if p.per_page.is_some() {
        values.insert("per_page".into(), size.into());
    }
    act::send(cx, action, values);
}
