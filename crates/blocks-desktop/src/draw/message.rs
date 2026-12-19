use std::time::Duration;

use blocks_core::{Activity, Attachment, Message, MessageLook, Role};
use egui::accesskit;
use egui::emath::{Numeric, TSTransform};
use egui::{
    pos2, vec2, Align, Button, Color32, CornerRadius, Frame, Label, Layout, Margin, Rect, RichText, Sense,
    Stroke, TextStyle, TextWrapMode, Ui, UiBuilder,
};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw, Lit};
use crate::look::{FACE, TAP};
use crate::picture::{Crop, Fit, Frame as PictureFrame, Have, Size};
use crate::text::{clock, unix};

mod emoji;
mod line;
mod react;

use line::{LEAD, PAD, SMALL_FACE};

const ENTER: f64 = 0.16;
const RISE: f32 = 8.0;
const SETTLED: f64 = 1.0;
const SLOW: f64 = 10.0;
const LIT: f64 = 2.0;
const LANDS: f32 = 0.25;
const WASH: f32 = 0.16;
const NARROW: f32 = 600.0;
const WIDE_SHARE: f32 = 0.78;
const NARROW_SHARE: f32 = 0.84;

pub(super) const DRAW: Option<Draw<Message>> = Some(draw);

pub(super) fn opened(at: &str, ui: &Ui, cx: &Cx<'_>) -> Lit {
    let t = ui.input(|i| i.time);
    let id = egui::Id::unique(("open-at", at));
    let (since, first) = ui.data_mut(|d| {
        if let Some(s) = d.get_temp::<f64>(id) {
            (s, false)
        } else {
            d.insert_temp(id, t);
            (t, true)
        }
    });
    let took = if cx.look.still { 0.0 } else { ENTER * cx.look.style.as_ref().map_or(1.0, |s| f64::from(s.motion)) };
    let gone = t - since - LIT;
    let k = if gone < 0.0 {
        ui.ctx().request_repaint_after(Duration::from_secs_f64(-gone));
        1.0
    } else if gone < took {
        ui.ctx().request_repaint();
        1.0 - gone / took
    } else {
        0.0
    };
    Lit { at: at.to_owned(), k: f32::from_f64(k), first }
}

fn draw(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    cx.prose = blocks_core::theme::ProseRole::Compact;
    let lit = cx.lit.as_ref().filter(|l| b.id.as_deref() == Some(l.at.as_str())).map(|l| (l.k, l.first));
    let Some((k, first)) = lit else {
        return came(b, ui, cx);
    };
    let fill = cx.look.edge(ui).gamma_multiply(k);
    let r = Frame::new()
        .fill(fill)
        .show(ui, |ui| {
            ui.set_width(ui.available_width());
            came(b, ui, cx);
        })
        .response
        .rect;
    if first {
        let room = ui.clip_rect().height();
        let lead = if r.height() > room { 0.0 } else { room * LANDS };
        ui.scroll_to_rect(r.with_min_y(r.top() - lead), Some(Align::Min));
    }
}

fn came(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    let k = arrived(b, ui, cx);
    if k >= 1.0 {
        return said(b, ui, cx);
    }
    let rise = if cx.look.still { 0.0 } else { RISE * (1.0 - k) };
    ui.scope(|ui| {
        ui.multiply_opacity(k);
        ui.with_visual_transform(TSTransform::from_translation(vec2(0.0, rise)), |ui| said(b, ui, cx));
    });
    ui.ctx().request_repaint();
}

fn arrived(b: &Message, ui: &Ui, cx: &Cx<'_>) -> f32 {
    let Some(id) = b.id.as_deref().filter(|m| cx.arrivals.fresh.contains(*m)) else {
        return 1.0;
    };
    let took = ENTER * cx.look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
    if took <= 0.0 {
        return 1.0;
    }
    let t = ui.input(|i| i.time);
    let at = ui.data_mut(|d| *d.get_temp_mut_or(ui.scope_id().with(("message-in", id)), t));
    f32::from_f64(((t - at) / took).clamp(0.0, 1.0))
}

