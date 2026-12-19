use blocks_core::theme::ProseRole;
use blocks_core::{Act, Block, Built, Screen, ScreenCall, ScreenFooter, ScreenPill, ScreenToggle, ScreenWidth, SectionEdge, SectionSide, Tone};
use egui::{Align, Button, Color32, Frame, Id, Layout, RichText, Role, Stroke, Ui, WidgetInfo};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::look::{FACE, S4};
use crate::menu;

mod find;
mod float;

pub(super) const DRAW: Option<Draw<Screen>> = Some(draw);

const WIDE: f32 = 760.0;
const FOOT_WIDE: f32 = 480.0;
const TAP: f32 = 44.0;

fn draw(b: &Screen, ui: &mut Ui, cx: &mut Cx<'_>) {
    cx.prose = ProseRole::Doc;
    cx.lit = b.at.as_deref().map(|at| super::message::opened(at, ui, cx));
    let all = b.blocks.as_deref().unwrap_or_default();
    if inline_search(b, all, ui, cx) {
        return;
    }
    if let Some(s) = &b.search {
        find::field(s, ui, cx);
    }
    if float::floating(b) {
        float::draw(b, ui, cx);
        return;
    }
    if b.bar != Some(false) {
        head(b, all, ui, cx);
    }
    floats(b, ui, cx);
    if find::found(b).is_some() {
        body(b, all, ui, cx);
        if let Some(f) = &b.footer {
            footer(f, ui, cx);
        }
    } else if b.follow.unwrap_or_else(|| b.follows()) {
        float::draw_follow(b, all, ui, cx);
    } else {
        capped(b, all, ui, cx);
    }
    if let Some(s) = b.chrome.as_ref().and_then(|c| c.search.as_ref()) {
        ui.add_space(8.0);
        float(ui, cx, |ui, cx| super::form::search(s, ui, cx));
    }
}

fn capped(b: &Screen, all: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) {
    let cap = match b.width {
        Some(ScreenWidth::Narrow) => 40.0 * S4,
        Some(ScreenWidth::Medium) => 55.0 * S4,
        Some(ScreenWidth::Wide) => 75.0 * S4,
        _ => f32::INFINITY,
    };
    let pad = ((ui.available_width() - cap) / 2.0).floor();
    if pad <= 0.0 {
        return columns(b, all, b.footer.as_ref(), ui, cx);
    }
    let mut drawn_foot = false;
    let runs: Vec<&[Block]> = all.chunk_by(|x, y| rail(x) == rail(y)).collect();
    let last_body = runs.iter().rposition(|r| !r.iter().any(rail));
    for (i, run) in runs.iter().enumerate() {
        if run.iter().any(rail) {
            cx.blocks(ui, run);
            continue;
        }
        let foot = (Some(i) == last_body).then_some(b.footer.as_ref()).flatten();
        drawn_foot |= foot.is_some();
        ui.horizontal_top(|ui| {
            ui.add_space(pad);
            ui.vertical(|ui| {
                ui.set_width(cap);
                columns(b, run, foot, ui, cx);
            });
        });
    }
    if !drawn_foot {
        if let Some(f) = &b.footer {
            ui.horizontal_top(|ui| {
                ui.add_space(pad);
                ui.vertical(|ui| {
                    ui.set_width(cap);
                    footer(f, ui, cx);
                });
            });
        }
    }
}

fn body(b: &Screen, all: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) {
    match find::found(b) {
        Some((q, hits)) => find::results(q, hits, ui, cx),
        None => columns(b, all, None, ui, cx),
    }
}

fn rail(x: &Block) -> bool {
    match x {
        Block::Sidebar(_) => true,
        Block::Nav(n) => n.side(),
        _ => false,
    }
}

