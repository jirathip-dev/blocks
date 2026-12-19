use std::time::Duration;

use blocks_core::gesture::{Dir, Nudge, Rules};
use blocks_core::theme::LabelRole;
use blocks_core::{
    trace_summary_blocks, Block, Gesture, ListStyle, Section, SectionColumn, SectionColumns, SectionFrame, SectionLook, ToolState,
};
use egui::accesskit::Role;
use egui::{vec2, Align, Button, Id, Key, Layout, Rect, RichText, ScrollArea, Sense, Ui, UiBuilder, WidgetInfo};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use device::PHONE;

mod device;

pub(super) const DRAW: Option<Draw<Section>> = Some(draw);

const WIDE: f32 = 720.0;
const GAP: f32 = 12.0;
const STRIP: f32 = 36.0;
const LEAST: f32 = 240.0;
const GRIP: f32 = 8.0;

fn draw(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    if cx.prose != blocks_core::theme::ProseRole::Compact {
        cx.prose = blocks_core::theme::ProseRole::Body;
    }
    if b.look == Some(SectionLook::Trace) {
        return trace_section(b, ui, cx);
    }
    if device::framed(b) {
        draw_bar(b, ui, cx);
        return device::draw(b, ui, cx);
    }
    if let (Some(edge), Some(_)) = (cx.column, &b.column) {
        return column(b, edge, ui, cx);
    }
    if std::mem::take(&mut cx.lane) {
        return super::board::lane(b, ui, cx);
    }
    if b.frame == Some(SectionFrame::Inset) {
        super::craft::inset_frame(cx.look, ui).show(ui, |ui| {
            ui.set_width(ui.available_width());
            draw_inner(b, ui, cx);
        });
    } else {
        draw_inner(b, ui, cx);
    }
}

fn draw_inner(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let open = b.fold.as_ref().map(|f| f.open);
    draw_bar(b, ui, cx);
    if let Some(h) = &b.header {
        let plain = look.label(LabelRole::Section, h);
        let key = h.split(' ').next().unwrap_or_default();
        let said = cx.art.word(key).map_or(plain.clone(), |w| format!("{w} · {plain}"));
        let said = header_text(b, said, look, ui);
        if b.frame != Some(SectionFrame::Inset) {
            ui.add_space(6.0);
        }
        match open {
            None => {
                bidi::label(ui, said);
            }
            Some(is_open) => {
                if fold_header(ui, cx, said, is_open) {
                    let values = [("open".to_string(), Value::Bool(!is_open))].into_iter().collect();
                    act::send(cx, "fold", values);
                }
            }
        }
    }
    if open == Some(false) {
        return unfold(b, ui, cx);
    }
    if let Some(g) = &b.moves {
        super::board::draw(b, g, ui, cx);
    } else if matches!(b.columns, Some(SectionColumns::Flag(true) | SectionColumns::Phone(_))) {
        columns(&b.blocks, ui, cx);
    } else {
        cx.blocks(ui, &b.blocks);
    }
    if let Some(f) = &b.footer {
        bidi::para(ui, RichText::new(f).small().color(look.mute(ui)));
    }
    draw_foot(b, ui, cx);
}

fn unfold(b: &Section, ui: &Ui, cx: &mut Cx<'_>) {
    let Some((to, false)) = super::row::pending(ui) else {
        return;
    };
    let holds = |x: &Block| match x {
        Block::List(l) if l.style == Some(ListStyle::Sources) => l
            .id
            .as_deref()
            .and_then(|id| to.strip_prefix(id))
            .is_some_and(|n| n.starts_with('-')),
        _ => false,
    };
    if cx.on && b.blocks.iter().any(holds) {
        ui.data_mut(|d| d.insert_temp(Id::unique(super::row::JUMP), (to, true)));
        act::send(cx, "fold", [("open".to_string(), Value::Bool(true))].into_iter().collect());
    }
}