fn said(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(a) = b.activity.as_ref().filter(|a| a.shimmer == Some(true)) {
        return line::shimmer(b, a, ui, cx);
    }
    if b.role == Role::System {
        if b.activity.is_none() {
            return line::divider(b, ui, cx);
        }
        ui.separator();
        ui.visuals_mut().override_text_color = Some(cx.look.mute(ui));
        ui.vertical(|ui| {
            if !cx.follows && !b.name.is_empty() {
                head(b, ui, cx);
            }
            message_blocks(b, ui, cx);
            files(b.files.as_deref().unwrap_or_default(), ui, cx, false);
            if let Some(a) = &b.activity {
                doing(&b.name, a, ui, cx);
            }
        });
        ui.separator();
        return;
    }
    let group = b.look == Some(MessageLook::Group);
    let mine = b.role == Role::Owner;
    let open = react::with_menu(b, ui, cx, |ui, cx| match (mine, group) {
        (true, _) => draw_owner(b, ui, cx, group),
        (false, true) => draw_group(b, ui, cx),
        (false, false) => draw_agent(b, ui, cx),
    });
    let any = b.reactions.as_ref().is_some_and(|r| r.iter().any(|r| r.count > 0));
    if !any && b.react.is_none() {
        ui.add_space(if mine { 6.0 } else { 4.0 });
        return;
    }
    let mut at = ui.available_rect_before_wrap();
    at.min.x += match (mine, group) {
        (true, _) => 0.0,
        (false, true) => LEAD,
        (false, false) => FACE + ui.spacing().item_spacing.x,
    };
    ui.scope_builder(UiBuilder::new().max_rect(at), |ui| react::chips(b, ui, cx, mine, open));
    ui.add_space(if mine { 6.0 } else { 4.0 });
}

fn message_blocks(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    let list = b.blocks.as_deref().unwrap_or_default();
    for (start, end, grouped) in blocks_core::message_runs(list, blocks_core::is_settled_tool_block) {
        let slice = list.get(start..end).unwrap_or_default();
        if !grouped {
            cx.blocks(ui, slice);
            continue;
        }
        let tag = slice
            .first()
            .and_then(blocks_core::Block::id)
            .map_or_else(|| start.to_string(), str::to_owned);
        let key = egui::Id::unique(("trace-msg", b.id.as_deref().unwrap_or_default(), tag));
        let open = ui.data(|d| d.get_temp::<bool>(key)).unwrap_or_default();
        let names: Vec<&str> = slice
            .iter()
            .filter_map(|item| match item {
                blocks_core::Block::Tool(tool) => Some(tool.name.as_str()),
                _ => None,
            })
            .collect();
        let (lead, meta) = blocks_core::auto_group_summary(&names, slice.len());
        let head = format!("{lead}{meta}");
        let flipped = super::trace::rail(ui, cx, key, &head, (false, false, open), |ui, cx| {
            slice
                .iter()
                .map(|step| ui.scope(|ui| cx.loose_trace(ui, step, None)).response.rect)
                .collect()
        });
        if flipped {
            ui.data_mut(|d| d.insert_temp(key, !open));
            ui.ctx().request_repaint();
        }
    }
}

fn draw_agent(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.name.is_empty() || cx.desktop.is_some_and(|d| d.hide_agent_headers) {
        ui.vertical(|ui| {
            ui.set_width(ui.available_width());
            message_blocks(b, ui, cx);
            files(b.files.as_deref().unwrap_or_default(), ui, cx, false);
            if let Some(a) = &b.activity {
                doing(&b.name, a, ui, cx);
            }
        });
        return;
    }
    ui.horizontal_top(|ui| {
        face(b, ui, cx);
        ui.vertical(|ui| {
            if !cx.follows {
                head(b, ui, cx);
            }
            message_blocks(b, ui, cx);
            files(b.files.as_deref().unwrap_or_default(), ui, cx, false);
            if let Some(a) = &b.activity {
                doing(&b.name, a, ui, cx);
            }
        });
    });
}

fn corners(cx: &Cx<'_>, end: bool) -> CornerRadius {
    let r = cx.look.radius().nw;
    let (big, small) = (r.saturating_add(r / 2), r / 2);
    let top = if cx.follows { small } else { big };
    let bottom = if cx.leads { small } else { big };
    if end {
        CornerRadius {
            nw: big,
            ne: top,
            sw: big,
            se: bottom,
        }
    } else {
        CornerRadius {
            nw: top,
            ne: big,
            sw: bottom,
            se: big,
        }
    }
}