fn head(b: &Screen, all: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) {
    let acts = b.actions.as_deref().unwrap_or_default();
    if all.is_empty() && find::found(b).is_none() && (!acts.is_empty() || b.status.is_some()) {
        draw_bar(b, acts, ui, cx);
        return;
    }
    let headed = b.title.is_some() || b.mark.is_some() || b.trail.is_some() || b.status.is_some() || b.figure.is_some();
    let compact_bar = headed && !acts.is_empty() && acts.len() <= 3 && b.status.is_none() && acts.iter().all(|a| a.icon.is_some());
    if compact_bar {
        draw_bar(b, acts, ui, cx);
    } else {
        if headed {
            ui.horizontal_top(|ui| {
                mark(b, ui, cx);
                ui.vertical(|ui| {
                    titled(b, true, ui, cx);
                    if let Some(s) = &b.status {
                        ui.horizontal(|ui| status(s, ui, cx));
                    }
                });
            });
        }
        if !acts.is_empty() {
            ui.horizontal_wrapped(|ui| {
                for a in acts {
                    menu::act(ui, cx, a);
                }
            });
        }
    }
}

fn float(ui: &mut Ui, cx: &mut Cx<'_>, f: impl FnOnce(&mut Ui, &mut Cx<'_>)) {
    let frame: Frame = cx.look.floating(ui).unwrap_or_else(|| cx.look.surface(ui, None));
    let most = ui.available_width() - frame.total_margin().sum().x;
    frame.show(ui, |ui| {
        ui.set_max_width(most.max(0.0));
        f(ui, cx);
    });
}

fn floats(b: &Screen, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(a) = b.chrome.as_ref().and_then(|c| c.corner.as_ref()) {
        ui.with_layout(Layout::right_to_left(Align::Min), |ui| float(ui, cx, |ui, cx| menu::act(ui, cx, a)));
    }
    if let Some(c) = &b.call {
        ui.vertical_centered(|ui| float(ui, cx, |ui, cx| call(c, ui, cx)));
    }
    if let Some(p) = &b.pill {
        ui.vertical_centered(|ui| float(ui, cx, |ui, cx| pill(p, ui, cx)));
    }
}

pub(crate) fn reopen(b: &mut Block, open: bool) -> Built {
    if let Block::Screen(s) = b {
        s.pill.iter_mut().for_each(|p| p.open = Some(open));
    }
    Built::new(serde_json::to_value(&*b).unwrap_or_default())
}

fn pill(p: &ScreenPill, ui: &mut Ui, cx: &mut Cx<'_>) {
    let open = p.open == Some(true);
    let mut said = p.avatars.iter().flatten().cloned().collect::<Vec<_>>();
    said.push(p.title.clone());
    let r = ui.add(Button::new(bidi::text(ui, said.join("  "))).frame(false));
    let name = p.title.clone();
    r.widget_info(|| WidgetInfo::selected(Role::Button, true, open, name.clone()));
    cx.rec.tap(&p.title, r.rect, true);
    if r.clicked() {
        cx.rec.did(act::Did::Pill(!open));
    }
}

fn call(c: &ScreenCall, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = egui::Id::unique(("blocks-call-from", &c.title));
    let now = cx.now;
    let from = ui.data_mut(|d| *d.get_temp_mut_or_insert_with(id, || now));
    let t = f64::from(u32::try_from(c.since).unwrap_or(u32::MAX)) + (now - from).max(0.0);
    let clock = format!("{:02.0}:{:02.0}", (t / 60.0).floor(), (t % 60.0).floor());
    ui.with_layout(Layout::left_to_right(Align::Min), |ui| {
        wave(ui, cx);
        let shown = format!("{}  {clock}", c.avatar.as_deref().unwrap_or_default());
        let r = act::pressed(ui, cx, Some(&c.tap.label), true, act::sends(&c.tap), Button::new(bidi::text(ui, shown.trim())).frame(false).truncate());
        let name = format!("{}, {clock}, {}", c.title, c.tap.label);
        r.widget_info(|| WidgetInfo::labeled(Role::Button, true, name.clone()));
        if r.clicked() {
            act::run(ui, cx, &c.tap);
        }
        act::short(ui, cx, &c.end);
    });
    ui.ctx().request_repaint_after(std::time::Duration::from_secs(1));
}

