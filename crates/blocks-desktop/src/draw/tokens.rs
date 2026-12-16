use blocks_core::{BarToken, Block, Fields, Row, Tokens, Toned};
use egui::accesskit::{Live, Role};
use egui::{
    vec2, Align2, Button, CornerRadius, EventFilter, Frame, Id, Key, Label, Margin, Modifiers, RichText, Sense, Shape,
    Stroke, TextStyle, TextWrapMode, Ui, WidgetText,
};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::TAP;

pub(super) const DRAW: Option<Draw<Tokens>> = Some(draw);

const FACE: f32 = 20.0;
const DEBOUNCE: f64 = 0.12;
const KEYS: [Key; 9] = [
    Key::Num1,
    Key::Num2,
    Key::Num3,
    Key::Num4,
    Key::Num5,
    Key::Num6,
    Key::Num7,
    Key::Num8,
    Key::Num9,
];
const NARROW: f32 = 600.0;

#[derive(Clone, Default)]
struct Bar {
    wire: Vec<String>,
    picked: Vec<BarToken>,
    text: String,
    active: usize,
    shut: bool,
    typed: Option<f64>,
    said: String,
}

#[derive(Clone, Copy)]
enum Did {
    Pick(usize),
    Remove(usize),
}

fn load(b: &Tokens, ui: &Ui, id: Id) -> Bar {
    let wire: Vec<String> = b.tokens.iter().map(|t| t.id.clone()).collect();
    let was: Option<Bar> = ui.data(|d| d.get_temp(id));
    match was {
        Some(st) if st.wire == wire => st,
        Some(st) => Bar {
            wire,
            picked: b.tokens.clone(),
            ..st
        },
        None => Bar {
            wire,
            picked: b.tokens.clone(),
            text: b.query.clone().unwrap_or_default(),
            ..Bar::default()
        },
    }
}

fn row(b: &Block) -> Option<&Row> {
    match b {
        Block::Row(r) => Some(r),
        _ => None,
    }
}

fn shows(r: &Row, st: &Bar) -> bool {
    let q = st.text.trim().to_lowercase();
    let picked = r.id.as_deref().is_some_and(|id| st.picked.iter().any(|t| t.id == id));
    let sub = match &r.subtitle {
        Some(Toned::Text(s)) => s.to_lowercase(),
        _ => String::new(),
    };
    !picked && (r.title.to_lowercase().contains(&q) || sub.contains(&q))
}

fn draw(b: &Tokens, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("bar");
    let mut st = load(b, ui, id);
    let field = id.with("field");
    let focused = ui.memory(|m| m.has_focus(field));
    let count = b.rows.iter().filter_map(row).filter(|r| shows(r, &st)).count();
    let mut did = if focused { keys(ui, &mut st, count) } else { None };
    let open = (focused || !st.text.is_empty()) && !st.shut;
    let (removed, typed) = bar(b, &mut st, ui, cx, (field, open));
    did = did.or(removed);
    let rule = ui.available_rect_before_wrap();
    ui.painter()
        .hline(rule.x_range(), rule.top(), Stroke::new(1.0, cx.look.line(ui)));
    ui.add_space(4.0);
    let tapped = list(b, &mut st, ui, cx, open);
    did = tapped.or(did);
    if let Some(d) = did {
        apply(b, &mut st, cx, d, ui);
        ui.memory_mut(|m| m.request_focus(field));
    }
    filter(b, &mut st, ui, cx, typed);
    let (_, r) = ui.allocate_exact_size(vec2(0.0, 0.0), Sense::hover());
    let said = st.said.clone();
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_role(Role::Status);
        n.set_live(Live::Polite);
        n.set_label(said);
    });
    ui.data_mut(|d| d.insert_temp(id, st));
}

