use blocks_core::theme::{icon as line_icon, Fills, IconMark, ICON_GRID, ICON_STROKE};
use blocks_core::{Act, ButtonStyle, EmptyState, Figure, FigureTile, RichEmpty, Tone};
use egui::{
    pos2, vec2, Align, Align2, Button as Press, Color32, CornerRadius, FontId, Frame, Layout, Margin, Rect, RichText,
    Sense, Shape, Stroke, StrokeKind, Ui,
};

use crate::act;
use crate::art::icon_glyph;
use crate::bidi;
use crate::cx::Cx;
use crate::look::{Look, TAP};
use crate::picture::{Crop, Fit, Frame as PicFrame, Have, Size};

pub(super) const ROW_TILE: f32 = 36.0;
pub(super) const STAT_TILE: f32 = 28.0;
pub(super) const EMPTY_TILE: f32 = 44.0;
pub(super) const ICON_SM: f32 = 16.0;
pub(super) const ICON_LG: f32 = 20.0;

pub(super) fn tile_radius(look: &Look) -> CornerRadius {
    look.control_radius()
}

pub(super) fn inset_frame(look: &Look, ui: &Ui) -> Frame {
    let fill = if look.is_dark(ui) {
        look.bg_tint(ui, look.card(ui), 0.58)
    } else {
        look.bg_tint(ui, look.fg(ui), 0.032)
    };
    let r = look.radius_px();
    let outer = if r > 0.0 { (r * 1.333).min(r + 4.0) } else { 0.0 };
    Frame::new()
        .fill(fill)
        .stroke(Stroke::new(1.0, look.edge(ui)))
        .corner_radius(CornerRadius::from(outer))
        .inner_margin(Margin::symmetric(16, 12))
}

pub(super) fn empty_frame(look: &Look, ui: &Ui) -> Frame {
    let fill = if look.is_dark(ui) {
        look.bg_tint(ui, look.card(ui), 0.50)
    } else {
        look.bg_tint(ui, look.fg(ui), 0.025)
    };
    Frame::new()
        .fill(fill)
        .stroke(Stroke::new(1.0, look.line(ui)))
        .corner_radius(look.radius())
        .inner_margin(Margin::symmetric(16, 24))
}

fn tile_colors(look: &Look, ui: &Ui, tone: Option<&Tone>, bare: bool) -> (Color32, Color32, Color32) {
    let tinted = matches!(
        tone,
        Some(
            Tone::Ok
                | Tone::Working
                | Tone::Warn
                | Tone::Needs
                | Tone::Bad
                | Tone::Fail
                | Tone::Info
                | Tone::Accent
                | Tone::Done
        )
    );
    let ink = if tinted {
        match tone {
            Some(Tone::Accent | Tone::Done) => look.lead(ui),
            Some(Tone::Working) => look.tone(ui, Some(&Tone::Ok)),
            _ => look.tone(ui, tone),
        }
    } else {
        look.mute(ui)
    };
    if bare {
        return (Color32::TRANSPARENT, Color32::TRANSPARENT, ink);
    }
    match look.style.as_ref().map_or(Fills::Tint, |s| s.fills) {
        Fills::Outline => (Color32::TRANSPARENT, ink, ink),
        Fills::Solid => (ink, Color32::TRANSPARENT, look.bg(ui)),
        Fills::Tint => {
            if tinted {
                (look.tint(ui, ink, 0.14), look.tint(ui, ink, 0.22), ink)
            } else if look.is_dark(ui) {
                (look.tint(ui, look.fg(ui), 0.10), look.tint(ui, look.fg(ui), 0.14), ink)
            } else {
                (look.tint(ui, look.fg(ui), 0.06), look.tint(ui, look.fg(ui), 0.09), ink)
            }
        }
    }
}

fn draw_picture_tile(
    ui: &mut Ui,
    cx: &Cx<'_>,
    src: &str,
    tone: Option<&Tone>,
    bare: bool,
    side: f32,
    icon_side: f32,
    rad: CornerRadius,
) {
    let look = cx.look;
    let (bg, border, _) = tile_colors(look, ui, tone, bare);
    let box_side = if bare { icon_side + 8.0 } else { side };
    let (rect, _) = ui.allocate_exact_size(vec2(box_side, box_side), Sense::hover());
    if !bare {
        ui.painter()
            .rect(rect, rad, bg, Stroke::new(1.0, border), StrokeKind::Inside);
    }
    let pic = PicFrame {
        size: Size::Exact(vec2(icon_side, icon_side)),
        fit: Fit::Thumb,
        crop: Crop::Contain,
    };
    if let Have::Ready(t) = cx.have(ui, src, &pic) {
        let inner = Rect::from_center_size(rect.center(), vec2(icon_side, icon_side));
        pic.image(t, inner.size()).paint_at(ui, inner);
    }
}

