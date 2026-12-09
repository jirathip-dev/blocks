use blocks::{Act, Tone};
use egui::accesskit::{Role, Toggled};
use egui::{
    pos2, vec2, Align, AtomExt, Button, Layout, Popup, PopupCloseBehavior, Rect, RectAlign, Response, RichText,
    ScrollArea, Shape, Stroke, Ui,
};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::drawn::menu_key;
use crate::look::{MARK, TAP};

pub(crate) const MORE: &str = "…";
const GAP: f32 = 4.0;
const TALL: f32 = 0.6;
const BELOW: [RectAlign; 3] = [RectAlign::BOTTOM_START, RectAlign::TOP_END, RectAlign::TOP_START];

struct Entry<'a> {
    label: &'a str,
    action: Option<&'a str>,
    bad: bool,
    checked: Option<bool>,
    on: bool,
}

pub(crate) fn act(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    match a.menu.as_deref().filter(|m| !m.is_empty()) {
        Some(list) => {
            let b = Button::new(bidi::text(ui, &a.label));
            acts(ui, cx, &a.label, b, None, list);
        }
        None => act::act(ui, cx, a),
    }
}

fn more(ui: &mut Ui, cx: &mut Cx<'_>, title: &str, list: &[Act]) {
    if list.is_empty() {
        return;
    }
    let said = format!("{} {title}", cx.art.word("more").unwrap_or("More"));
    let b = Button::new(bidi::text(ui, MORE));
    acts(ui, cx, "menu", b, Some(&said), list);
}

pub(crate) fn beside(ui: &mut Ui, cx: &mut Cx<'_>, title: &str, list: &[Act], add: impl FnOnce(&mut Ui, &mut Cx<'_>)) {
    if list.is_empty() {
        return add(ui, cx);
    }
    ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
        more(ui, cx, title, list);
        ui.with_layout(Layout::top_down(Align::Min), |ui| add(ui, cx));
    });
}

pub(crate) fn acts(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, b: Button<'_>, said: Option<&str>, list: &[Act]) {
    if list.is_empty() {
        return;
    }
    for a in list.iter().filter_map(act::sends) {
        cx.rec.action(a);
    }
    let r = button(ui, cx, name, b, cx.on);
    if let Some(s) = said {
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(s));
    }
    let picked = popup(ui, cx, &r, |ui, cx| {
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
            };
            if entry(ui, cx, name, &e) {
                picked = Some(a);
            }
        }
        picked
    });
    if let Some(a) = picked.flatten() {
        act::run(ui, cx, a);
    }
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
    let picked = popup(ui, cx, &r, |ui, cx| {
        let mut picked = None;
        for o in all {
            let e = Entry {
                label: o,
                action: None,
                bad: false,
                checked: Some(cur == Some(o.as_str())),
                on: true,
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

fn popup<R>(ui: &Ui, cx: &mut Cx<'_>, r: &Response, add: impl FnOnce(&mut Ui, &mut Cx<'_>) -> R) -> Option<R> {
    let screen = ui.ctx().content_rect();
    let wide = (screen.width() - 2.0 * cx.look.margin()).clamp(0.0, TAP * 8.0);
    Popup::menu(r)
        .close_behavior(PopupCloseBehavior::CloseOnClickOutside)
        .align(RectAlign::BOTTOM_END)
        .align_alternatives(&BELOW)
        .gap(GAP)
        .show(|ui| {
            ui.set_min_width(wide.min(TAP * 4.0));
            ui.set_max_width(wide);
            let tall = screen.height() * TALL;
            ScrollArea::vertical().max_height(tall).show(ui, |ui| add(ui, cx)).inner
        })
        .map(|r| r.inner)
}

fn entry(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, e: &Entry<'_>) -> bool {
    let mut text = RichText::new(e.label);
    if e.bad {
        text = text.color(cx.look.tone(ui, Some(&Tone::Bad)));
    }
    let label = bidi::text(ui, text);
    let b = match e.checked {
        Some(_) => Button::new(("".atom_size(vec2(TAP / 2.0, 0.0)), label)),
        None => Button::new(label),
    };
    let r = ui.add_enabled(e.on, b.wrap().min_size(vec2(0.0, TAP)));
    if e.checked == Some(true) {
        check(ui, cx, r.rect);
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

fn check(ui: &Ui, cx: &Cx<'_>, at: Rect) {
    let k = TAP / 8.0;
    let c = pos2(at.left() + ui.spacing().button_padding.x + TAP / 4.0, at.center().y);
    let tick = vec![c + vec2(-k, 0.0), c + vec2(-k / 3.0, k * 0.7), c + vec2(k, -k * 0.7)];
    ui.painter()
        .add(Shape::line(tick, Stroke::new(MARK / 2.0, cx.look.fg(ui))));
}
