use blocks_core::{Settled, Tone};
use egui::emath::Numeric;
use egui::{Align, Button, Id, Label, Layout, RichText, Role, TextWrapMode, Ui, WidgetInfo};

use crate::bidi;
use crate::cx::Cx;

const FADE: f64 = 0.16;

fn glyph(tone: Option<&Tone>) -> &'static str {
    match tone {
        Some(Tone::Bad | Tone::Fail) => "✕",
        Some(Tone::Warn | Tone::Needs) => "!",
        _ => "✓",
    }
}

fn fade(ui: &Ui, cx: &Cx<'_>, key: Id) -> f32 {
    let motion = cx.look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
    let took = FADE * motion;
    if cx.look.still || took <= 0.0 {
        return 1.0;
    }
    let now = ui.input(|i| i.time);
    let since = ui.data_mut(|d| *d.get_temp_mut_or_insert_with(key.with("since"), || now));
    let k = ((now - since) / took).clamp(0.0, 1.0);
    if k < 1.0 {
        ui.ctx().request_repaint();
    }
    f32::from_f64(k)
}

pub(super) fn or(
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    s: Option<&Settled>,
    id: Option<&str>,
    full: impl FnOnce(&mut Ui, &mut Cx<'_>),
) {
    let Some(s) = s else { return full(ui, cx) };
    let key = id.map_or_else(|| ui.scope_id().with("settled"), |id| Id::unique(("settled", id)));
    let open = s.reopen.is_some() && ui.data(|d| d.get_temp::<bool>(key)).unwrap_or_default();
    let look = cx.look;
    let alpha = fade(ui, cx, key);
    let flip = ui
        .scope(|ui| {
            ui.multiply_opacity(alpha);
            ui.horizontal(|ui| {
                ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
                let mark = RichText::new(glyph(s.tone.as_ref())).color(look.tone(ui, s.tone.as_ref()));
                bidi::label(ui, mark);
                let reopen = s.reopen.as_deref().map(|label| {
                    ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                        let b = Button::new(bidi::text(ui, RichText::new(label).color(look.link(ui)))).frame(false);
                        let r = ui.add_enabled(cx.on, b);
                        r.widget_info(|| WidgetInfo::selected(Role::Button, cx.on, open, label));
                        let text = bidi::text(ui, RichText::new(&s.text).color(look.fg(ui)));
                        ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
                            ui.add(Label::new(text).truncate().selectable(false));
                        });
                        r.clicked()
                    })
                    .inner
                });
                if reopen.is_none() {
                    let text = bidi::text(ui, RichText::new(&s.text).color(look.fg(ui)));
                    ui.add(Label::new(text).truncate().selectable(false));
                }
                reopen.unwrap_or_default()
            })
            .inner
        })
        .inner;
    if flip {
        ui.data_mut(|d| d.insert_temp(key, !open));
        ui.ctx().request_repaint();
    }
    if open {
        full(ui, cx);
    }
}
