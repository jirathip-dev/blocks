use blocks_core::{Block, Fields, Screen, ScreenSearch};
use egui::{vec2, Button, Id, Key, KeyboardShortcut, Modifiers, RichText, Stroke, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::Cx;

const FIND: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::F);
const BAR: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::K);

pub(super) fn found(b: &Screen) -> Option<(&str, &[Block])> {
    let s = b.search.as_ref()?;
    let q = s.value.as_deref().filter(|q| !q.is_empty())?;
    Some((q, s.results.as_deref().unwrap_or_default()))
}

pub(super) fn results(q: &str, hits: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) {
    if hits.is_empty() {
        let none = format!("No chats or messages match \u{201c}{q}\u{201d}.");
        bidi::label(ui, RichText::new(none).color(cx.look.mute(ui)));
        return;
    }
    cx.blocks(ui, hits);
}

pub(super) fn field(s: &ScreenSearch, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("search");
    let start = || (false, s.value.clone().unwrap_or_default());
    let (mut open, mut q) = ui.data(|d| d.get_temp::<(bool, String)>(id)).unwrap_or_else(start);
    let palette = ui.data(|d| d.get_temp::<()>(Id::NULL.with("blocks-palette")).is_some());
    let mut opened = ui.input_mut(|i| i.consume_shortcut(&FIND) || (!palette && i.consume_shortcut(&BAR)));
    if !open && q.is_empty() && !opened {
        opened = button(ui, cx);
    }
    open |= opened;
    if open || !q.is_empty() {
        let hint = bidi::text(ui, s.placeholder.as_deref().unwrap_or("Search"));
        let wide = ui.available_width();
        let r = bidi::edit(ui, &mut q, cx.on, |e| {
            e.hint_text(hint)
                .desired_width(wide)
                .margin(egui::Margin { left: 28, right: 6, top: 6, bottom: 6 })
        });
        lens(ui, r.rect.left_center(), cx);
        if opened {
            r.request_focus();
        }
        if r.changed() {
            act::send(cx, &s.action, Fields::from_iter([("q".to_owned(), Value::from(q.clone()))]));
        }
        if r.lost_focus() && ui.input(|i| i.key_pressed(Key::Escape)) {
            if !q.is_empty() {
                act::send(cx, &s.action, Fields::from_iter([("q".to_owned(), Value::from(""))]));
            }
            (open, q) = (false, String::new());
        }
    }
    ui.data_mut(|d| d.insert_temp(id, (open, q)));
}

fn button(ui: &mut Ui, cx: &Cx<'_>) -> bool {
    let b = Button::new("").corner_radius(18).min_size(vec2(36.0, 36.0));
    let r = ui.add_enabled(cx.on, b);
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label("Search"));
    let r = r.on_hover_text(bidi::text(ui, "Search (\u{2318}K / \u{2318}F)"));
    let c = r.rect.center() - vec2(15.0, 1.0);
    lens(ui, c, cx);
    r.clicked()
}

fn lens(ui: &Ui, at: egui::Pos2, cx: &Cx<'_>) {
    let ink = Stroke::new(1.4, cx.look.mute(ui));
    let c = at + vec2(13.0, -1.0);
    ui.painter().circle_stroke(c, 4.5, ink);
    ui.painter().line_segment([c + vec2(3.3, 3.3), c + vec2(6.5, 6.5)], ink);
}