fn draw_bar(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(bar) = b.bar.as_deref().filter(|a| !a.is_empty()) else {
        return;
    };
    ui.horizontal(|ui| {
        let gaps = ui.spacing().item_spacing.x * f32::from(u16::try_from(bar.len()).unwrap_or(u16::MAX));
        let each = (ui.available_width() - gaps).max(0.0) / f32::from(u16::try_from(bar.len()).unwrap_or(1));
        for a in bar {
            ui.scope(|ui| {
                ui.set_max_width(each);
                act::short(ui, cx, a);
            });
        }
    });
}

fn draw_foot(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(f) = &b.foot else {
        return;
    };
    ui.horizontal(|ui| {
        let room = (ui.available_width() - ui.spacing().interact_size.y * 2.0).max(0.0);
        ui.scope(|ui| {
            ui.set_max_width(room);
            act::short(ui, cx, &f.profile);
        });
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| act::short(ui, cx, &f.quick));
    });
}

fn trace_section(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let summary = trace_summary_blocks(&b.blocks, b.header.as_deref(), |iso| {
        super::trace::elapsed_ms(cx.now, iso)
    });
    let running = summary.state == ToolState::Running;
    let failed = summary.state == ToolState::Failed;
    if running && !cx.look.still {
        ui.ctx().request_repaint_after(Duration::from_secs(1));
    }
    let key = b
        .id
        .as_deref()
        .map_or_else(|| ui.scope_id().with("trace-sec"), |id| Id::unique(("trace-sec", id)));
    let default_open = b.fold.as_ref().is_some_and(|f| f.open);
    let open = ui.data(|d| d.get_temp::<bool>(key)).unwrap_or(default_open);
    if default_open && !open {
        for step in &b.blocks {
            cx.skip(step);
        }
    }
    let flipped = super::trace::rail(ui, cx, key, &summary.full, (running, failed, open), |ui, cx| {
        let prev_trace = cx.in_trace;
        let prev_src = cx.source_idx;
        let mut rects = Vec::with_capacity(b.blocks.len());
        for (i, step) in b.blocks.iter().enumerate() {
            let src = super::trace::source_index(&b.blocks, i);
            let r = ui
                .scope(|ui| {
                    if default_open {
                        cx.in_trace = true;
                        cx.source_idx = src;
                        cx.block(ui, step);
                    } else {
                        cx.loose_trace(ui, step, src);
                    }
                })
                .response
                .rect;
            rects.push(r);
        }
        cx.in_trace = prev_trace;
        cx.source_idx = prev_src;
        rects
    });
    if flipped {
        ui.data_mut(|d| d.insert_temp(key, !open));
        ui.ctx().request_repaint();
    }
    if let Some(f) = &b.footer {
        bidi::para(ui, RichText::new(f).small().color(cx.look.mute(ui)));
    }
}

fn fold(ui: &mut Ui, cx: &mut Cx<'_>, text: RichText, open: bool) {
    let head = Button::new(bidi::text(ui, text)).frame(false);
    if act::press(ui, cx, Some("fold"), head) {
        let values = [("open".to_string(), Value::Bool(!open))].into_iter().collect();
        act::send(cx, "fold", values);
    }
}

fn header_text(b: &Section, said: String, look: &crate::look::Look, ui: &Ui) -> RichText {
    if b.blocks.iter().any(|x| matches!(x, Block::Section(_))) {
        RichText::new(said).strong().color(look.fg(ui))
    } else {
        RichText::new(said).small().color(look.mute(ui))
    }
}