fn keys(ui: &Ui, st: &mut Bar, count: usize) -> Option<Did> {
    let mut did = None;
    ui.input_mut(|i| {
        if i.consume_key(Modifiers::NONE, Key::Escape) {
            st.shut = true;
        }
        if i.consume_key(Modifiers::NONE, Key::ArrowDown) {
            st.active = (st.active + 1).min(count.saturating_sub(1));
        }
        if i.consume_key(Modifiers::NONE, Key::ArrowUp) {
            st.active = st.active.saturating_sub(1);
        }
        if i.consume_key(Modifiers::NONE, Key::Enter) && count > 0 {
            did = Some(Did::Pick(st.active));
        }
        for (n, k) in KEYS.iter().enumerate().take(count) {
            if i.consume_key(Modifiers::COMMAND, *k) {
                did = Some(Did::Pick(n));
            }
        }
        if st.text.is_empty() && !st.picked.is_empty() && i.consume_key(Modifiers::NONE, Key::Backspace) {
            did = Some(Did::Remove(st.picked.len() - 1));
        }
    });
    did
}

fn bar(b: &Tokens, st: &mut Bar, ui: &mut Ui, cx: &mut Cx<'_>, (field, open): (Id, bool)) -> (Option<Did>, bool) {
    let look = cx.look;
    let mut removed = None;
    let mut typed = false;
    ui.horizontal_wrapped(|ui| {
        let (full, right) = (ui.available_width(), ui.max_rect().right());
        let label = bidi::text(ui, RichText::new(&b.label).color(look.mute(ui)));
        let g = label.into_galley(ui, Some(TextWrapMode::Truncate), full * 0.4, TextStyle::Body);
        ui.add(Label::new(WidgetText::from(g)).selectable(false));
        let room = (full - FACE * 2.0 - 4.0 * 5.0).max(0.0);
        for (n, t) in st.picked.iter().enumerate() {
            let name = bidi::text(ui, RichText::new(&t.name).color(look.fg(ui)));
            let g = name.into_galley(ui, Some(TextWrapMode::Truncate), room, TextStyle::Body);
            if ui.cursor().left() + g.size().x + FACE * 2.0 + 4.0 * 5.0 > right {
                ui.end_row();
            }
            if pill(t, g, ui, cx) {
                removed = Some(Did::Remove(n));
            }
        }
        if right - ui.cursor().left() < TAP * 3.0 {
            ui.end_row();
        }
        let hint = bidi::text(ui, b.placeholder.as_deref().unwrap_or_default());
        let keep = EventFilter {
            horizontal_arrows: true,
            vertical_arrows: true,
            escape: true,
            ..EventFilter::default()
        };
        let width = right - ui.cursor().left();
        let r = bidi::edit(ui, &mut st.text, cx.on, |e| {
            e.id(field)
                .hint_text(hint)
                .frame(Frame::NONE)
                .return_key(None)
                .event_filter(keep)
                .desired_width(width)
                .min_size(vec2(0.0, TAP))
        });
        if let Some(me) = cx.me {
            cx.rec.field(me, r.rect, cx.on);
        }
        let name = b.label.clone();
        ui.ctx().accesskit_node_builder(r.id, |n| {
            n.set_role(Role::EditableComboBox);
            n.set_label(name);
            n.set_expanded(open);
        });
        typed = r.changed();
    });
    if typed {
        st.shut = false;
        st.active = 0;
    }
    (removed, typed)
}

fn pill(t: &BarToken, name: std::sync::Arc<egui::Galley>, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let look = cx.look;
    let mut gone = false;
    Frame::new()
        .fill(look.card(ui))
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(CornerRadius::same(u8::MAX))
        .inner_margin(Margin::symmetric(4, 2))
        .show(ui, |ui| {
            ui.spacing_mut().item_spacing.x = 4.0;
            let (at, _) = ui.allocate_exact_size(vec2(FACE, FACE), Sense::hover());
            let initial: String = t.name.chars().take(1).flat_map(char::to_uppercase).collect();
            ui.painter().circle_filled(at.center(), FACE / 2.0, look.cat(ui, t.hue()));
            let font = TextStyle::Small.resolve(ui.style());
            ui.painter()
                .text(at.center(), Align2::CENTER_CENTER, initial, font, look.bg(ui));
            ui.add(Label::new(WidgetText::from(name)).selectable(false));
            let x = Button::new(bidi::text(ui, RichText::new("×").small().color(look.mute(ui))))
                .frame(false)
                .min_size(vec2(FACE, FACE));
            let key = cx.me.map(|m| format!("{m}:remove:{}", t.id));
            let r = act::pressed(ui, cx, key.as_deref(), cx.on, None, x);
            let name = format!("{} {}", cx.art.word("remove").unwrap_or("Remove"), t.name);
            ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
            gone = r.clicked();
        });
    gone
}

