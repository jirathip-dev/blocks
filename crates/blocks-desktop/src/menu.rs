use blocks_core::{Act, Popover, Tone};
use egui::accesskit::{Role, Toggled};
use egui::emath::TSTransform;
use egui::{
    pos2, vec2, Align, AtomExt, Button, Color32, LayerId, Layout, Order, Popup, PopupCloseBehavior, Rect, RectAlign,
    Response, RichText, ScrollArea, SetOpenCommand, Shape, Stroke, Ui,
};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::drawn::menu_key;
use crate::look::{MARK, TAP};
use crate::text::shown;

pub(crate) const MORE: &str = "…";
const GAP: f32 = 4.0;
const PANE: f32 = 340.0;
const TALL: f32 = 0.6;
const ITEM_H: f32 = 28.0;
const CHECK_W: f32 = 18.0;
const CHECK_K: f32 = 4.5;
const ABOVE: [RectAlign; 2] = [RectAlign::TOP_START, RectAlign::BOTTOM_START];
const BELOW: [RectAlign; 4] = [
    RectAlign::BOTTOM_END,
    RectAlign::BOTTOM_START,
    RectAlign::TOP_END,
    RectAlign::TOP_START,
];

struct Entry<'a> {
    label: &'a str,
    action: Option<&'a str>,
    bad: bool,
    checked: Option<bool>,
    on: bool,
    kbd: &'a [String],
}

pub(crate) fn act(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    act_as(ui, cx, a, false);
}

pub(crate) fn short(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    act_as(ui, cx, a, true);
}

fn act_as(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act, short: bool) {
    match a.menu.as_deref() {
        Some(list) if !list.is_empty() => {
            if let Some(glyph) = a
                .icon
                .as_deref()
                .and_then(act::glyph)
                .filter(|_| cx.desktop.is_some_and(|d| d.contextual))
            {
                acts_resp(ui, cx, &a.label, Button::new(glyph).frame(false), Some(&a.label), list)
                    .on_hover_text(&a.label);
            } else {
                let b = icon_label_button(ui, cx, a, short);
                acts(ui, cx, &a.label, b, None, list);
            }
        }
        Some([]) if a.icon.as_deref().and_then(act::glyph).is_some() => {
            let action = act::sends(a);
            let key = action.unwrap_or(&a.label);
            let on = cx.act_on(action);
            let b = icon_label_button(ui, cx, a, short);
            if act::press_as(ui, cx, Some(key), on, action, b) {
                act::run(ui, cx, a);
            }
        }
        _ if short => act::short(ui, cx, a),
        _ => act::act(ui, cx, a),
    }
}

fn icon_label_button<'a>(ui: &Ui, cx: &Cx<'_>, a: &'a Act, short: bool) -> Button<'a> {
    let b = match a.icon.as_deref().and_then(act::glyph) {
        Some(glyph) => {
            let text = RichText::new(format!("{glyph}  {}", a.label)).color(cx.look.mute(ui));
            Button::new(bidi::text(ui, text))
                .fill(Color32::TRANSPARENT)
                .stroke(Stroke::NONE)
        }
        None => Button::new(bidi::text(ui, &a.label)),
    };
    if short {
        b.truncate()
    } else {
        b
    }
}

fn more<'a>(ui: &mut Ui, cx: &mut Cx<'_>, title: &str, list: &'a [Act], show: bool) -> Option<&'a Act> {
    if list.is_empty() {
        return None;
    }
    let said = format!("{} {title}", cx.art.word("more").unwrap_or("More"));
    let ink = if show {
        cx.look.mute(ui)
    } else {
        egui::Color32::TRANSPARENT
    };
    let text = RichText::new(MORE).color(ink);
    let b = Button::new(bidi::text(ui, text))
        .frame(false)
        .min_size(vec2(14.0, 16.0));
    acts_at(ui, cx, "menu", b, Some(&said), list, &BELOW).1
}

