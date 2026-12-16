use blocks_core::{kbd_resolve, Affix, Tone};
use egui::{
    pos2, vec2, Color32, CornerRadius, Frame, Margin, Pos2, Rect, RichText, Stroke, StrokeKind, TextStyle,
    TextWrapMode, Ui,
};

use crate::art::icon_glyph;
use crate::bidi;
use crate::cx::Cx;
use crate::look::RING;

pub(crate) const APPLE: bool = cfg!(target_os = "macos");

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum KbdTone {
    Plain,
    Primary,
    Destructive,
}

pub(crate) fn colors(ui: &Ui, cx: &Cx<'_>, tone: KbdTone) -> (Color32, Color32, Color32) {
    let look = cx.look;
    match tone {
        KbdTone::Plain => (look.mute(ui), look.card(ui), look.edge(ui)),
        KbdTone::Primary => (
            look.bg(ui),
            look.bg(ui).gamma_multiply(0.18),
            look.bg(ui).gamma_multiply(0.32),
        ),
        KbdTone::Destructive => {
            let bad = look.tone(ui, Some(&Tone::Bad));
            (bad, look.card(ui), bad.gamma_multiply(0.45))
        }
    }
}

pub(crate) fn cap_radius(cx: &Cx<'_>) -> CornerRadius {
    let base = cx.look.radius().nw;
    CornerRadius::same(base.min(4))
}

pub(crate) fn corner_for(base: CornerRadius, first: bool, last: bool) -> CornerRadius {
    CornerRadius {
        nw: if first { base.nw } else { 0 },
        sw: if first { base.sw } else { 0 },
        ne: if last { base.ne } else { 0 },
        se: if last { base.se } else { 0 },
    }
}

pub(crate) fn paint_caps(ui: &mut Ui, cx: &Cx<'_>, keys: &[String], tone: KbdTone) {
    if keys.is_empty() {
        return;
    }
    let (fg, bg, edge) = colors(ui, cx, tone);
    let r = cap_radius(cx);
    ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = 2.0;
        for key in keys {
            let text = kbd_resolve(key, APPLE);
            Frame::NONE
                .fill(bg)
                .stroke(Stroke::new(1.0, edge))
                .corner_radius(r)
                .inner_margin(Margin::symmetric(4, 1))
                .show(ui, |ui| {
                    bidi::label(ui, RichText::new(text).monospace().small().color(fg));
                });
        }
    });
}

pub(crate) fn caps_width(ui: &Ui, keys: &[String]) -> f32 {
    if keys.is_empty() {
        return 0.0;
    }
    let mut total = 0.0;
    for (i, key) in keys.iter().enumerate() {
        if i > 0 {
            total += 2.0;
        }
        let text = kbd_resolve(key, APPLE);
        let w = bidi::text(ui, RichText::new(text).monospace().small())
            .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Small)
            .size()
            .x;
        total += (w + 8.0).max(16.0);
    }
    total
}

pub(crate) fn paint_caps_right(ui: &Ui, cx: &Cx<'_>, right_center: Pos2, keys: &[String], tone: KbdTone) {
    if keys.is_empty() {
        return;
    }
    let (fg, bg, edge) = colors(ui, cx, tone);
    let r = cap_radius(cx);
    let mut x = right_center.x;
    let painter = ui.painter();
    for key in keys.iter().rev() {
        let text = kbd_resolve(key, APPLE);
        let galley = bidi::text(ui, RichText::new(text).monospace().small().color(fg)).into_galley(
            ui,
            Some(TextWrapMode::Extend),
            f32::INFINITY,
            TextStyle::Small,
        );
        let w = (galley.size().x + 8.0).max(16.0);
        let h = (galley.size().y + 2.0).max(16.0);
        let rect = Rect::from_min_size(pos2(x - w, right_center.y - h / 2.0), vec2(w, h));
        painter.rect_filled(rect, r, bg);
        painter.rect_stroke(rect, r, Stroke::new(1.0, edge), StrokeKind::Inside);
        let pos = pos2(
            rect.center().x - galley.size().x / 2.0,
            rect.center().y - galley.size().y / 2.0,
        );
        painter.galley(pos, galley, fg);
        x -= w + 2.0;
    }
}

pub(crate) fn focus_ring(ui: &Ui, cx: &Cx<'_>, rect: Rect, radius: CornerRadius) {
    ui.painter()
        .rect_stroke(rect, radius, Stroke::new(RING, cx.look.link(ui)), StrokeKind::Outside);
}

pub(crate) fn affix_parts(a: &Affix) -> (Option<&str>, Option<&str>, Option<&[String]>) {
    match a {
        Affix::Text(s) => ((!s.is_empty()).then_some(s.as_str()), None, None),
        Affix::Part(p) => (
            p.text.as_deref().filter(|s| !s.is_empty()),
            p.icon.as_deref().filter(|s| !s.is_empty()),
            p.kbd.as_deref().filter(|k| !k.is_empty()),
        ),
    }
}

pub(crate) fn affix_kbd_only(a: &Affix) -> bool {
    let (t, i, k) = affix_parts(a);
    t.is_none() && i.is_none() && k.is_some()
}

pub(crate) fn affix_width(ui: &Ui, a: &Affix, hide_kbd: bool) -> f32 {
    let (text, icon, kbd) = affix_parts(a);
    let mut parts = 0u8;
    let mut w = 0.0;
    if let Some(ic) = icon {
        let g = icon_glyph(ic).unwrap_or(ic);
        w += bidi::text(ui, RichText::new(g))
            .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body)
            .size()
            .x;
        parts += 1;
    }
    if let Some(t) = text {
        w += bidi::text(ui, RichText::new(t))
            .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body)
            .size()
            .x;
        parts += 1;
    }
    if !hide_kbd {
        if let Some(keys) = kbd {
            w += caps_width(ui, keys);
            parts += 1;
        }
    }
    if parts > 1 {
        w += f32::from(parts - 1) * 4.0;
    }
    w
}

pub(crate) fn paint_affix(ui: &mut Ui, cx: &Cx<'_>, a: &Affix, hide_kbd: bool) {
    let (text, icon, kbd) = affix_parts(a);
    let mute = cx.look.mute(ui);
    ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = 4.0;
        if let Some(ic) = icon {
            let g = icon_glyph(ic).unwrap_or(ic);
            bidi::label(ui, RichText::new(g).color(mute));
        }
        if let Some(t) = text {
            bidi::label(ui, RichText::new(t).color(mute));
        }
        if !hide_kbd {
            if let Some(keys) = kbd {
                paint_caps(ui, cx, keys, KbdTone::Plain);
            }
        }
    });
}