fn draw_group(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let hue = look.cat(ui, b.hue());
    let left = ui.cursor().left();
    if cx.follows {
        ui.add_space(2.0 - ui.spacing().item_spacing.y);
    } else {
        ui.horizontal(|ui| {
            ui.add_space(LEAD + PAD - ui.spacing().item_spacing.x);
            named(b, ui, cx, hue);
        });
    }
    let fill = look.card(ui);
    let rect = ui
        .horizontal_top(|ui| {
            ui.add_space(LEAD - ui.spacing().item_spacing.x);
            bubble(b, ui, cx, (fill, corners(cx, false)), true)
        })
        .inner;
    if !cx.leads {
        let at = Rect::from_min_size(pos2(left, rect.bottom() - SMALL_FACE), vec2(SMALL_FACE, SMALL_FACE));
        let initial: String = b.name.chars().take(1).flat_map(char::to_uppercase).collect();
        let font = TextStyle::Small.resolve(ui.style());
        let key = format!("{}:{}", b.id.as_deref().unwrap_or_default(), b.name);
        let t = super::mood::pose(ui, cx, &key, b.mood.as_ref(), at, false);
        super::mood::ring(ui, cx, b.mood.as_ref(), at, t, true);
        ui.painter().circle_filled(t.at(at.center()), SMALL_FACE / 2.0, hue);
        t.letter(ui, at.center(), initial, font, look.bg(ui));
    }
}

fn named(b: &Message, ui: &mut Ui, cx: &Cx<'_>, hue: Color32) {
    let look = cx.look;
    let time = b.time.as_deref().filter(|t| !t.is_empty()).map(|t| {
        bidi::text(ui, RichText::new(t).small().color(look.mute(ui))).into_galley(
            ui,
            Some(TextWrapMode::Extend),
            f32::INFINITY,
            TextStyle::Small,
        )
    });
    let gap = ui.spacing().item_spacing.x;
    let room = ui.available_width() - time.as_ref().map_or(0.0, |g| g.size().x + gap);
    let name = bidi::text(ui, RichText::new(&b.name).small().strong().color(hue));
    let name = name.into_galley(ui, Some(TextWrapMode::Truncate), room.max(0.0), TextStyle::Small);
    ui.add(Label::new(name));
    if let Some(g) = time {
        ui.add(Label::new(g));
    }
}

fn cap(ui: &Ui) -> f32 {
    let avail = ui.available_width();
    let share = if avail <= NARROW { NARROW_SHARE } else { WIDE_SHARE };
    (avail * share).min(avail).floor()
}

fn draw_owner(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>, group: bool) {
    let look = cx.look;
    if group {
        let style = (look.edge(ui), corners(cx, true));
        ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
            bubble(b, ui, cx, style, true);
        });
        return;
    }
    let r = look.radius().nw;
    let style = (look.tint(ui, look.lead(ui), WASH), CornerRadius::same(r.saturating_add(r / 2)));
    let blocks = b.blocks.as_deref().unwrap_or_default();
    let attached = b.files.as_deref().unwrap_or_default();
    let max_w = cap(ui);
    if !blocks.is_empty() || b.activity.is_some() {
        ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
            bubble(b, ui, cx, style, false);
        });
    }
    if !attached.is_empty() {
        let mut trailing = ui.available_rect_before_wrap();
        trailing.min.x = (trailing.max.x - max_w).max(trailing.min.x);
        ui.scope_builder(UiBuilder::new().max_rect(trailing), |ui| {
            ui.with_layout(Layout::top_down(Align::Max), |ui| {
                files(attached, ui, cx, true);
            });
        });
    }
    if let Some(time) = b.time.as_deref().filter(|t| !t.is_empty()) {
        ui.with_layout(Layout::top_down(Align::Max), |ui| {
            bidi::label(ui, RichText::new(time).small().color(look.mute(ui)));
        });
    }
}