pub(crate) fn beside(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    title: &str,
    list: &[Act],
    on_right_click: bool,
    add: impl FnOnce(&mut Ui, &mut Cx<'_>),
) {
    if let Some(a) = beside_picked(ui, cx, title, list, on_right_click, add) {
        act::run(ui, cx, a);
    }
}

pub(crate) fn beside_picked<'a>(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    title: &str,
    list: &'a [Act],
    on_right_click: bool,
    add: impl FnOnce(&mut Ui, &mut Cx<'_>),
) -> Option<&'a Act> {
    if list.is_empty() {
        add(ui, cx);
        return None;
    }
    if on_right_click && cx.desktop.is_some_and(|d| d.contextual) {
        let content = ui.scope(|ui| add(ui, cx)).response;
        let mut picked = None;
        let open = ui.rect_contains_pointer(content.rect) && ui.input(|i| i.pointer.secondary_clicked());
        egui::Popup::menu(&content)
            .open_memory(open.then_some(egui::SetOpenCommand::Bool(true)))
            .at_pointer_fixed()
            .show(|ui| {
                picked = list_entries(ui, cx, "ctx", list);
                if picked.is_some() {
                    ui.close();
                }
            });
        return picked;
    }
    let id = ui.scope_id().with("row-hover");
    let was_hovered: bool = ui.data(|d| d.get_temp(id)).unwrap_or(false);
    let inner = ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
        let prev_gap = ui.spacing().item_spacing.x;
        ui.spacing_mut().item_spacing.x = 2.0;
        let picked = more(ui, cx, title, list, was_hovered);
        ui.spacing_mut().item_spacing.x = prev_gap;
        let r = ui.with_layout(Layout::top_down(Align::Min), |ui| add(ui, cx)).response;
        (r, picked)
    });
    let (content, mut picked) = inner.inner;
    let hovered = ui.rect_contains_pointer(inner.response.rect);
    if hovered != was_hovered {
        ui.data_mut(|d| d.insert_temp(id, hovered));
        ui.ctx().request_repaint();
    }
    if on_right_click {
        content.context_menu(|ui| {
            picked = list_entries(ui, cx, "ctx", list).or(picked);
        });
    }
    picked
}

pub(crate) fn acts(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, b: Button<'_>, said: Option<&str>, list: &[Act]) {
    if list.is_empty() {
        return;
    }
    if let Some(a) = acts_at(ui, cx, name, b, said, list, &BELOW).1 {
        act::run(ui, cx, a);
    }
}

pub(crate) fn acts_resp(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    name: &str,
    b: Button<'_>,
    said: Option<&str>,
    list: &[Act],
) -> Response {
    let (r, picked) = acts_at(ui, cx, name, b, said, list, &BELOW);
    if let Some(a) = picked {
        act::run(ui, cx, a);
    }
    r
}

pub(crate) fn acts_above(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, b: Button<'_>, said: Option<&str>, list: &[Act]) {
    if list.is_empty() {
        return;
    }
    if let Some(a) = acts_at(ui, cx, name, b, said, list, &ABOVE).1 {
        act::run(ui, cx, a);
    }
}

pub(crate) fn grows(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    name: &str,
    b: Button<'_>,
    said: (&str, &str),
    list: &[Act],
    took: f32,
) -> (Response, f32) {
    let (r, picked) = acts_at(ui, cx, name, b, None, list, &ABOVE);
    if let Some(a) = picked {
        act::run(ui, cx, a);
    }
    let pop = Popup::default_response_id(&r);
    let open = Popup::is_id_open(ui.ctx(), pop);
    ui.ctx()
        .accesskit_node_builder(r.id, |n| n.set_label(if open { said.1 } else { said.0 }));
    let k = ui.ctx().animate_bool_with_time(pop.with("grow"), open, took);
    let at = r.rect.center().to_vec2();
    let grow = TSTransform::from_translation(at)
        * TSTransform::from_scaling(0.4 + 0.6 * k)
        * TSTransform::from_translation(-at);
    ui.ctx().set_transform_layer(LayerId::new(Order::Foreground, pop), grow);
    (r, k)
}

fn acts_at<'a>(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    name: &str,
    b: Button<'_>,
    said: Option<&str>,
    list: &'a [Act],
    at: &[RectAlign],
) -> (Response, Option<&'a Act>) {
    for a in list.iter().filter_map(act::sends) {
        cx.rec.action(a);
    }
    let r = button(ui, cx, name, b, cx.on);
    if let Some(s) = said {
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(s));
    }
    let picked = popup(ui, cx, &r, at, |ui, cx| list_entries(ui, cx, name, list));
    (r, picked.flatten())
}

