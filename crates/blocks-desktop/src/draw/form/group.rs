use blocks_core::{Field, FieldGroup, Fields};
use egui::accesskit::{Role, Toggled};
use egui::{
    pos2, vec2, Align, CornerRadius, CursorIcon, Layout, Response, RichText, Sense, Stroke, StrokeKind, TextWrapMode,
    Ui, WidgetInfo,
};
use serde_json::Value;

use crate::cx::Cx;
use crate::{act, bidi};

#[derive(Clone, Copy, PartialEq, Eq)]
enum Tri {
    None,
    Some,
    All,
}

fn tri_box(ui: &mut Ui, cx: &Cx<'_>, state: Tri, enabled: bool, label: &str) -> Response {
    let sense = if enabled { Sense::click() } else { Sense::hover() };
    let (rect, mut r) = ui.allocate_exact_size(vec2(18.0, 18.0), sense);
    if enabled {
        r = r.on_hover_cursor(CursorIcon::PointingHand);
    }
    r.widget_info(|| WidgetInfo::labeled(Role::CheckBox, enabled, label));
    let toggled = match state {
        Tri::None => Toggled::False,
        Tri::Some => Toggled::Mixed,
        Tri::All => Toggled::True,
    };
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_role(Role::CheckBox);
        n.set_label(label);
        n.set_toggled(toggled);
    });
    let radius = CornerRadius::same(3);
    let painter = ui.painter();
    match state {
        Tri::None => {
            painter.rect_stroke(rect, radius, Stroke::new(1.5, cx.look.edge(ui)), StrokeKind::Inside);
        }
        Tri::Some => {
            painter.rect_filled(rect, radius, cx.look.link(ui));
            let y = rect.center().y;
            let bar = Stroke::new(2.0, egui::Color32::WHITE);
            painter.line_segment([pos2(rect.left() + 4.0, y), pos2(rect.right() - 4.0, y)], bar);
        }
        Tri::All => {
            painter.rect_filled(rect, radius, cx.look.link(ui));
            let mark = Stroke::new(2.0, egui::Color32::WHITE);
            let p1 = pos2(rect.left() + 4.0, rect.center().y);
            let p2 = pos2(rect.left() + 7.5, rect.bottom() - 4.5);
            let p3 = pos2(rect.right() - 4.0, rect.top() + 4.5);
            painter.line_segment([p1, p2], mark);
            painter.line_segment([p2, p3], mark);
        }
    }
    r
}

fn header_text(ui: &mut Ui, cx: &Cx<'_>, g: &FieldGroup, width: f32) {
    ui.allocate_ui_with_layout(vec2(width, 0.0), Layout::top_down(Align::Min), |ui| {
        ui.set_width(width);
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        bidi::label(ui, RichText::new(&g.label).strong().color(cx.look.fg(ui)));
        if let Some(m) = g.meta.as_deref().filter(|s| !s.is_empty()) {
            bidi::label(ui, RichText::new(m).small().color(cx.look.mute(ui)));
        }
    });
}

fn header_fold(ui: &mut Ui, cx: &mut Cx<'_>, g: &FieldGroup, open: bool) -> bool {
    let look = cx.look;
    let mark = if open { "▾" } else { "▸" };
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let w = ui.available_width().max(0.0);
    let text_w = (w - 14.0 - ui.spacing().item_spacing.x).max(0.0);
    let rect = ui
        .allocate_ui_with_layout(vec2(w, 0.0), Layout::left_to_right(Align::Min), |ui| {
            ui.set_min_height(20.0);
            ui.style_mut().interaction.selectable_labels = false;
            header_text(ui, cx, g, text_w);
            bidi::label(ui, RichText::new(mark).small().color(look.mute(ui)));
        })
        .response
        .rect;
    let r = ui.interact(rect, ui.make_persistent_id(("cfg-fold", g.key())), sense);
    r.widget_info(|| WidgetInfo::labeled(Role::Button, cx.on, &g.label));
    cx.rec.action("fold");
    ui.ctx().accesskit_node_builder(r.id, |n| {
        n.set_role(Role::Button);
        n.set_label(g.label.as_str());
        n.set_expanded(open);
        n.set_author_id("action:fold".to_owned());
    });
    if let Some(k) = cx.me {
        cx.rec.tap(k, rect, cx.on);
    }
    cx.on && r.on_hover_cursor(CursorIcon::PointingHand).clicked()
}

fn tri_state(g: &FieldGroup, cx: &Cx<'_>, open: bool) -> (bool, Tri, Vec<String>) {
    let toggles: Vec<&blocks_core::ToggleField> = g
        .fields
        .iter()
        .filter_map(|f| match f {
            Field::Toggle(t) if !cx.hidden(&t.name) => Some(t),
            _ => None,
        })
        .collect();
    let on_count = toggles
        .iter()
        .filter(|t| cx.held(&t.name).and_then(Value::as_bool).unwrap_or(false))
        .count();
    let state = if on_count == toggles.len() {
        Tri::All
    } else if on_count > 0 {
        Tri::Some
    } else {
        Tri::None
    };
    let editable = toggles
        .iter()
        .filter(|t| open && !cx.off(&t.name))
        .map(|t| t.name.clone())
        .collect();
    (!toggles.is_empty(), state, editable)
}

fn keep_folded(g: &FieldGroup, cx: &Cx<'_>, values: &mut Fields) {
    for f in &g.fields {
        let name = f.name();
        if cx.hidden(name) || values.contains_key(name) {
            continue;
        }
        if let Some(v) = cx.held(name).filter(|v| !v.is_null()) {
            values.insert(name.to_owned(), v.clone());
        }
    }
}

pub(super) fn draw(
    g: &FieldGroup,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
    open: bool,
    live: Option<&str>,
    values: &mut Fields,
    draw_fields: impl FnOnce(&[Field], &mut Ui, &mut Cx<'_>, &mut Fields),
) {
    ui.push_id(g.key(), |ui| {
        let (has_toggles, state, editable) = tri_state(g, cx, open);
        ui.add_space(4.0);
        let mut toggled = false;
        let row_w = ui.available_width().max(0.0);
        ui.allocate_ui_with_layout(vec2(row_w, 0.0), Layout::left_to_right(Align::Min), |ui| {
            if has_toggles {
                let r = tri_box(ui, cx, state, !editable.is_empty(), &g.label);
                if !editable.is_empty() && r.clicked() {
                    toggled = true;
                }
            }
            if let Some(fold) = &g.fold {
                if header_fold(ui, cx, g, fold.open) {
                    let sent = Fields::from_iter([
                        ("group".to_owned(), Value::from(g.key())),
                        ("open".to_owned(), Value::Bool(!fold.open)),
                    ]);
                    act::send(cx, "fold", sent);
                }
            } else {
                header_text(ui, cx, g, ui.available_width().max(0.0));
            }
        });
        let toggled_patch = if toggled {
            let next = state != Tri::All;
            let mut patch = Fields::new();
            for name in &editable {
                act::pick(cx, name, Value::Bool(next));
                patch.insert(name.clone(), Value::Bool(next));
            }
            if let Some(a) = live {
                act::send(cx, a, patch.clone());
            }
            Some(patch)
        } else {
            None
        };
        if g.fold.as_ref().is_none_or(|f| f.open) {
            ui.indent(ui.scope_id().with(("cfg-g", g.key())), |ui| {
                draw_fields(&g.fields, ui, cx, values);
            });
        } else {
            keep_folded(g, cx, values);
        }
        if let Some(patch) = toggled_patch {
            for (name, v) in patch {
                values.insert(name, v);
            }
        }
    });
}
