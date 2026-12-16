use blocks_core::gesture::{Dir, Nudge, Rules};
use blocks_core::{Block, Board, CardMove, Fields, Gesture, Section};
use egui::accesskit::{Action, ActionData, CustomAction, Role};
use egui::emath::Numeric;
use egui::{
    pos2, vec2, Align, Color32, EventFilter, Key, Layout, Rect, Response, RichText, Sense, Stroke, StrokeKind,
    TextWrapMode, Ui, WidgetInfo,
};

use crate::cx::Cx;
use crate::{act, bidi};

const LANE: f32 = 240.0;
const GAP: f32 = 12.0;
const GRIP: f32 = 22.0;
const KEYS: [(Key, Dir, bool); 4] = [
    (Key::ArrowLeft, Dir::Left, false),
    (Key::ArrowRight, Dir::Right, false),
    (Key::Home, Dir::Left, true),
    (Key::End, Dir::Right, true),
];

pub(super) fn lane(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let n = b.cards().len();
    ui.horizontal_wrapped(|ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        let head = b.header.as_deref().or(b.id.as_deref()).unwrap_or_default();
        bidi::label(ui, RichText::new(head).strong().color(look.fg(ui)));
        let r = bidi::label(ui, RichText::new(n.to_string()).small().color(look.mute(ui)));
        let said = format!("{n} {}", if n == 1 { "card" } else { "cards" });
        ui.ctx().accesskit_node_builder(r.id, |x| x.set_label(said));
    });
    if n == 0 {
        let empty = b.blocks.iter().find_map(|x| match x {
            Block::List(l) => Some(l.empty.as_ref().map(blocks_core::EmptyState::title)),
            _ => None,
        });
        let empty = empty.flatten().unwrap_or("No cards");
        bidi::para(ui, RichText::new(empty).color(look.mute(ui)));
    }
    cx.blocks(ui, &b.blocks);
}

fn rect([x, y, w, h]: [f64; 4]) -> Rect {
    let f = <f32 as Numeric>::from_f64;
    Rect::from_min_size(pos2(f(x), f(y)), vec2(f(w), f(h)))
}

fn one(x: &Block, ui: &mut Ui, cx: &mut Cx<'_>) -> Option<Rect> {
    let lane = matches!(x, Block::Section(s) if s.id.is_some());
    cx.lane = lane;
    let r = ui.scope(|ui| cx.block(ui, x)).response.rect;
    cx.lane = false;
    lane.then_some(r)
}

pub(super) fn draw(b: &Section, g: &Gesture, ui: &mut Ui, cx: &mut Cx<'_>) {
    let lanes = b.lanes();
    let n = f32::from(u16::try_from(lanes.len().max(1)).unwrap_or(u16::MAX));
    let wide = (ui.available_width() - GAP * (n - 1.0)) / n;
    let side = wide >= LANE;
    cx.rec.action(&g.action);
    let mut boxes = vec![];
    if side {
        ui.horizontal_top(|ui| {
            ui.spacing_mut().item_spacing.x = GAP;
            for x in &b.blocks {
                let at = vec2(wide, ui.available_height());
                let r = ui.allocate_ui_with_layout(at, Layout::top_down(Align::Min), |ui| {
                    ui.set_width(wide);
                    one(x, ui, cx)
                });
                boxes.extend(r.inner);
            }
        });
    } else {
        boxes.extend(b.blocks.iter().filter_map(|x| one(x, ui, cx)));
    }
    for card in lanes.iter().flat_map(|l| l.cards()) {
        if let (Some(id), Some(at)) = (&card.id, card.id.as_deref().and_then(|id| cx.rec.rect(id))) {
            let title = card.title.as_deref().unwrap_or(id);
            grip(b, g, (id, title, rect(at)), (&boxes, side), ui, cx);
        }
    }
}

fn reach((boxes, side): (&[Rect], bool), from: usize, ui: &Ui) -> Option<i64> {
    let p = ui.input(|i| i.pointer.latest_pos())?;
    let over = boxes.iter().position(|l| {
        if side {
            l.x_range().contains(p.x)
        } else {
            l.y_range().contains(p.y)
        }
    })?;
    Some(i64::try_from(over).ok()? - i64::try_from(from).ok()?)
}

fn grip(
    b: &Section,
    g: &Gesture,
    (id, title, card): (&String, &str, Rect),
    (boxes, side): (&[Rect], bool),
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) {
    let rules = Board(b);
    let Some(from) = rules.start(id) else { return };
    let on = cx.act_on(Some(&g.action));
    let at = Rect::from_min_size(pos2(card.right() - GRIP, card.top()), vec2(GRIP, GRIP));
    let ink = cx.look.mute(ui);
    let sense = if on { Sense::drag() } else { Sense::hover() };
    let r = ui.interact(at, ui.scope_id().with(("card-move", id)), sense);
    r.widget_info(|| WidgetInfo::labeled(Role::Button, on, ""));
    dots(at, ink, ui);
    let steps = rules.steps(id);
    let named: Vec<CustomAction> = steps
        .iter()
        .zip(0..)
        .map(|((name, _), k)| CustomAction {
            id: k,
            description: name.as_str().into(),
        })
        .collect();
    let (said, author) = (format!("Move {title}"), format!("action:{}", g.action));
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_label(said);
        n.set_author_id(author);
        n.set_custom_actions(named);
        n.add_action(Action::CustomAction);
    });
    if !on {
        return;
    }
    let lane = boxes.iter().position(|l| l.contains(card.center())).unwrap_or_default();
    let step = asked(&r, &steps, ui);
    if r.dragged() {
        let over = reach((boxes, side), lane, ui).and_then(|n| usize::try_from(i64::try_from(lane).ok()? + n).ok());
        if let Some(l) = over.and_then(|o| boxes.get(o)) {
            let edge = Stroke::new(2.0, cx.look.link(ui));
            ui.painter().rect_stroke(*l, cx.look.radius(), edge, StrokeKind::Inside);
        }
    }
    let to: Option<CardMove> = if r.drag_stopped() {
        reach((boxes, side), lane, ui).and_then(|n| rules.candidate(id, &n))
    } else {
        step.and_then(|s| rules.nudge(id, &from, s))
    };
    if let Some(m) = to.filter(|m| *m != from) {
        let values = Fields::from_iter([(g.name.clone(), serde_json::to_value(m).unwrap_or_default())]);
        act::send(cx, &g.action, values);
    }
}

fn asked(r: &Response, steps: &[(String, Nudge)], ui: &Ui) -> Option<Nudge> {
    let keyed = r.has_focus().then(|| {
        let filter = EventFilter {
            horizontal_arrows: true,
            ..EventFilter::default()
        };
        ui.memory_mut(|m| m.set_focus_lock_filter(r.id, filter));
        ui.input(|i| {
            KEYS.iter()
                .find(|k| i.key_pressed(k.0))
                .map(|k| Nudge { dir: k.1, big: k.2 })
        })
    });
    let asked = ui.input(|i| {
        i.accesskit_action_requests(r.id, Action::CustomAction)
            .find_map(|q| match q.data {
                Some(ActionData::CustomAction(k)) => usize::try_from(k).ok(),
                _ => None,
            })
    });
    keyed
        .flatten()
        .or_else(|| asked.and_then(|k| steps.get(k)).map(|s| s.1))
}

fn dots(at: Rect, ink: Color32, ui: &Ui) {
    for dx in [-2.5, 2.5] {
        for dy in [-4.0, 0.0, 4.0] {
            ui.painter().circle_filled(at.center() + vec2(dx, dy), 1.2, ink);
        }
    }
}
