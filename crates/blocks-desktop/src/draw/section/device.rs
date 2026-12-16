use blocks_core::{Block, Section, SectionAnchor, SectionFrame, Tone};
use egui::{
    vec2, Align, CornerRadius, Frame, Label, Layout, Margin, RichText, ScrollArea, Sense, Shadow, Stroke, TextWrapMode,
    Ui,
};

use crate::bidi;
use crate::cx::Cx;
use crate::look::S4;

pub(super) const PHONE: f32 = S4 * 21.25;
const TALL: f32 = S4 * 42.5;
const BAR: f32 = S4 * 2.5;
const DOT: f32 = S4 * 0.75;
const RIM: f32 = S4 * 0.625;
const CURVE: f32 = S4 * 3.0;
const NOTCH: [f32; 2] = [S4 * 6.0, S4 * 1.625];
const GAP: f32 = S4 * 0.5;

pub(super) fn leads(b: &Block) -> bool {
    matches!(b, Block::Section(s) if s.first == Some(true))
}

pub(super) fn framed(b: &Section) -> bool {
    matches!(b.frame, Some(SectionFrame::Window | SectionFrame::Phone))
}

pub(super) fn draw(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    if b.frame == Some(SectionFrame::Phone) {
        phone(b, ui, cx);
    } else {
        window(b, ui, cx);
    }
}

fn header(b: &Section) -> &str {
    b.header.as_deref().unwrap_or_default()
}

fn title(b: &Section, room: f32, text: RichText, ui: &mut Ui) {
    ui.scope(|ui| {
        ui.set_max_width(room.max(0.0));
        ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
        let t = bidi::text(ui, text);
        ui.add(Label::new(t).truncate().selectable(false));
    });
    ui.ctx()
        .accesskit_node_builder(ui.unique_id(), |n| n.set_label(header(b)));
}

fn screen(b: &Section, height: Option<f32>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let area = ScrollArea::vertical()
        .id_salt(("device", b.id.as_deref().unwrap_or(header(b))))
        .max_height(height.unwrap_or(TALL))
        .stick_to_bottom(b.anchor == Some(SectionAnchor::End))
        .auto_shrink([false, height.is_none()]);
    area.show(ui, |ui| {
        Frame::new().inner_margin(Margin::same(12)).show(ui, |ui| {
            ui.set_width(ui.available_width());
            cx.blocks(ui, &b.blocks);
        });
    });
}

fn window(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let round = look.radius_px() * 1.5;
    let frame = Frame::new()
        .fill(look.bg(ui))
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(CornerRadius::from(round))
        .shadow(Shadow {
            offset: [0, 8],
            blur: 16,
            spread: 0,
            color: look.scrim(ui),
        });
    frame.show(ui, |ui| {
        ui.set_width(ui.available_width());
        ui.spacing_mut().item_spacing.y = 0.0;
        let mut top = CornerRadius::from(round);
        top.sw = 0;
        top.se = 0;
        {
            let (rect, _) = ui.allocate_exact_size(vec2(ui.available_width(), BAR), Sense::hover());
            ui.painter().rect_filled(rect, top, look.card(ui));
            let dots = [Tone::Bad, Tone::Warn, Tone::Ok];
            for (i, tone) in dots.iter().enumerate() {
                let x = rect.left() + S4 + DOT / 2.0 + (DOT + GAP) * f32::from(u8::try_from(i).unwrap_or(0));
                ui.painter()
                    .circle_filled(egui::pos2(x, rect.center().y), DOT / 2.0, look.tone(ui, Some(tone)));
            }
            ui.painter()
                .hline(rect.x_range(), rect.bottom(), Stroke::new(1.0, look.line(ui)));
            let inset = S4 * 2.0 + DOT * 3.0 + GAP * 2.0;
            let room = rect.shrink2(vec2(inset, 0.0));
            let text = RichText::new(header(b)).small().color(look.mute(ui));
            ui.scope_builder(
                egui::UiBuilder::new()
                    .max_rect(room)
                    .layout(Layout::centered_and_justified(egui::Direction::TopDown)),
                |ui| {
                    title(b, room.width(), text, ui);
                },
            );
        }
        screen(b, None, ui, cx);
    });
}

fn phone(b: &Section, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let rim = look.fg(ui);
    let wide = PHONE.min(ui.available_width());
    ui.with_layout(Layout::top_down(Align::Center), |ui| {
        Frame::new()
            .fill(rim)
            .corner_radius(CornerRadius::from(CURVE))
            .inner_margin(Margin::same(10))
            .show(ui, |ui| {
                let inner = wide - RIM * 2.0;
                ui.set_width(inner);
                ui.set_height(TALL - RIM * 2.0);
                ui.spacing_mut().item_spacing.y = 0.0;
                Frame::new()
                    .fill(look.bg(ui))
                    .corner_radius(CornerRadius::from(CURVE - RIM))
                    .show(ui, |ui| {
                        ui.set_width(inner);
                        let top = ui.max_rect().center_top();
                        let notch =
                            egui::Rect::from_center_size(top + vec2(0.0, NOTCH[1] / 2.0), vec2(NOTCH[0], NOTCH[1]));
                        ui.painter().rect_filled(notch, CornerRadius::same(255), rim);
                        ui.add_space(NOTCH[1] + GAP);
                        ui.with_layout(Layout::top_down(Align::Center), |ui| {
                            let text = RichText::new(header(b)).strong().color(look.fg(ui));
                            title(b, inner - S4 * 2.0, text, ui);
                        });
                        ui.add_space(GAP);
                        let left = TALL - RIM * 2.0 - NOTCH[1] - GAP * 2.0 - S4 * 1.5;
                        ui.with_layout(Layout::top_down(Align::Min), |ui| screen(b, Some(left), ui, cx));
                    });
            });
    });
}