fn bubble(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>, (fill, r): (Color32, CornerRadius), attach: bool) -> Rect {
    let max_w = (cap(ui) - 24.0).max(0.0);
    let said = serde_json::to_string(&(&b.blocks, &b.activity, attach.then_some(&b.files))).unwrap_or_default();
    let snug = ui.scope_id().with(("snug", said));
    let width = ui.data(|d| d.get_temp::<f32>(snug)).map_or(max_w, |w| w.min(max_w));
    let mut took = width;
    let shown = Frame::new()
        .fill(fill)
        .corner_radius(r)
        .inner_margin(Margin::symmetric(12, 8))
        .show(ui, |ui| {
            ui.set_width(width);
            let inner = ui.with_layout(Layout::top_down(Align::Min), |ui| {
                message_blocks(b, ui, cx);
                if attach {
                    files(b.files.as_deref().unwrap_or_default(), ui, cx, false);
                }
                if let Some(a) = &b.activity {
                    doing(&b.name, a, ui, cx);
                }
            });
            took = inner.response.rect.width().ceil() + 1.0;
        });
    if (took - width).abs() > 0.5 && took < max_w {
        ui.data_mut(|d| d.insert_temp(snug, took));
        ui.ctx().request_repaint();
    }
    shown.response.rect
}

fn face(b: &Message, ui: &mut Ui, cx: &Cx<'_>) {
    let (rect, _) = ui.allocate_exact_size(vec2(FACE, FACE), Sense::hover());
    if cx.follows {
        return;
    }
    let look = cx.look;
    let key = format!("{}:{}", b.id.as_deref().unwrap_or_default(), b.name);
    let k = if b.arriving == Some(true) { cx.arrival(ui, &key) } else { 1.0 };
    let t = super::mood::pose(ui, cx, &key, b.mood.as_ref(), rect, false);
    super::mood::ring(ui, cx, b.mood.as_ref(), rect, t, false);
    if k < 1.0 {
        ui.painter().rect_stroke(rect, look.radius(), Stroke::new(1.0, look.edge(ui)), egui::StrokeKind::Inside);
    }
    let (fill, ink) = (look.card(ui).gamma_multiply(k), look.fg(ui).gamma_multiply(k));
    let initial: String = b.name.chars().take(1).flat_map(char::to_uppercase).collect();
    let font = TextStyle::Body.resolve(ui.style());
    let edge = Stroke::new(1.0, look.line(ui).gamma_multiply(k));
    if t.still() {
        ui.painter().rect_filled(rect, look.radius(), fill);
        ui.painter().rect_stroke(rect, look.radius(), edge, egui::StrokeKind::Inside);
    } else {
        t.rounded(ui, rect.shrink(0.5), look.radius_px(), fill, edge);
    }
    t.letter(ui, rect.center(), initial, font, ink);
}

fn head(b: &Message, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let word = match &b.role {
        Role::Agent => "agent",
        Role::Owner => "owner",
        Role::System => "",
        Role::Other(s) => s.as_str(),
    };
    ui.horizontal(|ui| {
        let gap = ui.spacing().item_spacing.x;
        let meta = |ui: &Ui, s: &str| {
            bidi::text(ui, RichText::new(s).small().color(look.mute(ui))).into_galley(
                ui,
                Some(TextWrapMode::Extend),
                f32::INFINITY,
                TextStyle::Small,
            )
        };
        let time = b.time.as_deref().filter(|t| !t.is_empty());
        let after: Vec<_> = [Some(word).filter(|w| !w.is_empty()), time]
            .into_iter()
            .flatten()
            .map(|s| meta(ui, s))
            .collect();
        let room = after
            .iter()
            .fold(ui.available_width(), |r, g| r - g.size().x - gap);
        ui.scope(|ui| {
            ui.set_max_width(room.max(0.0));
            ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
            let name = bidi::text(ui, RichText::new(&b.name).strong().color(look.fg(ui)));
            ui.add(Label::new(name).truncate());
        });
        for g in after {
            ui.add(Label::new(g));
        }
    });
}

fn files(all: &[Attachment], ui: &mut Ui, cx: &mut Cx<'_>, trailing: bool) {
    let images = all.iter().filter(|f| f.src.is_some());
    for f in images.chain(all.iter().filter(|f| f.src.is_none())) {
        let frame = PictureFrame {
            size: Size::Tall {
                height: 2.0 * TAP,
                most: 4.0 * TAP,
            },
            fit: Fit::Thumb,
            crop: Crop::Cover,
        };
        let have = f.src.as_deref().map_or(Have::Missing, |src| cx.have(ui, src, &frame));
        let size = frame.room(&have, ui.available_width());
        let text = bidi::text(ui, &f.name);
        let min = if trailing {
            vec2(TAP, TAP)
        } else {
            vec2(ui.available_width(), TAP)
        };
        let press = match have {
            Have::Ready(t) => Button::new((frame.image(t, size), text)),
            Have::Loading => Button::new(text).fill(cx.look.card(ui)).min_size(size),
            Have::Missing => Button::new(text).truncate().min_size(min),
        };
        let action = f.tap.action.as_deref();
        let on = cx.act_on(action);
        if act::press_as(ui, cx, None, on, action, press) {
            act::tap(ui, cx, &f.tap);
        }
    }
}

