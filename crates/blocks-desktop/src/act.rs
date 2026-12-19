use blocks_core::{Act, Action, Confirm, Fields, Set, Tap};
use egui::{
    Area, Button, CursorIcon, Frame, Id, OpenUrl, Order, Response, RichText, Role, Sense, StrokeKind, Ui, UiBuilder,
    WidgetInfo,
};
use serde_json::Value;

pub(crate) use crate::art::icon_glyph as glyph;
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
    Pick(Option<String>, String, Value),
    Pill(bool),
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

pub(crate) fn hinted(ui: &Ui, r: Response, hint: Option<&str>) -> Response {
    let Some(h) = hint else { return r };
    if r.has_focus() {
        r.show_tooltip_text(bidi::text(ui, h));
        return r;
    }
    r.on_hover_text(bidi::text(ui, h))
        .on_disabled_hover_text(bidi::text(ui, h))
}

pub(crate) fn sends(a: &Act) -> Option<&str> {
    a.tap.as_ref().map_or(a.action.as_deref(), |t| t.action.as_deref())
}

fn act_button(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act, truncate: bool) -> bool {
    let action = sends(a);
    let key = action.unwrap_or(&a.label);
    let on = cx.act_on(action);
    let keys = a.kbd.as_deref().unwrap_or_default();
    let active = a.pressed == Some(true);
    if let Some(glyph) = a.icon.as_deref().and_then(glyph) {
        let r = icon_resp(ui, cx, (Some(key), on, action), glyph, &a.label, active);
        if let Some(p) = a.pressed {
            ui.ctx().accesskit_node_builder(r.id, |n| {
                n.set_toggled(if p {
                    egui::accesskit::Toggled::True
                } else {
                    egui::accesskit::Toggled::False
                });
            });
        }
        return r.clicked();
    }
    let mut text = egui::RichText::new(&a.label);
    if a.tone == Some(blocks_core::Tone::Bad) {
        text = text.color(cx.look.tone(ui, Some(&blocks_core::Tone::Bad)));
    } else if active {
        text = text.strong().color(cx.look.fg(ui));
    }
    let kw = crate::kbd::caps_width(ui, keys);
    let mut b = if kw > 0.0 {
        use egui::AtomExt;
        Button::new((bidi::text(ui, text), "".atom_size(egui::vec2(kw + 6.0, 0.0))))
    } else {
        Button::new(bidi::text(ui, text))
    };
    if active {
        b = b.fill(cx.look.edge(ui));
    }
    if truncate {
        b = b.truncate();
    }
    let r = pressed(ui, cx, Some(key), on, action, b);
    if !keys.is_empty() {
        let tone = if a.tone == Some(blocks_core::Tone::Bad) {
            crate::kbd::KbdTone::Destructive
        } else {
            crate::kbd::KbdTone::Plain
        };
        let pad = ui.spacing().button_padding.x;
        crate::kbd::paint_caps_right(ui, cx, egui::pos2(r.rect.right() - pad, r.rect.center().y), keys, tone);
    }
    if let Some(p) = a.pressed {
        ui.ctx().accesskit_node_builder(r.id, |n| {
            n.set_toggled(if p {
                egui::accesskit::Toggled::True
            } else {
                egui::accesskit::Toggled::False
            });
        });
    }
    r.clicked()
}

pub(crate) fn act(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    if act_button(ui, cx, a, false) {
        run(ui, cx, a);
    }
}

pub(crate) fn short(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    if act_button(ui, cx, a, true) {
        run(ui, cx, a);
    }
}

fn icon_resp(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    (key, on, action): (Option<&str>, bool, Option<&str>),
    glyph: &str,
    label: &str,
    active: bool,
) -> Response {
    let text = egui::RichText::new(glyph)
        .size(15.0)
        .color(if active { cx.look.fg(ui) } else { cx.look.mute(ui) });
    let fill = if active {
        cx.look.edge(ui)
    } else {
        egui::Color32::TRANSPARENT
    };
    let b = Button::new(text)
        .fill(fill)
        .stroke(egui::Stroke::NONE)
        .min_size(egui::vec2(26.0, 26.0));
    let r = ui.add_enabled(on, b);
    let said = label.to_owned();
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(said));
    if let Some(a) = action {
        cx.rec.action(a);
        let author = format!("action:{a}");
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    }
    if let Some(k) = key {
        cx.rec.tap(k, r.rect, on);
    }
    let r = r.on_hover_text(label);
    if on {
        r.clone().on_hover_cursor(CursorIcon::PointingHand);
    }
    r
}