fn wave(ui: &mut Ui, cx: &Cx<'_>) {
    let tone = cx.look.tone(ui, Some(&blocks_core::Tone::Ok));
    let (rect, _) = ui.allocate_exact_size(egui::vec2(22.0, 16.0), egui::Sense::hover());
    if cx.look.still {
        ui.painter().circle_filled(rect.center(), 4.0, tone);
        return;
    }
    for (i, x) in [3.0_f32, 8.0, 13.0, 18.0].into_iter().enumerate() {
        let k = f64::from(u8::try_from(i).unwrap_or_default());
        let h: f32 = if ((cx.now * 4.0).floor() + k) % 2.0 < 1.0 { 14.0 } else { 6.0 };
        let at = egui::pos2(rect.left() + x, rect.center().y);
        ui.painter().line_segment([at - egui::vec2(0.0, h / 2.0), at + egui::vec2(0.0, h / 2.0)], (3.0, tone));
    }
    ui.ctx().request_repaint_after(std::time::Duration::from_millis(250));
}

fn columns(b: &Screen, all: &[Block], foot: Option<&ScreenFooter>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let edge = |x: &Block| match x {
        Block::Section(s) => match s.side {
            Some(SectionSide::Flag(true) | SectionSide::Edge(SectionEdge::End)) => Some(false),
            Some(SectionSide::Edge(SectionEdge::Start)) => Some(true),
            _ => None,
        },
        _ => None,
    };
    let pick = |at: Option<bool>| all.iter().filter(|x| edge(x) == at).cloned().collect::<Vec<Block>>();
    let (start, rest, mut end) = (pick(Some(true)), pick(None), pick(Some(false)));
    let shut = b.pill.as_ref().is_some_and(|p| p.open != Some(true));
    let hid = if shut { std::mem::take(&mut end) } else { vec![] };
    let (rails, main): (Vec<Block>, Vec<Block>) = rest.into_iter().partition(rail);
    if b.focus == Some(true) || (start.is_empty() && end.is_empty() && hid.is_empty()) || main.is_empty() {
        cx.blocks(ui, all);
        if let Some(f) = foot {
            footer(f, ui, cx);
        }
        return;
    }
    cx.blocks(ui, &rails);
    sides(b, &start, &main, &end, foot, ui, cx);
    cx.blocks(ui, &hid);
}

fn sides(
    b: &Screen,
    start: &[Block],
    main: &[Block],
    end: &[Block],
    foot: Option<&ScreenFooter>,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) {
    let avail = ui.available_width();
    let draw_col = |col: &[Block], role: ProseRole, ui: &mut Ui, cx: &mut Cx<'_>| {
        let was = cx.prose;
        cx.prose = role;
        cx.blocks(ui, col);
        cx.prose = was;
    };
    let end_role = if b.pill.is_some() { ProseRole::Compact } else { ProseRole::Body };
    let gap = ui.spacing().item_spacing.x * if avail < WIDE { 1.0 } else { 2.0 };
    let two = !start.is_empty() && !end.is_empty();
    let gaps = gap * f32::from(u8::from(!start.is_empty()) + u8::from(!end.is_empty()));
    let panes = cx.desktop.and_then(|d| d.layout(avail - gaps, !start.is_empty(), !end.is_empty(), 180.0));
    if avail >= WIDE || panes.is_some() {
        let main_w = ((avail - gaps) * if two { 0.5 } else { 0.68 }).max(240.0).floor();
        let side_w = ((avail - gaps - main_w) / if two { 2.0 } else { 1.0 }).max(180.0).floor();
        let [left, center, right, height] = panes.unwrap_or([side_w, main_w, side_w, 0.0]);
        ui.horizontal_top(|ui| {
            let spacing = ui.spacing().item_spacing.x;
            if panes.is_some() { ui.spacing_mut().item_spacing.x = gap; }
            let cols = [
                (start, left, false, ProseRole::Body),
                (main, center, true, cx.prose),
                (end, right, false, end_role),
            ];
            for (i, (col, w, is_main, role)) in cols.into_iter().filter(|(c, _, _, _)| !c.is_empty()).enumerate() {
                if i > 0 && panes.is_none() { ui.add_space(gap); }
                ui.vertical(|ui| {
                    ui.spacing_mut().item_spacing.x = spacing;
                    ui.set_width(w);
                    let was = cx.icon_rail;
                    cx.icon_rail = i == 0 && !start.is_empty() && cx.desktop.is_some_and(|d| d.rail);
                    if panes.is_some() {
                        egui::ScrollArea::vertical().id_salt((b.id.as_deref(), "pane", i))
                            .min_scrolled_height(TAP)
                            .max_height(height)
                            .auto_shrink([false, foot.is_none()])
                            .show(ui, |ui| draw_col(col, role, ui, cx));
                    } else {
                        draw_col(col, role, ui, cx);
                    }
                    cx.icon_rail = was;
                    if let Some(f) = foot.filter(|_| is_main && panes.is_none()) {
                        footer(f, ui, cx);
                    }
                });
            }
        });
        if let Some(f) = foot.filter(|_| panes.is_some()) {
            footer(f, ui, cx);
        }
        return;
    }
    let at = b.phone_tabs().map(|tabs| tab_row(b, &tabs, ui, cx));
    draw_col(start, ProseRole::Body, ui, cx);
    narrow(at, main, end, end_role, foot, ui, cx);
}