#[derive(Clone)]
struct Swap {
    phrase: String,
    old: String,
    at: f64,
}

fn swap_for(phrase: &str, t: f64, ui: &Ui) -> Swap {
    let id = ui.scope_id().with("doing");
    let was: Option<Swap> = ui.data(|d| d.get_temp(id));
    let swap = match was {
        Some(w) if w.phrase == phrase => w,
        Some(w) => Swap {
            phrase: phrase.to_owned(),
            old: w.phrase,
            at: t,
        },
        None => Swap {
            phrase: phrase.to_owned(),
            old: String::new(),
            at: f64::NEG_INFINITY,
        },
    };
    ui.data_mut(|d| d.insert_temp(id, swap.clone()));
    swap
}

pub(super) fn announce(ui: &Ui, id: egui::Id, said: String) {
    ui.ctx().accesskit_node_builder(id, |n| {
        n.set_role(accesskit::Role::Status);
        n.set_live(accesskit::Live::Polite);
        n.set_label(said);
    });
}

fn doing(name: &str, a: &Activity, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let t = ui.input(|i| i.time);
    let swap = swap_for(&a.phrase, t, ui);
    let motion = look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
    let took = ENTER * motion;
    let k = if look.still || took <= 0.0 {
        1.0
    } else {
        ((t - swap.at) / took).clamp(0.0, 1.0)
    };
    let ink = look.mute(ui);
    let meta = |ui: &Ui, s: &str, style: TextStyle, width: f32| {
        let text = if style == TextStyle::Small {
            RichText::new(s).small()
        } else {
            RichText::new(s)
        };
        bidi::text(ui, text).into_galley(ui, Some(TextWrapMode::Truncate), width, style)
    };
    let gap = ui.spacing().item_spacing.x;
    let secs = unix(&a.since).map_or(0.0, |s| cx.now - s);
    let tick = (secs >= SLOW).then(|| meta(ui, &format!("· {}", clock(secs)), TextStyle::Small, f32::INFINITY));
    let room = ui.available_width() - tick.as_ref().map_or(0.0, |g| g.size().x + gap);
    let new = meta(ui, &a.phrase, TextStyle::Body, room.max(0.0));
    let height = new.size().y;
    let (rect, r) = ui.allocate_exact_size(vec2(ui.available_width(), height), Sense::hover());
    let rise = f64::from(height) / 2.0;
    let painter = ui.painter_at(rect);
    let shift = |v: f64| vec2(0.0, f32::from_f64(v));
    if k < 1.0 && !swap.old.is_empty() {
        let old = meta(ui, &swap.old, TextStyle::Body, room.max(0.0));
        let mut p = painter.clone();
        p.set_opacity(f32::from_f64(1.0 - k));
        p.galley_with_override_text_color(rect.min + shift(-rise * k), old, ink);
    }
    let at = rect.min + shift(rise * (1.0 - k));
    let mut p = painter.clone();
    p.set_opacity(f32::from_f64(k));
    p.galley_with_override_text_color(at, new.clone(), ink);
    if a.shimmer != Some(false) && !look.still && motion > 0.0 && k >= 1.0 {
        let phrase_rect = Rect::from_min_size(at, new.size());
        line::sheen(ui, r.id, phrase_rect, at, new.clone(), motion, look.fg(ui));
    }
    if let Some(g) = tick {
        let pos = rect.min + vec2(new.size().x + gap, height - g.size().y);
        painter.galley_with_override_text_color(pos, g, ink);
    }
    let settled = t - swap.at >= SETTLED;
    let said = if settled {
        format!("{name}: {}", a.phrase)
    } else {
        String::new()
    };
    announce(ui, r.id, said);
    if !look.still {
        repaint(ui, k);
    }
}

fn repaint(ui: &Ui, k: f64) {
    if k < 1.0 {
        ui.ctx().request_repaint();
    } else {
        ui.ctx().request_repaint_after(Duration::from_secs(1));
    }
}
