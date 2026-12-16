use blocks_core::{Act, Nav, NavCrumb};
use egui::accesskit::AriaCurrent;
use egui::{vec2, Button, RichText, Ui};

use crate::act;
use crate::bidi;
use crate::cx::Cx;
use crate::look::TAP;
use crate::menu;

const NARROW: f32 = 600.0;

pub(super) fn draw(b: &Nav, ui: &mut Ui, cx: &mut Cx<'_>) {
    let items = b.items.as_deref().unwrap_or_default();
    let Some((current, before)) = items.split_last() else {
        ui.allocate_space(vec2(ui.available_width(), ui.spacing().interact_size.y));
        return;
    };
    let narrow = ui.available_width() < NARROW;
    ui.horizontal_wrapped(|ui| {
        if narrow {
            if let Some(back) = b.back() {
                let text = format!("‹ {}", back.label);
                level(ui, cx, back, Some(text));
            }
            if items.len() >= 3 {
                more(ui, cx, before.iter().collect());
            }
        } else {
            let trail = b.folds();
            for (n, slot) in trail.shown.iter().enumerate() {
                if n > 0 {
                    bidi::label(ui, RichText::new("›").color(cx.look.mute(ui)));
                }
                match slot.map(|i| before.get(i)) {
                    Some(Some(item)) => level(ui, cx, item, None),
                    Some(None) => here(ui, cx, current),
                    None => more(ui, cx, trail.folded.iter().filter_map(|i| items.get(*i)).collect()),
                }
            }
            return;
        }
        here(ui, cx, current);
    });
}

fn icon(ui: &mut Ui, item: &NavCrumb, ink: egui::Color32) {
    if let Some(i) = item.icon.as_deref().and_then(blocks_core::theme::icon) {
        super::super::sidebar::line_icon(ui, i, ink);
    }
}

fn here(ui: &mut Ui, cx: &Cx<'_>, item: &NavCrumb) {
    let ink = cx.look.fg(ui);
    icon(ui, item, ink);
    let r = bidi::label(ui, RichText::new(&item.label).strong().color(ink));
    ui.ctx()
        .accesskit_node_builder(r.id, |n| n.set_aria_current(AriaCurrent::Page));
}

fn level(ui: &mut Ui, cx: &mut Cx<'_>, item: &NavCrumb, text: Option<String>) {
    let text = text.unwrap_or_else(|| item.label.clone());
    let Some(t) = &item.tap else {
        let ink = cx.look.mute(ui);
        icon(ui, item, ink);
        bidi::label(ui, RichText::new(text).color(ink));
        return;
    };
    let ink = cx.look.link(ui);
    icon(ui, item, ink);
    let b = Button::new(bidi::text(ui, RichText::new(text).color(ink)))
        .frame(false)
        .truncate();
    let (key, on) = (cx.me, cx.on);
    let r = act::pressed(ui, cx, key, on, t.action.as_deref(), b);
    if act::hinted(ui, r, Some(&item.label)).clicked() {
        act::tap(ui, cx, t);
    }
}

fn more(ui: &mut Ui, cx: &mut Cx<'_>, folded: Vec<&NavCrumb>) {
    let list: Vec<Act> = folded
        .into_iter()
        .map(|i| Act {
            label: i.label.clone(),
            tap: i.tap.clone(),
            ..Act::default()
        })
        .collect();
    let said = format!("{} more levels", list.len());
    let text = RichText::new(menu::MORE).color(cx.look.mute(ui));
    let b = Button::new(bidi::text(ui, text))
        .frame(false)
        .min_size(vec2(TAP, ui.spacing().interact_size.y));
    menu::acts(ui, cx, "more", b, Some(&said), &list);
}
