use blocks_core::{Block, Row, Toned};
use egui::accesskit::Role;
use egui::text::LayoutJob;
use egui::{
    vec2, Align, CursorIcon, Id, Rect, RichText, Sense, Stroke, StrokeKind, TextStyle, TextWrapMode, Ui, WidgetInfo,
};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::look::{S4, TAP};
use crate::text::shown;

pub(in crate::draw) const JUMP: &str = "blocks-cite-jump";

pub(in crate::draw) fn jump(ui: &Ui, to: String) {
    ui.data_mut(|d| d.insert_temp(Id::unique(JUMP), (to, false)));
    ui.ctx().request_repaint();
}

pub(in crate::draw) fn pending(ui: &Ui) -> Option<(String, bool)> {
    ui.data(|d| d.get_temp(Id::unique(JUMP)))
}

pub(in crate::draw) fn list(rows: &[Block], id: Option<&str>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let mut n = 0;
    for b in rows {
        if !matches!(b, Block::Row(_)) {
            cx.skip(b);
            continue;
        }
        n += 1;
        if n > 1 {
            let y = ui.cursor().top() - ui.spacing().item_spacing.y / 2.0;
            let x = ui.available_rect_before_wrap().x_range();
            ui.painter().hline(x, y, Stroke::new(1.0, cx.look.line(ui)));
        }
        cx.source = Some((n, id.map(|id| format!("{id}-{n}"))));
        cx.block(ui, b);
    }
    cx.source = None;
}

pub(super) fn entry(b: &Row, (n, anchor): (usize, Option<String>), ui: &mut Ui, cx: &mut Cx<'_>) {
    let r = ui
        .horizontal_top(|ui| {
            ui.set_min_height(TAP);
            index(n, ui, cx);
            ui.vertical(|ui| {
                ui.set_width(ui.available_width());
                ui.style_mut().interaction.selectable_labels = false;
                title(b, ui, cx);
                lines(b, ui, cx);
            });
        })
        .response;
    if anchor.is_some() && pending(ui).map(|p| p.0) == anchor {
        ui.data_mut(|d| d.remove::<(String, bool)>(Id::unique(JUMP)));
        ui.scroll_to_rect(r.rect, Some(Align::Center));
    }
}

fn index(n: usize, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let (slot, _) = ui.allocate_exact_size(vec2(S4, ui.spacing().interact_size.y), Sense::hover());
    let pill = Rect::from_center_size(slot.center(), vec2(S4, S4));
    let p = ui.painter();
    p.rect(pill, look.pill_radius(), look.bg(ui), Stroke::new(1.0, look.edge(ui)), StrokeKind::Inside);
    let text = bidi::text(ui, RichText::new(n.to_string()).small().color(look.link(ui)));
    let laid = text.into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Small);
    p.galley(pill.center() - laid.size() / 2.0, laid, look.link(ui));
}

fn title(b: &Row, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let url = b.tap.as_ref().is_some_and(|t| t.url.is_some());
    let mark = match &b.tap {
        Some(_) if url => " ↗",
        Some(_) => " ›",
        None => "",
    };
    let ink = if b.tap.is_some() { look.link(ui) } else { look.fg(ui) };
    let r = bidi::para(ui, RichText::new(format!("{}{mark}", b.title)).small().strong().color(ink));
    let Some(t) = &b.tap else { return };
    let action = t.action.as_deref();
    let on = cx.act_on(action);
    let sense = if on { Sense::click() } else { Sense::hover() };
    let r = ui.interact(r.rect, ui.scope_id().with(("source-title", &b.id)), sense);
    let role = if url { Role::Link } else { Role::Button };
    r.widget_info(|| WidgetInfo::labeled(role, on, &b.title));
    if let Some(a) = action {
        cx.rec.action(a);
        let author = format!("action:{a}");
        ui.ctx().accesskit_node_builder(r.id, |n| n.set_author_id(author));
    }
    if let Some(id) = b.id.as_deref() {
        cx.rec.tap(id, r.rect, on);
    }
    if r.has_focus() {
        crate::kbd::focus_ring(ui, cx, r.rect, look.control_radius());
    }
    if on && r.on_hover_cursor(CursorIcon::PointingHand).clicked() {
        act::tap(ui, cx, t);
    }
}

fn lines(b: &Row, ui: &mut Ui, cx: &Cx<'_>) {
    let mute = cx.look.mute(ui);
    if let Some(s) = &b.subtitle {
        let said = match s {
            Toned::Text(t) => t.clone(),
            Toned::Label(l) => shown(&l.text, cx.values(), cx.now),
        };
        if !said.is_empty() {
            ui.scope(|ui| {
                ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
                bidi::para(ui, RichText::new(said).small().color(mute));
            });
        }
    }
    let Some(body) = b.body.as_deref().filter(|s| !s.is_empty()) else {
        return;
    };
    let font = TextStyle::Small.resolve(ui.style());
    let mut job = LayoutJob::simple(body.into(), font, mute, ui.available_width());
    job.wrap.max_rows = 2;
    bidi::para(ui, job);
}
