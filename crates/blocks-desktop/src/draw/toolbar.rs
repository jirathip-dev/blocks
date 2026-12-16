use blocks_core::{Act, Button, Toolbar, ToolbarItem, ToolbarPriority, ToolbarStyle};
use egui::{
    pos2, vec2, Align, Button as Press, Layout, Rect, RichText, Role, Sense, Stroke, TextWrapMode, Ui, UiBuilder,
    WidgetInfo,
};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::kbd;
use crate::menu;
use crate::text::shown;

pub(super) const DRAW: Option<Draw<Toolbar>> = Some(draw);

const NARROW: f32 = 600.0;
const DOT: f32 = 3.0;

type Slot<'a> = Vec<&'a ToolbarItem>;

fn draw(b: &Toolbar, ui: &mut Ui, cx: &mut Cx<'_>) {
    let narrow = ui.available_width().min(ui.ctx().content_rect().width()) < NARROW;
    if b.style == Some(ToolbarStyle::Status) {
        return status(b, narrow, ui, cx);
    }
    let slots = [&b.start, &b.center, &b.end].map(|s| s.as_deref().unwrap_or_default());
    let low = |i: &&ToolbarItem| i.priority == Some(ToolbarPriority::Low);
    let mut more: Vec<Act> = vec![];
    if narrow {
        more.extend(slots.iter().flat_map(|s| s.iter()).filter(low).map(fold));
    }
    more.extend(b.overflow.iter().flatten().cloned());
    let kept = slots.map(|s| s.iter().filter(|i| !narrow || !low(i)).collect::<Slot<'_>>());
    let crowd = ui.make_persistent_id("toolbar-crowd");
    let width = ui.available_width();
    let crowded = ui.data(|d| d.get_temp::<f32>(crowd)).is_some_and(|w| width <= w);
    if narrow || crowded {
        return wrapped(b, &kept, &more, ui, cx);
    }
    if strip(b, &kept, &more, ui, cx) {
        ui.data_mut(|d| d.insert_temp(crowd, width));
        ui.ctx().request_repaint();
    }
}

fn wrapped(b: &Toolbar, kept: &[Slot<'_>; 3], more: &[Act], ui: &mut Ui, cx: &mut Cx<'_>) {
    ui.horizontal_wrapped(|ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        for it in kept.iter().flatten() {
            let whole = it.group.is_some() || (it.menu.is_some() && it.tap.is_some());
            if whole && ui.cursor().left() > ui.max_rect().left() + 0.5 {
                ui.end_row();
            }
            item(it, ui, cx);
        }
        overflow(b, more, ui, cx);
    });
}

fn strip(b: &Toolbar, [start, center, end]: &[Slot<'_>; 3], more: &[Act], ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let full = ui.available_rect_before_wrap();
    let row = Rect::from_min_size(full.min, vec2(full.width(), ui.spacing().interact_size.y));
    let at = |layout: Layout, rect: Rect| UiBuilder::new().max_rect(rect).layout(layout);
    let left = ui.scope_builder(at(Layout::left_to_right(Align::Center), row), |ui| {
        for it in start {
            item(it, ui, cx);
        }
    });
    let right = ui.scope_builder(at(Layout::right_to_left(Align::Center), row), |ui| {
        overflow(b, more, ui, cx);
        for it in end.iter().rev() {
            item(it, ui, cx);
        }
    });
    let id = ui.make_persistent_id("toolbar-center");
    let was: f32 = ui.data(|d| d.get_temp(id)).unwrap_or(0.0);
    let x = (row.center().x - was * 0.5).max(row.left());
    let room = Rect::from_min_max(pos2(x, row.top()), row.right_bottom());
    let mid = ui.scope_builder(at(Layout::left_to_right(Align::Center), room), |ui| {
        for it in center {
            item(it, ui, cx);
        }
    });
    let (left, right, mid) = (left.response.rect, right.response.rect, mid.response.rect);
    if (mid.width() - was).abs() > 0.5 {
        ui.data_mut(|d| d.insert_temp(id, mid.width()));
        ui.ctx().request_repaint();
    }
    let used = row.union(left).union(right).union(mid);
    ui.advance_cursor_after_rect(used);
    let apart = |a: Rect, b: Rect| a.right() <= b.left() + 0.5;
    let fits = if center.is_empty() { apart(left, right) } else { apart(left, mid) && apart(mid, right) };
    !fits || used.width() > row.width() + 0.5
}

fn fold(i: &ToolbarItem) -> Act {
    let menu = i.group.as_ref().map(|g| g.iter().map(fold).collect()).or_else(|| i.menu.clone());
    Act {
        label: i.label.clone(),
        icon: i.icon.clone(),
        tone: i.tone.clone(),
        style: i.style.clone(),
        tap: i.tap.clone(),
        confirm: i.confirm.clone(),
        pressed: i.pressed,
        menu,
        ..Act::default()
    }
}

fn button(i: &ToolbarItem, cx: &Cx<'_>) -> Button {
    let label = match &i.value {
        Some(v) => format!("{} {}", i.label, shown(v, cx.values(), cx.now)),
        None => i.label.clone(),
    };
    Button {
        id: i.id.clone(),
        label,
        style: i.style.clone(),
        tap: i.tap.clone(),
        confirm: i.confirm.clone(),
        pressed: i.pressed,
        icon: i.icon.clone(),
        menu: i.menu.clone(),
        ..Button::default()
    }
}

fn press(i: &ToolbarItem, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(view) = super::button::DRAW {
        view(&button(i, cx), ui, cx);
    }
}

fn item(i: &ToolbarItem, ui: &mut Ui, cx: &mut Cx<'_>) {
    match i.group.as_deref() {
        Some(group) if !group.is_empty() => joined(&i.label, group, ui, cx),
        _ => press(i, ui, cx),
    }
}

fn joined(label: &str, group: &[ToolbarItem], ui: &mut Ui, cx: &mut Cx<'_>) {
    let len = group.len();
    let (was, focus) = (cx.joined, cx.joined_focus.take());
    let mut seams = vec![];
    let named = UiBuilder::new()
        .layout(Layout::left_to_right(Align::Center))
        .accessibility_role(Role::Group)
        .accessibility_label(label.to_owned());
    let count = f32::from(u16::try_from(len).unwrap_or(u16::MAX));
    let share = (ui.available_width() / count).max(0.0);
    let r = ui.scope_builder(named, |ui| {
        ui.spacing_mut().item_spacing.x = 0.0;
        for (n, it) in group.iter().enumerate() {
            if n > 0 {
                seams.push(ui.cursor().left());
            }
            cx.joined = Some((n == 0, n + 1 == len));
            ui.scope(|ui| {
                ui.set_max_width(share);
                ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
                press(it, ui, cx);
            });
        }
    });
    cx.joined = was;
    let rect = r.response.rect;
    let edge = Stroke::new(1.0, cx.look.edge(ui));
    for x in seams {
        ui.painter().vline(x, rect.y_range(), edge);
    }
    let radius = if cx.look.buttons() == blocks_core::theme::Buttons::Pill {
        egui::CornerRadius::same(255)
    } else {
        cx.look.radius()
    };
    ui.painter().rect_stroke(rect, radius, edge, egui::StrokeKind::Inside);
    if let Some((at, rad)) = cx.joined_focus.take() {
        kbd::focus_ring(ui, cx, at, rad);
    }
    cx.joined_focus = focus;
}

fn overflow(b: &Toolbar, more: &[Act], ui: &mut Ui, cx: &mut Cx<'_>) {
    if more.is_empty() {
        return;
    }
    let said = format!("{}: {}", cx.art.word("more").unwrap_or("More"), b.label);
    let dots = Press::new(bidi::text(ui, RichText::new(menu::MORE).color(cx.look.mute(ui)))).frame(false);
    menu::acts(ui, cx, "more", dots, Some(&said), more);
}

fn status(b: &Toolbar, narrow: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let all = [&b.start, &b.center, &b.end].into_iter().flatten().flatten();
    let all: Vec<&ToolbarItem> = all.collect();
    let low = |i: &&&ToolbarItem| i.priority == Some(ToolbarPriority::Low);
    let hide = narrow && !all.iter().all(|i| low(&i));
    let kept: Vec<&ToolbarItem> = all.iter().filter(|i| !hide || !low(i)).copied().collect();
    ui.horizontal_wrapped(|ui| {
        ui.style_mut().wrap_mode = Some(TextWrapMode::Wrap);
        for (n, it) in kept.iter().enumerate() {
            if n > 0 {
                bidi::label(ui, RichText::new("·").small().color(cx.look.mute(ui)));
            }
            shown_item(it, ui, cx);
        }
    });
}

fn shown_item(i: &ToolbarItem, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let (values, now) = (cx.values(), cx.now);
    let dot = i.tone.as_ref().map(|t| {
        let tall = ui.text_style_height(&egui::TextStyle::Small);
        let (spot, got) = ui.allocate_exact_size(vec2(DOT * 2.0, tall), Sense::hover());
        ui.painter().circle_filled(spot.center(), DOT, look.tone(ui, Some(t)));
        got
    });
    let selectable = ui.style().interaction.selectable_labels;
    ui.style_mut().interaction.selectable_labels = selectable && i.tap.is_none();
    let label = bidi::label(ui, RichText::new(&i.label).small().color(look.mute(ui)));
    let value = i.value.as_ref().map(|v| {
        let said = shown(v, values, now);
        (bidi::label(ui, RichText::new(&said).small().color(look.fg(ui))), said)
    });
    ui.style_mut().interaction.selectable_labels = selectable;
    let Some(t) = &i.tap else {
        return;
    };
    let sense = if cx.on { Sense::click() } else { Sense::hover() };
    let mut r = label.interact(sense);
    let mut name = i.label.clone();
    if let Some((got, said)) = value {
        r = r.union(got.interact(sense));
        name = format!("{name} {said}");
    }
    if let Some(got) = dot {
        r = r.union(got.interact(sense));
    }
    let role = if t.url.is_some() { Role::Link } else { Role::Button };
    r.widget_info(|| WidgetInfo::labeled(role, cx.on, &name));
    act::tapped(ui, cx, t, &r);
}
