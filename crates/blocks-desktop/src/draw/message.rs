use std::time::Duration;

use blocks::{Activity, Attachment, Message, Role};
use egui::accesskit;
use egui::emath::Numeric;
use egui::{vec2, Align2, Button, Label, RichText, Sense, TextStyle, TextWrapMode, Ui};

use crate::{act, bidi};
use crate::cx::{Cx, Draw};
use crate::look::{FACE, TAP};
use crate::picture::{Crop, Fit, Frame, Have, Size};
use crate::text::{clock, unix};

const ENTER: f64 = 0.16;
const SETTLED: f64 = 1.0;
const SLOW: f64 = 10.0;

pub(super) const DRAW: Option<Draw<Message>> = Some(draw);

fn draw(b: &Message, ui: &mut Ui, cx: &mut Cx<'_>) {
    let system = b.role == Role::System;
    if system {
        ui.separator();
        ui.visuals_mut().override_text_color = Some(cx.look.mute(ui));
    }
    ui.horizontal_top(|ui| {
        if !system {
            face(b, ui, cx);
        }
        ui.vertical(|ui| {
            if !cx.follows {
                head(b, ui, cx);
            }
            cx.blocks(ui, b.blocks.as_deref().unwrap_or_default());
            files(b.files.as_deref().unwrap_or_default(), ui, cx);
            if let Some(a) = &b.activity {
                doing(&b.name, a, ui, cx);
            }
        });
    });
    if system {
        ui.separator();
    }
}

fn face(b: &Message, ui: &mut Ui, cx: &Cx<'_>) {
    let (rect, _) = ui.allocate_exact_size(vec2(FACE, FACE), Sense::hover());
    if cx.follows {
        return;
    }
    let look = cx.look;
    let (fill, ink) = if b.role == Role::Owner {
        (look.fg(ui), look.bg(ui))
    } else {
        (look.line(ui), look.fg(ui))
    };
    let initial: String = b.name.chars().take(1).flat_map(char::to_uppercase).collect();
    let font = TextStyle::Body.resolve(ui.style());
    ui.painter().rect_filled(rect, 0.0, fill);
    ui.painter()
        .text(rect.center(), Align2::CENTER_CENTER, initial, font, ink);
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

fn files(all: &[Attachment], ui: &mut Ui, cx: &mut Cx<'_>) {
    let images = all.iter().filter(|f| f.src.is_some());
    for f in images.chain(all.iter().filter(|f| f.src.is_none())) {
        let frame = Frame {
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
        let press = match have {
            Have::Ready(t) => Button::new((frame.image(t, size), text)),
            Have::Loading => Button::new(text).fill(cx.look.card(ui)).min_size(size),
            Have::Missing => Button::new(text)
                .truncate()
                .min_size(vec2(ui.available_width(), TAP)),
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

fn announce(ui: &Ui, id: egui::Id, said: String) {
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
        bidi::text(ui, text.color(ink)).into_galley(ui, Some(TextWrapMode::Truncate), width, style)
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
        p.galley(rect.min + shift(-rise * k), old, ink);
    }
    let mut p = painter.clone();
    p.set_opacity(f32::from_f64(k));
    p.galley(rect.min + shift(rise * (1.0 - k)), new.clone(), ink);
    if let Some(g) = tick {
        let at = rect.min + vec2(new.size().x + gap, height - g.size().y);
        painter.galley(at, g, ink);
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