fn fold_header(ui: &mut Ui, cx: &mut Cx<'_>, said: RichText, open: bool) -> bool {
    let look = cx.look;
    let mark = if open { "▾" } else { "▸" };
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let r = ui
        .scope_builder(UiBuilder::new().sense(sense), |ui| {
            ui.set_min_width(ui.available_width());
            ui.set_min_height(20.0);
            ui.style_mut().interaction.selectable_labels = false;
            ui.with_layout(Layout::right_to_left(Align::Min), |ui| {
                ui.add_enabled(false, Button::new(RichText::new(mark).small().color(look.mute(ui))).frame(false));
                ui.with_layout(Layout::top_down(Align::Min), |ui| {
                    ui.style_mut().wrap_mode = Some(egui::TextWrapMode::Wrap);
                    bidi::label(ui, said);
                });
            });
        })
        .response;
    cx.rec.action("fold");
    ui.ctx()
        .accesskit_node_builder(r.id, |n| n.set_author_id("action:fold".to_owned()));
    if let Some(k) = cx.me {
        cx.rec.tap(k, r.rect, cx.on);
    }
    cx.on && r.on_hover_cursor(egui::CursorIcon::PointingHand).clicked()
}

fn dragged(ui: &Ui, id: &str) -> f32 {
    ui.data(|d| d.get_temp::<f32>(Id::unique(("column-drag", id))).unwrap_or_default())
}

fn px(n: Option<u32>) -> Option<f32> {
    n.and_then(|n| u16::try_from(n).ok()).map(f32::from)
}

fn whole(x: f32) -> i64 {
    format!("{x:.0}").parse().unwrap_or_default()
}

fn live(ui: &Ui, s: &Section) -> Option<u32> {
    let id = s.id.as_ref()?;
    s.candidate(id, &whole(dragged(ui, id)))
}

fn fixed(ui: &Ui, s: &Section, c: &SectionColumn) -> Option<f32> {
    if s.fold.as_ref().is_some_and(|f| !f.open) {
        return Some(STRIP);
    }
    px(live(ui, s).or(c.width))
}

fn columns(blocks: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) {
    let room = ui.available_width();
    if room < WIDE {
        let first = |b: &&Block| device::leads(b);
        let stacked: Vec<Block> = blocks.iter().filter(first).chain(blocks.iter().filter(|b| !first(b))).cloned().collect();
        return cx.blocks(ui, &stacked);
    }
    let cols: Vec<(Option<&Section>, Option<&SectionColumn>)> = blocks
        .iter()
        .map(|b| match b {
            Block::Section(s) => (Some(&**s), s.column.as_ref()),
            _ => (None, None),
        })
        .collect();
    let phone = |i: usize| matches!(blocks.get(i), Some(Block::Section(s)) if s.frame == Some(SectionFrame::Phone));
    let width = |(i, (s, c)): (usize, &(Option<&Section>, Option<&SectionColumn>))| {
        phone(i).then_some(PHONE).or_else(|| s.zip(*c).and_then(|(s, c)| fixed(ui, s, c)))
    };
    let share = |c: Option<&SectionColumn>| px(c.map_or(Some(1), |c| c.fill.or(Some(1)))).unwrap_or(1.0);
    let set: f32 = cols.iter().enumerate().filter_map(width).sum();
    let shares: f32 = cols.iter().enumerate().filter(|&c| width(c).is_none()).map(|(_, c)| share(c.1)).sum();
    let gaps = GAP * f32::from(u16::try_from(blocks.len().saturating_sub(1)).unwrap_or(u16::MAX));
    let left = (room - set - gaps).max(0.0);
    let widths: Vec<f32> = cols
        .iter()
        .enumerate()
        .map(|(i, c)| {
            width((i, c)).unwrap_or_else(|| {
                let least = px(c.1.and_then(|c| c.min)).unwrap_or(LEAST);
                let most = px(c.1.and_then(|c| c.max)).unwrap_or(f32::INFINITY).max(least);
                (left * share(c.1) / shares.max(1.0)).clamp(least, most)
            })
        })
        .collect();
    let last = blocks.len().saturating_sub(1);
    ScrollArea::horizontal().id_salt("columns").show(ui, |ui| {
        ui.horizontal_top(|ui| {
            ui.spacing_mut().item_spacing.x = GAP;
            for (i, (b, w)) in blocks.iter().zip(widths).enumerate() {
                ui.allocate_ui_with_layout(vec2(w, ui.available_height()), Layout::top_down(Align::Min), |ui| {
                    ui.set_width(w);
                    cx.column = Some(if i == last && i > 0 { Align::Min } else { Align::Max });
                    cx.block(ui, b);
                });
            }
        });
    });
}