fn narrow(at: Option<usize>, main: &[Block], end: &[Block], role: ProseRole, foot: Option<&ScreenFooter>, ui: &mut Ui, cx: &mut Cx<'_>) {
    let shown = |i: usize| at.is_none_or(|a| a == i);
    if shown(0) {
        cx.blocks(ui, main);
    } else {
        for x in main {
            cx.skip(x);
        }
    }
    if at == Some(0) {
        if let Some(f) = foot {
            footer(f, ui, cx);
        }
    }
    let was = cx.prose;
    cx.prose = role;
    for (i, x) in end.iter().enumerate() {
        if shown(i + 1) {
            cx.blocks(ui, std::slice::from_ref(x));
        } else {
            cx.skip(x);
        }
    }
    cx.prose = was;
    if at.is_none() {
        if let Some(f) = foot {
            footer(f, ui, cx);
        }
    }
}

fn tab_row(b: &Screen, tabs: &[String], ui: &mut Ui, cx: &Cx<'_>) -> usize {
    let key = Id::unique(("screen-tab", b.id.as_deref().unwrap_or("screen")));
    let mut at = ui.data(|d| d.get_temp::<usize>(key)).filter(|i| *i < tabs.len()).unwrap_or_default();
    ui.horizontal_wrapped(|ui| {
        for (i, tab) in tabs.iter().enumerate() {
            let chip = Button::selectable(i == at, bidi::text(ui, tab.as_str()))
                .corner_radius(cx.look.pill_radius())
                .min_size(egui::vec2(0.0, TAP));
            if ui.add(chip).clicked() {
                at = i;
                ui.data_mut(|d| d.insert_temp(key, i));
            }
        }
    });
    at
}

pub(super) fn footer(f: &ScreenFooter, ui: &mut Ui, cx: &mut Cx<'_>) {
    let acts = f.actions.as_deref().unwrap_or_default();
    let title = f.title.as_deref().filter(|t| !t.is_empty());
    let sub = f.subtitle.as_deref().filter(|s| !s.is_empty());
    let summary = |ui: &mut Ui| {
        if let Some(t) = title {
            bidi::label(ui, RichText::new(t).strong().color(cx.look.fg(ui)));
        }
        if let Some(s) = sub {
            bidi::label(ui, RichText::new(s).small().color(cx.look.mute(ui)));
        }
    };
    ui.add_space(8.0);
    ui.separator();
    ui.add_space(4.0);
    if ui.available_width() >= FOOT_WIDE {
        ui.horizontal(|ui| {
            ui.set_min_width(ui.available_width());
            ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                if let Some(p) = &f.primary {
                    foot_act(ui, cx, p, true);
                }
                for a in acts.iter().rev() {
                    foot_act(ui, cx, a, false);
                }
                ui.with_layout(Layout::top_down(Align::Min), |ui| {
                    ui.set_width(ui.available_width().max(0.0));
                    summary(ui);
                });
            });
        });
    } else {
        ui.vertical(|ui| {
            summary(ui);
            ui.horizontal_wrapped(|ui| {
                for a in acts {
                    foot_act(ui, cx, a, false);
                }
                if let Some(p) = &f.primary {
                    foot_act(ui, cx, p, true);
                }
            });
        });
    }
}