pub(super) fn draw_icon_tile(
    ui: &mut Ui,
    look: &Look,
    icon: &str,
    tone: Option<&Tone>,
    bare: bool,
    side: f32,
    icon_side: f32,
    rad: CornerRadius,
) {
    let (bg, border, ink) = tile_colors(look, ui, tone, bare);
    let box_side = if bare { icon_side + 8.0 } else { side };
    let (rect, _) = ui.allocate_exact_size(vec2(box_side, box_side), Sense::hover());
    let p = ui.painter();
    if !bare {
        p.rect(rect, rad, bg, Stroke::new(1.0, border), StrokeKind::Inside);
    }
    if let Some(def) = line_icon(icon) {
        let origin = rect.center() - vec2(icon_side * 0.5, icon_side * 0.5);
        let k = icon_side / ICON_GRID;
        let stroke = Stroke::new((ICON_STROKE * k).max(1.25), ink);
        let at = |&[x, y]: &[f32; 2]| pos2(origin.x + x * k, origin.y + y * k);
        for m in def.marks {
            match m {
                IconMark::Line(pts) => {
                    p.add(Shape::line(pts.iter().map(at).collect(), stroke));
                }
                IconMark::Shape(pts) => {
                    p.add(Shape::closed_line(pts.iter().map(at).collect(), stroke));
                }
                IconMark::Rect { x, y, w, h, r } => {
                    p.rect_stroke(
                        Rect::from_min_size(pos2(origin.x + x * k, origin.y + y * k), vec2(w * k, h * k)),
                        CornerRadius::from(r * k),
                        stroke,
                        StrokeKind::Middle,
                    );
                }
                IconMark::Circle { x, y, r } => {
                    p.circle_stroke(pos2(origin.x + x * k, origin.y + y * k), r * k, stroke);
                }
            }
        }
        return;
    }
    let glyph = icon_glyph(icon).unwrap_or(if icon.chars().count() == 1 { icon } else { "•" });
    p.text(
        rect.center(),
        Align2::CENTER_CENTER,
        glyph,
        FontId::proportional(icon_side),
        ink,
    );
}

pub(super) fn draw_figure_tile(ui: &mut Ui, cx: &Cx<'_>, f: &Figure, side: f32, icon_side: f32) -> bool {
    if f.avatars.as_deref().is_some_and(|a| !a.is_empty()) || f.avatar.as_deref().is_some_and(|s| !s.trim().is_empty())
    {
        return false;
    }
    let Some(icon) = f.icon.as_deref().map(str::trim).filter(|s| !s.is_empty()) else {
        return false;
    };
    let (bare, tone) = match &f.tile {
        Some(FigureTile::Flag(false)) => (true, f.state.as_ref()),
        Some(FigureTile::Tone(t)) => (false, Some(t)),
        _ => (false, f.state.as_ref()),
    };
    let rad = tile_radius(cx.look);
    if crate::art::is_picture_src(icon) {
        draw_picture_tile(ui, cx, icon, tone, bare, side, icon_side, rad);
    } else {
        draw_icon_tile(ui, cx.look, icon, tone, bare, side, icon_side, rad);
    }
    true
}

fn empty_action(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    let look = cx.look;
    let action = act::sends(a);
    let key = action.unwrap_or(&a.label);
    let on = cx.act_on(action);
    let button = match &a.style {
        Some(ButtonStyle::Plain) => Press::new(bidi::text(ui, RichText::new(&a.label).color(look.fg(ui))))
            .fill(Color32::TRANSPARENT)
            .stroke(Stroke::new(1.0, look.edge(ui))),
        Some(ButtonStyle::Destructive) => Press::new(bidi::text(
            ui,
            RichText::new(&a.label).color(look.tone(ui, Some(&Tone::Bad))),
        )),
        None | Some(ButtonStyle::Primary | ButtonStyle::Other(_)) => {
            Press::new(bidi::text(ui, RichText::new(&a.label).color(look.bg(ui))))
                .fill(look.lead(ui))
                .stroke(Stroke::NONE)
        }
    };
    if act::press_as(ui, cx, Some(key), on, action, button.min_size(vec2(0.0, TAP))) {
        act::run(ui, cx, a);
    }
}

fn draw_rich_empty(r: &RichEmpty, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    if let Some(ic) = r.icon.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        if crate::art::is_picture_src(ic) {
            draw_picture_tile(ui, cx, ic, r.tone.as_ref(), false, EMPTY_TILE, ICON_LG, look.radius());
        } else {
            draw_icon_tile(ui, look, ic, r.tone.as_ref(), false, EMPTY_TILE, ICON_LG, look.radius());
        }
        ui.add_space(4.0);
    }
    bidi::label(ui, RichText::new(&r.title).strong().color(look.fg(ui)));
    if let Some(d) = r.detail.as_deref().filter(|s| !s.is_empty()) {
        bidi::para(ui, RichText::new(d).small().color(look.mute(ui)));
    }
    if let Some(a) = &r.action {
        ui.add_space(4.0);
        empty_action(ui, cx, a);
    }
}

pub(super) fn draw_empty(e: &EmptyState, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    empty_frame(look, ui).show(ui, |ui| {
        ui.set_width(ui.available_width());
        ui.with_layout(Layout::top_down(Align::Center), |ui| match e {
            EmptyState::Text(s) => {
                bidi::para(ui, RichText::new(s).color(look.mute(ui)));
            }
            EmptyState::Rich(r) => draw_rich_empty(r, ui, cx),
        });
    });
}
