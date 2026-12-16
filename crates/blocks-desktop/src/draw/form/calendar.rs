use blocks_core::{DateField, Locale};
use egui::accesskit::Role;
use egui::{Button, Grid, Response, RichText, Ui, WidgetInfo};

use crate::bidi;
use crate::cx::Cx;
use crate::menu;

const WIDE: f32 = 640.0;

#[derive(Clone, Default)]
struct Cal {
    first: String,
    pending: Option<String>,
}

struct Pick<'a> {
    d: &'a DateField,
    locale: &'a Locale,
    ends: Option<(&'a str, &'a str)>,
    cal: Cal,
    out: Option<String>,
}

fn named(ui: &mut Ui, text: impl Into<egui::WidgetText>, name: &str, on: bool, selected: bool) -> Response {
    let r = ui.add_enabled(on, Button::selectable(selected, text));
    r.widget_info(|| WidgetInfo::labeled(Role::Button, on, name));
    r
}

fn presets(ui: &mut Ui, p: &mut Pick<'_>) {
    let today = p.locale.today.as_deref();
    for preset in p.d.presets.as_deref().unwrap_or_default() {
        let span = preset.resolve(today, p.d.min.as_deref(), p.d.max.as_deref());
        let on = span.as_ref().map(|(a, b)| (a.as_str(), b.as_str())) == p.ends;
        let label = preset.label(p.locale);
        if named(ui, bidi::text(ui, label), label, span.is_some(), on).clicked() {
            p.out = span.map(|(a, b)| format!("{a}/{b}"));
        }
    }
}

fn day(ui: &mut Ui, p: &mut Pick<'_>, iso: &str) {
    let n = iso.get(8..).unwrap_or_default().trim_start_matches('0');
    let fits = p.d.min.as_deref().is_none_or(|m| iso >= m) && p.d.max.as_deref().is_none_or(|m| iso <= m);
    let (cap, inside) = match (p.cal.pending.as_deref(), p.ends) {
        (Some(s), _) => (s == iso, false),
        (None, Some((a, b))) => (iso == a || iso == b, a <= iso && iso <= b),
        (None, None) => (false, false),
    };
    let text = RichText::new(n);
    let text = if cap { text.strong() } else { text };
    if named(ui, bidi::text(ui, text), &DateField::shown(iso, p.locale), fits, cap || inside).clicked() {
        match p.cal.pending.take() {
            None => p.cal.pending = Some(iso.to_owned()),
            Some(s) => {
                let (a, b) = if s.as_str() <= iso { (s.as_str(), iso) } else { (iso, s.as_str()) };
                p.out = Some(format!("{a}/{b}"));
            }
        }
    }
}

fn month(ui: &mut Ui, p: &mut Pick<'_>, first: &str, arrows: (bool, bool)) {
    let locale = p.locale;
    ui.vertical(|ui| {
        ui.horizontal(|ui| {
            let by = |ui: &mut Ui, glyph: &str, k: &str| named(ui, bidi::text(ui, glyph), locale.word(k), true, false).clicked();
            if arrows.0 && by(ui, "‹", "dtPrev") {
                p.cal.first = DateField::month(&p.cal.first, -1).unwrap_or_default();
            }
            bidi::label(ui, RichText::new(DateField::heading(first, locale)).strong());
            if arrows.1 && by(ui, "›", "dtNext") {
                p.cal.first = DateField::month(&p.cal.first, 1).unwrap_or_default();
            }
        });
        Grid::new(("cal", first)).spacing([2.0, 2.0]).show(ui, |ui| {
            for w in locale.word("dtWeek").split(' ') {
                bidi::label(ui, RichText::new(w).small());
            }
            ui.end_row();
            for (i, d) in DateField::grid(first).iter().enumerate() {
                match d {
                    Some(iso) => day(ui, p, iso),
                    None => {
                        bidi::label(ui, "");
                    }
                }
                if i % 7 == 6 {
                    ui.end_row();
                }
            }
        });
    });
}

fn footer(ui: &mut Ui, p: &mut Pick<'_>) {
    ui.horizontal(|ui| {
        if let Some((a, b)) = p.ends {
            let days = p.locale.word("dtDays").replace("{n}", &DateField::span(a, b).to_string());
            let said = format!("{} – {} · {days}", DateField::shown(a, p.locale), DateField::shown(b, p.locale));
            bidi::label(ui, said);
        }
        let clear = p.locale.word("dtClear");
        if named(ui, bidi::text(ui, clear), clear, p.ends.is_some(), false).clicked() {
            p.out = Some(String::new());
        }
    });
}

pub(super) fn popover(d: &DateField, now: &str, ui: &mut Ui, cx: &Cx<'_>, on: bool) -> Option<String> {
    let locale = cx.locale();
    let pick = locale.word("day");
    let r = named(ui, bidi::text(ui, "▾"), pick, on, false);
    let id = r.id.with("cal");
    let ends = DateField::ends(now).filter(|(a, b)| !a.is_empty() && !b.is_empty());
    let start = ends.map(|(a, _)| a).or(locale.today.as_deref()).or(d.min.as_deref());
    let mut cal: Cal = ui.data(|m| m.get_temp(id)).unwrap_or_default();
    if cal.first.is_empty() {
        cal.first = start.and_then(|s| DateField::month(s, 0)).unwrap_or_default();
    }
    let wide = ui.ctx().content_rect().width() >= WIDE;
    let mut p = Pick { d, locale, ends, cal, out: None };
    let most = if wide { WIDE } else { crate::look::TAP * 7.0 };
    menu::pane_of(ui, cx, &r, (r.clicked(), most), pick, |ui| {
        if p.cal.first.is_empty() {
            return;
        }
        let first = p.cal.first.clone();
        if wide {
            ui.horizontal_top(|ui| {
                ui.vertical(|ui| presets(ui, &mut p));
                month(ui, &mut p, &first, (true, false));
                let next = DateField::month(&first, 1).unwrap_or_default();
                month(ui, &mut p, &next, (false, true));
            });
        } else {
            ui.horizontal_wrapped(|ui| presets(ui, &mut p));
            month(ui, &mut p, &first, (true, true));
        }
        footer(ui, &mut p);
        if p.out.is_some() {
            ui.close();
        }
    });
    if p.out.is_some() {
        p.cal.pending = None;
    }
    ui.data_mut(|m| m.insert_temp(id, p.cal));
    p.out
}