fn foot_act(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act, primary: bool) {
    let look = cx.look;
    let bad = a.tone == Some(Tone::Bad);
    let styled = |ui: &Ui| {
        if primary {
            let fill = if bad { look.tone(ui, Some(&Tone::Bad)) } else { look.link(ui) };
            Button::new(bidi::text(ui, RichText::new(&a.label).color(Color32::WHITE)))
                .fill(fill)
                .stroke(Stroke::NONE)
        } else if bad {
            Button::new(bidi::text(ui, RichText::new(&a.label).color(look.tone(ui, Some(&Tone::Bad)))))
        } else {
            Button::new(bidi::text(ui, &a.label))
        }
    };
    if let Some(list) = a.menu.as_deref().filter(|l| !l.is_empty()) {
        menu::acts_above(ui, cx, &a.label, styled(ui), None, list);
        return;
    }
    let action = act::sends(a);
    let key = action.unwrap_or(&a.label);
    let on = cx.act_on(action);
    if act::press_as(ui, cx, Some(key), on, action, styled(ui)) {
        act::run(ui, cx, a);
    }
}

fn draw_bar(b: &Screen, acts: &[blocks_core::Act], ui: &mut Ui, cx: &mut Cx<'_>) {
    let named = b.title.is_some() || b.mark.is_some() || b.trail.is_some() || b.figure.is_some();
    ui.horizontal(|ui| {
        ui.set_min_width(ui.available_width());
        if !named {
            for a in acts {
                menu::act(ui, cx, a);
            }
            ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                if let Some(s) = &b.status {
                    status(s, ui, cx);
                }
            });
            return;
        }
        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
            if let Some(s) = &b.status {
                status(s, ui, cx);
            }
            for a in acts.iter().rev() {
                menu::act(ui, cx, a);
            }
            ui.with_layout(Layout::left_to_right(Align::Center), |ui| {
                ui.set_max_width(ui.available_width().max(0.0));
                mark(b, ui, cx);
                ui.with_layout(Layout::top_down(Align::Min), |ui| {
                    ui.set_width(ui.available_width().max(0.0));
                    titled(b, false, ui, cx);
                });
            });
        });
    });
}

fn titled(b: &Screen, heading: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(t) = &b.toggle else {
        bidi::label(ui, words(b, heading, ui, cx));
        return;
    };
    ui.horizontal_wrapped(|ui| {
        bidi::label(ui, words(b, heading, ui, cx));
        toggle(t, ui, cx);
    });
}

fn toggle(t: &ScreenToggle, ui: &mut Ui, cx: &mut Cx<'_>) {
    let look = cx.look;
    let on = t.pressed == Some(true);
    let tint = t.tone.as_ref().map_or_else(|| look.link(ui), |x| look.tone(ui, Some(x)));
    let ink = if on { look.bg(ui) } else { tint };
    let chip = Button::selectable(on, bidi::text(ui, RichText::new(t.word()).small().color(ink)))
        .corner_radius(look.pill_radius())
        .fill(if on { tint } else { Color32::TRANSPARENT })
        .stroke(Stroke::new(1.0, tint));
    let live = cx.act_on(Some(&t.action));
    if act::press_as(ui, cx, Some(&t.action), live, Some(&t.action), chip) {
        act::send(cx, &t.action, blocks_core::Fields::from_iter([("on".to_owned(), (!on).into())]));
    }
}