pub(crate) fn with_form(cx: &Cx<'_>, own: Option<&Fields>, form: Option<&str>) -> Fields {
    let mut all = own.cloned().unwrap_or_default();
    let carried = form.and_then(|f| cx.form(f));
    all.extend(
        carried
            .into_iter()
            .flatten()
            .filter(|(_, v)| !v.is_null())
            .map(|(k, v)| (k.clone(), v.clone())),
    );
    all
}

pub(crate) fn run(ui: &Ui, cx: &mut Cx<'_>, a: &Act) {
    if let Some(question) = &a.confirm {
        let mut tap = a.tap.clone().unwrap_or_else(|| Tap {
            action: a.action.clone(),
            ..Tap::default()
        });
        if a.tap.is_none() {
            tap.values = Some(with_form(cx, a.values.as_ref(), a.form.as_deref()));
        }
        cx.rec.pending = Some(Pending {
            question: question.clone(),
            tap,
            block: cx.me.map(Into::into),
        });
        return;
    }
    match (&a.tap, &a.action) {
        (Some(t), _) => tap(ui, cx, t),
        (None, Some(x)) => send(cx, x, with_form(cx, a.values.as_ref(), a.form.as_deref())),
        (None, None) => {}
    }
}

pub(crate) fn whole(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    t: Option<&Tap>,
    name: &str,
    add: impl FnOnce(&mut Ui, &mut Cx<'_>),
) -> bool {
    whole_inner(ui, cx, t, name, None, add)
}

pub(crate) fn row_target(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    t: Option<&Tap>,
    name: &str,
    target: (&str, &str, bool),
    add: impl FnOnce(&mut Ui, &mut Cx<'_>),
) {
    whole_inner(ui, cx, t, name, Some(target), add);
}

struct RowDrag(String, String);

fn drop_onto(r: &Response, cx: &mut Cx<'_>, (id, action, current): (&str, &str, bool), hot: bool) -> bool {
    r.dnd_set_drag_payload(RowDrag(id.into(), action.into()));
    if let Some(p) = r
        .dnd_release_payload::<RowDrag>()
        .filter(|p| p.0 != id && p.1 == action && cx.act_on(Some(action)))
    {
        send(
            cx,
            action,
            Fields::from_iter([
                ("source".into(), Value::from(p.0.clone())),
                ("target".into(), Value::from(id)),
            ]),
        );
    }
    (!current && hot)
        || r.dnd_hover_payload::<RowDrag>()
            .is_some_and(|p| p.0 != id && p.1 == action)
}

fn whole_inner(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    t: Option<&Tap>,
    name: &str,
    target: Option<(&str, &str, bool)>,
    add: impl FnOnce(&mut Ui, &mut Cx<'_>),
) -> bool {
    let Some(t) = t else {
        add(ui, cx);
        return false;
    };
    let sense = match (cx.on, target.is_some()) {
        (false, _) => Sense::hover(),
        (true, false) => Sense::click(),
        (true, true) => Sense::click_and_drag(),
    };
    let compact = cx.desktop.is_some() && ui.available_width() < 320.0;
    let margin = if compact {
        egui::Margin::symmetric(7, 5)
    } else {
        egui::Margin::symmetric(10, 7)
    };
    let bg_slot = ui.painter().add(egui::Shape::Noop);
    let r = ui
        .scope_builder(UiBuilder::new().sense(sense), |ui| {
            ui.set_min_width(ui.available_width());
            ui.style_mut().interaction.selectable_labels = false;
            egui::Frame::new().inner_margin(margin).show(ui, |ui| {
                ui.set_min_width(ui.available_width());
                add(ui, cx);
            });
        })
        .response;
    r.widget_info(|| WidgetInfo::labeled(Role::Button, cx.on, name));
    if let Some(a) = &t.action {
        let author = format!("action:{a}");
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    }
    if cx.icon_rail {
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
        hinted(ui, r.clone(), Some(name));
    }
    let hot = cx.on && (r.hovered() || r.has_focus());
    let hot = match target.filter(|_| cx.on) {
        Some(target) => drop_onto(&r, cx, target, hot),
        None => hot,
    };
    hover_fill(ui, cx, &r, bg_slot, hot);
    tapped(ui, cx, t, &r);
    cx.on && r.clicked()
}

fn hover_fill(ui: &Ui, cx: &Cx<'_>, r: &Response, bg_slot: egui::layers::ShapeIdx, hot: bool) {
    let fade = if cx.desktop.is_some() && ui.style().animation_time > 0.0 {
        ui.ctx()
            .animate_bool_with_time(r.id.with("row-hover"), hot, ui.style().animation_time)
    } else {
        f32::from(hot)
    };
    if fade > 0.0 {
        let radius = if cx.desktop.is_some() {
            cx.look.control_radius()
        } else {
            ui.style().interact(r).corner_radius
        };
        let fill = cx.look.hover(ui).gamma_multiply(0.55 * fade);
        let stroke = egui::Stroke::new(1.0, cx.look.line(ui).gamma_multiply(fade));
        ui.painter().set(
            bg_slot,
            egui::epaint::RectShape::new(r.rect, radius, fill, stroke, StrokeKind::Inside),
        );
    }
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
    dispatch(ui, cx.rec, cx.me.map(Into::into), t);
}

pub(crate) struct Pending {
    question: Confirm,
    tap: Tap,
    block: Option<String>,
}

impl Pending {
    pub(crate) fn hold(held: &mut Option<Self>, ui: &Ui, cx: &mut Cx<'_>) {
        if held.is_none() {
            *held = cx.rec.pending.take();
        }
        if held.as_ref().is_some_and(|p| p.show(ui, cx)) {
            *held = None;
        }
    }

    fn show(&self, ui: &Ui, cx: &mut Cx<'_>) -> bool {
        let Some(yes) = ask(ui, cx, &self.question, ui.scope_id().with("confirm")) else {
            return false;
        };
        if yes {
            dispatch(ui, cx.rec, self.block.clone(), &self.tap);
        }
        true
    }
}

pub(crate) fn ask(ui: &Ui, cx: &mut Cx<'_>, c: &Confirm, key: Id) -> Option<bool> {
    let screen = ui.ctx().content_rect();
    let look = cx.look;
    Area::new(key.with("area"))
        .order(Order::Foreground)
        .fixed_pos(screen.min)
        .show(ui.ctx(), |ui| {
            ui.set_min_size(screen.size());
            ui.painter().rect_filled(screen, 0.0, look.bg(ui).gamma_multiply(0.6));
            ui.interact(screen, key.with("backdrop"), Sense::click());
            let dialog = UiBuilder::new()
                .accessibility_role(Role::AlertDialog)
                .accessibility_label(c.title.clone())
                .max_rect(screen.shrink2(egui::vec2(screen.width() / 4.0, screen.height() / 3.0)));
            ui.scope_builder(dialog, |ui| {
                Frame::popup(ui.style())
                    .show(ui, |ui| {
                        bidi::label(ui, RichText::new(&c.title).strong().color(look.fg(ui)));
                        if let Some(m) = &c.message {
                            bidi::para(ui, RichText::new(m).color(look.mute(ui)));
                        }
                        ui.horizontal(|ui| {
                            let no = press_as(
                                ui,
                                cx,
                                Some("confirm:cancel"),
                                true,
                                None,
                                Button::new(bidi::text(ui, "cancel")),
                            );
                            let ok = c.ok.as_deref().unwrap_or("ok");
                            let yes = press_as(ui, cx, Some("confirm:ok"), true, None, Button::new(bidi::text(ui, ok)));
                            (no || yes).then_some(yes)
                        })
                        .inner
                    })
                    .inner
            })
            .inner
        })
        .inner
}

fn dispatch(ui: &Ui, rec: &mut crate::drawn::Rec, block: Option<String>, t: &Tap) {
    if let Some(u) = &t.url {
        ui.ctx().open_url(OpenUrl::new_tab(u));
    }
    if let Some(c) = &t.copy {
        ui.ctx().copy_text(c.clone());
    }
    if let Some(s) = &t.set {
        rec.did(Did::Set(s.clone()));
    }
    let go = [
        t.open.clone().map(Event::Open),
        t.sheet.clone().map(Event::Sheet),
        t.thread.clone().map(Event::Thread),
    ];
    for e in go.into_iter().flatten() {
        rec.did(Did::Event(e));
    }
    if let Some(a) = &t.action {
        rec.did(Did::Event(Event::Act(Action {
            screen: String::new(),
            block,
            action: a.clone(),
            values: t.values.clone().unwrap_or_default(),
        })));
    }
}

pub(crate) fn pick(cx: &mut Cx<'_>, name: &str, value: impl Into<Value>) {
    let scope = cx.me.map(String::from);
    cx.rec.did(Did::Pick(scope, name.into(), value.into()));
}

#[cfg(test)]
mod tests {
    use super::glyph;

    #[test]
    fn an_icon_is_a_named_symbol_a_glyph_or_nothing() {
        assert_eq!(glyph("more"), Some("…"));
        assert_eq!(glyph("gear"), Some("⚙"));
        assert_eq!(glyph("\u{e154}"), Some("\u{e154}"));
        assert_eq!(glyph("★"), Some("★"));
        assert_eq!(glyph("nothing-drawn"), None);
        assert_eq!(glyph(""), None);
    }
}
