use crate::draw::stack;
use crate::look::S4;
use crate::{art, bidi, cx::Cx, text::shown};
use blocks_core::{Figure, Row, RowActor};
use egui::{vec2, Align, Align2, FontId, Layout, RichText, Sense, TextWrapMode, Ui};

pub(super) fn draw(row: &Row, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let Some((actor, people)) = fits(row) else {
        return false;
    };
    let hover=ui.unique_id().with("quick");
    let actions=cx.desktop.is_some_and(|d|d.contextual) && ui.data(|d|d.get_temp::<bool>(hover)).unwrap_or(false);
    let r=ui.vertical(|ui| {
        ui.set_min_width(ui.available_width());
        ui.style_mut().wrap_mode = Some(TextWrapMode::Truncate);
        ui.spacing_mut().item_spacing.y = 3.0;
        top(row, actor, ui, cx, actions);
        subject(row, people, ui, cx);
        for line in row.subtitle.iter().chain(row.meta.iter().flatten()) {
            super::toned(ui, cx, line);
        }
    });
    let hot=ui.rect_contains_pointer(r.response.rect);
    if hot!=actions && cx.desktop.is_some_and(|d|d.contextual){
        ui.data_mut(|d|d.insert_temp(hover,hot));
        ui.ctx().request_repaint();
    }
    true
}

fn fits(row: &Row) -> Option<(&RowActor, &Figure)> {
    let actor = row.actor.as_ref()?;
    let people = row.figure.as_ref().filter(|f| stack::has(f))?;
    let richer = row.buttons.is_some()
        || row.button.is_some()
        || row.tick.is_some()
        || row.swipe.is_some()
        || row.badges.is_some()
        || row.rail.is_some()
        || row.bar.is_some()
        || row.changed == Some(true)
        || row.unread == Some(true)
        || actor.icon.is_some()
        || actor.avatar.as_deref().is_some_and(art::is_picture_src)
        || (row.badge.is_some() && row.value.is_some())
        || row.key.as_ref().is_some_and(|s| s != &actor.name);
    (!richer).then_some((actor, people))
}

fn top(row: &Row, actor: &RowActor, ui: &mut Ui, cx: &mut Cx<'_>, actions:bool) {
    let look = cx.look;
    ui.horizontal(|ui| {
        if let Some(mark) = actor.avatar.as_ref() {
            let (rect, _) = ui.allocate_exact_size(vec2(S4, S4), Sense::hover());
            let (bg, fg) = art::coat_palette(None, &actor.name);
            ui.painter().rect_filled(rect, 4.0, bg);
            ui.painter().text(
                rect.center(),
                Align2::CENTER_CENTER,
                mark.chars().take(2).collect::<String>(),
                FontId::proportional(9.0),
                fg,
            );
        }
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
            let mut quick=row.menu.iter().flatten().take(2).filter(|a|a.icon.is_some()).peekable();
            if actions && quick.peek().is_some() {
                for a in quick {crate::act::short(ui,cx,a);}
            }else if let Some(badge) = &row.badge {
                bidi::label(
                    ui,
                    RichText::new(shown(&badge.text, cx.values(), cx.now))
                        .small()
                        .color(look.tone(ui, badge.tone.as_ref())),
                );
            } else if let Some(value) = row.value.as_ref().or(row.time.as_ref()) {
                bidi::label(
                    ui,
                    RichText::new(shown(value, cx.values(), cx.now))
                        .small()
                        .color(look.mute(ui)),
                );
            }
            ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
                bidi::label(ui, RichText::new(&actor.name).small().color(look.mute(ui)));
            });
        });
    });
}

fn subject(row: &Row, people: &Figure, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    ui.horizontal(|ui| {
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
            stack::draw(people, 15.0, look.bg(ui), ui, cx, row.id.as_deref().unwrap_or_default());
            ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
                bidi::label(ui, RichText::new(&row.title).color(look.fg(ui)));
            });
        });
    });
}