pub(crate) fn options<'a>(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    name: &str,
    b: Button<'_>,
    on: bool,
    all: &'a [String],
    cur: Option<&str>,
) -> (Response, Option<&'a str>) {
    let r = button(ui, cx, name, b, on && !all.is_empty());
    let picked = popup(ui, cx, &r, &BELOW, |ui, cx| {
        let mut picked = None;
        for o in all {
            let e = Entry {
                label: o,
                action: None,
                bad: false,
                checked: Some(cur == Some(o.as_str())),
                on: true,
                kbd: &[],
            };
            if entry(ui, cx, name, &e) {
                picked = Some(o.as_str());
            }
        }
        picked
    });
    (r, picked.flatten())
}

fn button(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, b: Button<'_>, on: bool) -> Response {
    let r = ui.add_enabled(on, b);
    if let Some(me) = cx.me {
        cx.rec.tap(&menu_key(me, name, None), r.rect, on);
    }
    r
}

fn popup<R>(
    ui: &Ui,
    cx: &mut Cx<'_>,
    r: &Response,
    at: &[RectAlign],
    add: impl FnOnce(&mut Ui, &mut Cx<'_>) -> R,
) -> Option<R> {
    let screen = ui.ctx().content_rect();
    let wide = (screen.width() - 2.0 * cx.look.margin()).clamp(0.0, TAP * 7.0);
    Popup::menu(r)
        .close_behavior(PopupCloseBehavior::CloseOnClickOutside)
        .align(at.first().copied().unwrap_or(RectAlign::BOTTOM_END))
        .align_alternatives(at)
        .gap(GAP)
        .show(|ui| {
            ui.set_min_width(wide.min(180.0));
            ui.set_max_width(wide);
            ui.spacing_mut().item_spacing = vec2(6.0, 2.0);
            ui.spacing_mut().button_padding = vec2(8.0, 4.0);
            let tall = screen.height() * TALL;
            ScrollArea::vertical()
                .max_height(tall)
                .show(ui, |ui| {
                    ui.with_layout(Layout::top_down_justified(Align::Min), |ui| add(ui, cx))
                        .inner
                })
                .inner
        })
        .map(|r| r.inner)
}

fn entry(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, e: &Entry<'_>) -> bool {
    let mut text = RichText::new(e.label);
    if e.bad {
        text = text.color(cx.look.tone(ui, Some(&Tone::Bad)));
    }
    let label = bidi::text(ui, text);
    let kw = crate::kbd::caps_width(ui, e.kbd);
    let b = match (e.checked, kw > 0.0) {
        (Some(_), true) => Button::new((
            "".atom_size(vec2(CHECK_W, 0.0)),
            label,
            "".atom_size(vec2(kw + 8.0, 0.0)),
        )),
        (Some(_), false) => Button::new(("".atom_size(vec2(CHECK_W, 0.0)), label)),
        (None, true) => Button::new((label, "".atom_size(vec2(kw + 8.0, 0.0)))),
        (None, false) => Button::new(label),
    };
    let r = ui.add_enabled(
        e.on,
        b.fill(Color32::TRANSPARENT)
            .stroke(Stroke::NONE)
            .wrap()
            .min_size(vec2(0.0, ITEM_H)),
    );
    if e.checked == Some(true) {
        check(ui, cx, r.rect);
    }
    if !e.kbd.is_empty() {
        let tone = if e.bad {
            crate::kbd::KbdTone::Destructive
        } else {
            crate::kbd::KbdTone::Plain
        };
        let pad = ui.spacing().button_padding.x;
        crate::kbd::paint_caps_right(ui, cx, pos2(r.rect.right() - pad, r.rect.center().y), e.kbd, tone);
    }
    ui.ctx().accesskit_node_builder(r.id, |n| {
        if let Some(c) = e.checked {
            n.set_role(Role::MenuItemRadio);
            n.set_toggled(if c { Toggled::True } else { Toggled::False });
        } else {
            n.set_role(Role::MenuItem);
        }
        if let Some(a) = e.action {
            n.set_author_id(format!("action:{a}"));
        }
    });
    if let Some(me) = cx.me {
        cx.rec.tap(&menu_key(me, name, Some(e.label)), r.rect, e.on);
    }
    let picked = r.clicked();
    if picked {
        ui.close();
    }
    picked
}

fn check(ui: &mut Ui, cx: &Cx<'_>, at: Rect) {
    let c = pos2(
        at.left() + ui.spacing().button_padding.x + CHECK_W / 2.0 - 2.0,
        at.center().y,
    );
    let tick = vec![
        c + vec2(-CHECK_K, 0.0),
        c + vec2(-CHECK_K / 3.0, CHECK_K * 0.7),
        c + vec2(CHECK_K, -CHECK_K * 0.7),
    ];
    ui.painter()
        .add(Shape::line(tick, Stroke::new(MARK / 2.0, cx.look.fg(ui))));
}

pub(crate) fn list_entries<'a>(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, list: &'a [Act]) -> Option<&'a Act> {
    let (mut picked, mut plain, mut ruled) = (None, false, false);
    for a in list {
        let bad = a.tone == Some(Tone::Bad);
        if bad && plain && !ruled {
            ui.separator();
            ruled = true;
        }
        plain |= !bad;
        let action = act::sends(a);
        let e = Entry {
            label: &a.label,
            action,
            bad,
            checked: None,
            on: cx.act_on(action),
            kbd: a.kbd.as_deref().unwrap_or_default(),
        };
        if entry(ui, cx, name, &e) {
            picked = Some(a);
        }
    }
    picked
}

