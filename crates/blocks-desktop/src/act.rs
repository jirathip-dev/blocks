use blocks::{Act, Action, Fields, Set, Tap};
use egui::{Button, CursorIcon, OpenUrl, Response, Role, Sense, StrokeKind, Ui, UiBuilder, WidgetInfo};
use serde_json::Value;

use crate::bidi;
use crate::cx::Cx;

/// What the user did in a pass, for the app to carry out.
#[derive(Clone, Debug, PartialEq)]
pub enum Event {
    Act(Action),
    Open(String),
    Sheet(String),
    Thread(String),
    Refresh,
    Dropped(String),
}

pub(crate) enum Did {
    Event(Event),
    Set(Vec<Set>),
    Pick(String, Value),
}

pub(crate) fn press(ui: &mut Ui, cx: &mut Cx<'_>, action: Option<&str>, b: Button<'_>) -> bool {
    let (key, on) = (cx.me, cx.on);
    press_as(ui, cx, key, on, action, b)
}

pub(crate) fn press_as(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    key: Option<&str>,
    on: bool,
    action: Option<&str>,
    b: Button<'_>,
) -> bool {
    pressed(ui, cx, key, on, action, b).clicked()
}

pub(crate) fn pressed(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    key: Option<&str>,
    on: bool,
    action: Option<&str>,
    b: Button<'_>,
) -> Response {
    let r = ui.add_enabled(on, b);
    if let Some(a) = action {
        cx.rec.action(a);
        let author = format!("action:{a}");
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    }
    if let Some(k) = key {
        cx.rec.tap(k, r.rect, on);
    }
    r
}

pub(crate) fn sends(a: &Act) -> Option<&str> {
    a.tap.as_ref().map_or(a.action.as_deref(), |t| t.action.as_deref())
}

pub(crate) fn act(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    let action = sends(a);
    let key = action.unwrap_or(&a.label);
    let on = cx.act_on(action);
    if press_as(ui, cx, Some(key), on, action, Button::new(bidi::text(ui, &a.label))) {
        run(ui, cx, a);
    }
}

pub(crate) fn run(ui: &Ui, cx: &mut Cx<'_>, a: &Act) {
    match (&a.tap, &a.action) {
        (Some(t), _) => tap(ui, cx, t),
        (None, Some(x)) => send(cx, x, a.values.clone().unwrap_or_default()),
        (None, None) => {}
    }
}

pub(crate) fn whole(ui: &mut Ui, cx: &mut Cx<'_>, t: Option<&Tap>, name: &str, add: impl FnOnce(&mut Ui, &mut Cx<'_>)) {
    let Some(t) = t else { return add(ui, cx) };
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let r = ui
        .scope_builder(UiBuilder::new().sense(sense), |ui| {
            ui.set_min_width(ui.available_width());
            ui.style_mut().interaction.selectable_labels = false;
            add(ui, cx);
        })
        .response;
    r.widget_info(|| WidgetInfo::labeled(Role::Button, cx.on, name));
    if let Some(a) = &t.action {
        let author = format!("action:{a}");
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    }
    if cx.on && (r.hovered() || r.has_focus()) {
        let v = ui.style().interact(&r);
        ui.painter()
            .rect_stroke(r.rect, v.corner_radius, v.bg_stroke, StrokeKind::Inside);
    }
    tapped(ui, cx, t, &r);
}

pub(crate) fn send(cx: &mut Cx<'_>, action: &str, values: Fields) {
    let block = cx.me.map(Into::into);
    let a = Action {
        screen: String::new(),
        block,
        action: action.into(),
        values,
    };
    cx.rec.did(Did::Event(Event::Act(a)));
}

pub(crate) fn tapped(ui: &Ui, cx: &mut Cx<'_>, t: &Tap, r: &Response) {
    if let Some(a) = &t.action {
        cx.rec.action(a);
    }
    if let Some(me) = cx.me {
        cx.rec.tap(me, r.rect, cx.on);
    }
    if !cx.on {
        return;
    }
    if r.clone().on_hover_cursor(CursorIcon::PointingHand).clicked() {
        tap(ui, cx, t);
    }
}

pub(crate) fn tap(ui: &Ui, cx: &mut Cx<'_>, t: &Tap) {
    if let Some(u) = &t.url {
        ui.ctx().open_url(OpenUrl::new_tab(u));
    }
    if let Some(c) = &t.copy {
        ui.ctx().copy_text(c.clone());
    }
    if let Some(s) = &t.set {
        cx.rec.did(Did::Set(s.clone()));
    }
    let go = [
        t.open.clone().map(Event::Open),
        t.sheet.clone().map(Event::Sheet),
        t.thread.clone().map(Event::Thread),
    ];
    for e in go.into_iter().flatten() {
        cx.rec.did(Did::Event(e));
    }
    if let Some(a) = &t.action {
        send(cx, a, t.values.clone().unwrap_or_default());
    }
}

pub(crate) fn pick(cx: &mut Cx<'_>, name: &str, value: impl Into<Value>) {
    cx.rec.did(Did::Pick(name.into(), value.into()));
}
