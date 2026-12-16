use blocks_core::{Command, CommandItem, EmptyState, Found};
use egui::text::{LayoutJob, TextWrapping};
use egui::accesskit::Role;
use egui::{
    pos2, vec2, Align, FontSelection, Id, Key, Modifiers, Rect, Response, RichText, Sense, Shape, TextWrapMode, Ui,
    UiBuilder, WidgetInfo,
};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::kbd::{caps_width, paint_caps_right, KbdTone};
use crate::look::{RING, TAP};

pub(super) const DRAW: Option<Draw<Command>> = Some(draw);

const SEARCH: &str = "Search commands";

#[derive(Clone, Default)]
struct St {
    q: String,
    at: usize,
    seen: String,
}

fn chord(keys: &[String]) -> Option<(Modifiers, Key)> {
    let mut m = Modifiers::NONE;
    let mut key = None;
    for k in keys {
        match k.to_lowercase().as_str() {
            "mod" | "⌘" | "cmd" | "command" | "meta" => m |= Modifiers::COMMAND,
            "ctrl" | "⌃" | "control" => m |= Modifiers::CTRL,
            "alt" | "⌥" | "opt" | "option" => m |= Modifiers::ALT,
            "shift" | "⇧" => m |= Modifiers::SHIFT,
            other => key = Key::from_name(other).or_else(|| Key::from_name(&other.to_uppercase())),
        }
    }
    key.map(|k| (m, k))
}

fn draw(b: &Command, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = Id::unique(("blocks-command", b.id.as_deref()));
    let mut st: St = ui.data_mut(|d| d.get_temp(id)).unwrap_or_default();
    let look = cx.look;
    let name = b.placeholder.clone().unwrap_or_else(|| SEARCH.into());
    let width = ui.available_width();
    let hint = bidi::text(ui, name.as_str());
    let field = bidi::edit(ui, &mut st.q, cx.on, |e| e.hint_text(hint).desired_width(width));
    ui.ctx().accesskit_node_builder(field.id, |n| n.set_label(name.as_str()));
    if let Some(a) = b.query.as_deref() {
        cx.rec.action(a);
        if field.changed() {
            act::send(cx, a, [("q".into(), Value::from(st.q.as_str()))].into_iter().collect());
        }
    }
    let seen = b.seen(&st.q);
    let order: Vec<&CommandItem> = seen.iter().flat_map(|(_, items)| items.iter().map(|f| f.0)).collect();
    if st.seen != st.q {
        st.seen.clone_from(&st.q);
        st.at = order.iter().position(|c| c.enabled()).unwrap_or(0);
    }
    if field.has_focus() {
        keys(&order, &mut st, ui, cx);
    }
    shortcuts(b, &field, ui, cx);
    if seen.is_empty() {
        empty(b, ui, cx);
    }
    let mut k = 0;
    for (heading, items) in &seen {
        if let Some(h) = heading {
            bidi::label(ui, RichText::new(*h).small().strong().color(look.mute(ui)));
        }
        for f in items {
            item(f, k == st.at, ui, cx);
            k += 1;
        }
    }
    if let Some(foot) = b.footer.as_ref().filter(|f| !f.is_empty()) {
        let hints: Vec<String> = foot.iter().map(|h| format!("{} {}", h.kbd.join(" "), h.label)).collect();
        bidi::label(ui, RichText::new(hints.join(" · ")).small().color(look.mute(ui)));
    }
    ui.data_mut(|d| d.insert_temp(id, st));
}

fn empty(b: &Command, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    match &b.empty {
        Some(EmptyState::Rich(r)) => {
            bidi::label(ui, RichText::new(&r.title).strong().color(look.fg(ui)));
            if let Some(d) = r.detail.as_deref() {
                bidi::label(ui, RichText::new(d).color(look.mute(ui)));
            }
        }
        _ => {
            bidi::label(ui, RichText::new(b.empty_text()).color(look.mute(ui)));
        }
    }
}

fn keys(order: &[&CommandItem], st: &mut St, ui: &Ui, cx: &mut Cx<'_>) {
    let on: Vec<usize> = order.iter().enumerate().filter(|(_, c)| c.enabled()).map(|(i, _)| i).collect();
    let pressed = |k: Key| ui.input_mut(|i| i.consume_key(Modifiers::NONE, k));
    if pressed(Key::ArrowDown) {
        st.at = on.iter().copied().find(|i| *i > st.at).unwrap_or(st.at);
    } else if pressed(Key::ArrowUp) {
        st.at = on.iter().rev().copied().find(|i| *i < st.at).unwrap_or(st.at);
    } else if pressed(Key::Home) {
        st.at = on.first().copied().unwrap_or(st.at);
    } else if pressed(Key::End) {
        st.at = on.last().copied().unwrap_or(st.at);
    } else if pressed(Key::Enter) {
        if let Some(c) = order.get(st.at) {
            run(c, ui, cx);
        }
    } else if pressed(Key::Escape) {
        st.q.clear();
    }
}