pub(crate) fn pane<R>(
    ui: &Ui,
    cx: &Cx<'_>,
    r: &Response,
    open: bool,
    name: &str,
    add: impl FnOnce(&mut Ui) -> R,
) -> Option<R> {
    pane_of(ui, cx, r, (open, PANE), name, add)
}

pub(crate) fn pane_of<R>(
    ui: &Ui,
    cx: &Cx<'_>,
    r: &Response,
    (open, most): (bool, f32),
    name: &str,
    add: impl FnOnce(&mut Ui) -> R,
) -> Option<R> {
    let wide = (ui.ctx().content_rect().width() - 2.0 * cx.look.margin()).clamp(0.0, most);
    Popup::from_response(r)
        .open_memory(open.then_some(SetOpenCommand::Bool(true)))
        .close_behavior(PopupCloseBehavior::CloseOnClickOutside)
        .align(RectAlign::BOTTOM_START)
        .align_alternatives(&ABOVE)
        .gap(GAP)
        .accessible_name(name)
        .show(|ui| {
            ui.set_width(wide);
            add(ui)
        })
        .map(|r| r.inner)
}

pub(crate) fn peek(p: &Popover, text: &str, r: &Response, ui: &Ui, cx: &Cx<'_>) {
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_role(Role::Button);
        n.set_label(text);
    });
    let opens = (r.clicked() || r.hovered()).then_some(SetOpenCommand::Bool(true));
    let name = p.title.clone().unwrap_or_else(|| text.to_owned());
    let shown = Popup::from_response(r)
        .open_memory(opens)
        .close_behavior(PopupCloseBehavior::IgnoreClicks)
        .align(RectAlign::BOTTOM_START)
        .align_alternatives(&ABOVE)
        .accessible_name(name)
        .show(|ui| {
            if let Some(t) = &p.title {
                bidi::label(ui, RichText::new(t).small().strong().color(cx.look.fg(ui)));
            }
            for i in &p.items {
                let glyph = i.glyph.as_deref().filter(|g| !g.is_empty()).or(match i.tone {
                    Some(Tone::Ok) => Some("✓"),
                    Some(Tone::Warn) => Some("!"),
                    Some(Tone::Bad) => Some("×"),
                    _ => None,
                });
                let line = shown(&i.text, cx.values(), cx.now);
                let ink = if i.tone == Some(Tone::Mute) {
                    cx.look.mute(ui)
                } else {
                    cx.look.fg(ui)
                };
                ui.horizontal(|ui| {
                    if let Some(g) = glyph {
                        bidi::label(
                            ui,
                            RichText::new(g)
                                .small()
                                .strong()
                                .color(cx.look.tone(ui, i.tone.as_ref())),
                        );
                    }
                    bidi::label(ui, RichText::new(line).small().color(ink));
                });
            }
        });
    let at = ui.input(|i| i.pointer.any_click().then(|| i.pointer.interact_pos()).flatten());
    if let (Some(s), Some(at)) = (shown, at) {
        if !s.response.rect.contains(at) && !r.rect.contains(at) {
            Popup::close_id(ui.ctx(), Popup::default_response_id(r));
        }
    }
}
