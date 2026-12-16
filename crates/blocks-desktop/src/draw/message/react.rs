use blocks_core::{Act, Fields, Message, Reaction};
use egui::accesskit::{Role, Toggled};
use egui::emath::{Numeric, TSTransform};
use egui::{vec2, Align, Button, CornerRadius, Key, Layout, Rect, Response, RichText, Sense, Stroke, TextWrapMode, Ui, Vec2};

use super::emoji::{name_of, ALL, QUICK};
use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::menu;

const CHIP: f32 = 32.0;
const POP: f64 = 0.24;
const PICK: f32 = 32.0;

#[derive(Clone, Default)]
struct Chips {
    wire: Vec<Reaction>,
    now: Vec<Reaction>,
    pops: Vec<(String, f64, bool)>,
    open: bool,
    query: String,
}

pub(super) fn with_menu(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>, add: impl FnOnce(&mut Ui, &mut Cx<'_>)) -> bool {
    let mut list = Vec::new();
    if b.react.is_some() {
        let label = cx.art.word("add-reaction").unwrap_or("Add reaction…");
        list.push(Act {
            label: label.into(),
            ..Act::default()
        });
    }
    list.extend(b.menu.iter().flatten().cloned());
    let picked = menu::beside_picked(ui, cx, &b.name, &list, true, add);
    let adds = |a: &Act| b.react.is_some() && list.first().is_some_and(|f| std::ptr::eq(f, a));
    match picked {
        Some(a) if adds(a) => true,
        Some(a) => {
            act::run(ui, cx, a);
            false
        }
        None => false,
    }
}

fn load(b: &Message, ui: &Ui, id: egui::Id) -> Chips {
    let wire = b.reactions.clone().unwrap_or_default();
    let was: Option<Chips> = ui.data(|d| d.get_temp(id));
    match was {
        Some(c) if c.wire == wire => c,
        Some(c) => Chips {
            pops: popped(&c.now, &wire, ui.input(|i| i.time)),
            now: wire.clone(),
            wire,
            ..c
        },
        None => Chips {
            now: wire.clone(),
            wire,
            ..Chips::default()
        },
    }
}

fn popped(old: &[Reaction], new: &[Reaction], t: f64) -> Vec<(String, f64, bool)> {
    let count = |all: &[Reaction], e: &str| all.iter().find(|r| r.emoji == e).map(|r| r.count);
    let each = new.iter().filter_map(|r| match count(old, &r.emoji) {
        None | Some(0) if r.count > 0 => Some((r.emoji.clone(), t, true)),
        Some(c) if r.count > c => Some((r.emoji.clone(), t, false)),
        _ => None,
    });
    each.collect()
}

pub(super) fn chips(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>, end: bool, open: bool) {
    let id = ui.scope_id().with(("reactions", b.id.as_deref()));
    let mut st = load(b, ui, id);
    let shown: Vec<Reaction> = st.now.iter().filter(|r| r.count > 0).cloned().collect();
    let mut add = None;
    let layout = if end {
        Layout::right_to_left(Align::Min).with_main_wrap(true)
    } else {
        Layout::left_to_right(Align::Min).with_main_wrap(true)
    };
    if !shown.is_empty() {
        ui.with_layout(layout, |ui| {
            let mut all: Vec<Option<&Reaction>> = shown.iter().map(Some).collect();
            if b.react.is_some() {
                all.push(None);
            }
            if end {
                all.reverse();
            }
            for r in all {
                match r {
                    Some(r) => chip(b, r, &mut st, ui, cx),
                    None => add = Some(plus(ui, cx)),
                }
            }
        });
    }
    if b.react.is_some() {
        let anchor = add.clone().unwrap_or_else(|| {
            let at = Rect::from_min_size(ui.cursor().min, Vec2::ZERO);
            ui.interact(at, id.with("at"), Sense::hover())
        });
        picker(b, &mut st, ui, cx, (&anchor, add.as_ref()), open);
    }
    ui.data_mut(|d| d.insert_temp(id, st));
}

fn short(n: u64) -> String {
    match n {
        0..=999 => n.to_string(),
        1000..=9999 if (n % 1000) / 100 > 0 => format!("{}.{}k", n / 1000, (n % 1000) / 100),
        _ => format!("{}k", n / 1000),
    }
}

fn said(r: &Reaction) -> String {
    let name = name_of(&r.emoji).map_or_else(|| r.emoji.clone(), |n| format!("{} {n}", r.emoji));
    let mine = if r.mine == Some(true) { ", you reacted" } else { "" };
    format!("{name}, {}{mine}", r.count)
}

fn chip(b: &Message, r: &Reaction, st: &mut Chips, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let mine = r.mine == Some(true);
    let text = format!("{}{} {}", if mine { "✓ " } else { "" }, r.emoji, short(r.count));
    let fill = if mine { look.edge(ui) } else { look.bg(ui) };
    let button = Button::selectable(mine, bidi::text(ui, RichText::new(text).small().strong().color(look.fg(ui))))
        .fill(fill)
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(CornerRadius::same(u8::MAX))
        .wrap_mode(TextWrapMode::Extend)
        .min_size(vec2(CHIP, CHIP));
    let action = b.react.as_deref();
    let key = cx.me.map(|m| format!("{m}:react:{}", r.emoji));
    let on = action.is_some() && cx.act_on(action);
    let t = ui.input(|i| i.time);
    let pop = st.pops.iter().find(|p| p.0 == r.emoji && t - p.1 < took(cx)).map(|p| (p.1, p.2));
    let start = ui.ctx().graphics(|g| g.get(ui.layer_id()).map(egui::layers::PaintList::next_idx));
    let k = pop.map(|(at, added)| (f32::from_f64(((t - at) / took(cx)).clamp(0.0, 1.0)), added));
    let fade = k.filter(|p| p.1).map_or(1.0, |p| p.0);
    let was = ui.opacity();
    ui.multiply_opacity(fade);
    let resp = act::pressed(ui, cx, key.as_deref(), on, action, button);
    ui.set_opacity(was);
    if let (Some(start), Some(k)) = (start, k) {
        grow(ui, cx, &resp, start, k);
    }
    let name = said(r);
    ui.ctx().accesskit_node_builder(resp.id, |n| {
        n.set_label(name);
        n.set_toggled(if mine { Toggled::True } else { Toggled::False });
    });
    if resp.clicked() {
        flip(st, &r.emoji, !mine, t);
        send(cx, action, &r.emoji, !mine);
    }
}

fn took(cx: &Cx<'_>) -> f64 {
    POP * cx.look.style.as_ref().map_or(1.0, |s| f64::from(s.motion))
}

fn grow(ui: &Ui, cx: &Cx<'_>, r: &Response, start: egui::layers::ShapeIdx, (k, added): (f32, bool)) {
    ui.ctx().request_repaint();
    if cx.look.still {
        return;
    }
    let from = if added { 0.6 } else { 1.0 };
    let scale = if k < 0.6 {
        from + (1.12 - from) * k / 0.6
    } else {
        1.12 - 0.12 * (k - 0.6) / 0.4
    };
    let at = r.rect.center().to_vec2();
    let t = TSTransform::from_translation(at) * TSTransform::from_scaling(scale) * TSTransform::from_translation(-at);
    ui.ctx().graphics_mut(|g| {
        let list = g.entry(ui.layer_id());
        let end = list.next_idx();
        list.transform_range(start, end, t);
    });
}

fn flip(st: &mut Chips, emoji: &str, on: bool, t: f64) {
    let old = st.now.clone();
    match st.now.iter_mut().find(|r| r.emoji == emoji) {
        Some(r) => {
            r.mine = on.then_some(true);
            r.count = if on { r.count + 1 } else { r.count.saturating_sub(1) };
        }
        None if on => st.now.push(Reaction {
            emoji: emoji.into(),
            count: 1,
            mine: Some(true),
        }),
        None => {}
    }
    st.pops = popped(&old, &st.now, t);
}

fn send(cx: &mut Cx<'_>, action: Option<&str>, emoji: &str, on: bool) {
    let Some(a) = action else { return };
    let mut values = Fields::new();
    values.insert("emoji".into(), emoji.into());
    values.insert("on".into(), on.into());
    act::send(cx, a, values);
}

fn plus(ui: &mut Ui, cx: &mut Cx<'_>) -> Response {
    let look = cx.look;
    let button = Button::new(bidi::text(ui, RichText::new("☺+").small().color(look.mute(ui))))
        .fill(look.bg(ui))
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(CornerRadius::same(u8::MAX))
        .wrap_mode(TextWrapMode::Extend)
        .min_size(vec2(CHIP, CHIP));
    let key = cx.me.map(|m| format!("{m}:react:add"));
    let r = act::pressed(ui, cx, key.as_deref(), cx.on, None, button);
    let name = cx.art.word("add-reaction-button").unwrap_or("Add reaction").to_owned();
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
    r
}

fn picker(b: &Message, st: &mut Chips, ui: &Ui, cx: &mut Cx<'_>, (anchor, add): (&Response, Option<&Response>), open: bool) {
    let open = open || add.is_some_and(Response::clicked);
    let fresh = !st.open;
    let title = cx.art.word("add-reaction-button").unwrap_or("Add reaction").to_owned();
    let mut picked = None;
    let shown = menu::pane(ui, cx, anchor, open, &title, |ui| {
        picked = pick(st, ui, cx, &title, fresh);
        if picked.is_some() {
            ui.close();
        }
    });
    if st.open && shown.is_none() {
        if let Some(a) = add {
            a.request_focus();
        }
    }
    st.open = shown.is_some();
    let Some(e) = picked else { return };
    st.query.clear();
    let mine = st.now.iter().any(|r| r.emoji == e && r.mine == Some(true));
    if !mine {
        flip(st, &e, true, ui.input(|i| i.time));
        send(cx, b.react.as_deref(), &e, true);
    }
}

fn pick(st: &mut Chips, ui: &mut Ui, cx: &Cx<'_>, title: &str, fresh: bool) -> Option<String> {
    let look = cx.look;
    let mut picked = None;
    bidi::label(ui, RichText::new(title).strong().color(look.fg(ui)));
    ui.horizontal_wrapped(|ui| {
        for e in QUICK {
            let mine = st.now.iter().any(|r| r.emoji == e && r.mine == Some(true));
            if face(ui, e, mine) {
                picked = Some(e.to_owned());
            }
        }
    });
    let hint = bidi::text(ui, cx.art.word("search-emoji").unwrap_or("Search emoji"));
    let id = ui.make_persistent_id("emoji-search");
    let enter = ui.memory(|m| m.has_focus(id)) && ui.input_mut(|i| i.consume_key(egui::Modifiers::NONE, Key::Enter));
    let field = bidi::edit(ui, &mut st.query, true, |e| e.id(id).hint_text(hint).desired_width(f32::INFINITY));
    if fresh {
        field.request_focus();
    }
    let q = st.query.to_lowercase();
    let found: Vec<&str> = ALL.iter().filter(|(_, n)| n.contains(q.as_str())).map(|(e, _)| *e).collect();
    if enter {
        picked = found.first().map(|e| (*e).to_owned()).or(picked);
    }
    let group = cx.art.word("smileys-people").unwrap_or("Smileys & people");
    bidi::label(ui, RichText::new(group).small().strong().color(look.mute(ui)));
    let grid = ui.horizontal_wrapped(|ui| {
        for e in found {
            if face(ui, e, false) {
                picked = Some(e.to_owned());
            }
        }
    });
    ui.ctx().accesskit_node_builder(grid.response.id, |n| {
        n.set_role(Role::Grid);
        n.set_label(group);
    });
    picked
}

fn face(ui: &mut Ui, e: &str, mine: bool) -> bool {
    let r = ui.add(Button::selectable(mine, bidi::text(ui, e)).min_size(vec2(PICK, PICK)));
    let name = name_of(e).map_or_else(|| e.to_owned(), |n| format!("{e} {n}"));
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
    r.clicked()
}