fn list(b: &Tokens, st: &mut Bar, ui: &mut Ui, cx: &mut Cx<'_>, open: bool) -> Option<Did> {
    if !open {
        b.rows.iter().for_each(|r| cx.skip(r));
        return None;
    }
    let mac = ui.ctx().os() == egui::os::OperatingSystem::Mac;
    let wide = ui.available_width() > NARROW;
    let mut did = None;
    let shown = cx.look.surface(ui, None).show(ui, |ui| {
        ui.set_width(ui.available_width());
        let mut n = 0;
        for b in &b.rows {
            if !row(b).is_some_and(|r| shows(r, st)) {
                cx.skip(b);
                continue;
            }
            let under = ui.painter().add(Shape::Noop);
            let top = ui.cursor().top();
            let mark = cx.rec.mark();
            cx.block(ui, b);
            let at = egui::Rect::from_x_y_ranges(ui.max_rect().x_range(), top..=ui.cursor().top());
            if n == st.active {
                ui.painter().set(under, Shape::rect_filled(at, cx.look.radius(), cx.look.line(ui)));
            }
            if n < KEYS.len() && wide {
                let cap = if mac { format!("⌘{}", n + 1) } else { format!("Ctrl {}", n + 1) };
                let g = bidi::text(ui, RichText::new(cap).small().color(cx.look.mute(ui))).into_galley(
                    ui,
                    None,
                    f32::INFINITY,
                    TextStyle::Small,
                );
                let pos = egui::pos2(at.right() - g.size().x - 8.0, at.center().y - g.size().y / 2.0);
                ui.painter().galley(pos, g, cx.look.mute(ui));
            }
            if cx.rec.took(mark) {
                did = Some(Did::Pick(n));
            }
            n += 1;
        }
        if n == 0 {
            let none = b.empty.as_deref().unwrap_or("No matches");
            bidi::label(ui, RichText::new(none).color(cx.look.mute(ui)));
        }
    });
    let name = b.label.clone();
    ui.ctx().accesskit_node_builder(shown.response.id, |n| {
        n.set_role(Role::ListBox);
        n.set_label(name);
    });
    did
}

fn apply(b: &Tokens, st: &mut Bar, cx: &mut Cx<'_>, did: Did, ui: &Ui) {
    let mut values = Fields::new();
    match did {
        Did::Pick(n) => {
            let Some(r) = b.rows.iter().filter_map(row).filter(|r| shows(r, st)).nth(n) else {
                return;
            };
            let id = r.id.clone().unwrap_or_else(|| r.title.clone());
            st.picked.push(BarToken {
                id: id.clone(),
                name: r.title.clone(),
                ..BarToken::default()
            });
            st.text.clear();
            st.active = 0;
            values.insert("picked".into(), id.into());
        }
        Did::Remove(n) => {
            if n >= st.picked.len() {
                return;
            }
            let t = st.picked.remove(n);
            let word = cx.art.word("removed").unwrap_or("Removed");
            st.said = format!("{word} {}", t.name);
            values.insert("removed".into(), t.id.into());
        }
    }
    let ids: Vec<Value> = st.picked.iter().map(|t| Value::from(t.id.clone())).collect();
    values.insert("tokens".into(), ids.into());
    act::send(cx, &b.action, values);
    ui.ctx().request_repaint();
}

fn filter(b: &Tokens, st: &mut Bar, ui: &Ui, cx: &mut Cx<'_>, typed: bool) {
    let Some(action) = b.filter.as_deref() else { return };
    let t = ui.input(|i| i.time);
    if typed {
        st.typed = Some(t);
    }
    let Some(at) = st.typed else { return };
    if t - at < DEBOUNCE {
        ui.ctx().request_repaint_after(std::time::Duration::from_millis(120));
        return;
    }
    st.typed = None;
    let mut values = Fields::new();
    values.insert("query".into(), st.text.clone().into());
    act::send(cx, action, values);
}
