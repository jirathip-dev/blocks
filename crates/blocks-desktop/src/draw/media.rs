use blocks_core::Media;
use egui::emath::Numeric;
use egui::{
    vec2, Align, Area, Button, CursorIcon, Key, Layout, Order, RichText, Role, Sense, Ui, UiBuilder, Vec2, WidgetInfo,
};

use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::picture::{Crop, Fit, Frame, Size};

pub(super) const DRAW: Option<Draw<Media>> = Some(draw);

fn side(n: u32) -> f32 {
    f32::from_f64(f64::from(n))
}

fn draw(b: &Media, ui: &mut Ui, cx: &mut Cx<'_>) {
    let frame = Frame {
        size: Size::Exact(vec2(side(b.width), side(b.height))),
        fit: Fit::Full,
        crop: Crop::Contain,
    };
    let src = if b.video == Some(true) {
        b.poster.as_deref().unwrap_or_default()
    } else {
        &b.src
    };
    let look = cx.look;
    ui.vertical_centered(|ui| {
        let shown = ui.scope(|ui| {
            if !cx.picture(ui, src, &b.alt, &frame) {
                bidi::label(ui, RichText::new(&b.alt).color(look.mute(ui)));
            }
        });
        if b.video != Some(true) {
            let at = cx.rec.shown.len();
            cx.rec.shown.push(b.clone());
            let r = ui
                .interact(shown.response.rect, ui.scope_id().with(("full", at)), Sense::click())
                .on_hover_cursor(CursorIcon::ZoomIn);
            r.widget_info(|| WidgetInfo::labeled(Role::Button, cx.on, format!("Open {} full screen", b.alt)));
            if r.clicked() && cx.on {
                cx.rec.opened = Some(at);
            }
        }
        if let Some(c) = b.caption.as_deref().filter(|c| !c.is_empty()) {
            bidi::label(ui, RichText::new(c).color(look.mute(ui)));
        }
    });
}

fn named(ui: &mut Ui, cx: &Cx<'_>, glyph: &str, name: &str, on: bool) -> bool {
    let b = Button::new(bidi::text(ui, RichText::new(glyph).heading().color(cx.look.fg(ui)))).frame(false);
    let r = ui.add_enabled(on, b);
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
    r.clicked()
}

fn fit(b: &Media, room: Vec2) -> Vec2 {
    let size = vec2(side(b.width), side(b.height));
    if size.x <= 0.0 || size.y <= 0.0 {
        return room;
    }
    size * (room.x / size.x).min(room.y / size.y)
}

fn bar(ui: &mut Ui, cx: &Cx<'_>, at: &mut usize, n: usize) -> bool {
    ui.horizontal(|ui| {
        if n > 1 {
            if named(ui, cx, "‹", "Previous", *at > 0) {
                *at = at.saturating_sub(1);
            }
            if named(ui, cx, "›", "Next", *at + 1 < n) {
                *at += 1;
            }
        }
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| named(ui, cx, "✕", "Close", true))
            .inner
    })
    .inner
}

fn body(ui: &mut Ui, cx: &mut Cx<'_>, b: &Media, screen: Vec2) {
    let look = cx.look;
    let room = vec2(screen.x, (screen.y - 4.0 * look.space()).max(0.0));
    let frame = Frame {
        size: Size::Exact(fit(b, room)),
        fit: Fit::Full,
        crop: Crop::Contain,
    };
    ui.vertical_centered(|ui| {
        if !cx.picture(ui, &b.src, &b.alt, &frame) {
            bidi::label(ui, RichText::new(&b.alt).color(look.fg(ui)));
        }
        if let Some(c) = b.caption.as_deref().filter(|c| !c.is_empty()) {
            bidi::label(ui, RichText::new(c).color(look.mute(ui)));
        }
    });
}

pub(super) fn full(ui: &mut Ui, cx: &mut Cx<'_>) {
    let key = ui.scope_id().with("blocks-full");
    let n = cx.rec.shown.len();
    let Some(mut at) = cx
        .rec
        .opened
        .take()
        .or_else(|| ui.data(|d| d.get_temp::<Option<usize>>(key)).flatten())
        .filter(|at| *at < n)
    else {
        ui.data_mut(|d| d.insert_temp(key, None::<usize>));
        return;
    };
    let (back, on) = ui.input(|i| {
        let step = isize::from(i.key_pressed(Key::ArrowRight)) - isize::from(i.key_pressed(Key::ArrowLeft));
        (i.key_pressed(Key::Escape), step)
    });
    let mut close = back;
    at = at.saturating_add_signed(on).min(n.saturating_sub(1));
    let Some(b) = cx.rec.shown.get(at).cloned() else { return };
    let screen = ui.ctx().content_rect();
    let look = cx.look;
    Area::new(key.with("area"))
        .order(Order::Foreground)
        .fixed_pos(screen.min)
        .show(ui.ctx(), |ui| {
            ui.set_min_size(screen.size());
            ui.painter().rect_filled(screen, 0.0, look.bg(ui));
            ui.interact(screen, key.with("backdrop"), Sense::click());
            let dialog = UiBuilder::new()
                .accessibility_role(Role::Dialog)
                .accessibility_label(b.alt.clone());
            ui.scope_builder(dialog, |ui| {
                ui.set_max_width(screen.width());
                close |= bar(ui, cx, &mut at, n);
                body(ui, cx, &b, screen.size());
            });
        });
    ui.data_mut(|d| d.insert_temp(key, (!close).then_some(at)));
    ui.ctx().request_repaint();
}