fn run(c: &CommandItem, ui: &Ui, cx: &mut Cx<'_>) {
    if let Some(t) = c.tap.as_ref().filter(|_| c.enabled() && cx.on) {
        act::tap(ui, cx, t);
    }
}

fn shortcuts(b: &Command, field: &Response, ui: &Ui, cx: &mut Cx<'_>) {
    if ui.ctx().egui_wants_keyboard_input() && !field.has_focus() {
        return;
    }
    let hit = b.groups.iter().flat_map(|g| &g.items).filter(|c| c.enabled()).find(|c| {
        let ch = c.shortcut.as_deref().and_then(chord);
        ch.is_some_and(|(m, k)| ui.input_mut(|i| i.consume_key(m, k)))
    });
    if let Some(c) = hit {
        run(c, ui, cx);
    }
}

fn caption(f: &Found<'_>, ui: &mut Ui, cx: &Cx<'_>) {
    let (c, hits) = (f.0, &f.1);
    let look = cx.look;
    let style = ui.style().clone();
    let ink = if c.enabled() { look.fg(ui) } else { look.mute(ui) };
    let mut job = LayoutJob::default();
    let chars: Vec<char> = c.label.chars().collect();
    let mut at = 0;
    for &(from, to) in hits.iter().filter(|(a, z)| a < z && *z <= chars.len()) {
        let plain: String = chars.get(at..from).unwrap_or_default().iter().collect();
        let bold: String = chars.get(from..to).unwrap_or_default().iter().collect();
        RichText::new(plain).color(ink).append_to(&mut job, &style, FontSelection::Default, Align::Center);
        RichText::new(bold).color(ink).strong().append_to(&mut job, &style, FontSelection::Default, Align::Center);
        at = to;
    }
    let rest: String = chars.get(at..).unwrap_or_default().iter().collect();
    RichText::new(rest).color(ink).append_to(&mut job, &style, FontSelection::Default, Align::Center);
    if let Some(s) = c.subtitle.as_deref().filter(|s| !s.is_empty()) {
        let t = RichText::new(format!("  {s}")).small().color(look.mute(ui));
        t.append_to(&mut job, &style, FontSelection::Default, Align::Center);
    }
    job.wrap = TextWrapping::truncate_at_width(ui.available_width());
    ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
    bidi::label(ui, job);
}

fn item(f: &Found<'_>, active: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let c = f.0;
    let look = cx.look;
    let sense = if cx.on && c.enabled() { Sense::click() } else { Sense::hover() };
    let keys = c.shortcut.clone().unwrap_or_default();
    let caps = caps_width(ui, &keys);
    let under = ui.painter().add(Shape::Noop);
    let r = ui
        .scope_builder(UiBuilder::new().id_salt(("cmd", &c.id)).sense(sense), |ui| {
            ui.set_min_width(ui.available_width());
            ui.horizontal(|ui| {
                ui.set_min_height(TAP);
                ui.style_mut().interaction.selectable_labels = false;
                if let Some(g) = c.icon.as_deref().and_then(act::glyph) {
                    bidi::label(ui, RichText::new(g).color(look.mute(ui)));
                }
                ui.scope(|ui| {
                    ui.set_max_width((ui.available_width() - caps - TAP).max(0.0));
                    caption(f, ui, cx);
                });
                if let Some(l) = &c.badge {
                    let text = blocks_text(l, cx);
                    look.badge_pill(ui, &text, l.tone.as_ref());
                }
            });
        })
        .response;
    if active {
        let fill = look.tint(ui, look.lead(ui), 0.1);
        ui.painter().set(under, egui::epaint::RectShape::filled(r.rect, look.control_radius(), fill));
        let bar = Rect::from_min_size(pos2(r.rect.left(), r.rect.top() + RING * 2.0), vec2(RING, r.rect.height() - RING * 4.0));
        ui.painter().rect_filled(bar, look.control_radius(), look.lead(ui));
    }
    if !keys.is_empty() {
        paint_caps_right(ui, cx, pos2(r.rect.right() - RING * 2.0, r.rect.center().y), &keys, KbdTone::Plain);
    }
    let label = c.label.clone();
    r.widget_info(|| WidgetInfo::selected(Role::ListBoxOption, c.enabled(), active, &label));
    cx.rec.tap(&c.id, r.rect, cx.on && c.enabled());
    if let Some(a) = c.tap.as_ref().and_then(|t| t.action.as_deref()) {
        cx.rec.action(a);
    }
    if r.clicked() {
        run(c, ui, cx);
    }
}

fn blocks_text(l: &blocks_core::Label, cx: &Cx<'_>) -> String {
    crate::text::shown(&l.text, cx.values(), cx.now)
}