fn column(b: &Section, edge: Align, ui: &mut Ui, cx: &mut Cx<'_>) {
    ui.set_min_width(ui.available_width());
    let look = cx.look;
    let open = b.fold.as_ref().map(|f| f.open);
    let head = b.header.as_deref().unwrap_or_default();
    let back = (edge == Align::Max) == (open != Some(false));
    let mark = if back { "◀" } else { "▶" };
    if open == Some(false) {
        let down: String = head.chars().flat_map(|ch| [ch, '\n']).collect();
        let text = RichText::new(format!("{mark}\n{}", down.trim_end())).color(look.mute(ui));
        return fold(ui, cx, text, false);
    }
    match open {
        Some(open) => fold(ui, cx, RichText::new(format!("{mark} {head}")).color(look.mute(ui)), open),
        None if !head.is_empty() => {
            bidi::label(ui, RichText::new(head).color(look.mute(ui)));
        }
        None => {}
    }
    ScrollArea::vertical().id_salt("column").show(ui, |ui| cx.blocks(ui, &b.blocks));
    if let Some(f) = &b.footer {
        bidi::para(ui, RichText::new(f).small().color(look.mute(ui)));
    }
    if let (Some(g), Some(id)) = (&b.stretch, &b.id) {
        if b.word(id).is_some() {
            grip(b, g, id, edge, ui, cx);
        }
    }
}

fn grip(b: &Section, g: &Gesture, id: &String, edge: Align, ui: &mut Ui, cx: &mut Cx<'_>) {
    let all = ui.min_rect();
    let x = if edge == Align::Max { all.right() - GRIP } else { all.left() };
    let rect = Rect::from_min_size(egui::pos2(x, all.top()), vec2(GRIP, all.height()));
    let key = Id::unique(("column-drag", id.as_str()));
    let r = ui.interact(rect, key.with("grip"), Sense::click_and_drag());
    let sign = if edge == Align::Max { 1.0 } else { -1.0 };
    let from = b.start(id).unwrap_or_default();
    let now = live(ui, b).unwrap_or(from);
    let said = format!("resize {}", b.says(id, &now));
    r.widget_info(|| WidgetInfo::labeled(Role::Slider, cx.on, &said));
    cx.rec.action(&g.action);
    let author = format!("action:{}", g.action);
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    if r.hovered() || r.dragged() {
        ui.ctx().set_cursor_icon(egui::CursorIcon::ResizeHorizontal);
        ui.painter()
            .rect_filled(rect, 0.0, ui.visuals().widgets.hovered.bg_stroke.color);
    }
    if r.dragged() {
        let d = dragged(ui, id) + sign * r.drag_delta().x;
        ui.data_mut(|m| m.insert_temp(key, d));
    }
    let dir = r
        .has_focus()
        .then(|| {
            ui.input(|i| {
                if i.key_pressed(Key::ArrowRight) {
                    Some(Dir::Right)
                } else if i.key_pressed(Key::ArrowLeft) {
                    Some(Dir::Left)
                } else {
                    None
                }
            })
        })
        .flatten();
    let to = if r.drag_stopped() {
        ui.data_mut(|m| m.remove::<f32>(key));
        Some(now)
    } else {
        dir.and_then(|dir| b.nudge(id, &from, Nudge { dir, big: false }))
    };
    if let Some(w) = to.filter(|w| *w != from) {
        act::send(cx, &g.action, [(g.name.clone(), Value::from(w))].into_iter().collect());
    }
}
