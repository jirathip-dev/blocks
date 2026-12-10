use blocks::{Block, Screen};
use egui::{Align, Layout, RichText, Stroke, Ui};

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::menu;

pub(super) const DRAW: Option<Draw<Screen>> = Some(draw);

const WIDE: f32 = 760.0;

fn draw(b: &Screen, ui: &mut Ui, cx: &mut Cx<'_>) {
    let acts = b.actions.as_deref().unwrap_or_default();
    let all = b.blocks.as_deref().unwrap_or_default();
    if all.is_empty() && (!acts.is_empty() || b.status.is_some()) {
        draw_bar(b, acts, ui, cx);
        return;
    }
    if b.title.is_some() || b.mark.is_some() || b.trail.is_some() || b.status.is_some() {
        ui.horizontal_top(|ui| {
            mark(b, ui, cx);
            ui.vertical(|ui| {
                bidi::label(ui, words(b, true, ui, cx));
                if let Some(s) = &b.status {
                    ui.horizontal(|ui| status(s, ui, cx));
                }
            });
        });
    }
    if !acts.is_empty() {
        ui.horizontal_wrapped(|ui| {
            for a in acts {
                menu::act(ui, cx, a);
            }
        });
    }
    let aside = |x: &&Block| matches!(x, Block::Section(s) if s.side == Some(true));
    let (side, main): (Vec<&Block>, Vec<&Block>) = all.iter().partition(aside);
    if b.focus == Some(true) || side.is_empty() || main.is_empty() {
        return cx.blocks(ui, all);
    }
    let main_owned: Vec<Block> = main.into_iter().cloned().collect();
    let side_owned: Vec<Block> = side.into_iter().cloned().collect();
    let avail = ui.available_width();
    if avail >= WIDE {
        let gap = ui.spacing().item_spacing.x * 2.0;
        let main_w = ((avail - gap) * 0.68).max(240.0).floor();
        let side_w = (avail - gap - main_w).max(180.0).floor();
        ui.horizontal_top(|ui| {
            ui.vertical(|ui| {
                ui.set_width(main_w);
                cx.blocks(ui, &main_owned);
            });
            ui.add_space(gap);
            ui.vertical(|ui| {
                ui.set_width(side_w);
                cx.blocks(ui, &side_owned);
            });
        });
        return;
    }
    let read: Vec<Block> = main_owned.into_iter().chain(side_owned).collect();
    cx.blocks(ui, &read);
}

fn draw_bar(b: &Screen, acts: &[blocks::Act], ui: &mut Ui, cx: &mut Cx<'_>) {
    let named = b.title.is_some() || b.mark.is_some() || b.trail.is_some();
    ui.horizontal(|ui| {
        ui.set_min_width(ui.available_width());
        if named {
            mark(b, ui, cx);
            bidi::label(ui, words(b, false, ui, cx));
        } else {
            for a in acts {
                menu::act(ui, cx, a);
            }
        }
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
            if let Some(s) = &b.status {
                status(s, ui, cx);
            }
            if named {
                for a in acts.iter().rev() {
                    menu::act(ui, cx, a);
                }
            }
        });
    });
}

fn mark(b: &Screen, ui: &mut Ui, cx: &Cx<'_>) {
    let Some(m) = &b.mark else { return };
    let look = cx.look;
    let text = RichText::new(m).small().color(look.lead(ui));
    egui::Frame::new()
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(4)
        .inner_margin(egui::Margin::symmetric(4, 1))
        .show(ui, |ui| bidi::label(ui, text));
}

fn words(b: &Screen, heading: bool, ui: &Ui, cx: &Cx<'_>) -> egui::text::LayoutJob {
    let look = cx.look;
    let style = if heading { egui::TextStyle::Heading } else { egui::TextStyle::Body };
    let font = style.resolve(ui.style());
    let mut job = egui::text::LayoutJob::default();
    let mut add = |text: &str, color| {
        let lead = if job.text.is_empty() { 0.0 } else { font.size * 0.3 };
        job.append(text, lead, egui::TextFormat::simple(font.clone(), color));
    };
    let (fg, mute) = (if heading { look.fg(ui) } else { ui.visuals().strong_text_color() }, look.mute(ui));
    for crumb in b.trail.iter().flatten() {
        add(crumb, mute);
        add("/", mute);
    }
    if let Some(t) = &b.title {
        add(t, fg);
    }
    if let Some(a) = &b.aside {
        add(a, mute);
    }
    job
}

fn status(l: &blocks::Label, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let words = crate::text::shown(&l.text, cx.values(), cx.now);
    let tone = look.tone(ui, l.tone.as_ref());
    let dot = |ui: &mut Ui| {
        let (at, _) = ui.allocate_exact_size(egui::vec2(8.0, 8.0), egui::Sense::hover());
        ui.painter().circle_filled(at.center(), 3.5, tone);
    };
    let said = RichText::new(words).small().color(look.mute(ui));
    if ui.layout().main_dir() == egui::Direction::RightToLeft {
        bidi::label(ui, said);
        dot(ui);
    } else {
        dot(ui);
        bidi::label(ui, said);
    }
}