fn mark(b: &Screen, ui: &mut Ui, cx: &Cx<'_>) {
    if let Some(f) = b.figure.as_ref().filter(|f| super::stack::has(f)) {
        let size = if cx
            .desktop
            .is_some_and(|d| d.profile.rows.is_none_or(|r| r == crate::RowLayout::Byline))
        {
            20.0
        } else {
            FACE
        };
        super::stack::draw(f, size, cx.look.bg(ui), ui, cx, b.id.as_deref().unwrap_or_default());
    }
    let Some(m) = &b.mark else { return };
    let (bg, fg) = crate::art::coat_palette(None, m);
    let (rect, _) = ui.allocate_exact_size(egui::vec2(22.0, 22.0), egui::Sense::hover());
    ui.painter().rect_filled(rect, egui::CornerRadius::same(5), bg);
    ui.painter().text(
        rect.center(),
        egui::Align2::CENTER_CENTER,
        m,
        egui::FontId::proportional(10.0),
        fg,
    );
}

fn words(b: &Screen, heading: bool, ui: &Ui, cx: &Cx<'_>) -> egui::text::LayoutJob {
    let look = cx.look;
    let style = if heading { egui::TextStyle::Heading } else { egui::TextStyle::Body };
    let font = style.resolve(ui.style());
    let mut job = egui::text::LayoutJob::default();
    let mut add = |text: &str, color| {
        let lead = if job.text.is_empty() { 0.0 } else { font.size * 0.3 };
        job.append(text, lead, egui::TextFormat::simple(font.clone(), color));
    };
    let (fg, mute) = (if heading { look.fg(ui) } else { ui.visuals().strong_text_color() }, look.mute(ui));
    for crumb in b.trail.iter().flatten() {
        add(crumb, mute);
        add("/", mute);
    }
    if let Some(t) = &b.title {
        add(t, fg);
    }
    if let Some(a) = &b.aside {
        add(a, mute);
    }
    job
}

fn status(l: &blocks_core::Label, ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    let words = crate::text::shown(&l.text, cx.values(), cx.now);
    let tone = look.tone(ui, l.tone.as_ref());
    let dot = |ui: &mut Ui| {
        let (at, _) = ui.allocate_exact_size(egui::vec2(8.0, 8.0), egui::Sense::hover());
        ui.painter().circle_filled(at.center(), 3.5, tone);
    };
    let said = RichText::new(words).small().color(look.mute(ui));
    if ui.layout().main_dir() == egui::Direction::RightToLeft {
        bidi::label(ui, said);
        dot(ui);
    } else {
        dot(ui);
        bidi::label(ui, said);
    }
}

fn inline_search(b: &Screen, all: &[Block], ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let [Block::Form(form)] = all else { return false };
    let Some(actions) = b.actions.as_deref() else {
        return false;
    };
    if cx
        .desktop
        .is_none_or(|d| d.profile.rows.is_some_and(|r| r != crate::RowLayout::Byline))
        || !matches!(form.fields.as_slice(), [blocks_core::Field::Search(_)])
        || form.submit.is_some()
        || form.beside.is_some()
        || form.groups.is_some()
        || b.bar == Some(false)
        || b.search.is_some()
        || b.chrome.is_some()
        || b.footer.is_some()
        || b.aside.is_some()
        || b.header.is_some()
        || b.done.is_some()
        || b.back.is_some()
        || b.status.is_some()
        || b.call.is_some()
        || b.pill.is_some()
        || actions.is_empty()
        || actions.len() > 3
        || actions.iter().any(|a| a.icon.is_none())
        || ui.available_width() < 178.0
    {
        return false;
    }
    if b.title.is_some() || b.figure.is_some() || b.mark.is_some() || b.trail.is_some() {
        draw_bar(b, &[], ui, cx);
    }
    ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
        ui.spacing_mut().item_spacing.x = 2.0;
        ui.spacing_mut().button_padding.x = 4.0;
        for a in actions.iter().rev() {
            act::short(ui, cx, a);
        }
        ui.with_layout(Layout::top_down(Align::Min), |ui| {
            ui.set_width(ui.available_width());
            cx.blocks(ui, all);
        });
    });
    true
}
