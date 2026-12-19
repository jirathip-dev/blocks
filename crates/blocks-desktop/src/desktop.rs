use crate::look::{Look, FACE_ROW, RISE, S4, TAP};
use egui::{vec2, Frame, Stroke, TextStyle, Ui};

/// Local desktop presentation for forms, dialogs and side sections, independent of screen data.
#[derive(Clone, Copy, Debug, Default)]
pub struct Desktop {
    pub(crate) profile: crate::Presentation,
    panes: Option<[u16; 3]>,
    pub(crate) rail: bool,
    pub(crate) contextual: bool,
    pub(crate) enter_sends: bool,
    pub(crate) hide_agent_headers: bool,
    pub(crate) drop_action: Option<&'static str>,
}

impl Desktop {
    /// Send focused chat drafts with Enter and insert a line break with Shift+Enter.
    #[must_use]
    pub fn enter_sends(mut self) -> Self {
        self.enter_sends = true;
        self
    }

    /// Omit the agent avatar and byline when another surface identifies the speaker.
    #[must_use]
    pub fn hide_agent_headers(mut self) -> Self {
        self.hide_agent_headers = true;
        self
    }

    /// Use contextual menus, hover message toolbars and compact menu triggers.
    #[must_use]
    pub fn contextual(mut self) -> Self {
        self.contextual = true;
        self
    }

    /// Emit source and target row IDs for a drop between actionable actor rows.
    #[must_use]
    pub fn row_drop(mut self, action: &'static str) -> Self {
        self.drop_action = Some(action);
        self
    }

    /// Set host variants without changing any serialized screen.
    #[must_use]
    pub fn presentation(mut self, profile: crate::Presentation) -> Self {
        self.profile = profile;
        self
    }

    /// Request start and end widths and a per-pane scroll limit in points when they fit.
    #[must_use]
    pub fn panes(mut self, start: u16, end: u16, max_height: u16) -> Self {
        self.panes = Some([start, end, max_height]);
        self
    }

    /// Show simple leading navigation rows as named icons with tooltips where figures exist.
    #[must_use]
    pub fn icon_rail(mut self) -> Self {
        self.rail = true;
        self
    }

    pub(crate) fn bounded(self) -> bool {
        self.panes.is_some()
    }

    pub(crate) fn layout(self, room: f32, left: bool, right: bool, min: f32) -> Option<[f32; 4]> {
        let [a, b, h] = self.panes?.map(f32::from);
        let rail = FACE_ROW + S4 * 2.0;
        let start = if left {
            a.max(if self.rail { rail } else { min })
        } else {
            0.0
        };
        let end = if right { b.max(min) } else { 0.0 };
        let center = room - start - end;
        (room >= 480.0 && center >= min && h >= TAP).then_some([start, center, end, h])
    }
}

pub(crate) fn dress(ui: &mut Ui, look: &Look) {
    let style = ui.style_mut();
    let body = style.text_styles.get(&TextStyle::Body).map_or(S4, |f| f.size);
    if let Some(head) = style.text_styles.get_mut(&TextStyle::Heading) {
        head.size = body * 1.2;
    }
    style.spacing.button_padding = vec2(RISE * 1.5, RISE * 0.75);
    style.spacing.interact_size.y = body + S4;
    style.spacing.item_spacing.y = style.spacing.item_spacing.y.max(RISE * 0.75);
    let motion = look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
    style.animation_time = if look.still {
        0.0
    } else {
        egui::emath::Numeric::from_f64(0.14 * motion)
    };
    style.visuals.widgets.active.bg_stroke = style.visuals.selection.stroke;
}

pub(crate) fn enter(ui: &mut Ui, opened: &mut Option<f64>) {
    let now = ui.input(|i| i.time);
    let elapsed = now - *opened.get_or_insert(now);
    let duration = f64::from(ui.style().animation_time);
    if duration > 0.0 && elapsed < duration {
        let progress = (elapsed / duration).clamp(0.0, 1.0);
        ui.multiply_opacity(egui::emath::Numeric::from_f64(1.0 - 0.2 * (1.0 - progress).powi(2)));
        ui.ctx().request_repaint();
    }
}

pub(crate) fn surface(ui: &Ui, look: &Look, desktop: Desktop) -> Frame {
    let base = look
        .floating(ui)
        .unwrap_or_else(|| Frame::popup(ui.style()).fill(look.card(ui)))
        .corner_radius(look.radius())
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .inner_margin(S4);
    match desktop.profile.dialogs {
        None => base,
        Some(crate::DialogStyle::Flat) => base.stroke(Stroke::NONE).shadow(egui::Shadow::NONE),
        Some(crate::DialogStyle::Bordered) => base.shadow(egui::Shadow::NONE),
        Some(crate::DialogStyle::Raised) => base.shadow(ui.visuals().window_shadow).inner_margin(S4 * 1.5),
    }
}
